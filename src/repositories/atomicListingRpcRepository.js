import { buildAtomicListingRpcCall, decodeAtomicListingRpcResult } from './atomicListingRpcContract.js';
import { decodeListingFromSql } from './sqlContract.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function fail(code, message) {
  const error = new Error(message);
  error.code = code;
  throw error;
}
function requireUuid(value, field) {
  if (typeof value !== 'string' || !UUID.test(value)) fail('INVALID_SERVER_IDENTITY', field + '는 UUID 형식이어야 합니다.');
}

// Existing UI keys are opaque strings (for example "ui-<uuid>"). Convert them
// deterministically to an RFC 9562 version-8 UUID accepted by PostgreSQL. A retry
// with the same UI key and office therefore reuses the same server request key.
export async function toAtomicRequestUuid(officeId, idempotencyKey, cryptoProvider = globalThis.crypto) {
  requireUuid(officeId, 'officeId');
  if (typeof idempotencyKey !== 'string' || !idempotencyKey.trim()) {
    fail('IDEMPOTENCY_KEY_REQUIRED', '재시도 가능한 idempotencyKey가 필요합니다.');
  }
  if (UUID.test(idempotencyKey)) return idempotencyKey;
  if (!cryptoProvider?.subtle || typeof TextEncoder !== 'function') {
    fail('CRYPTO_UNAVAILABLE', '안전한 요청 키 변환을 위한 Web Crypto가 필요합니다.');
  }
  const input = new TextEncoder().encode('REAL-OFFICE:atomic-rpc:v1:' + officeId + ':' + idempotencyKey);
  const digest = new Uint8Array(await cryptoProvider.subtle.digest('SHA-256', input));
  const bytes = digest.slice(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x80; // UUID version 8: application-defined SHA-256 name hash
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((value) => value.toString(16).padStart(2, '0')).join('');
  return hex.slice(0, 8) + '-' + hex.slice(8, 12) + '-' + hex.slice(12, 16) + '-' + hex.slice(16, 20) + '-' + hex.slice(20);
}

function unwrapRpcResult(response) {
  if (!response || typeof response !== 'object' || !('data' in response) || !('error' in response)) {
    fail('INVALID_RPC_TRANSPORT_RESULT', 'RPC transport는 { data, error } 결과를 반환해야 합니다.');
  }
  if (response.error) throw response.error;
  return response.data;
}

export function createAtomicListingRpcRepository({
  client,
  listRows,
  resolveAssigneeName = () => '담당자 미지정',
  resolveAssigneeId
} = {}) {
  if (!client || typeof client.rpc !== 'function') throw new TypeError('Atomic listing RPC client must expose rpc().');
  if (typeof listRows !== 'function') throw new TypeError('listRows must be an office-scoped SQL row reader.');

  async function readRows(officeId) {
    requireUuid(officeId, 'officeId');
    const rows = await listRows(officeId);
    if (!Array.isArray(rows)) fail('INVALID_LISTING_QUERY_RESULT', '매물 조회 결과는 배열이어야 합니다.');
    return rows.map((row) => {
      if (row?.office_id !== officeId) fail('CROSS_OFFICE_RESULT', '다른 사무소의 매물 데이터가 조회되었습니다.');
      return decodeListingFromSql(row, { assignedUserName: resolveAssigneeName(row.assigned_user_id, officeId) });
    });
  }

  async function findRawListing(officeId, listingCode) {
    const rows = await listRows(officeId);
    if (!Array.isArray(rows)) fail('INVALID_LISTING_QUERY_RESULT', '매물 조회 결과는 배열이어야 합니다.');
    const row = rows.find((item) => item?.office_id === officeId && (item.listing_code === listingCode || item.id === listingCode));
    if (!row) fail('LISTING_NOT_FOUND', '수정하거나 삭제할 매물을 찾을 수 없습니다.');
    return row;
  }

  async function invoke(operation, input) {
    const requestKey = await toAtomicRequestUuid(input.officeId, input.idempotencyKey);
    const call = buildAtomicListingRpcCall(operation, { ...input, requestKey });
    const response = await client.rpc(call.procedure, call.args);
    const data = unwrapRpcResult(response);
    const decoded = decodeAtomicListingRpcResult(data, operation);
    const row = operation === 'delete' ? decoded.listing : decoded;
    if (row.office_id !== input.officeId) fail('CROSS_OFFICE_RESULT', '매물 RPC 응답의 사무소 범위가 요청과 다릅니다.');
    return decoded;
  }

  async function refresh(officeId) {
    return readRows(officeId);
  }

  return {
    mode: 'atomic-sql-rpc',
    async list(officeId) {
      return readRows(officeId);
    },
    async create(officeId, listing, { idempotencyKey } = {}) {
      await invoke('create', { officeId, idempotencyKey, listing, assignedUserId: listing?.assignedUserId });
      // If the mutation committed but the follow-up read failed, the caller can retry
      // with the same key; PostgreSQL returns the original committed RPC response.
      return refresh(officeId);
    },
    async update(officeId, id, changes, { expectedVersion, idempotencyKey } = {}) {
      const current = await findRawListing(officeId, id);
      const patch = { ...changes };
      if (Object.hasOwn(patch, 'owner')) {
        if (typeof resolveAssigneeId !== 'function') fail('ASSIGNEE_RESOLVER_REQUIRED', '담당자 표시명을 사무소 구성원 UUID로 변환해야 합니다.');
        patch.assignedUserId = await resolveAssigneeId(patch.owner, officeId);
        if (patch.owner && patch.owner !== '담당자 미지정' && !patch.assignedUserId) {
          fail('ASSIGNEE_NOT_FOUND', '선택한 담당자를 현재 사무소 구성원 UUID로 확인할 수 없습니다.');
        }
        delete patch.owner;
      }
      delete patch.version;
      delete patch.serverId;
      await invoke('update', {
        officeId, idempotencyKey, listingId: current.id,
        expectedVersion, patch
      });
      return refresh(officeId);
    },
    async remove(officeId, id, { expectedVersion, idempotencyKey } = {}) {
      const current = await findRawListing(officeId, id);
      await invoke('delete', {
        officeId, idempotencyKey, listingId: current.id, expectedVersion
      });
      return refresh(officeId);
    }
  };
}
