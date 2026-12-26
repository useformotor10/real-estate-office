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
