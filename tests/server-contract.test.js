import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildAtomicListingRpcCall, decodeAtomicListingRpcResult } from '../src/repositories/atomicListingRpcContract.js';
import { createAtomicListingRpcRepository, toAtomicRequestUuid } from '../src/repositories/atomicListingRpcRepository.js';
import {
  AUTH_RPC_CONTRACT, LISTING_STATUS_TO_SQL, LISTING_STATUS_FROM_SQL,
  DEAL_TYPE_TO_SQL, encodeListingForSql, decodeListingFromSql,
  canPerformListingOperation, SERVER_ADAPTER_READINESS, normalizeAuthRpcResult
} from '../src/repositories/sqlContract.js';

const uuid = '10000000-0000-4000-8000-000000000001';
const actor = '00000000-0000-4000-8000-000000000001';

test('UI 상태/거래유형을 현재 SQL enum/check 값으로 왕복 매핑한다', () => {
  assert.deepEqual(LISTING_STATUS_TO_SQL, { '광고중': 'active', '검토중': 'review', '광고중지': 'paused' });
  assert.equal(LISTING_STATUS_FROM_SQL.active, '광고중');
  assert.equal(DEAL_TYPE_TO_SQL['매매'], 'sale');
  assert.equal(DEAL_TYPE_TO_SQL['전세'], 'lease');
  assert.equal(DEAL_TYPE_TO_SQL['월세'], 'rent');
  assert.equal(LISTING_STATUS_FROM_SQL.draft, undefined);
  assert.equal(LISTING_STATUS_FROM_SQL.closed, undefined);
});

test('SQL row encoder는 UI 표시 ID와 DB UUID 및 사용자 identity를 분리한다', () => {
  const row = encodeListingForSql({
    id: 'RO-SYN-01', title: '합성 매물', type: '아파트', deal: '매매',
    price: '5억', address: '합성시 테스트동', status: '검토중'
  }, { officeId: uuid, assignedUserId: actor, createdBy: actor });
  assert.equal(row.listing_code, 'RO-SYN-01');
  assert.equal(row.office_id, uuid);
  assert.equal(row.assigned_user_id, actor);
  assert.equal(row.created_by, actor);
  assert.equal(row.status, 'review');
  assert.equal(row.deal_type, 'sale');
  assert.equal('id' in row, false);
});

test('SQL row decoder maps UUID, listing_code, status and timestamps to UI contract', () => {
  const listing = decodeListingFromSql({
    id: actor, office_id: uuid, listing_code: 'RO-SYN-02', title: '합성',
    property_type: '오피스텔', deal_type: 'lease', price_text: '2억',
    address_text: '합성시', status: 'paused', assigned_user_id: actor,
    created_by: actor, updated_at: '2026-12-20T00:00:00Z'
  }, { assignedUserName: '합성 직원' });
  assert.equal(listing.id, 'RO-SYN-02');
  assert.equal(listing.serverId, actor);
  assert.equal(listing.status, '광고중지');
  assert.equal(listing.deal, '전세');
  assert.equal(listing.owner, '합성 직원');
  assert.equal(listing.updatedAt, '2026-12-20T00:00:00Z');
});

test('SQL codec는 UI에 없는 DB 상태와 잘못된 identity를 조용히 변환하지 않는다', () => {
  assert.throws(() => encodeListingForSql({ id: 'x', title: 'x', type: '아파트', deal: '매매', status: '종료' }, { officeId: uuid, assignedUserId: actor, createdBy: actor }), { code: 'UNSUPPORTED_LISTING_STATUS' });
  assert.throws(() => encodeListingForSql({ id: 'x', title: 'x', type: '아파트', deal: '매매' }, { officeId: 'office-haeundae', assignedUserId: actor, createdBy: actor }), { code: 'INVALID_SERVER_IDENTITY' });
  assert.throws(() => encodeListingForSql({ id: 'x', title: 'x', type: '아파트', deal: '기타' }, { officeId: uuid, assignedUserId: actor, createdBy: actor }), { code: 'UNSUPPORTED_DEAL_TYPE' });
  assert.throws(() => decodeListingFromSql({ status: 'closed', deal_type: 'sale' }), { code: 'UNSUPPORTED_SERVER_STATUS' });
});

test('mock 권한 matrix는 listings RLS의 owner/manager/agent 규칙을 그대로 표현한다', () => {
  for (const role of ['owner','manager']) {
    for (const operation of ['list','create','update','delete']) {
      assert.equal(canPerformListingOperation({ operation, role, actorUserId: actor, assignedUserId: 'other-user' }), true);
    }
  }
  assert.equal(canPerformListingOperation({ operation: 'list', role: 'agent', actorUserId: actor }), true);
  assert.equal(canPerformListingOperation({ operation: 'create', role: 'agent', actorUserId: actor, assignedUserId: actor }), true);
  assert.equal(canPerformListingOperation({ operation: 'update', role: 'agent', actorUserId: actor, assignedUserId: actor }), true);
  assert.equal(canPerformListingOperation({ operation: 'create', role: 'agent', actorUserId: actor, assignedUserId: 'other-user' }), false);
  assert.equal(canPerformListingOperation({ operation: 'update', role: 'agent', actorUserId: actor, assignedUserId: 'other-user' }), false);
  assert.equal(canPerformListingOperation({ operation: 'delete', role: 'agent', actorUserId: actor, assignedUserId: actor }), false);
  assert.equal(canPerformListingOperation({ operation: 'delete', role: 'outsider', actorUserId: actor }), false);
});

test('Auth RPC descriptor names, argument order and return types match SQL migration', async () => {
  const sql = await readFile(new URL('../supabase/migrations/20261220000200_office_invitations.sql', import.meta.url), 'utf8');
  for (const contract of Object.values(AUTH_RPC_CONTRACT)) {
    const signature = new RegExp('function public\\.' + contract.procedure + '\\s*\\(([^)]*)\\)\\s*returns\\s+(' + contract.returns + ')', 'i');
    const match = sql.match(signature);
    assert.ok(match, 'SQL function signature mismatch: ' + contract.procedure);
    let previousIndex = -1;
    for (const arg of contract.args) {
      const index = match[1].indexOf(arg);
      assert.ok(index > previousIndex, 'SQL argument order mismatch for ' + contract.procedure);
      previousIndex = index;
    }
  }
  assert.match(sql, /revoke all on function public\.invite_office_member\(uuid,text,text\) from public,anon,authenticated/i);
  assert.match(sql, /grant execute on function public\.invite_office_member\(uuid,text,text\) to authenticated/i);
});

test('server readiness는 현재 SQL에서 보장하지 않는 idempotency/unique listing code/assignee binding을 차단 항목으로 표시한다', async () => {
  const schema = await readFile(new URL('../supabase/schema.sql', import.meta.url), 'utf8');
  assert.match(schema, /listing_code text,/i);
  assert.doesNotMatch(schema, /unique\s*\(\s*listing_code\s*\)/i);
  assert.match(schema, /assigned_user_id uuid references auth\.users\(id\)/i);
  assert.doesNotMatch(schema, /idempotency/i);
  assert.match(SERVER_ADAPTER_READINESS.idempotency, /RPC-READY/);
  assert.match(SERVER_ADAPTER_READINESS.listingCodeUniqueness, /SCHEMA-READY/);
  assert.match(SERVER_ADAPTER_READINESS.optimisticConcurrency, /RPC-READY/);
  assert.match(SERVER_ADAPTER_READINESS.assigneeIdentity, /PARTIAL/);
  assert.match(SERVER_ADAPTER_READINESS.trustedIdentity, /BLOCKED/);
  assert.match(SERVER_ADAPTER_READINESS.authProviderCompatibility, /PARTIAL/);
  const provider = await readFile(new URL('../src/providers/contracts.js', import.meta.url), 'utf8');
  assert.match(provider, /createOffice/);
  const auth = await readFile(new URL('../src/auth.js', import.meta.url), 'utf8');
  assert.match(auth, /async createOffice/);
  assert.match(auth, /async inviteMember/);
  assert.match(auth, /invitationId: invitation\.id/);
  assert.match(auth, /async acceptInvitation/);
  assert.match(auth, /return this\.getContext\(\)/);
  assert.match(auth, /async revokeInvitation/);
  const migration = await readFile(new URL('../supabase/migrations/20261220000300_server_adapter_prerequisites.sql', import.meta.url), 'utf8');
  assert.match(migration, /alter column listing_code set not null/i);
  assert.match(migration, /unique index listings_office_listing_code_uidx/i);
  assert.match(migration, /version bigint not null default 1/i);
  assert.match(migration, /listing_request_deduplication/i);
  assert.match(migration, /office_member_profiles/i);
});


test('Auth RPC scalar UUID/boolean results normalize to stable provider result objects', () => {
  const invitationId = '10000000-0000-4000-8000-000000000099';
  assert.deepEqual(normalizeAuthRpcResult('createOffice', uuid), { officeId: uuid });
  assert.deepEqual(normalizeAuthRpcResult('inviteMember', invitationId), { invitationId });
  assert.deepEqual(normalizeAuthRpcResult('acceptInvitation', uuid), { officeId: uuid });
  assert.deepEqual(normalizeAuthRpcResult('revokeInvitation', true), { revoked: true });
  assert.deepEqual(normalizeAuthRpcResult('revokeInvitation', false), { revoked: false });
  assert.throws(() => normalizeAuthRpcResult('createOffice', 'office-haeundae'), { code: 'INVALID_SERVER_IDENTITY' });
  assert.throws(() => normalizeAuthRpcResult('revokeInvitation', 'true'), { code: 'INVALID_AUTH_RPC_RESULT' });
  assert.throws(() => normalizeAuthRpcResult('unknown', true), { code: 'UNKNOWN_AUTH_RPC' });
});


test('atomic listing SQL RPCs bind auth.uid, ledger and mutation in one transaction', async () => {
  const migration = await readFile(new URL('../supabase/migrations/20261220000400_atomic_listing_idempotency_rpc.sql', import.meta.url), 'utf8');
  for (const [name, signature] of [
    ['create_listing_idempotent', 'uuid,uuid,jsonb'],
    ['update_listing_idempotent', 'uuid,uuid,uuid,bigint,jsonb'],
    ['delete_listing_idempotent', 'uuid,uuid,uuid,bigint']
  ]) {
    assert.ok(migration.includes(`function public.${name}(`), 'missing public mutation RPC: ' + name);
    assert.ok(migration.includes(`revoke all on function public.${name}(${signature}) from public, anon, authenticated`), 'missing public revoke: ' + name);
    assert.ok(migration.includes(`grant execute on function public.${name}(${signature}) to authenticated`), 'missing authenticated grant: ' + name);
  }
  for (const marker of [
    'caller_id uuid := (select auth.uid());',
    'on conflict on constraint listing_request_idempotency_scope_uidx do nothing',
    'for update',
    "state = 'completed'",
    'listing_request_sha256',
    'set row_security = off',
    'listing_row.version <> expected_version',
    'AGENT_MUST_CREATE_OWN_ASSIGNED_LISTING',
    'LISTING_DELETE_FORBIDDEN',
    'revoke insert, update, delete on table public.listings from public, anon, authenticated'
  ]) {
    assert.ok(migration.includes(marker), 'missing atomic SQL security/integrity marker: ' + marker);
  }
  assert.ok(!migration.includes('grant execute on function private.mutate_listing_atomically'));
  const sqlTests = await readFile(new URL('../supabase/tests/atomic_listing_rpc_ci_test.sql', import.meta.url), 'utf8');
  for (const marker of ['ATOMIC-01 PASS','ATOMIC-02 PASS','ATOMIC-03 PASS','ATOMIC-04 PASS','ATOMIC-09 PASS','ATOMIC-10 PASS']) {
    assert.ok(sqlTests.includes(marker), 'missing SQL integration assertion: ' + marker);
  }
  const concurrent = await readFile(new URL('../supabase/tests/server_adapter_idempotency_concurrency_ci.sh', import.meta.url), 'utf8');
  assert.match(concurrent, /IDEMPOTENCY_CONCURRENCY_PASS/);
  assert.match(concurrent, /wait_event = 'PgSleep'/);
});


test('atomic RPC request serializer matches SQL signatures and never accepts client actor identity', async () => {
  const officeId = '10000000-0000-4000-8000-000000000010';
  const requestKey = '10000000-0000-4000-8000-000000000011';
  const listingId = '10000000-0000-4000-8000-000000000012';
  const created = buildAtomicListingRpcCall('create', {
    officeId, requestKey, assignedUserId: actor,
    listing: { id: 'RO-001', title: '합성 매물', type: '아파트', deal: '매매', status: '검토중' }
  });
  assert.equal(created.procedure, 'create_listing_idempotent');
  assert.deepEqual(created.args, {
    p_office_id: officeId, p_request_key: requestKey,
    p_listing: {
      listing_code: 'RO-001', title: '합성 매물', property_type: '아파트',
      deal_type: 'sale', price_text: null, address_text: null, status: 'review',
      assigned_user_id: actor
    }
  });
  assert.equal('created_by' in created.args.p_listing, false);

  const updated = buildAtomicListingRpcCall('update', {
    officeId, requestKey, listingId, expectedVersion: 3,
    patch: { status: '광고중', deal: '전세', title: '수정 매물' }
  });
  assert.equal(updated.procedure, 'update_listing_idempotent');
  assert.deepEqual(updated.args, {
    p_office_id: officeId, p_request_key: requestKey, p_listing_id: listingId,
    p_expected_version: 3,
    p_patch: { status: 'active', deal_type: 'lease', title: '수정 매물' }
  });

  const deleted = buildAtomicListingRpcCall('delete', { officeId, requestKey, listingId, expectedVersion: 4 });
  assert.equal(deleted.procedure, 'delete_listing_idempotent');
  assert.deepEqual(deleted.args, {
    p_office_id: officeId, p_request_key: requestKey, p_listing_id: listingId, p_expected_version: 4
  });

  const migration = await readFile(new URL('../supabase/migrations/20261220000400_atomic_listing_idempotency_rpc.sql', import.meta.url), 'utf8');
  assert.match(migration, /create_listing_idempotent\(\s*p_office_id uuid,\s*p_request_key uuid,\s*p_listing jsonb/s);
  assert.match(migration, /update_listing_idempotent\(\s*p_office_id uuid,\s*p_request_key uuid,\s*p_listing_id uuid,\s*p_expected_version bigint,\s*p_patch jsonb/s);
  assert.match(migration, /delete_listing_idempotent\(\s*p_office_id uuid,\s*p_request_key uuid,\s*p_listing_id uuid,\s*p_expected_version bigint/s);
});

test('atomic RPC serializer rejects invalid keys, stale versions and unsupported fields', () => {
  const base = { officeId: uuid, requestKey: actor, listingId: uuid, expectedVersion: 1 };
  assert.throws(() => buildAtomicListingRpcCall('delete', { ...base, requestKey: 'not-a-uuid' }), { code: 'INVALID_RPC_ARGUMENT' });
  assert.throws(() => buildAtomicListingRpcCall('delete', { ...base, expectedVersion: 0 }), { code: 'INVALID_RPC_ARGUMENT' });
  assert.throws(() => buildAtomicListingRpcCall('update', { ...base, patch: { role: 'owner' } }), { code: 'UNSUPPORTED_PATCH_FIELD' });
  assert.throws(() => buildAtomicListingRpcCall('update', { ...base, patch: { status: '종료' } }), { code: 'UNSUPPORTED_LISTING_STATUS' });
  assert.throws(() => buildAtomicListingRpcCall('remove', base), { code: 'UNSUPPORTED_LISTING_OPERATION' });
});

test('atomic RPC result decoder enforces operation and deletion shape', () => {
  const row = { id: uuid, listing_code: 'RO-001', version: 2 };
  assert.deepEqual(decodeAtomicListingRpcResult({ operation: 'create', listing: row }, 'create'), row);
  assert.deepEqual(decodeAtomicListingRpcResult({ operation: 'delete', deleted: true, listing: row }, 'delete'), { deleted: true, listing: row });
  assert.throws(() => decodeAtomicListingRpcResult({ operation: 'update', listing: row }, 'create'), { code: 'RPC_OPERATION_MISMATCH' });
  assert.throws(() => decodeAtomicListingRpcResult({ operation: 'delete', deleted: false, listing: row }, 'delete'), { code: 'INVALID_RPC_RESULT' });
});


test('atomic repository adapter maps SQL rows, public listing codes, assignee UUIDs and versions', async () => {
  const officeId = '10000000-0000-4000-8000-000000000010';
  const dbId = '10000000-0000-4000-8000-000000000020';
  const actorId = '10000000-0000-4000-8000-000000000030';
  const rows = [];
  const calls = [];
  const client = {
    async rpc(procedure, args) {
      calls.push({ procedure, args });
      if (procedure === 'create_listing_idempotent') {
        const listing = {
          id: dbId, office_id: officeId, listing_code: args.p_listing.listing_code,
          title: args.p_listing.title, property_type: args.p_listing.property_type,
          deal_type: args.p_listing.deal_type, price_text: args.p_listing.price_text,
          address_text: args.p_listing.address_text, status: args.p_listing.status,
          assigned_user_id: args.p_listing.assigned_user_id, created_by: actorId,
          updated_at: '2026-12-21T00:00:00Z', version: 1
        };
        rows.unshift(listing);
        return { data: { operation: 'create', listing }, error: null };
      }
      if (procedure === 'update_listing_idempotent') {
        const current = rows.find((row) => row.id === args.p_listing_id);
        Object.assign(current, args.p_patch, { version: current.version + 1 });
        return { data: { operation: 'update', listing: current }, error: null };
      }
      if (procedure === 'delete_listing_idempotent') {
        const current = rows.find((row) => row.id === args.p_listing_id);
        rows.splice(rows.indexOf(current), 1);
        return { data: { operation: 'delete', deleted: true, listing: current }, error: null };
      }
      throw new Error('unexpected procedure');
    }
  };
  const repository = createAtomicListingRpcRepository({
    client,
    listRows: async (scope) => rows.filter((row) => row.office_id === scope).map((row) => structuredClone(row)),
    resolveAssigneeName: () => '합성 담당자',
    resolveAssigneeId: (name) => name === '새 담당자' ? actorId : null
  });

  const created = await repository.create(officeId, {
    id: 'RO-SYN-10', title: '합성 아파트', type: '아파트', deal: '매매',
    price: '5억', address: '합성시', status: '검토중', assignedUserId: actorId
  }, { idempotencyKey: 'ui-create-operation-10' });
  assert.equal(created[0].id, 'RO-SYN-10');
  assert.equal(created[0].serverId, dbId);
  assert.equal(created[0].version, 1);
  assert.equal(calls[0].procedure, 'create_listing_idempotent');
  assert.match(calls[0].args.p_request_key, UUID_PATTERN);
  assert.equal('actor_user_id' in calls[0].args, false);
  assert.equal('created_by' in calls[0].args.p_listing, false);

  const updated = await repository.update(officeId, 'RO-SYN-10', { price: '5억 2천', owner: '새 담당자' }, {
    expectedVersion: 1, idempotencyKey: 'ui-update-operation-10'
  });
  assert.equal(updated[0].price, '5억 2천');
  assert.equal(updated[0].version, 2);
  assert.equal(calls[1].args.p_listing_id, dbId);
  assert.equal(calls[1].args.p_expected_version, 1);
  assert.equal(calls[1].args.p_patch.assigned_user_id, actorId);
  assert.equal('owner' in calls[1].args.p_patch, false);
  await assert.rejects(repository.update(officeId, 'RO-SYN-10', { owner: '알 수 없는 직원' }, {
    expectedVersion: 2, idempotencyKey: 'ui-unknown-assignee'
  }), { code: 'ASSIGNEE_NOT_FOUND' });
  assert.equal(calls.length, 2, 'unknown assignee must be rejected before any mutation RPC');

  const removed = await repository.remove(officeId, 'RO-SYN-10', {
    expectedVersion: 2, idempotencyKey: 'ui-delete-operation-10'
  });
  assert.deepEqual(removed, []);
  assert.equal(calls[2].args.p_listing_id, dbId);
  assert.equal(calls[2].args.p_expected_version, 2);
});

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

test('atomic request key conversion is stable, office-scoped and valid UUIDv8', async () => {
  const officeA = '10000000-0000-4000-8000-000000000010';
  const officeB = '10000000-0000-4000-8000-000000000011';
  const first = await toAtomicRequestUuid(officeA, 'ui-retry-key');
  const retry = await toAtomicRequestUuid(officeA, 'ui-retry-key');
  const otherOffice = await toAtomicRequestUuid(officeB, 'ui-retry-key');
  assert.equal(first, retry);
  assert.notEqual(first, otherOffice);
  assert.match(first, UUID_PATTERN);
  const existing = '10000000-0000-4000-8000-000000000099';
  assert.equal(await toAtomicRequestUuid(officeA, existing), existing);
});

test('atomic repository preserves retry key after ambiguous commit and rejects cross-office read results', async () => {
  const officeId = '10000000-0000-4000-8000-000000000010';
  const dbId = '10000000-0000-4000-8000-000000000020';
  const actorId = '10000000-0000-4000-8000-000000000030';
  const rows = [];
  const requestKeys = [];
  let firstAttempt = true;
  const committed = {
    id: dbId, office_id: officeId, listing_code: 'RO-RETRY-01', title: '재시도 매물',
    property_type: '아파트', deal_type: 'sale', price_text: '3억', address_text: '합성시',
    status: 'review', assigned_user_id: actorId, created_by: actorId, version: 1
  };
  const repository = createAtomicListingRpcRepository({
    client: {
      async rpc(_procedure, args) {
        requestKeys.push(args.p_request_key);
        if (firstAttempt) {
          firstAttempt = false;
          rows.push(structuredClone(committed)); // database commit happened, response was lost
          return { data: null, error: Object.assign(new Error('synthetic response loss'), { code: 'NETWORK_ERROR' }) };
        }
        return { data: { operation: 'create', listing: committed }, error: null }; // server idempotency replay
      }
    },
    listRows: async (scope) => rows.filter((row) => row.office_id === scope),
  });
  const input = { id: 'RO-RETRY-01', title: '재시도 매물', type: '아파트', deal: '매매', status: '검토중', assignedUserId: actorId };
  await assert.rejects(repository.create(officeId, input, { idempotencyKey: 'same-after-timeout' }), { code: 'NETWORK_ERROR' });
  const retried = await repository.create(officeId, input, { idempotencyKey: 'same-after-timeout' });
  assert.equal(retried.length, 1);
  assert.equal(requestKeys[0], requestKeys[1]);
  const unsafe = createAtomicListingRpcRepository({
    client: { rpc: async () => ({ data: null, error: null }) },
    listRows: async () => [{ ...committed, office_id: '10000000-0000-4000-8000-000000000099' }]
  });
  await assert.rejects(unsafe.list(officeId), { code: 'CROSS_OFFICE_RESULT' });
});
