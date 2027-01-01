export const customerListingLinksKey = (officeId) => 'real-office:customer-listing-links:v1:' + officeId;

export function createCustomerListingLink(links, input, customerIds, listingIds, id) {
  const customerId = String(input?.customerId ?? '').trim();
  const listingId = String(input?.listingId ?? '').trim();
  if (!customerIds.includes(customerId)) throw new Error('고객을 선택해 주세요.');
  if (!listingIds.includes(listingId)) throw new Error('매물을 선택해 주세요.');
  if (links.some((link) => link.customerId === customerId && link.listingId === listingId)) {
    throw new Error('이미 연결된 고객과 매물입니다.');
  }
  const createdAt = new Date().toISOString();
  return [{ id, customerId, listingId, status: '관심', createdAt, updatedAt: createdAt, endedAt: null, history: [{ id: id + '-created', from: null, to: '관심', note: '관심 매물 연결', createdAt }] }, ...links];
}

export function removeCustomerListingLink(links, id) {
  return links.filter((link) => link.id !== id);
}

export function validCustomerListingLinks(links, customerIds, listingIds) {
  return links.filter((link) => customerIds.includes(link.customerId) && listingIds.includes(link.listingId));
}


export const CUSTOMER_INTEREST_STATUSES = Object.freeze(['관심', '문의', '방문 예정', '검토 중', '보류', '계약 완료', '관심 종료']);

export function changeCustomerListingStatus(links, id, status, note = '', changedAt = new Date().toISOString()) {
  if (!Array.isArray(links)) throw new TypeError('고객·매물 연결 목록 형식이 올바르지 않습니다.');
  if (!CUSTOMER_INTEREST_STATUSES.includes(status)) throw new Error('올바른 관심 매물 상태를 선택해 주세요.');
  const target = links.find((item) => item.id === id);
  if (!target) throw new Error('고객·매물 연결을 찾을 수 없습니다.');
  const previousStatus = target.status || '관심';
  if (previousStatus === status) return links;
  const history = Array.isArray(target.history) && target.history.length ? target.history : [{
    id: id + '-created', from: null, to: previousStatus, note: '관심 매물 연결', createdAt: target.createdAt
  }];
  const entry = { id: id + '-history-' + (history.length + 1), from: previousStatus, to: status, note: String(note ?? '').trim().slice(0, 240), createdAt: changedAt };
  return links.map((item) => item.id === id ? { ...item, status, updatedAt: changedAt, endedAt: status === '관심 종료' ? changedAt : null, history: [...history, entry] } : item);
}

export function activeCustomerListingLinks(links) {
  return links.filter((item) => (item.status || '관심') !== '관심 종료');
}
