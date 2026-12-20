import { createListing, updateListing, changeListingStatus, deleteListing } from '../listings.js';

const SEEDS = {
  'office-haeundae': [
    {id:'RO-26001',title:'해운대구 우동 센텀파크 84㎡',type:'아파트',price:'6억 8,000만',deal:'매매',status:'광고중',owner:'김민수',address:'부산 해운대구 우동'},
    {id:'RO-26002',title:'수영구 광안동 상가 1층 52㎡',type:'상가',price:'보증금 3,000 / 월 180',deal:'월세',status:'검토중',owner:'박지현',address:'부산 수영구 광안동'},
    {id:'RO-26003',title:'남구 대연동 신축 오피스텔 28㎡',type:'오피스텔',price:'1억 4,500만',deal:'전세',status:'광고중',owner:'이준호',address:'부산 남구 대연동'},
    {id:'RO-26004',title:'동래구 온천동 단독주택 2층',type:'주택',price:'3억 2,000만',deal:'매매',status:'광고중',owner:'김민수',address:'부산 동래구 온천동'},
    {id:'RO-26005',title:'연제구 연산동 사무실 90㎡',type:'사무실',price:'보증금 2,000 / 월 110',deal:'월세',status:'광고중지',owner:'박지현',address:'부산 연제구 연산동'}
  ],
  'office-suyeong': [
    {id:'SY-26001',title:'광안동 합성 오피스텔 31㎡',type:'오피스텔',price:'1억 2,000만',deal:'전세',status:'검토중',owner:'정다은',address:'합성시 수영구 광안동'},
    {id:'SY-26002',title:'민락동 합성 상가 1층',type:'상가',price:'보증금 1,000 / 월 90',deal:'월세',status:'광고중',owner:'최서연',address:'합성시 수영구 민락동'}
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

  function readOffice(officeId) {
    if (!Object.hasOwn(SEEDS, officeId)) throw rpcError('FORBIDDEN', '접근할 수 없는 사무소 데이터입니다.');
    const raw = storage?.getItem(mockRpcStorageKey(officeId));
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.items) && Number.isInteger(parsed.revision)) return parsed;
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
    const state = readOffice(officeId);
    const cacheKey = args.idempotencyKey ? [procedure, officeId, args.idempotencyKey].join(':') : null;
    if (cacheKey && idempotency.has(cacheKey)) return clone(idempotency.get(cacheKey));

    let result;
    if (procedure === 'listings_list') {
      result = { items: clone(state.items), revision: state.revision };
    } else if (procedure === 'listings_create') {
      const [created] = createListing(state.items, args.listing, args.listing.id);
      const next = { revision: state.revision + 1, items: [{ ...created, version: 1 }, ...state.items] };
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

    if (cacheKey) idempotency.set(cacheKey, clone(result));
    return result;
  }

  return {
    mode: 'mock-rpc',
    call,
    setDelayMs(value) { latency = Math.max(0, Number(value) || 0); },
    failNext({ code = 'TEMPORARY_FAILURE', message = '합성 RPC 요청이 실패했습니다.' } = {}) { nextFailure = { code, message }; },
    clearIdempotencyCache() { idempotency.clear(); }
  };
}
