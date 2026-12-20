import { createMockListingRpcAdapter } from './mockListingRpc.js';

export const listingStorageKey = (officeId) => 'real-office:mock-rpc:v1:' + officeId;

export function createMockListingRepository({ rpc = createMockListingRpcAdapter() } = {}) {
  return {
    mode: 'mock-rpc',
    rpc,
    async list(officeId, { principal } = {}) {
      const result = await rpc.call('listings_list', { officeId, principal });
      return result.items;
    },
    async create(officeId, listing, { idempotencyKey, principal } = {}) {
      const result = await rpc.call('listings_create', { officeId, listing, idempotencyKey, principal });
      return result.items;
    },
    async update(officeId, id, changes, { expectedVersion, idempotencyKey, principal } = {}) {
      const result = await rpc.call('listings_update', { officeId, id, changes, expectedVersion, idempotencyKey, principal });
      return result.items;
    },
    async remove(officeId, id, { expectedVersion, idempotencyKey, principal } = {}) {
      const result = await rpc.call('listings_delete', { officeId, id, expectedVersion, idempotencyKey, principal });
      return result.items;
    }
  };
}
