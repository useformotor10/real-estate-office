-- Atomic listing mutation RPC integration tests; ephemeral PostgreSQL + synthetic identities only.
\set ON_ERROR_STOP on

insert into auth.users(id,email,email_confirmed_at) values
 ('40000000-0000-4000-8000-000000000001','atomic.owner@example.test',now()),
 ('40000000-0000-4000-8000-000000000002','atomic.manager@example.test',now()),
 ('40000000-0000-4000-8000-000000000003','atomic.agent@example.test',now()),
 ('40000000-0000-4000-8000-000000000004','atomic.peer@example.test',now()),
 ('40000000-0000-4000-8000-000000000005','atomic.outsider@example.test',now())
on conflict(id) do update set email=excluded.email,email_confirmed_at=excluded.email_confirmed_at;

insert into public.offices(id,name) values
 ('40000000-0000-4000-8000-000000000010','Atomic RPC Synthetic Office'),
 ('40000000-0000-4000-8000-000000000011','Atomic RPC Other Office')
on conflict(id) do nothing;

insert into public.office_members(office_id,user_id,role) values
 ('40000000-0000-4000-8000-000000000010','40000000-0000-4000-8000-000000000001','owner'),
 ('40000000-0000-4000-8000-000000000010','40000000-0000-4000-8000-000000000002','manager'),
 ('40000000-0000-4000-8000-000000000010','40000000-0000-4000-8000-000000000003','agent'),
 ('40000000-0000-4000-8000-000000000010','40000000-0000-4000-8000-000000000004','agent'),
 ('40000000-0000-4000-8000-000000000011','40000000-0000-4000-8000-000000000005','owner')
on conflict do nothing;

-- The public RPC surface is authenticated-only; internal helpers and ledger are private.
DO $rpc_grants$
BEGIN
  IF NOT has_function_privilege('authenticated','public.create_listing_idempotent(uuid,uuid,jsonb)','EXECUTE')
     OR NOT has_function_privilege('authenticated','public.update_listing_idempotent(uuid,uuid,uuid,bigint,jsonb)','EXECUTE')
     OR NOT has_function_privilege('authenticated','public.delete_listing_idempotent(uuid,uuid,uuid,bigint)','EXECUTE') THEN
    RAISE EXCEPTION 'ATOMIC RPC FAIL: authenticated execute grants missing';
  END IF;
  IF has_function_privilege('anon','public.create_listing_idempotent(uuid,uuid,jsonb)','EXECUTE')
     OR has_function_privilege('anon','public.update_listing_idempotent(uuid,uuid,uuid,bigint,jsonb)','EXECUTE')
     OR has_function_privilege('anon','public.delete_listing_idempotent(uuid,uuid,uuid,bigint)','EXECUTE')
     OR has_function_privilege('authenticated','private.mutate_listing_atomically(text,uuid,uuid,jsonb)','EXECUTE')
     OR has_table_privilege('authenticated','private.listing_request_deduplication','SELECT')
     OR has_table_privilege('authenticated','private.listing_request_deduplication','INSERT')
     OR has_table_privilege('authenticated','public.listings','INSERT')
     OR has_table_privilege('authenticated','public.listings','UPDATE')
     OR has_table_privilege('authenticated','public.listings','DELETE')
     OR NOT has_table_privilege('authenticated','public.listings','SELECT') THEN
    RAISE EXCEPTION 'ATOMIC RPC FAIL: anonymous/internal execution or direct ledger access granted';
  END IF;
END
$rpc_grants$;

-- Owner create: same key+payload replays the original result, one row and one ledger record.
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000001',false);
DO $owner_create$
DECLARE first_result jsonb; replay_result jsonb; row_count integer;
BEGIN
  first_result := public.create_listing_idempotent(
    '40000000-0000-4000-8000-000000000010',
    '41000000-0000-4000-8000-000000000001',
    '{"listing_code":"ATOMIC-001","title":"Atomic synthetic listing","property_type":"apartment","deal_type":"sale","status":"review","assigned_user_id":"40000000-0000-4000-8000-000000000003"}'::jsonb
  );
  replay_result := public.create_listing_idempotent(
    '40000000-0000-4000-8000-000000000010',
    '41000000-0000-4000-8000-000000000001',
    '{"listing_code":"ATOMIC-001","title":"Atomic synthetic listing","property_type":"apartment","deal_type":"sale","status":"review","assigned_user_id":"40000000-0000-4000-8000-000000000003"}'::jsonb
  );
  IF first_result IS DISTINCT FROM replay_result THEN
    RAISE EXCEPTION 'ATOMIC RPC FAIL: create replay did not return the original response';
  END IF;
  PERFORM public.create_listing_idempotent(
    '40000000-0000-4000-8000-000000000010',
    '41000000-0000-4000-8000-000000000013',
    '{"listing_code":"ATOMIC-PEER-001","title":"Peer agent listing","property_type":"apartment","deal_type":"sale","assigned_user_id":"40000000-0000-4000-8000-000000000004"}'::jsonb
  );
  IF first_result #>> '{listing,created_by}' <> '40000000-0000-4000-8000-000000000001'
     OR first_result #>> '{listing,version}' <> '1' THEN
    RAISE EXCEPTION 'ATOMIC RPC FAIL: created_by or initial version incorrect';
  END IF;
  SELECT count(*) INTO row_count FROM public.listings
  WHERE office_id='40000000-0000-4000-8000-000000000010' AND listing_code IN ('ATOMIC-001','ATOMIC-PEER-001');
  IF row_count <> 2 THEN
    RAISE EXCEPTION 'ATOMIC RPC FAIL: duplicate create row or peer fixture';
  END IF;
  RAISE NOTICE 'ATOMIC-01 PASS: create and durable result commit once; retry replays exact response';

  BEGIN
    PERFORM public.create_listing_idempotent(
      '40000000-0000-4000-8000-000000000010',
      '41000000-0000-4000-8000-000000000001',
      '{"listing_code":"ATOMIC-OTHER","title":"Different payload","property_type":"apartment","deal_type":"sale"}'::jsonb
    );
    RAISE EXCEPTION 'ATOMIC RPC FAIL: reused request key with different payload was accepted';
  EXCEPTION WHEN SQLSTATE '22023' THEN
    RAISE NOTICE 'ATOMIC-02 PASS: payload hash mismatch is rejected';
  END;
END
$owner_create$;
RESET ROLE;

-- A failed listing INSERT must roll back its pending ledger row; the same key can retry.
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000001',false);
DO $rollback_retry$
BEGIN
  BEGIN
    PERFORM public.create_listing_idempotent(
      '40000000-0000-4000-8000-000000000010',
      '41000000-0000-4000-8000-000000000002',
      '{"listing_code":"ATOMIC-001","title":"Duplicate code must fail","property_type":"apartment","deal_type":"sale"}'::jsonb
    );
    RAISE EXCEPTION 'ATOMIC RPC FAIL: duplicate listing_code unexpectedly succeeded';
  EXCEPTION WHEN unique_violation THEN
    NULL;
  END;
  RAISE NOTICE 'ATOMIC-03 PASS: mutation error raised and statement rolled back';
END
$rollback_retry$;
RESET ROLE;

-- The failed create key must not exist because its listing INSERT rolled back.
DO $rollback_ledger_check$
BEGIN
  IF EXISTS (
    SELECT 1 FROM private.listing_request_deduplication
    WHERE office_id='40000000-0000-4000-8000-000000000010'
      AND actor_user_id='40000000-0000-4000-8000-000000000001'
      AND request_key='41000000-0000-4000-8000-000000000002'
  ) THEN
    RAISE EXCEPTION 'ATOMIC RPC FAIL: failed mutation left an idempotency row';
  END IF;
  RAISE NOTICE 'ATOMIC-03B PASS: failed mutation leaves no ledger record';
END
$rollback_ledger_check$;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000001',false);
DO $retry_after_rollback$
DECLARE response jsonb;
BEGIN
  response := public.create_listing_idempotent(
    '40000000-0000-4000-8000-000000000010',
    '41000000-0000-4000-8000-000000000002',
    '{"listing_code":"ATOMIC-RETRY-001","title":"Retry after rollback","property_type":"apartment","deal_type":"sale"}'::jsonb
  );
  IF response #>> '{listing,listing_code}' <> 'ATOMIC-RETRY-001' THEN
    RAISE EXCEPTION 'ATOMIC RPC FAIL: retry after rollback did not create the listing';
  END IF;
  RAISE NOTICE 'ATOMIC-03C PASS: same request key succeeds after prior transaction rollback';
END
$retry_after_rollback$;
RESET ROLE;

-- Agent may create/update only self-assigned rows; cannot reassign or delete.
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000003',false);
DO $agent_permissions$
DECLARE created_result jsonb; update_result jsonb; replay_result jsonb; peer_listing_id uuid;
BEGIN
  created_result := public.create_listing_idempotent(
    '40000000-0000-4000-8000-000000000010',
    '41000000-0000-4000-8000-000000000003',
    '{"listing_code":"ATOMIC-AGENT-001","title":"Agent self assigned","property_type":"apartment","deal_type":"rent"}'::jsonb
  );
  IF created_result #>> '{listing,assigned_user_id}' <> '40000000-0000-4000-8000-000000000003' THEN
    RAISE EXCEPTION 'ATOMIC RPC FAIL: agent create did not default assignment to auth.uid()';
  END IF;
  IF created_result #>> '{listing,created_by}' <> '40000000-0000-4000-8000-000000000003' THEN
    RAISE EXCEPTION 'ATOMIC RPC FAIL: agent created_by is not auth.uid()';
  END IF;

  SELECT id INTO peer_listing_id FROM public.listings
  WHERE office_id='40000000-0000-4000-8000-000000000010' AND listing_code='ATOMIC-PEER-001';

  update_result := public.update_listing_idempotent(
    '40000000-0000-4000-8000-000000000010',
    '41000000-0000-4000-8000-000000000004',
    (created_result #>> '{listing,id}')::uuid, 1,
    '{"price_text":"합성 가격 수정"}'::jsonb
  );
  replay_result := public.update_listing_idempotent(
    '40000000-0000-4000-8000-000000000010',
    '41000000-0000-4000-8000-000000000004',
    (created_result #>> '{listing,id}')::uuid, 1,
    '{"price_text":"합성 가격 수정"}'::jsonb
  );
  IF update_result IS DISTINCT FROM replay_result OR update_result #>> '{listing,version}' <> '2' THEN
    RAISE EXCEPTION 'ATOMIC RPC FAIL: update retry did not replay version 2';
  END IF;

  BEGIN
    PERFORM public.update_listing_idempotent(
      '40000000-0000-4000-8000-000000000010',
      '41000000-0000-4000-8000-000000000005',
      (created_result #>> '{listing,id}')::uuid, 1,
      '{"title":"Stale version"}'::jsonb
    );
    RAISE EXCEPTION 'ATOMIC RPC FAIL: stale expected_version accepted';
  EXCEPTION WHEN SQLSTATE '40001' THEN
    RAISE NOTICE 'ATOMIC-04 PASS: version CAS rejects stale update; successful update replay bypasses stale recheck';
  END;

  BEGIN
    PERFORM public.update_listing_idempotent(
      '40000000-0000-4000-8000-000000000010',
      '41000000-0000-4000-8000-000000000006',
      (created_result #>> '{listing,id}')::uuid, 2,
      '{"assigned_user_id":"40000000-0000-4000-8000-000000000004"}'::jsonb
    );
    RAISE EXCEPTION 'ATOMIC RPC FAIL: agent reassigned listing to peer';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'ATOMIC-05 PASS: agent cannot reassign a listing';
  END;

  BEGIN
    PERFORM public.update_listing_idempotent(
      '40000000-0000-4000-8000-000000000010',
      '41000000-0000-4000-8000-000000000007',
      peer_listing_id, 1, '{"title":"Cross-agent update"}'::jsonb
    );
    RAISE EXCEPTION 'ATOMIC RPC FAIL: agent updated peer listing';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'ATOMIC-06 PASS: agent cannot update peer listing';
  END;

  BEGIN
    PERFORM public.delete_listing_idempotent(
      '40000000-0000-4000-8000-000000000010',
      '41000000-0000-4000-8000-000000000008',
      (created_result #>> '{listing,id}')::uuid, 2
    );
    RAISE EXCEPTION 'ATOMIC RPC FAIL: agent deleted listing';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'ATOMIC-07 PASS: agent cannot delete listings';
  END;
END
$agent_permissions$;
RESET ROLE;

-- Manager can update and delete a listing created by another office member.
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000002',false);
DO $manager_permissions$
DECLARE listing_id uuid; response jsonb; deleted_response jsonb; replay jsonb;
BEGIN
  SELECT id INTO listing_id FROM public.listings
  WHERE office_id='40000000-0000-4000-8000-000000000010' AND listing_code='ATOMIC-AGENT-001';
  response := public.update_listing_idempotent(
    '40000000-0000-4000-8000-000000000010',
    '41000000-0000-4000-8000-000000000009',
    listing_id, 2,
    '{"title":"Manager updated synthetic listing","assigned_user_id":"40000000-0000-4000-8000-000000000004"}'::jsonb
  );
  IF response #>> '{listing,version}' <> '3' THEN
    RAISE EXCEPTION 'ATOMIC RPC FAIL: manager update version mismatch';
  END IF;
END
$manager_permissions$;
RESET ROLE;

-- Agent's old successful update key must not disclose a row after manager reassigns it.
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000003',false);
DO $replay_authorization$
DECLARE listing_id uuid;
BEGIN
  SELECT id INTO listing_id FROM public.listings
  WHERE office_id='40000000-0000-4000-8000-000000000010' AND listing_code='ATOMIC-AGENT-001';
  BEGIN
    PERFORM public.update_listing_idempotent(
      '40000000-0000-4000-8000-000000000010',
      '41000000-0000-4000-8000-000000000004',
      listing_id, 1, '{"price_text":"합성 가격 수정"}'::jsonb
    );
    RAISE EXCEPTION 'ATOMIC RPC FAIL: agent replayed cached result after reassignment';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'ATOMIC-08 PASS: agent cannot replay cached result after assignment is revoked';
  END;
END
$replay_authorization$;
RESET ROLE;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000002',false);
DO $manager_delete$
DECLARE listing_id uuid; deleted_response jsonb; replay jsonb;
BEGIN
  SELECT id INTO listing_id FROM public.listings
  WHERE office_id='40000000-0000-4000-8000-000000000010' AND listing_code='ATOMIC-AGENT-001';
  deleted_response := public.delete_listing_idempotent(
    '40000000-0000-4000-8000-000000000010',
    '41000000-0000-4000-8000-000000000010',
    listing_id, 3
  );
  replay := public.delete_listing_idempotent(
    '40000000-0000-4000-8000-000000000010',
    '41000000-0000-4000-8000-000000000010',
    listing_id, 3
  );
  IF deleted_response IS DISTINCT FROM replay OR deleted_response ->> 'deleted' <> 'true' THEN
    RAISE EXCEPTION 'ATOMIC RPC FAIL: delete retry did not replay the original result';
  END IF;
  RAISE NOTICE 'ATOMIC-09 PASS: manager delete authorized and delete replay is stable';
END
$manager_delete$;
RESET ROLE;

-- A non-member cannot use a SECURITY DEFINER wrapper to cross an office boundary.
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000005',false);
DO $cross_office$
BEGIN
  BEGIN
    PERFORM public.create_listing_idempotent(
      '40000000-0000-4000-8000-000000000010',
      '41000000-0000-4000-8000-000000000011',
      '{"listing_code":"ATOMIC-CROSS","title":"Cross office","property_type":"apartment","deal_type":"sale"}'::jsonb
    );
    RAISE EXCEPTION 'ATOMIC RPC FAIL: non-member created listing in another office';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'ATOMIC-10 PASS: cross-office mutation denied by auth.uid() membership';
  END;
END
$cross_office$;
RESET ROLE;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','',false);
DO $anonymous_identity$
BEGIN
  BEGIN
    PERFORM public.create_listing_idempotent(
      '40000000-0000-4000-8000-000000000010',
      '41000000-0000-4000-8000-000000000012',
      '{"listing_code":"ATOMIC-ANON","title":"No JWT","property_type":"apartment","deal_type":"sale"}'::jsonb
    );
    RAISE EXCEPTION 'ATOMIC RPC FAIL: missing auth.uid() accepted';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'ATOMIC-11 PASS: missing auth.uid() denied';
  END;
END
$anonymous_identity$;
RESET ROLE;

-- Completed ledger rows are private and each successful operation is durable.
DO $ledger_summary$
DECLARE completed_count integer;
BEGIN
  SELECT count(*) INTO completed_count FROM private.listing_request_deduplication
  WHERE office_id='40000000-0000-4000-8000-000000000010' AND state='completed';
  IF completed_count < 4 THEN
    RAISE EXCEPTION 'ATOMIC RPC FAIL: expected durable completed ledger entries, got %', completed_count;
  END IF;
  RAISE NOTICE 'ATOMIC-12 PASS: successful create/update/delete requests persist completed results';
END
$ledger_summary$;

SELECT 'ATOMIC_LISTING_RPC_TESTS_PASS' AS result;
