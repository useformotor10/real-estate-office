import test from 'node:test';
import assert from 'node:assert/strict';
import { createCustomer, createConsultation, completeConsultationFollowUp, normalizeCustomer, searchCustomers } from '../src/customers.js';

const base = [{ id: 'c1', name: '테스트 고객 A', phone: '010-0000-0001', type: '매수', interest: '해운대 아파트' }];
test('고객 등록은 입력값을 정리하고 기존 배열을 변경하지 않는다', () => {
  const result = createCustomer(base, { name: ' 테스트 고객 B ', type: '임대', phone: '010-0000-0002' }, 'c2');
  assert.equal(result[0].name, '테스트 고객 B'); assert.equal(result.length, 2); assert.equal(base.length, 1);
});
test('고객명 누락·과다 길이·잘못된 유형과 중복 ID를 거부한다', () => {
  assert.throws(() => normalizeCustomer({ name: ' ' }, 'c2'), { code: 'CUSTOMER_NAME_REQUIRED' });
  assert.throws(() => normalizeCustomer({ name: '가'.repeat(81) }, 'c2'), { code: 'CUSTOMER_NAME_TOO_LONG' });
  assert.throws(() => normalizeCustomer({ name: '이름', type: '알수없음' }, 'c2'), { code: 'INVALID_CUSTOMER_TYPE' });
  assert.throws(() => createCustomer(base, { name: '중복' }, 'c1'), { code: 'DUPLICATE_CUSTOMER_ID' });
});
test('고객 검색은 이름·연락처·유형·관심 조건을 대상으로 한다', () => {
  assert.equal(searchCustomers(base, '테스트 고객').length, 1);
  assert.equal(searchCustomers(base, '0001').length, 1);
  assert.equal(searchCustomers(base, '해운대').length, 1);
  assert.equal(searchCustomers(base, '없는 고객').length, 0);
});
test('상담 기록은 실제 고객에 연결하고 필수 내용을 검증한다', () => {
  const logs = createConsultation([], { customerId: 'c1', method: '전화', note: '합성 상담 내용', followUp: '2026-12-30' }, 'l1', ['c1']);
  assert.equal(logs[0].customerId, 'c1'); assert.equal(logs[0].note, '합성 상담 내용'); assert.equal(logs[0].followUp, '2026-12-30');
  const linked = createConsultation([], { customerId: 'c1', note: '매물 문의', listingId: 'p1' }, 'l3', ['c1'], ['p1']);
  assert.equal(linked[0].listingId, 'p1');
  assert.throws(() => createConsultation([], { customerId: 'c1', note: '잘못된 매물', listingId: 'missing' }, 'l4', ['c1'], ['p1']), { code: 'LISTING_NOT_FOUND' });
  assert.throws(() => createConsultation([], { customerId: 'missing', note: '내용' }, 'l2', ['c1']), { code: 'CUSTOMER_NOT_FOUND' });
  assert.throws(() => createConsultation([], { customerId: 'c1', note: ' ' }, 'l2', ['c1']), { code: 'CONSULTATION_NOTE_REQUIRED' });
  assert.throws(() => createConsultation([], { customerId: 'c1', note: '내용', method: '이메일' }, 'l2', ['c1']), { code: 'INVALID_CONTACT_METHOD' });
});


test('후속 연락 완료 처리는 상담에 연결되고 중복 완료는 기존 시각을 보존한다', () => {
  const logs = [{ id: 'l1', customerId: 'c1', note: '합성 상담', followUp: '2099-12-30' }];
  const completed = completeConsultationFollowUp(logs, 'l1', '2026-12-27T10:00:00.000Z');
  assert.equal(completed[0].followUpCompletedAt, '2026-12-27T10:00:00.000Z');
  assert.equal(logs[0].followUpCompletedAt, undefined);
  assert.equal(completeConsultationFollowUp(completed, 'l1', '2026-12-28T10:00:00.000Z')[0].followUpCompletedAt, '2026-12-27T10:00:00.000Z');
  assert.throws(() => completeConsultationFollowUp(logs, 'missing'), { code: 'CONSULTATION_NOT_FOUND' });
  assert.throws(() => completeConsultationFollowUp([{ id: 'l2', followUp: '' }], 'l2'), { code: 'FOLLOW_UP_NOT_SCHEDULED' });
});
