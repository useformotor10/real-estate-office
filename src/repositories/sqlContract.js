// Explicit compatibility boundary between the browser model and the current PostgreSQL schema.
// This is a mapping/readiness contract, not a network client or a claim of server integration.
export const LISTING_STATUS_TO_SQL = Object.freeze({
  '광고중': 'active',
  '검토중': 'review',
  '광고중지': 'paused'
});
export const LISTING_STATUS_FROM_SQL = Object.freeze(Object.fromEntries(
  Object.entries(LISTING_STATUS_TO_SQL).map(([ui, sql]) => [sql, ui])
));
export const DEAL_TYPE_TO_SQL = Object.freeze({ '매매': 'sale', '전세': 'lease', '월세': 'rent' });
export const DEAL_TYPE_FROM_SQL = Object.freeze(Object.fromEntries(
  Object.entries(DEAL_TYPE_TO_SQL).map(([ui, sql]) => [sql, ui])
));

export const AUTH_RPC_CONTRACT = Object.freeze({
  createOffice: { procedure: 'create_office', args: ['office_name'], returns: 'uuid', normalizedResult: 'officeId' },
  inviteMember: { procedure: 'invite_office_member', args: ['p_office_id', 'p_email', 'p_role'], returns: 'uuid', normalizedResult: 'invitationId' },
  acceptInvitation: { procedure: 'accept_office_invitation', args: ['p_invitation_id'], returns: 'uuid', normalizedResult: 'officeId' },
  revokeInvitation: { procedure: 'revoke_office_invitation', args: ['p_invitation_id'], returns: 'boolean', normalizedResult: 'revoked' }
});

export const SQL_LISTING_CONTRACT = Object.freeze({
  table: 'public.listings',
  primaryKey: 'id',
  publicIdentifier: 'listing_code',
  officeScope: 'office_id',
  fields: Object.freeze({
    title: 'title',
    type: 'property_type',
    deal: 'deal_type',
    price: 'price_text',
    address: 'address_text',
    status: 'status',
    assignee: 'assigned_user_id',
    creator: 'created_by',
    concurrencyToken: 'version'
  }),
  statuses: Object.freeze(['draft', 'review', 'active', 'paused', 'closed']),
  roles: Object.freeze(['owner', 'manager', 'agent']),
  mutations: Object.freeze({
    create: 'create_listing_idempotent',
    update: 'update_listing_idempotent',
    delete: 'delete_listing_idempotent'
  }),
  idempotencyScope: Object.freeze(['office_id', 'auth.uid()', 'p_request_key']),
  atomicity: 'listing mutation and completed private ledger result commit in one PostgreSQL function transaction'
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function fail(code, message) {
  const error = new Error(message);
  error.code = code;
  throw error;
}
function requireUuid(value, field) {
  if (typeof value !== 'string' || !UUID.test(value)) fail('INVALID_SERVER_IDENTITY', field + '는 UUID 형식이어야 합니다.');
}

export function encodeListingForSql(listing, { officeId, assignedUserId, createdBy }) {
  requireUuid(officeId, 'officeId');
  requireUuid(assignedUserId, 'assignedUserId');
  requireUuid(createdBy, 'createdBy');
  const status = LISTING_STATUS_TO_SQL[listing?.status || '검토중'];
  if (!status) fail('UNSUPPORTED_LISTING_STATUS', '현재 SQL 스키마로 표현할 수 없는 매물 상태입니다.');
  const dealType = DEAL_TYPE_TO_SQL[listing?.deal];
  if (!dealType) fail('UNSUPPORTED_DEAL_TYPE', '지원하지 않는 거래 유형입니다.');
  if (!listing?.id) fail('LISTING_CODE_REQUIRED', '매물의 표시용 listing_code가 필요합니다.');
  return {
    office_id: officeId,
    listing_code: listing.id,
    title: String(listing.title || '').trim(),
    property_type: String(listing.type || '').trim(),
    deal_type: dealType,
    price_text: listing.price || null,
    address_text: listing.address || null,
    status,
    assigned_user_id: assignedUserId,
    created_by: createdBy
  };
}

export function decodeListingFromSql(row, { assignedUserName = '담당자 미지정' } = {}) {
  const status = LISTING_STATUS_FROM_SQL[row?.status];
  if (!status) fail('UNSUPPORTED_SERVER_STATUS', '서버 매물 상태를 현재 UI에서 표현할 수 없습니다: ' + row?.status);
  const deal = DEAL_TYPE_FROM_SQL[row?.deal_type];
  if (!deal) fail('UNSUPPORTED_SERVER_DEAL_TYPE', '서버 거래 유형을 현재 UI에서 표현할 수 없습니다: ' + row?.deal_type);
  return {
    id: row.listing_code || row.id,
    serverId: row.id,
    officeId: row.office_id,
    title: row.title,
    type: row.property_type,
    deal,
    price: row.price_text || '',
    address: row.address_text || '주소 미입력',
    status,
    owner: assignedUserName,
    assignedUserId: row.assigned_user_id || null,
    createdBy: row.created_by || null,
    updatedAt: row.updated_at,
    version: row.version
  };
}

// Mirrors the current SQL RLS predicates. It is used for mock parity tests only;
// a real adapter must rely on JWT auth.uid() and database RLS, never this client check.
export function canPerformListingOperation({ operation, role, actorUserId, assignedUserId }) {
  if (!SQL_LISTING_CONTRACT.roles.includes(role) || !actorUserId) return false;
  const manager = role === 'owner' || role === 'manager';
  if (operation === 'list') return true;
  if (operation === 'create') return manager || (role === 'agent' && assignedUserId === actorUserId);
  if (operation === 'update') return manager || (role === 'agent' && assignedUserId === actorUserId);
  if (operation === 'delete') return manager;
  return false;
}

export const SERVER_ADAPTER_READINESS = Object.freeze({
  transport: 'not-implemented',
  authentication: 'JWT auth.uid() must be supplied by the trusted Supabase client session',
  listingCrud: 'public.create_listing_idempotent/update_listing_idempotent/delete_listing_idempotent SECURITY DEFINER RPCs; authenticated JWT transport is not implemented',
  trustedIdentity: 'BLOCKED until real Auth provider obtains auth.uid() from the verified session; never trust browser-supplied role/userId',
  idempotency: 'RPC-READY: private durable ledger and create/update/delete SECURITY DEFINER wrappers atomically commit mutation + result; real Auth/JWT provider transport remains blocked',
  optimisticConcurrency: 'RPC-READY: update/delete lock the office-scoped listing row and enforce expected version before mutation; stale writes return LISTING_VERSION_CONFLICT',
  listingCodeUniqueness: 'SCHEMA-READY: migration backfills legacy values and enforces NOT NULL plus UNIQUE(office_id, listing_code)',
  assigneeIdentity: 'PARTIAL: office_member_profiles maps unique office display labels to membership UUIDs; UI must use UUID as option value',
  invitationRpc: 'create_office, invite_office_member, accept_office_invitation, revoke_office_invitation',
  authProviderCompatibility: 'PARTIAL: provider contract/mock now includes createOffice and SQL scalar result normalizers; real Auth provider/session transport remains unimplemented'
});


const AUTH_RPC_METHODS = Object.freeze({
  createOffice: { type: 'uuid', key: 'officeId' },
  inviteMember: { type: 'uuid', key: 'invitationId' },
  acceptInvitation: { type: 'uuid', key: 'officeId' },
  revokeInvitation: { type: 'boolean', key: 'revoked' }
});

export function normalizeAuthRpcResult(method, rawResult) {
  const contract = AUTH_RPC_METHODS[method];
  if (!contract) fail('UNKNOWN_AUTH_RPC', '지원하지 않는 Auth RPC 결과입니다: ' + method);
  if (contract.type === 'uuid') {
    requireUuid(rawResult, method + ' result');
    return { [contract.key]: rawResult };
  }
  if (typeof rawResult !== 'boolean') fail('INVALID_AUTH_RPC_RESULT', method + ' 결과는 boolean이어야 합니다.');
  return { [contract.key]: rawResult };
}
