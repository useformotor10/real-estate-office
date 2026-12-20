import test from 'node:test';
import assert from 'node:assert/strict';
import { createMockListingRepository, listingStorageKey } from '../src/repositories/listingRepository.js';
import { createMockListingRpcAdapter } from '../src/repositories/mockListingRpc.js';

function memoryStorage() {
  const values = new Map();
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); }
  };
}

const newListing = { id: 'RO-SYNTHETIC', title: '해운대 전용 합성 매물', type: '아파트', deal: '매매', price: '5억', address: '합성시 해운대동', owner: '합성 담당자', assignedUserId: 'user-owner' };
const haeundaeOwner = { userId: 'user-owner', officeId: 'office-haeundae', role: 'owner' };
const suyeongOwner = { userId: 'user-second-owner', officeId: 'office-suyeong', role: 'owner' };

test('매물 repository는 사무소별 합성 fixture와 CRUD 저장 범위를 분리한다', async () => {
  const storage = memoryStorage();
  const repository = createMockListingRepository({ rpc: createMockListingRpcAdapter({ storage }), principal: haeundaeOwner });
  const haeundae = await repository.list('office-haeundae');
  const suyeong = await repository.list('office-suyeong', { principal: suyeongOwner });
  assert.equal(haeundae.length, 5);
  assert.equal(suyeong.length, 2);
  assert.ok(haeundae.every((item) => item.id.startsWith('RO-')));
  assert.ok(suyeong.every((item) => item.id.startsWith('SY-')));
  await repository.create('office-haeundae', newListing, { idempotencyKey: 'repo-create' });
  assert.equal((await repository.list('office-haeundae')).length, 6);
  assert.equal((await repository.list('office-suyeong', { principal: suyeongOwner })).length, 2);
  assert.notEqual(listingStorageKey('office-haeundae'), listingStorageKey('office-suyeong'));
});

test('등록되지 않은 사무소 ID로 데이터 조회/생성을 시도하면 거부한다', async () => {
  const repository = createMockListingRepository({ rpc: createMockListingRpcAdapter({ storage: memoryStorage() }) });
  await assert.rejects(repository.list('office-outsider'), { code: 'FORBIDDEN' });
  await assert.rejects(repository.create('office-outsider', newListing, { idempotencyKey: 'outsider-create' }), { code: 'FORBIDDEN' });
});
