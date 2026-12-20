import test from 'node:test';
import assert from 'node:assert/strict';
import { createMockListingRpcAdapter } from '../src/repositories/mockListingRpc.js';
import { createMockListingRepository } from '../src/repositories/listingRepository.js';

function memoryStorage() {
  const values = new Map();
  return {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); }
  };
}
const OWNER = { userId: 'user-owner', officeId: 'office-haeundae', role: 'owner' };
const MANAGER = { userId: 'user-manager', officeId: 'office-haeundae', role: 'manager' };
const AGENT = { userId: 'user-agent', officeId: 'office-haeundae', role: 'agent' };
const listing = (overrides = {}) => ({
  id: 'SYN-RPC-001', title: 'RPC 합성 신규 매물', type: '아파트', deal: '매매',
  price: '5억', address: '합성시 테스트동', owner: '합성 담당자', assignedUserId: 'user-owner', ...overrides
});
const makeRepo = (rpc, principal = OWNER) => createMockListingRepository({ rpc, principal });

test('mock RPC 매물 CRUD: 생성·수정·삭제와 version 증가', async () => {
  const rpc = createMockListingRpcAdapter({ storage: memoryStorage() });
  const repo = makeRepo(rpc);
  const initial = await repo.list('office-haeundae');
  const created = await repo.create('office-haeundae', listing(), { idempotencyKey: 'create-1' });
  assert.equal(created.length, initial.length + 1);
  const item = created.find((row) => row.id === 'SYN-RPC-001');
  assert.equal(item.version, 1);
  const updated = await repo.update('office-haeundae', item.id, { title: '수정된 RPC 합성 매물' }, { expectedVersion: item.version, idempotencyKey: 'update-1' });
  const changed = updated.find((row) => row.id === item.id);
  assert.equal(changed.title, '수정된 RPC 합성 매물');
  assert.equal(changed.version, 2);
  const statusChanged = await repo.update('office-haeundae', item.id, { status: '광고중지' }, { expectedVersion: changed.version, idempotencyKey: 'status-1' });
  const paused = statusChanged.find((row) => row.id === item.id);
  assert.equal(paused.status, '광고중지');
  assert.equal(paused.version, 3);
  const removed = await repo.remove('office-haeundae', item.id, { expectedVersion: paused.version, idempotencyKey: 'delete-1' });
  assert.equal(removed.some((row) => row.id === item.id), false);
});

test('같은 생성 idempotency key 재전송은 매물을 중복 생성하지 않는다', async () => {
  const repo = makeRepo(createMockListingRpcAdapter({ storage: memoryStorage() }));
  const first = await repo.create('office-haeundae', listing(), { idempotencyKey: 'same-create' });
  const second = await repo.create('office-haeundae', listing(), { idempotencyKey: 'same-create' });
  assert.equal(first.filter((row) => row.id === 'SYN-RPC-001').length, 1);
  assert.equal(second.filter((row) => row.id === 'SYN-RPC-001').length, 1);
});

test('다른 idempotency key로 동일 ID를 생성하면 중복 ID를 거부한다', async () => {
  const repo = makeRepo(createMockListingRpcAdapter({ storage: memoryStorage() }));
  await repo.create('office-haeundae', listing(), { idempotencyKey: 'create-a' });
  await assert.rejects(repo.create('office-haeundae', listing(), { idempotencyKey: 'create-b' }), { code: 'DUPLICATE_ID' });
});

test('두 클라이언트의 동시 수정은 낡은 version을 충돌로 거부한다', async () => {
  const rpc = createMockListingRpcAdapter({ storage: memoryStorage() });
  const firstClient = makeRepo(rpc);
  const secondClient = makeRepo(rpc);
  const [a, b] = await Promise.all([firstClient.list('office-haeundae'), secondClient.list('office-haeundae')]);
  const version = a[0].version;
  await firstClient.update('office-haeundae', a[0].id, { price: '6억' }, { expectedVersion: version, idempotencyKey: 'client-a' });
  await assert.rejects(secondClient.update('office-haeundae', b[0].id, { price: '7억' }, { expectedVersion: version, idempotencyKey: 'client-b' }), { code: 'CONFLICT', currentVersion: version + 1 });
});

test('저장 실패 후 같은 요청 키로 재시도하면 한 번만 반영한다', async () => {
  const rpc = createMockListingRpcAdapter({ storage: memoryStorage() });
  const repo = makeRepo(rpc);
  rpc.failNext({ code: 'TEMPORARY_FAILURE' });
  await assert.rejects(repo.create('office-haeundae', listing(), { idempotencyKey: 'retry-create' }), { code: 'TEMPORARY_FAILURE' });
  const result = await repo.create('office-haeundae', listing(), { idempotencyKey: 'retry-create' });
  assert.equal(result.filter((row) => row.id === 'SYN-RPC-001').length, 1);
});

test('브라우저 저장소 quota 실패를 저장 오류로 전달하고 기존 데이터는 보존한다', async () => {
  const storage = memoryStorage();
  const rpc = createMockListingRpcAdapter({ storage });
  const repo = makeRepo(rpc);
  const before = await repo.list('office-haeundae');
  storage.setItem = () => { throw new Error('quota'); };
  await assert.rejects(repo.create('office-haeundae', listing(), { idempotencyKey: 'quota-create' }), { code: 'STORAGE_FAILURE' });
  assert.deepEqual(await repo.list('office-haeundae'), before);
});

test('응답 지연이 있어도 요청은 비동기로 완료되고 사무소별 결과를 섞지 않는다', async () => {
  const rpc = createMockListingRpcAdapter({ storage: memoryStorage(), delayMs: 15 });
  const repo = makeRepo(rpc);
  const [haeundae, suyeong] = await Promise.all([repo.list('office-haeundae'), repo.list('office-suyeong',{principal:{userId:'user-second-owner',officeId:'office-suyeong',role:'owner'}})]);
  assert.ok(haeundae.some((row) => row.id === 'RO-26001'));
  assert.ok(suyeong.some((row) => row.id === 'SY-26001'));
  assert.equal(haeundae.some((row) => row.id.startsWith('SY-')), false);
  assert.equal(suyeong.some((row) => row.id.startsWith('RO-')), false);
});

test('사무소 전환 중 이전 사무소의 늦은 응답은 새 사무소 결과를 덮지 않는다', async () => {
  const rpc = createMockListingRpcAdapter({ storage: memoryStorage() });
  const repo = makeRepo(rpc);
  let activeOffice = 'office-haeundae';
  let displayed = [];
  rpc.setDelayMs(30);
  const pendingOld = repo.list('office-haeundae').then((items) => { if (activeOffice === 'office-haeundae') displayed = items; });
  activeOffice = 'office-suyeong';
  const newItems = await repo.list('office-suyeong',{principal:{userId:'user-multi-office',officeId:'office-suyeong',role:'manager'}});
  displayed = newItems;
  await pendingOld;
  assert.ok(displayed.some((row) => row.id === 'SY-26001'));
  assert.equal(displayed.some((row) => row.id === 'RO-26001'), false);
});

test('사무소 간 접근은 거부하고 데이터 저장 공간도 분리한다', async () => {
  const storage = memoryStorage();
  const repo = makeRepo(createMockListingRpcAdapter({ storage }));
  await repo.create('office-haeundae', listing(), { idempotencyKey: 'office-create' });
  assert.equal((await repo.list('office-suyeong',{principal:{userId:'user-second-owner',officeId:'office-suyeong',role:'owner'}})).some((row) => row.id === 'SYN-RPC-001'), false);
  await assert.rejects(repo.list('office-unauthorized',{principal:OWNER}), { code: 'FORBIDDEN' });
});

test('수정 중복 요청은 idempotency key로 같은 결과를 반환한다', async () => {
  const repo = makeRepo(createMockListingRpcAdapter({ storage: memoryStorage() }));
  const [item] = await repo.list('office-haeundae');
  const args = { expectedVersion: item.version, idempotencyKey: 'same-update' };
  const first = await repo.update('office-haeundae', item.id, { price: '9억' }, args);
  const second = await repo.update('office-haeundae', item.id, { price: '9억' }, args);
  assert.equal(first.find((row) => row.id === item.id).version, 2);
  assert.equal(second.find((row) => row.id === item.id).version, 2);
});

test('응답 지연 중에도 CRUD mutation의 officeId 인자는 호출별로 고정된다', async () => {
  const rpc = createMockListingRpcAdapter({ storage: memoryStorage(), delayMs: 10 });
  const repo = makeRepo(rpc);
  await Promise.all([
    repo.create('office-haeundae', listing({ id: 'HAE-SYN-01' }), { idempotencyKey: 'hae-create',principal:OWNER }),
    repo.create('office-suyeong', listing({ id: 'SUY-SYN-01',assignedUserId:'user-multi-office' }), { idempotencyKey: 'suy-create',principal:{userId:'user-multi-office',officeId:'office-suyeong',role:'manager'} })
  ]);
  assert.equal((await repo.list('office-haeundae',{principal:OWNER})).some((row) => row.id === 'SUY-SYN-01'), false);
  assert.equal((await repo.list('office-suyeong',{principal:{userId:'user-multi-office',officeId:'office-suyeong',role:'manager'}})).some((row) => row.id === 'HAE-SYN-01'), false);
});

test('RLS 권한 계약: agent는 본인 배정 매물만 등록·수정하고 삭제할 수 없다', async () => {
  const repo = makeRepo(createMockListingRpcAdapter({ storage: memoryStorage() }), AGENT);
  const rows = await repo.list('office-haeundae');
  const own = rows.find((row) => row.assignedUserId === AGENT.userId);
  const other = rows.find((row) => row.assignedUserId !== AGENT.userId);
  await assert.rejects(repo.update('office-haeundae', other.id, { price: '변경 금지' }, { expectedVersion: other.version, idempotencyKey: 'agent-other', principal: AGENT }), { code: 'FORBIDDEN' });
  await assert.rejects(repo.remove('office-haeundae', own.id, { expectedVersion: own.version, idempotencyKey: 'agent-delete', principal: AGENT }), { code: 'FORBIDDEN' });
  const changed = await repo.update('office-haeundae', own.id, { price: '본인 매물 변경' }, { expectedVersion: own.version, idempotencyKey: 'agent-own', principal: AGENT });
  assert.equal(changed.find((row) => row.id === own.id).price, '본인 매물 변경');
  await assert.rejects(repo.create('office-haeundae', listing({ id: 'AGENT-OTHER', assignedUserId: 'user-manager' }), { idempotencyKey: 'agent-wrong-assignee', principal: AGENT }), { code: 'FORBIDDEN' });
  await repo.create('office-haeundae', listing({ id: 'AGENT-OWN', assignedUserId: AGENT.userId }), { idempotencyKey: 'agent-own-create', principal: AGENT });
});

test('RLS 권한 계약: manager는 사무소 매물 수정·삭제 가능', async () => {
  const repo = makeRepo(createMockListingRpcAdapter({ storage: memoryStorage() }), MANAGER);
  const [row] = await repo.list('office-haeundae');
  await repo.update('office-haeundae', row.id, { price: 'manager update' }, { expectedVersion: row.version, idempotencyKey: 'manager-update', principal: MANAGER });
  const latest = (await repo.list('office-haeundae'))[0];
  const removed = await repo.remove('office-haeundae', latest.id, { expectedVersion: latest.version, idempotencyKey: 'manager-delete', principal: MANAGER });
  assert.equal(removed.some((item) => item.id === latest.id), false);
});

test('인증 주체 또는 사무소 scope가 없거나 불일치하면 모든 RPC가 거부된다', async () => {
  const repo = createMockListingRepository({ rpc: createMockListingRpcAdapter({ storage: memoryStorage() }) });
  await assert.rejects(repo.list('office-haeundae'), { code: 'FORBIDDEN' });
  await assert.rejects(repo.list('office-haeundae', { principal: { userId: 'user-owner', officeId: 'office-suyeong', role: 'owner' } }), { code: 'FORBIDDEN' });
  await assert.rejects(repo.list('office-haeundae', { principal: { userId: 'user-agent', officeId: 'office-haeundae', role: 'owner' } }), { code: 'FORBIDDEN' });
});

test('동일 idempotency key를 다른 payload에 재사용하면 거부한다', async () => {
  const repo = makeRepo(createMockListingRpcAdapter({ storage: memoryStorage() }));
  await repo.create('office-haeundae', listing(), { idempotencyKey: 'payload-bound-key' });
  await assert.rejects(repo.create('office-haeundae', listing({ title: '다른 내용' }), { idempotencyKey: 'payload-bound-key' }), { code: 'IDEMPOTENCY_KEY_REUSED' });
});

test('commit 후 응답 유실 상황에서 같은 키 재시도는 중복 변경하지 않는다', async () => {
  const repo = makeRepo(createMockListingRpcAdapter({ storage: memoryStorage() }));
  repo.rpc.failAfterCommit();
  await assert.rejects(repo.create('office-haeundae', listing(), { idempotencyKey: 'ambiguous-commit' }), { code: 'RESPONSE_LOST' });
  const retried = await repo.create('office-haeundae', listing(), { idempotencyKey: 'ambiguous-commit' });
  assert.equal(retried.filter((row) => row.id === 'SYN-RPC-001').length, 1);
});

test('idempotency cache는 mock adapter 인스턴스 범위이며 서버의 durable 보장으로 간주하지 않는다', async () => {
  const storage = memoryStorage();
  const firstAdapterRepo = makeRepo(createMockListingRpcAdapter({ storage }));
  await firstAdapterRepo.create('office-haeundae', listing(), { idempotencyKey: 'adapter-local-only' });
  const restartedAdapterRepo = makeRepo(createMockListingRpcAdapter({ storage }));
  await assert.rejects(restartedAdapterRepo.create('office-haeundae', listing(), { idempotencyKey: 'adapter-local-only' }), { code: 'DUPLICATE_ID' });
});
