import test from 'node:test';
import assert from 'node:assert/strict';
import { AD_STATUSES, advertisingStorageKey, changeAdStatus, removeAdListing } from '../src/advertising.js';

test('ad status changes append immutable history and retain office scope', () => {
  const next=changeAdStatus({},'listing-1','광고중','시연 승인','event-1','2026-12-26T00:00:00.000Z');
  assert.equal(next['listing-1'].status,'광고중');
  assert.deepEqual(next['listing-1'].history[0],{id:'event-1',from:'미등록',to:'광고중',note:'시연 승인',changedAt:'2026-12-26T00:00:00.000Z'});
  const paused=changeAdStatus(next,'listing-1','광고중지','일시 중지','event-2','2026-12-26T01:00:00.000Z');
  assert.equal(paused['listing-1'].history.length,2);
  assert.equal(next['listing-1'].history.length,1);
  assert.notEqual(advertisingStorageKey('a'),advertisingStorageKey('b'));
});
test('invalid ad status is rejected and same-status change is a no-op', () => {
  assert.throws(()=>changeAdStatus({},'listing-1','알수없음'),/상태/);
  const current=changeAdStatus({},'listing-1','광고중');
  assert.equal(changeAdStatus(current,'listing-1','광고중'),current);
  assert.deepEqual(AD_STATUSES,['광고 준비','광고중','광고중지','종료']);
});
test('removing an ad listing does not mutate previous state', () => {
  const current={a:{listingId:'a',status:'광고중',history:[]},b:{listingId:'b',status:'종료',history:[]}};
  assert.deepEqual(removeAdListing(current,'a'),{b:current.b});
  assert.ok(current.a);
});
