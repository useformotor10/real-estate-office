import test from 'node:test';
import assert from 'node:assert/strict';
import { createListing, updateListing, changeListingStatus, deleteListing, filterListings } from '../src/listings.js';

const base = Object.freeze({ id: 'SYN-001', title: '합성 아파트 84㎡', type: '아파트', deal: '매매', price: '5억', status: '검토중', owner: '테스트 담당자', address: '합성시 테스트구' });
const second = Object.freeze({ id: 'SYN-002', title: '합성 상가 1층', type: '상가', deal: '월세', price: '보증금 1000 / 월 80', status: '광고중', owner: '다른 담당자', address: '합성시 상가동' });
const fixtures = () => [{ ...base }, { ...second }];
const form = (overrides = {}) => ({ title: '  신규 합성 매물  ', type: '아파트', deal: '전세', price: '3억', address: '합성시 신규동', owner: '테스트 담당자', ...overrides });

test('등록: 공백을 정리하고 검토중 상태로 새 매물을 추가한다', () => {
  const result = createListing(fixtures(), form(), 'SYN-003');
  assert.equal(result.length, 3); assert.equal(result[0].id, 'SYN-003'); assert.equal(result[0].title, '신규 합성 매물');
  assert.equal(result[0].status, '검토중'); assert.equal(result[1].id, 'SYN-001');
});
test('등록: 주소 생략 시 주소 미입력으로 정규화하고 좌표는 비워 둔다', () => {
  const [created] = createListing([], form({ address: '' }), 'SYN-004'); assert.equal(created.address, '주소 미입력'); assert.equal(created.latitude, null); assert.equal(created.longitude, null);
});
test('등록: 주소 없이 유효한 위도·경도를 숫자로 저장한다', () => {
  const [created] = createListing([], form({ address: '', latitude: '37.5665', longitude: '126.9780' }), 'SYN-004-COORD');
  assert.equal(created.address, '주소 미입력'); assert.equal(created.latitude, 37.5665); assert.equal(created.longitude, 126.978);
});
test('등록/수정: 위도·경도는 각각의 지리적 범위 안에서만 허용한다', () => {
  for (const latitude of ['-90.0001', '90.0001', 'north']) assert.throws(() => createListing([], form({ latitude, longitude: '0' }), 'SYN-LAT'), { code: 'INVALID_LATITUDE' });
  for (const longitude of ['-180.0001', '180.0001', 'east']) assert.throws(() => createListing([], form({ latitude: '0', longitude }), 'SYN-LON'), { code: 'INVALID_LONGITUDE' });
  assert.throws(() => updateListing(fixtures(), 'SYN-001', { latitude: '91', longitude: '0' }), { code: 'INVALID_LATITUDE' });
});
test('등록/수정: 위도·경도는 둘 다 입력하거나 둘 다 비워야 한다', () => {
  assert.throws(() => createListing([], form({ latitude: '37.5', longitude: '' }), 'SYN-PAIR'), { code: 'COORDINATE_PAIR_REQUIRED' });
  assert.throws(() => updateListing(fixtures(), 'SYN-001', { latitude: '', longitude: '127' }), { code: 'COORDINATE_PAIR_REQUIRED' });
});
test('등록: 빈 매물명과 공백 매물명을 거부한다', () => {
  for (const title of ['', '   ']) assert.throws(() => createListing([], form({ title }), 'SYN-005'), { code: 'TITLE_REQUIRED' });
});
test('등록: 허용하지 않는 매물 유형과 거래 유형을 거부한다', () => {
  assert.throws(() => createListing([], form({ type: '빌딩' }), 'SYN-006'), { code: 'INVALID_TYPE' });
  assert.throws(() => createListing([], form({ deal: '교환' }), 'SYN-007'), { code: 'INVALID_DEAL' });
});
test('등록: ID 중복을 거부한다', () => assert.throws(() => createListing(fixtures(), form(), 'SYN-001'), { code: 'DUPLICATE_ID' }));
test('등록: 매물명 길이 제한을 검증한다', () => assert.throws(() => createListing([], form({ title: '가'.repeat(121) }), 'SYN-008'), { code: 'TITLE_TOO_LONG' }));
test('수정: 허용된 필드를 변경하고 ID와 상태는 유지한다', () => {
  const result = updateListing(fixtures(), 'SYN-001', { title: '수정된 합성 매물', price: '6억' });
  assert.equal(result[0].title, '수정된 합성 매물'); assert.equal(result[0].price, '6억'); assert.equal(result[0].id, 'SYN-001'); assert.equal(result[0].status, '검토중');
});
test('수정: 원본 배열과 객체를 변경하지 않는다', () => {
  const source = fixtures(); const snapshot = structuredClone(source); updateListing(source, 'SYN-001', { title: '불변성 확인' }); assert.deepEqual(source, snapshot);
});
test('수정: 필수 매물명을 비우면 거부한다', () => assert.throws(() => updateListing(fixtures(), 'SYN-001', { title: ' ' }), { code: 'TITLE_REQUIRED' }));
test('수정: 존재하지 않는 매물은 거부한다', () => assert.throws(() => updateListing(fixtures(), 'MISSING', { title: '수정' }), { code: 'LISTING_NOT_FOUND' }));
test('상태 변경: 허용된 상태로 변경한다', () => {
  const result = changeListingStatus(fixtures(), 'SYN-001', '광고중'); assert.equal(result[0].status, '광고중'); assert.equal(result[1].status, '광고중');
});
test('상태 변경: 알 수 없는 상태를 거부한다', () => assert.throws(() => changeListingStatus(fixtures(), 'SYN-001', '게시완료'), { code: 'INVALID_STATUS' }));
test('상태 변경: 존재하지 않는 매물을 거부한다', () => assert.throws(() => changeListingStatus(fixtures(), 'MISSING', '광고중'), { code: 'LISTING_NOT_FOUND' }));
test('삭제: 선택한 매물만 제거한다', () => assert.deepEqual(deleteListing(fixtures(), 'SYN-001').map((x) => x.id), ['SYN-002']));
test('삭제: 존재하지 않는 매물은 거부한다', () => assert.throws(() => deleteListing(fixtures(), 'MISSING'), { code: 'LISTING_NOT_FOUND' }));
test('검색: 매물명에서 대소문자 구분 없이 찾는다', () => assert.deepEqual(filterListings(fixtures(), { query: '합성 아파트' }).map((x) => x.id), ['SYN-001']));
test('검색: ID, 주소, 담당자에서도 찾는다', () => {
  assert.equal(filterListings(fixtures(), { query: 'syn-002' }).length, 1); assert.equal(filterListings(fixtures(), { query: '상가동' })[0].id, 'SYN-002'); assert.equal(filterListings(fixtures(), { query: '다른 담당자' })[0].id, 'SYN-002');
});
test('필터: 상태별로 매물을 분리한다', () => {
  assert.deepEqual(filterListings(fixtures(), { status: '광고중' }).map((x) => x.id), ['SYN-002']); assert.deepEqual(filterListings(fixtures(), { status: '검토중' }).map((x) => x.id), ['SYN-001']);
});
test('검색+필터: 두 조건을 동시에 적용한다', () => assert.deepEqual(filterListings(fixtures(), { query: '합성', status: '광고중' }).map((x) => x.id), ['SYN-002']));
test('검색: 앞뒤 공백을 무시하고 결과가 없으면 빈 배열을 반환한다', () => {
  assert.equal(filterListings(fixtures(), { query: '  SYN-001  ' }).length, 1); assert.deepEqual(filterListings(fixtures(), { query: '없는 매물' }), []);
});
test('입력 형식: 문자열이 아닌 필드와 잘못된 컬렉션을 거부한다', () => {
  assert.throws(() => createListing([], form({ title: 123 }), 'SYN-009'), { code: 'INVALID_FIELD' }); assert.throws(() => createListing({}, form(), 'SYN-010'), { code: 'INVALID_COLLECTION' });
});
