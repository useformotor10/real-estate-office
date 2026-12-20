import { createListing, updateListing, changeListingStatus, deleteListing } from '../listings.js';

const OWNER_BY_NAME = Object.freeze({
  '김민수': 'user-owner',
  '박지현': 'user-manager',
  '이준호': 'user-agent',
  '최서연': 'user-second-owner',
  '정다은': 'user-multi-office'
});

const SEEDS = {
  'office-haeundae': [
    {id:'RO-26001',title:'해운대구 우동 센텀파크 84㎡',type:'아파트',price:'6억 8,000만',deal:'매매',status:'광고중',owner:'김민수',assignedUserId:'user-owner',address:'부산 해운대구 우동'},
    {id:'RO-26002',title:'수영구 광안동 상가 1층 52㎡',type:'상가',price:'보증금 3,000 / 월 180',deal:'월세',status:'검토중',owner:'박지현',assignedUserId:'user-manager',address:'부산 수영구 광안동'},
    {id:'RO-26003',title:'남구 대연동 신축 오피스텔 28㎡',type:'오피스텔',price:'1억 4,500만',deal:'전세',status:'광고중',owner:'이준호',assignedUserId:'user-agent',address:'부산 남구 대연동'},
    {id:'RO-26004',title:'동래구 온천동 단독주택 2층',type:'주택',price:'3억 2,000만',deal:'매매',status:'광고중',owner:'김민수',assignedUserId:'user-owner',address:'부산 동래구 온천동'},
    {id:'RO-26005',title:'연제구 연산동 사무실 90㎡',type:'사무실',price:'보증금 2,000 / 월 110',deal:'월세',status:'광고중지',owner:'박지현',assignedUserId:'user-manager',address:'부산 연제구 연산동'}
  ],
  'office-suyeong': [
    {id:'SY-26001',title:'광안동 합성 오피스텔 31㎡',type:'오피스텔',price:'1억 2,000만',deal:'전세',status:'검토중',owner:'정다은',assignedUserId:'user-multi-office',address:'합성시 수영구 광안동'},
    {id:'SY-26002',title:'민락동 합성 상가 1층',type:'상가',price:'보증금 1,000 / 월 90',deal:'월세',status:'광고중',owner:'최서연',assignedUserId:'user-multi-office',address:'합성시 수영구 민락동'}
  ]
};

export const mockRpcStorageKey = (officeId) => 'real-office:mock-rpc:v1:' + officeId;

function rpcError(code, message, details = {}) {
  const error = new Error(message);
  error.code = code;
  Object.assign(error, details);
  return error;
}

const clone = (value) => structuredClone(value);

export function createMockListingRpcAdapter({ storage = globalThis.localStorage, delayMs = 0 } = {}) {
  let latency = delayMs;
  let nextFailure = null;
  const idempotency = new Map();
  let nextPostCommitFailure = null;

  function authorize(officeId, operation, principal, listing = null) {
    if (!principal?.userId || principal.officeId !== officeId || !['owner','manager','agent'].includes(principal.role)) {
      throw rpcError('FORBIDDEN', '인증된 사무소 구성원만 요청할 수 있습니다.');
    }
    if (operation === 'list') return;
    const manages = ['owner','manager'].includes(principal.role);
    if (operation === 'create') {
      if (!manages && !(principal.role === 'agent' && listing?.assignedUserId === principal.userId)) {
        throw rpcError('FORBIDDEN', '직원은 본인에게 배정된 매물만 등록할 수 있습니다.');
      }
      return;
    }
    if (operation === 'update') {
      if (!manages && !(principal.role === 'agent' && listing?.assignedUserId === principal.userId)) {
        throw rpcError('FORBIDDEN', '직원은 본인에게 배정된 매물만 수정할 수 있습니다.');
      }
      return;
    }
    if (operation === 'delete' && !manages) throw rpcError('FORBIDDEN', '매물 삭제는 owner 또는 manager만 할 수 있습니다.');
  }

  function readOffice(officeId) {
    if (!Object.hasOwn(SEEDS, officeId)) throw rpcError('FORBIDDEN', '접근할 수 없는 사무소 데이터입니다.');
    const raw = storage?.getItem(mockRpcStorageKey(officeId));
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.items) && Number.isInteger(parsed.revision)) {
          return { ...parsed, items: parsed.items.map((item) => ({ ...item, assignedUserId: item.assignedUserId || OWNER_BY_NAME[item.owner] || null })) };
        }
      } catch {
        throw rpcError('INVALID_STORED_DATA', '저장된 mock RPC 데이터 형식이 손상되었습니다.');
      }
      throw rpcError('INVALID_STORED_DATA', '저장된 mock RPC 데이터 형식이 올바르지 않습니다.');
    }
    return { revision: 1, items: SEEDS[officeId].map((item) => ({ ...item, version: 1 })) };
  }

  function persist(officeId, state) {
    try {
      storage?.setItem(mockRpcStorageKey(officeId), JSON.stringify(state));
    } catch (cause) {
      throw rpcError('STORAGE_FAILURE', 'mock RPC 저장에 실패했습니다. 다시 시도해 주세요.', { cause });
    }
  }

  async function call(procedure, args = {}) {
    if (latency > 0) await new Promise((resolve) => setTimeout(resolve, latency));
    if (nextFailure) {
      const failure = nextFailure;
      nextFailure = null;
      throw rpcError(failure.code || 'TEMPORARY_FAILURE', failure.message || '합성 RPC 요청이 실패했습니다.');
    }

    const officeId = args.officeId;
    const principal = args.principal;
    const operation = ({ listings_list: 'list', listings_create: 'create', listings_update: 'update', listings_delete: 'delete' })[procedure];
    if (!operation) throw rpcError('UNKNOWN_PROCEDURE', '지원하지 않는 mock RPC 절차입니다: ' + procedure);
    const state = readOffice(officeId);
    const target = state.items.find((item) => item.id === args.id);
    authorize(officeId, operation, principal, operation === 'create' ? args.listing : target);
    const cacheKey = args.idempotencyKey ? [procedure, officeId, args.idempotencyKey].join(':') : null;
    const requestFingerprint = JSON.stringify({ procedure, officeId, id: args.id, listing: args.listing, changes: args.changes, expectedVersion: args.expectedVersion });
    if (cacheKey && idempotency.has(cacheKey)) {
      const cached = idempotency.get(cacheKey);
      if (cached.fingerprint !== requestFingerprint) throw rpcError('IDEMPOTENCY_KEY_REUSED', '같은 요청 키를 다른 내용으로 재사용할 수 없습니다.');
      return clone(cached.result);
    }

    let result;
    if (procedure === 'listings_list') {
      result = { items: clone(state.items), revision: state.revision };
    } else if (procedure === 'listings_create') {
      if (!args.listing?.assignedUserId) throw rpcError('ASSIGNEE_REQUIRED', '담당 직원의 인증 사용자 ID가 필요합니다.');
      const [created] = createListing(state.items, args.listing, args.listing.id);
      const next = { revision: state.revision + 1, items: [{ ...created, assignedUserId: args.listing.assignedUserId, version: 1 }, ...state.items] };
      persist(officeId, next);
      result = { items: clone(next.items), revision: next.revision };
    } else if (procedure === 'listings_update') {
      const current = state.items.find((item) => item.id === args.id);
      if (!current) throw rpcError('LISTING_NOT_FOUND', '수정할 매물을 찾을 수 없습니다.');
      if (args.expectedVersion !== current.version) {
        throw rpcError('CONFLICT', '다른 요청에서 매물이 먼저 변경되었습니다. 최신 내용을 다시 불러와 주세요.', { expectedVersion: args.expectedVersion, currentVersion: current.version });
      }
      let updated = updateListing(state.items, args.id, args.changes);
      if (Object.hasOwn(args.changes || {}, 'status')) updated = changeListingStatus(updated, args.id, args.changes.status);
      updated = updated.map((item) => item.id === args.id ? { ...item, version: current.version + 1 } : item);
      const next = { revision: state.revision + 1, items: updated };
      persist(officeId, next);
      result = { items: clone(next.items), revision: next.revision };
    } else if (procedure === 'listings_delete') {
      const current = state.items.find((item) => item.id === args.id);
      if (!current) throw rpcError('LISTING_NOT_FOUND', '삭제할 매물을 찾을 수 없습니다.');
      if (args.expectedVersion !== current.version) {
        throw rpcError('CONFLICT', '다른 요청에서 매물이 먼저 변경되었습니다. 최신 내용을 다시 불러와 주세요.', { expectedVersion: args.expectedVersion, currentVersion: current.version });
      }
      const next = { revision: state.revision + 1, items: deleteListing(state.items, args.id) };
      persist(officeId, next);
      result = { items: clone(next.items), revision: next.revision };
    } else {
      throw rpcError('UNKNOWN_PROCEDURE', '지원하지 않는 mock RPC 절차입니다: ' + procedure);
    }

    if (cacheKey) idempotency.set(cacheKey, { fingerprint: requestFingerprint, result: clone(result) });
    if (nextPostCommitFailure) {
      const failure = nextPostCommitFailure;
      nextPostCommitFailure = null;
      throw rpcError(failure.code || 'RESPONSE_LOST', failure.message || '저장은 완료됐지만 응답이 전달되지 않았습니다.');
    }
    return result;
  }

  return {
    mode: 'mock-rpc',
    call,
    setDelayMs(value) { latency = Math.max(0, Number(value) || 0); },
    failNext({ code = 'TEMPORARY_FAILURE', message = '합성 RPC 요청이 실패했습니다.' } = {}) { nextFailure = { code, message }; },
    failAfterCommit({ code = 'RESPONSE_LOST', message = '저장은 완료됐지만 응답이 전달되지 않았습니다.' } = {}) { nextPostCommitFailure = { code, message }; },
    clearIdempotencyCache() { idempotency.clear(); }
  };
}
