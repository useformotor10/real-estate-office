import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCustomerTimeline } from '../src/customerTimeline.js';

const listings = [{ id: 'p1', title: '합성 해운대 아파트' }];

test('고객 타임라인은 상담, 후속 연락, 매물 연결 및 상태 변경을 실제 발생 시각 내림차순으로 통합한다', () => {
  const events = buildCustomerTimeline({
    consultations: [{
      id: 'c1', customerId: 'customer-1', listingId: 'p1', method: '전화', note: '매수 조건 상담',
      createdAt: '2027-01-02T09:00:00.000Z', followUp: '2027-01-05',
      followUpCompletedAt: '2027-01-02T11:00:00.000Z'
    }],
    customerLinks: [{
      id: 'l1', customerId: 'customer-1', listingId: 'p1', createdAt: '2027-01-02T09:30:00.000Z',
      status: '검토 중',
      history: [
        { id: 'h1', from: null, to: '관심', note: '관심 매물 연결', createdAt: '2027-01-02T09:30:00.000Z' },
        { id: 'h2', from: '관심', to: '방문 예정', note: '방문 약속', createdAt: '2027-01-02T10:00:00.000Z' },
        { id: 'h3', from: '방문 예정', to: '검토 중', note: '조건 재검토', createdAt: '2027-01-02T10:30:00.000Z' }
      ]
    }],
    listings
  });
  assert.deepEqual(events.map((event) => event.type), [
    'follow-up-completed', 'listing-status', 'listing-status',
    'listing-connected', 'consultation', 'follow-up-scheduled'
  ]);
  assert.equal(events[0].title, '후속 연락 완료');
  assert.match(events[1].description, /합성 해운대 아파트 · 방문 예정 → 검토 중/);
  assert.match(events[2].description, /관심 → 방문 예정/);
  assert.match(events[4].description, /매수 조건 상담 · 관심 매물: 합성 해운대 아파트 · 현재 상태 검토 중/);
  assert.match(events[5].description, /예정일 2027-01-05 · 전화 상담에서 등록 · 관심 매물: 합성 해운대 아파트 · 현재 상태 검토 중/);
});

test('고객 타임라인은 기존 연결 데이터의 이력 누락을 legacy 연결 이벤트로 보완한다', () => {
  const events = buildCustomerTimeline({
    customerLinks: [{ id: 'legacy', listingId: 'p1', status: '보류', createdAt: '2027-01-01T00:00:00.000Z' }],
    listings
  });
  assert.equal(events.length, 1);
  assert.equal(events[0].type, 'listing-status');
  assert.match(events[0].description, /합성 해운대 아파트 · 보류 · 기존 연결/);
});

test('고객 타임라인은 유효하지 않은 시각과 매물 참조가 없는 입력도 안전하게 처리한다', () => {
  const events = buildCustomerTimeline({
    consultations: [{ id: 'bad', note: '시각 없음', createdAt: 'invalid' }],
    customerLinks: [{ id: 'missing', listingId: 'missing', createdAt: '2027-01-01T00:00:00.000Z', history: [{ id: 'h', to: '관심', createdAt: '2027-01-01T00:00:00.000Z' }] }]
  });
  assert.equal(events.length, 1);
  assert.match(events[0].description, /매물 정보 없음/);
});
