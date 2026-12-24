import test from 'node:test';
import assert from 'node:assert/strict';
import { createMockListingRepository } from '../src/repositories/listingRepository.js';
import { createMockListingRpcAdapter } from '../src/repositories/mockListingRpc.js';
import { createAtomicListingRpcRepository } from '../src/repositories/atomicListingRpcRepository.js';

const MOCK_PRINCIPAL = { userId: 'user-owner', officeId: 'office-haeundae', role: 'owner' };
const SERVER_OFFICE = '10000000-0000-4000-8000-000000000010';
const SERVER_ACTOR = '10000000-0000-4000-8000-000000000030';
const SERVER_LISTING = '10000000-0000-4000-8000-000000000020';

function memoryStorage() {
  const values = new Map();
  return {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, value); },
    removeItem(key) { values.delete(key); }
  };
}

// Contract simulator only: it models the SQL RPC response/ledger boundary for
// repository parity tests. PostgreSQL behavior remains covered by the DB CI suite.
function createAtomicContractFixture() {
  const rows = [];
  const ledger = new Map();
  let nextId = 0;
  const clone = (value) => structuredClone(value);
  const error = (code, message) => Object.assign(new Error(message), { code });

  const client = {
    async rpc(procedure, args) {
      const officeId = args.p_office_id;
      const requestKey = args.p_request_key;
      const ledgerKey = officeId + ':' + requestKey;
      const fingerprint = JSON.stringify({ procedure, args });
      const previous = ledger.get(ledgerKey);
      if (previous) {
        if (previous.fingerprint !== fingerprint) {
          return { data: null, error: error('IDEMPOTENCY_KEY_REUSED', '요청 키 payload 충돌') };
        }
        return { data: clone(previous.response), error: null };
      }

      let response;
      if (procedure === 'create_listing_idempotent') {
        const input = args.p_listing;
        if (rows.some((row) => row.office_id === officeId && row.listing_code === input.listing_code)) {
          return { data: null, error: error('DUPLICATE_ID', '중복 매물 코드') };
        }
        const row = {
          id: SERVER_LISTING + '-' + String(++nextId).padStart(4, '0'),
          office_id: officeId,
          listing_code: input.listing_code,
          title: input.title,
          property_type: input.property_type,
          deal_type: input.deal_type,
          price_text: input.price_text,
          address_text: input.address_text,
          status: input.status,
          assigned_user_id: input.assigned_user_id,
          created_by: SERVER_ACTOR,
          updated_at: '2026-12-24T00:00:00.000Z',
          version: 1
        };
        rows.unshift(row);
        response = { operation: 'create', listing: clone(row) };
      } else {
        const row = rows.find((item) => item.office_id === officeId && item.id === args.p_listing_id);
        if (!row) return { data: null, error: error('LISTING_NOT_FOUND', '매물을 찾을 수 없습니다.') };
        if (row.version !== args.p_expected_version) {
          return { data: null, error: error('CONFLICT', '매물 버전 충돌') };
        }
        if (procedure === 'update_listing_idempotent') {
          Object.assign(row, args.p_patch, {
            updated_at: '2026-12-24T00:00:01.000Z',
            version: row.version + 1
          });
          response = { operation: 'update', listing: clone(row) };
        } else if (procedure === 'delete_listing_idempotent') {
          rows.splice(rows.indexOf(row), 1);
          response = { operation: 'delete', deleted: true, listing: clone(row) };
        } else {
          return { data: null, error: error('UNKNOWN_PROCEDURE', procedure) };
        }
      }

      ledger.set(ledgerKey, { fingerprint, response: clone(response) });
      return { data: clone(response), error: null };
    }
  };

  return {
    repository: createAtomicListingRpcRepository({
      client,
      listRows: async (officeId) => rows.filter((row) => row.office_id === officeId).map(clone),
      resolveAssigneeName: () => '테스트 담당자'
    }),
    rows
  };
}

function createRepositoryPair() {
  const mock = createMockListingRepository({
    rpc: createMockListingRpcAdapter({ storage: memoryStorage() }),
    principal: MOCK_PRINCIPAL
  });
  const atomicFixture = createAtomicContractFixture();
  return [
    { name: 'mock-rpc', repository: mock, officeId: MOCK_PRINCIPAL.officeId, principal: MOCK_PRINCIPAL },
    { name: 'atomic-sql-rpc', repository: atomicFixture.repository, officeId: SERVER_OFFICE }
  ];
}

async function runSharedListingContract(repository, officeId, principal) {
  const options = (extra) => ({ ...extra, ...(principal ? { principal } : {}) });
  const listing = {
    id: 'PARITY-SYN-01',
    title: '공통 계약 테스트 매물',
    type: '아파트',
    deal: '매매',
    price: '5억',
    address: '합성시 테스트동',
    status: '검토중',
    owner: principal ? '김민수' : '테스트 담당자',
    assignedUserId: principal ? 'user-owner' : SERVER_ACTOR
  };

  const initial = await repository.list(officeId, options({}));
  assert.ok(Array.isArray(initial));

  const created = await repository.create(officeId, listing, options({ idempotencyKey: 'parity-create-01' }));
  const createdItem = created.find((item) => item.id === listing.id);
  assert.ok(createdItem, 'create returns the new listing in the collection');
  assert.equal(createdItem.title, listing.title);
  assert.equal(createdItem.status, listing.status);
  assert.equal(createdItem.version, 1);

  const replayedCreate = await repository.create(officeId, listing, options({ idempotencyKey: 'parity-create-01' }));
  assert.equal(replayedCreate.filter((item) => item.id === listing.id).length, 1, 'same create key must not duplicate');
  await assert.rejects(
    repository.create(officeId, { ...listing, title: '다른 payload' }, options({ idempotencyKey: 'parity-create-01' })),
    { code: 'IDEMPOTENCY_KEY_REUSED' }
  );

  const updateOptions = options({ expectedVersion: 1, idempotencyKey: 'parity-update-01' });
  const updated = await repository.update(officeId, listing.id, { title: '공통 계약 수정', status: '광고중지' }, updateOptions);
  const updatedItem = updated.find((item) => item.id === listing.id);
  assert.equal(updatedItem.title, '공통 계약 수정');
  assert.equal(updatedItem.status, '광고중지');
  assert.equal(updatedItem.version, 2);

  const replayedUpdate = await repository.update(
    officeId, listing.id, { title: '공통 계약 수정', status: '광고중지' }, updateOptions
  );
  assert.equal(replayedUpdate.find((item) => item.id === listing.id).version, 2, 'same update key must replay without another version increment');
  await assert.rejects(
    repository.update(officeId, listing.id, { title: 'payload mismatch' }, updateOptions),
    { code: 'IDEMPOTENCY_KEY_REUSED' }
  );

  await assert.rejects(
    repository.update(officeId, listing.id, { price: '6억' }, options({ expectedVersion: 1, idempotencyKey: 'parity-stale-update' })),
    { code: 'CONFLICT' }
  );

  const removed = await repository.remove(
    officeId, listing.id, options({ expectedVersion: 2, idempotencyKey: 'parity-delete-01' })
  );
  assert.equal(removed.some((item) => item.id === listing.id), false);
  assert.equal((await repository.list(officeId, options({}))).some((item) => item.id === listing.id), false);
}

for (const target of createRepositoryPair()) {
  test(target.name + ' satisfies the shared listing CRUD/idempotency/version contract', async () => {
    await runSharedListingContract(target.repository, target.officeId, target.principal);
  });
}
