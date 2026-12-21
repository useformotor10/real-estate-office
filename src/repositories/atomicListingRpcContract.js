import { LISTING_STATUS_TO_SQL, DEAL_TYPE_TO_SQL } from './sqlContract.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const fail = (code, message) => {
  const error = new Error(message);
  error.code = code;
  throw error;
};
function requireUuid(value, field) {
  if (typeof value !== 'string' || !UUID.test(value)) fail('INVALID_RPC_ARGUMENT', field + '는 UUID 형식이어야 합니다.');
}
function requireVersion(value) {
  if (!Number.isSafeInteger(value) || value < 1) fail('INVALID_RPC_ARGUMENT', 'expectedVersion은 1 이상의 안전한 정수여야 합니다.');
}
const PATCH_FIELDS = Object.freeze({
  id: 'listing_code',
  title: 'title',
  type: 'property_type',
  deal: 'deal_type',
  price: 'price_text',
  address: 'address_text',
  status: 'status',
  assignedUserId: 'assigned_user_id'
});

// Pure request serialization only. This does not make network calls or supply identity;
// the authenticated server derives actor identity from auth.uid().
export function buildAtomicListingRpcCall(operation, input) {
  const { officeId, requestKey } = input ?? {};
  requireUuid(officeId, 'officeId');
  requireUuid(requestKey, 'requestKey');

  if (operation === 'create') {
    const { listing, assignedUserId } = input;
    if (!listing || typeof listing !== 'object' || Array.isArray(listing)) fail('INVALID_RPC_ARGUMENT', '매물 정보가 필요합니다.');
    const status = LISTING_STATUS_TO_SQL[listing.status || '검토중'];
    const dealType = DEAL_TYPE_TO_SQL[listing.deal];
    if (!status) fail('UNSUPPORTED_LISTING_STATUS', '지원하지 않는 매물 상태입니다.');
    if (!dealType) fail('UNSUPPORTED_DEAL_TYPE', '지원하지 않는 거래 유형입니다.');
    if (typeof listing.id !== 'string' || !listing.id.trim()) fail('INVALID_RPC_ARGUMENT', '매물 표시 코드가 필요합니다.');
    if (assignedUserId != null) requireUuid(assignedUserId, 'assignedUserId');
    const row = {
      listing_code: listing.id.trim(),
      title: String(listing.title || '').trim(),
      property_type: String(listing.type || '').trim(),
      deal_type: dealType,
      price_text: listing.price || null,
      address_text: listing.address || null,
      status
    };
    if (assignedUserId != null) row.assigned_user_id = assignedUserId;
    return {
      procedure: 'create_listing_idempotent',
      args: { p_office_id: officeId, p_request_key: requestKey, p_listing: row }
    };
  }

  requireUuid(input.listingId, 'listingId');
  requireVersion(input.expectedVersion);

  if (operation === 'update') {
    const patch = input.patch;
    if (!patch || typeof patch !== 'object' || Array.isArray(patch) || Object.keys(patch).length === 0) {
      fail('INVALID_RPC_ARGUMENT', '수정 patch는 비어 있지 않은 객체여야 합니다.');
    }
    const encoded = {};
    for (const [key, value] of Object.entries(patch)) {
      const column = PATCH_FIELDS[key];
      if (!column || key === 'id' && typeof value !== 'string') {
        fail('UNSUPPORTED_PATCH_FIELD', '지원하지 않는 매물 수정 필드입니다: ' + key);
      }
      if (key === 'deal') {
        encoded[column] = DEAL_TYPE_TO_SQL[value];
        if (!encoded[column]) fail('UNSUPPORTED_DEAL_TYPE', '지원하지 않는 거래 유형입니다.');
      } else if (key === 'status') {
        encoded[column] = LISTING_STATUS_TO_SQL[value];
        if (!encoded[column]) fail('UNSUPPORTED_LISTING_STATUS', '지원하지 않는 매물 상태입니다.');
      } else if (key === 'assignedUserId' && value !== null) {
        requireUuid(value, 'assignedUserId');
        encoded[column] = value;
      } else {
        encoded[column] = value;
      }
    }
    return {
      procedure: 'update_listing_idempotent',
      args: {
        p_office_id: officeId,
        p_request_key: requestKey,
        p_listing_id: input.listingId,
        p_expected_version: input.expectedVersion,
        p_patch: encoded
      }
    };
  }

  if (operation === 'delete') {
    return {
      procedure: 'delete_listing_idempotent',
      args: {
        p_office_id: officeId,
        p_request_key: requestKey,
        p_listing_id: input.listingId,
        p_expected_version: input.expectedVersion
      }
    };
  }
  fail('UNSUPPORTED_LISTING_OPERATION', '지원하지 않는 매물 작업입니다: ' + operation);
}

export function decodeAtomicListingRpcResult(result, expectedOperation) {
  if (!result || typeof result !== 'object' || Array.isArray(result)) {
    fail('INVALID_RPC_RESULT', '매물 RPC 결과는 객체여야 합니다.');
  }
  if (result.operation !== expectedOperation) {
    fail('RPC_OPERATION_MISMATCH', '요청한 작업과 서버 응답 작업이 일치하지 않습니다.');
  }
  if (expectedOperation === 'delete') {
    if (result.deleted !== true || !result.listing || typeof result.listing !== 'object') {
      fail('INVALID_RPC_RESULT', '삭제 RPC 결과 형식이 올바르지 않습니다.');
    }
    return { deleted: true, listing: result.listing };
  }
  if (!result.listing || typeof result.listing !== 'object' || Array.isArray(result.listing)) {
    fail('INVALID_RPC_RESULT', '매물 RPC 결과에 listing 객체가 없습니다.');
  }
  return result.listing;
}
