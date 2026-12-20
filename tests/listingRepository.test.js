import test from 'node:test';
import assert from 'node:assert/strict';
import { createMockListingRepository, listingStorageKey } from '../src/repositories/listingRepository.js';

function memoryStorage() {
  const values = new Map();
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); }
  };
}

test('매물 repository는 사무소별로 다른 합성 fixture를 반환하고 저장 범위를 분리한다', async () => {
  const storage = memoryStorage();
  const repository = createMockListingRepository(storage);
  const haeundae = await repository.list('office-haeundae');
  const suyeong = await repository.list('office-suyeong');
  assert.equal(haeundae.length, 5);
  assert.equal(suyeong.length, 2);
  assert.ok(haeundae.every((item) => item.id.startsWith('RO-')));
  assert.ok(suyeong.every((item) => item.id.startsWith('SY-')));
  await repository.save('office-haeundae', [...haeundae, { id: 'RO-SYNTHETIC', title: '해운대 전용 합성 매물' }]);
  assert.equal((await repository.list('office-haeundae')).length, 6);
  assert.equal((await repository.list('office-suyeong')).length, 2);
  assert.notEqual(listingStorageKey('office-haeundae'), listingStorageKey('office-suyeong'));
});

test('등록되지 않은 사무소 ID로 데이터 조회/저장을 시도하면 거부한다', async () => {
  const repository = createMockListingRepository(memoryStorage());
  await assert.rejects(repository.list('office-outsider'), /접근할 수 없는 사무소/);
  await assert.rejects(repository.save('office-outsider', []), /접근할 수 없는 사무소/);
});
