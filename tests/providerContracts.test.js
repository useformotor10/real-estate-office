import test from 'node:test';
import assert from 'node:assert/strict';
import { assertAuthProvider, assertListingRepository } from '../src/providers/contracts.js';
import { createMockAuthAdapter } from '../src/auth.js';
import { createMockListingRepository } from '../src/repositories/listingRepository.js';

test('mock adapters satisfy replaceable async provider contracts', () => {
  assert.equal(assertAuthProvider(createMockAuthAdapter()).mode, 'mock');
  assert.equal(assertListingRepository(createMockListingRepository()).mode, 'mock-rpc');
  assert.throws(() => assertAuthProvider({ signIn() {} }), /missing/);
  assert.throws(() => assertListingRepository({ list() {} }), /missing/);
});
