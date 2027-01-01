import test from 'node:test';
import assert from 'node:assert/strict';
import { createCustomerListingLink, customerListingLinksKey, removeCustomerListingLink, validCustomerListingLinks } from '../src/customerListingLinks.js';

test('customer-listing links are unique and scoped to office storage keys', () => {
  const first = createCustomerListingLink([], { customerId:'c1', listingId:'l1' }, ['c1'], ['l1'], 'x');
  assert.equal(first.length, 1);
  assert.equal(customerListingLinksKey('office-a'), 'real-office:customer-listing-links:v1:office-a');
  assert.notEqual(customerListingLinksKey('office-a'), customerListingLinksKey('office-b'));
  assert.throws(() => createCustomerListingLink(first, { customerId:'c1', listingId:'l1' }, ['c1'], ['l1'], 'y'), /이미 연결/);
});
test('links reject missing entities and stale references are filtered', () => {
  assert.throws(() => createCustomerListingLink([], { customerId:'x', listingId:'l1' }, ['c1'], ['l1'], 'x'), /고객/);
  assert.throws(() => createCustomerListingLink([], { customerId:'c1', listingId:'x' }, ['c1'], ['l1'], 'x'), /매물/);
  assert.deepEqual(validCustomerListingLinks([{id:'ok',customerId:'c1',listingId:'l1'},{id:'stale',customerId:'gone',listingId:'l1'}], ['c1'], ['l1']).map(x=>x.id), ['ok']);
});
test('link removal is immutable', () => {
  const links=[{id:'a'},{id:'b'}];
  assert.deepEqual(removeCustomerListingLink(links,'a'),[{id:'b'}]);
  assert.equal(links.length,2);
});


test('interest status changes append an immutable history and preserve ended links', async () => {
  const { changeCustomerListingStatus, activeCustomerListingLinks, CUSTOMER_INTEREST_STATUSES } = await import('../src/customerListingLinks.js');
  const linked = createCustomerListingLink([], { customerId: 'c1', listingId: 'l1' }, ['c1'], ['l1'], 'history-link');
  assert.equal(linked[0].status, '관심');
  const visited = changeCustomerListingStatus(linked, 'history-link', '방문 예정', '', '2027-01-02T10:00:00.000Z');
  assert.equal(linked[0].status, '관심');
  assert.equal(visited[0].status, '방문 예정');
  assert.deepEqual(visited[0].history.map(item => [item.from, item.to]), [[null, '관심'], ['관심', '방문 예정']]);
  const ended = changeCustomerListingStatus(visited, 'history-link', '관심 종료', '', '2027-01-02T11:00:00.000Z');
  assert.equal(ended.length, 1);
  assert.equal(activeCustomerListingLinks(ended).length, 0);
  assert.equal(ended[0].history.at(-1).from, '방문 예정');
  assert.ok(CUSTOMER_INTEREST_STATUSES.includes('계약 완료'));
});
