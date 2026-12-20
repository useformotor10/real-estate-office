-- Adapter/schema contract checks. Run after the existing RLS and invitation test suites.
-- Read-only assertions: do not mutate policies, data, or production schemas.
\set ON_ERROR_STOP on
DO $adapter_contract$
DECLARE
  required_column text;
  missing_columns text[] := ARRAY[]::text[];
  expected_columns text[] := ARRAY['id','office_id','listing_code','title','property_type','deal_type','price_text','address_text','status','assigned_user_id','created_by','created_at','updated_at'];
  has_rls boolean;
  status_check text;
  rpc_name text;
  invitations_rls boolean;
BEGIN
  FOREACH required_column IN ARRAY expected_columns LOOP
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema='public' AND table_name='listings' AND column_name=required_column
    ) THEN missing_columns := array_append(missing_columns,required_column); END IF;
  END LOOP;
  IF cardinality(missing_columns)>0 THEN
    RAISE EXCEPTION 'ADAPTER-CONTRACT FAIL: missing listings columns %',missing_columns;
  END IF;

  SELECT c.relrowsecurity INTO has_rls
  FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE n.nspname='public' AND c.relname='listings';
  IF has_rls IS DISTINCT FROM true THEN RAISE EXCEPTION 'ADAPTER-CONTRACT FAIL: listings RLS disabled'; END IF;

  IF NOT has_table_privilege('authenticated','public.listings','SELECT')
     OR NOT has_table_privilege('authenticated','public.listings','INSERT')
     OR NOT has_table_privilege('authenticated','public.listings','UPDATE')
     OR NOT has_table_privilege('authenticated','public.listings','DELETE') THEN
    RAISE EXCEPTION 'ADAPTER-CONTRACT FAIL: authenticated listing table grants incomplete';
  END IF;
  IF has_table_privilege('anon','public.listings','SELECT')
     OR has_table_privilege('anon','public.listings','INSERT')
     OR has_table_privilege('anon','public.listings','UPDATE')
     OR has_table_privilege('anon','public.listings','DELETE') THEN
    RAISE EXCEPTION 'ADAPTER-CONTRACT FAIL: anon has listing table privileges';
  END IF;

  FOREACH rpc_name IN ARRAY ARRAY['listings_select_member','listings_insert_member','listings_update_authorized','listings_delete_management'] LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='listings' AND policyname=rpc_name) THEN
      RAISE EXCEPTION 'ADAPTER-CONTRACT FAIL: missing RLS policy %',rpc_name;
    END IF;
  END LOOP;

  SELECT pg_get_constraintdef(oid) INTO status_check
  FROM pg_constraint
  WHERE conrelid='public.listings'::regclass AND contype='c' AND pg_get_constraintdef(oid) ILIKE '%status%';
  IF status_check IS NULL OR status_check NOT ILIKE '%active%' OR status_check NOT ILIKE '%review%' OR status_check NOT ILIKE '%paused%' THEN
    RAISE EXCEPTION 'ADAPTER-CONTRACT FAIL: listing status check does not match codec';
  END IF;

  IF to_regprocedure('public.create_office(text)') IS NULL
     OR to_regprocedure('public.invite_office_member(uuid,text,text)') IS NULL
     OR to_regprocedure('public.accept_office_invitation(uuid)') IS NULL
     OR to_regprocedure('public.revoke_office_invitation(uuid)') IS NULL THEN
    RAISE EXCEPTION 'ADAPTER-CONTRACT FAIL: invitation RPC signature missing';
  END IF;
  IF NOT has_function_privilege('authenticated','public.create_office(text)','EXECUTE')
     OR has_function_privilege('anon','public.create_office(text)','EXECUTE') THEN
    RAISE EXCEPTION 'ADAPTER-CONTRACT FAIL: create office RPC grants mismatch';
  END IF;
  IF NOT has_function_privilege('authenticated','public.invite_office_member(uuid,text,text)','EXECUTE')
     OR has_function_privilege('anon','public.invite_office_member(uuid,text,text)','EXECUTE') THEN
    RAISE EXCEPTION 'ADAPTER-CONTRACT FAIL: invite RPC grants mismatch';
  END IF;
  IF NOT has_function_privilege('authenticated','public.accept_office_invitation(uuid)','EXECUTE')
     OR has_function_privilege('anon','public.accept_office_invitation(uuid)','EXECUTE') THEN
    RAISE EXCEPTION 'ADAPTER-CONTRACT FAIL: accept RPC grants mismatch';
  END IF;
  IF NOT has_function_privilege('authenticated','public.revoke_office_invitation(uuid)','EXECUTE')
     OR has_function_privilege('anon','public.revoke_office_invitation(uuid)','EXECUTE') THEN
    RAISE EXCEPTION 'ADAPTER-CONTRACT FAIL: revoke RPC grants mismatch';
  END IF;

  SELECT c.relrowsecurity INTO invitations_rls
  FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE n.nspname='public' AND c.relname='office_invitations';
  IF invitations_rls IS DISTINCT FROM true THEN RAISE EXCEPTION 'ADAPTER-CONTRACT FAIL: invitation table RLS disabled'; END IF;
  IF has_table_privilege('anon','public.office_invitations','SELECT')
     OR has_table_privilege('anon','public.office_invitations','INSERT')
     OR has_table_privilege('anon','public.office_invitations','UPDATE')
     OR has_table_privilege('anon','public.office_invitations','DELETE') THEN
    RAISE EXCEPTION 'ADAPTER-CONTRACT FAIL: anon has invitation table privileges';
  END IF;
  IF to_regprocedure('public.listings_create(jsonb)') IS NOT NULL
     OR to_regprocedure('public.listings_update(jsonb)') IS NOT NULL
     OR to_regprocedure('public.listings_delete(jsonb)') IS NOT NULL THEN
    RAISE EXCEPTION 'ADAPTER-CONTRACT FAIL: unexpected listing RPC signature; current listing CRUD is table REST';
  END IF;

  RAISE NOTICE 'ADAPTER-CONTRACT PASS: listings columns, grants, RLS policies, status mapping and invitation RPC signatures';
END
$adapter_contract$;
SELECT 'ADAPTER_CONTRACT_PASS' AS result;
