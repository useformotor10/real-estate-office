export const LISTING_TYPES = Object.freeze(['아파트', '오피스텔', '상가', '주택', '사무실', '토지']);
export const DEAL_TYPES = Object.freeze(['매매', '전세', '월세']);
export const LISTING_STATUSES = Object.freeze(['광고중', '검토중', '광고중지']);
const EDITABLE_FIELDS = ['title', 'type', 'deal', 'price', 'address', 'owner'];

function normalizeCoordinatePair(input) {
  const rawLatitude = input.latitude ?? '';
  const rawLongitude = input.longitude ?? '';
  const latitudeEmpty = rawLatitude === null || rawLatitude === undefined || String(rawLatitude).trim() === '';
  const longitudeEmpty = rawLongitude === null || rawLongitude === undefined || String(rawLongitude).trim() === '';
  if (latitudeEmpty && longitudeEmpty) return { latitude: null, longitude: null };
  if (latitudeEmpty || longitudeEmpty) fail('COORDINATE_PAIR_REQUIRED', '위도와 경도를 모두 입력하거나 모두 비워 주세요.');
  const latitude = Number(rawLatitude);
  const longitude = Number(rawLongitude);
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) fail('INVALID_LATITUDE', '위도는 -90 이상 90 이하의 숫자여야 합니다.');
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) fail('INVALID_LONGITUDE', '경도는 -180 이상 180 이하의 숫자여야 합니다.');
  return { latitude, longitude };
}

function fail(code, message) {
  const error = new Error(message);
  error.code = code;
  throw error;
}

function normalizeListing(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) fail('INVALID_INPUT', '매물 정보 형식이 올바르지 않습니다.');
  const normalized = {};
  for (const field of EDITABLE_FIELDS) {
    const value = input[field] ?? '';
    if (typeof value !== 'string') fail('INVALID_FIELD', field + ' 값은 문자열이어야 합니다.');
    normalized[field] = value.trim();
  }
  if (!normalized.title) fail('TITLE_REQUIRED', '매물명을 입력해 주세요.');
  if (normalized.title.length > 120) fail('TITLE_TOO_LONG', '매물명은 120자 이내로 입력해 주세요.');
  if (!LISTING_TYPES.includes(normalized.type)) fail('INVALID_TYPE', '지원하지 않는 매물 유형입니다.');
  if (!DEAL_TYPES.includes(normalized.deal)) fail('INVALID_DEAL', '지원하지 않는 거래 유형입니다.');
  if (!normalized.owner) fail('OWNER_REQUIRED', '담당 직원을 선택해 주세요.');
  if (normalized.owner.length > 40) fail('OWNER_TOO_LONG', '담당 직원 이름은 40자 이내로 입력해 주세요.');
  if (normalized.price.length > 80) fail('PRICE_TOO_LONG', '가격 정보는 80자 이내로 입력해 주세요.');
  if (normalized.address.length > 200) fail('ADDRESS_TOO_LONG', '주소는 200자 이내로 입력해 주세요.');
  return { ...normalized, ...normalizeCoordinatePair(input) };
}

function assertListings(listings) {
  if (!Array.isArray(listings)) fail('INVALID_COLLECTION', '매물 목록 형식이 올바르지 않습니다.');
}

export function createListing(listings, input, id) {
  assertListings(listings);
  if (typeof id !== 'string' || !id.trim()) fail('INVALID_ID', '매물 ID가 필요합니다.');
  if (listings.some((item) => item.id === id)) fail('DUPLICATE_ID', '이미 사용 중인 매물 ID입니다.');
  const listing = normalizeListing(input);
  return [{ ...listing, id, status: '검토중', address: listing.address || '주소 미입력' }, ...listings];
}

export function updateListing(listings, id, changes) {
  assertListings(listings);
  const index = listings.findIndex((item) => item.id === id);
  if (index < 0) fail('LISTING_NOT_FOUND', '수정할 매물을 찾을 수 없습니다.');
  const updated = { ...listings[index], ...normalizeListing({ ...listings[index], ...changes }) };
  return listings.map((item, itemIndex) => itemIndex === index ? updated : item);
}

export function changeListingStatus(listings, id, status) {
  assertListings(listings);
  if (!LISTING_STATUSES.includes(status)) fail('INVALID_STATUS', '지원하지 않는 매물 상태입니다.');
  if (!listings.some((item) => item.id === id)) fail('LISTING_NOT_FOUND', '상태를 변경할 매물을 찾을 수 없습니다.');
  return listings.map((item) => item.id === id ? { ...item, status } : item);
}

export function deleteListing(listings, id) {
  assertListings(listings);
  if (!listings.some((item) => item.id === id)) fail('LISTING_NOT_FOUND', '삭제할 매물을 찾을 수 없습니다.');
  return listings.filter((item) => item.id !== id);
}

export function filterListings(listings, { query = '', status = '전체' } = {}) {
  assertListings(listings);
  const normalizedQuery = String(query).trim().toLocaleLowerCase('ko-KR');
  return listings.filter((item) => {
    const matchesStatus = status === '전체' || item.status === status;
    const searchable = [item.title, item.id, item.address, item.owner].join(' ').toLocaleLowerCase('ko-KR');
    return matchesStatus && searchable.includes(normalizedQuery);
  });
}
