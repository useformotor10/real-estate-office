-- Server adapter prerequisite migration assertions. Run after migration 003.
\set ON_ERROR_STOP on

insert into auth.users(id,email,email_confirmed_at) values
 ('20000000-0000-4000-8000-000000000001','migration.owner@example.test',now()),
 ('20000000-0000-4000-8000-000000000002','migration.agent@example.test',now()),
 ('20000000-0000-4000-8000-000000000003','migration.other@example.test',now())
on conflict(id) do update set email=excluded.email,email_confirmed_at=excluded.email_confirmed_at;

insert into public.offices(id,name) values
 ('20000000-0000-4000-8000-000000000010','Migration Synthetic Office'),
 ('20000000-0000-4000-8000-000000000011','Migration Other Office')
on conflict(id) do nothing;
insert into public.office_members(office_id,user_id,role) values
 ('20000000-0000-4000-8000-000000000010','20000000-0000-4000-8000-000000000001','owner'),
 ('20000000-0000-4000-8000-000000000010','20000000-0000-4000-8000-000000000002','agent'),
 ('20000000-0000-4000-8000-000000000011','20000000-0000-4000-8000-000000000003','owner')
on conflict do nothing;

DO $migration_contract$
DECLARE
  code_count integer;
  profile_user uuid;
  inserted_version bigint;
  changed_version bigint;
  changed_rows integer;
BEGIN
  IF EXISTS (SELECT 1 FROM public.listings WHERE listing_code IS NULL OR length(btrim(listing_code))=0) THEN
    RAISE EXCEPTION 'MIGRATION FAIL: legacy listing_code backfill left NULL/blank values';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.listings
    GROUP BY office_id, listing_code HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'MIGRATION FAIL: legacy duplicate listing_code values remain';
  END IF;
  SELECT count(*) INTO code_count FROM public.listings WHERE listing_code LIKE 'LEGACY-%';
  IF code_count < 1 THEN RAISE EXCEPTION 'MIGRATION FAIL: expected deterministic legacy backfill'; END IF;

  INSERT INTO public.listings(office_id,listing_code,title,property_type,deal_type,status,assigned_user_id,created_by)
  VALUES ('20000000-0000-4000-8000-000000000010','SYN-MIG-001','Synthetic migration listing','apartment','sale','review',
          '20000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000001')
  RETURNING version INTO inserted_version;
  IF inserted_version <> 1 THEN RAISE EXCEPTION 'MIGRATION FAIL: initial version must be 1'; END IF;

  BEGIN
    INSERT INTO public.listings(office_id,listing_code,title,property_type,deal_type,status)
    VALUES ('20000000-0000-4000-8000-000000000010','SYN-MIG-001','Duplicate','apartment','sale','review');
    RAISE EXCEPTION 'MIGRATION FAIL: duplicate office listing_code accepted';
  EXCEPTION WHEN unique_violation THEN
    RAISE NOTICE 'MIGRATION-01 PASS: listing_code unique within office';
  END;

  -- The same human-readable code may be reused by a different office.
  INSERT INTO public.listings(office_id,listing_code,title,property_type,deal_type,status)
  VALUES ('20000000-0000-4000-8000-000000000011','SYN-MIG-001','Other office listing','apartment','sale','review');

  UPDATE public.listings SET title='Synthetic version increment'
  WHERE office_id='20000000-0000-4000-8000-000000000010' AND listing_code='SYN-MIG-001'
  RETURNING version INTO changed_version;
  IF changed_version <> 2 THEN RAISE EXCEPTION 'MIGRATION FAIL: version trigger expected 2, got %',changed_version; END IF;

  UPDATE public.listings SET title='Stale update must not apply'
  WHERE office_id='20000000-0000-4000-8000-000000000010'
    AND listing_code='SYN-MIG-001' AND version=1;
  GET DIAGNOSTICS changed_rows = ROW_COUNT;
  IF changed_rows <> 0 THEN RAISE EXCEPTION 'MIGRATION FAIL: stale expectedVersion updated a row'; END IF;
  RAISE NOTICE 'MIGRATION-02 PASS: version increments and stale compare-and-swap is rejected';

  INSERT INTO private.listing_request_deduplication(
    office_id,actor_user_id,request_key,operation,request_hash,state,response_payload,completed_at
  ) VALUES (
    '20000000-0000-4000-8000-000000000010',
    '20000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000001',
    'create',repeat('a',64),'completed','{"listingCode":"SYN-MIG-001"}'::jsonb,now()
  );
  BEGIN
    INSERT INTO private.listing_request_deduplication(
      office_id,actor_user_id,request_key,operation,request_hash
    ) VALUES (
      '20000000-0000-4000-8000-000000000010',
      '20000000-0000-4000-8000-000000000001',
      '30000000-0000-4000-8000-000000000001',
      'create',repeat('b',64)
    );
    RAISE EXCEPTION 'MIGRATION FAIL: idempotency request key reuse accepted';
  EXCEPTION WHEN unique_violation THEN
    RAISE NOTICE 'MIGRATION-03 PASS: request key is unique per office and actor; hash mismatch cannot overwrite result';
  END;

  IF has_table_privilege('authenticated','private.listing_request_deduplication','SELECT')
     OR has_table_privilege('authenticated','private.listing_request_deduplication','INSERT')
     OR has_table_privilege('authenticated','private.listing_request_deduplication','UPDATE')
     OR has_table_privilege('authenticated','private.listing_request_deduplication','DELETE') THEN
    RAISE EXCEPTION 'MIGRATION FAIL: authenticated can access private idempotency ledger directly';
  END IF;

  IF to_regclass('public.office_member_profiles') IS NULL
     OR to_regprocedure('public.set_my_office_display_name(uuid,text)') IS NULL THEN
    RAISE EXCEPTION 'MIGRATION FAIL: staff profile mapping contract missing';
  END IF;
  RAISE NOTICE 'MIGRATION-04 PASS: idempotency ledger is private and not client-writable';
END
$migration_contract$;

-- Profile identity mapping is always user UUID -> display label, never the reverse identity.
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000001',false);
SELECT public.set_my_office_display_name('20000000-0000-4000-8000-000000000010','사무소장 합성');
RESET ROLE;
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000002',false);
SELECT public.set_my_office_display_name('20000000-0000-4000-8000-000000000010','담당 직원 합성');
DO $staff_mapping$
DECLARE mapped_user uuid; visible_count integer;
BEGIN
  SELECT user_id INTO mapped_user FROM public.office_member_profiles
  WHERE office_id='20000000-0000-4000-8000-000000000010'
    AND normalized_display_name='담당 직원 합성';
  IF mapped_user <> '20000000-0000-4000-8000-000000000002'::uuid THEN
    RAISE EXCEPTION 'STAFF MAPPING FAIL: display label did not resolve to membership UUID';
  END IF;
  SELECT count(*) INTO visible_count FROM public.office_member_profiles;
  IF visible_count <> 2 THEN RAISE EXCEPTION 'STAFF MAPPING FAIL: office member profile visibility mismatch'; END IF;
  BEGIN
    PERFORM public.set_my_office_display_name('20000000-0000-4000-8000-000000000010',' 사무소장 합성 ');
    RAISE EXCEPTION 'STAFF MAPPING FAIL: duplicate normalized display name accepted';
  EXCEPTION WHEN unique_violation THEN
    RAISE NOTICE 'MIGRATION-05 PASS: staff display names uniquely resolve to UUID within office';
  END;
END
$staff_mapping$;
RESET ROLE;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000003',false);
DO $staff_scope$
DECLARE visible_count integer;
BEGIN
  SELECT count(*) INTO visible_count FROM public.office_member_profiles;
  IF visible_count <> 0 THEN RAISE EXCEPTION 'STAFF SCOPE FAIL: cross-office profiles visible'; END IF;
  RAISE NOTICE 'MIGRATION-06 PASS: staff profile RLS limits visibility to same office';
END
$staff_scope$;
RESET ROLE;

SELECT 'SERVER_ADAPTER_MIGRATION_TESTS_PASS' AS result;
