import { createMockListingRpcAdapter } from './mockListingRpc.js';

export const listingStorageKey = (officeId) => 'real-office:mock-rpc:v1:' + officeId;

export function createMockListingRepository({ rpc = createMockListingRpcAdapter(), principal: defaultPrincipal } = {}) {
  const resolvePrincipal = (principal) => principal ?? (typeof defaultPrincipal === 'function' ? defaultPrincipal() : defaultPrincipal);
  return {
    mode: 'mock-rpc',
    rpc,
    async list(officeId, { principal } = {}) {
      const result = await rpc.call('listings_list', { officeId, principal: resolvePrincipal(principal) });
      return result.items;
    },
    async create(officeId, listing, { idempotencyKey, principal } = {}) {
      const result = await rpc.call('listings_create', { officeId, listing, idempotencyKey, principal: resolvePrincipal(principal) });
      return result.items;
    },
    async update(officeId, id, changes, { expectedVersion, idempotencyKey, principal } = {}) {
      const result = await rpc.call('listings_update', { officeId, id, changes, expectedVersion, idempotencyKey, principal: resolvePrincipal(principal) });
      return result.items;
    },
    async remove(officeId, id, { expectedVersion, idempotencyKey, principal } = {}) {
      const result = await rpc.call('listings_delete', { officeId, id, expectedVersion, idempotencyKey, principal: resolvePrincipal(principal) });
      return result.items;
    }
  };
}
