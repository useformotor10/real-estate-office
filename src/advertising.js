export const advertisingStorageKey = (officeId) => 'real-office:advertising:v1:' + officeId;
export const AD_STATUSES = ['광고 준비', '광고중', '광고중지', '종료'];

export function changeAdStatus(records, listingId, status, note = '', id = 'ad-event-' + Date.now(), changedAt = new Date().toISOString()) {
  if (!String(listingId ?? '').trim()) throw new Error('매물을 선택해 주세요.');
  if (!AD_STATUSES.includes(status)) throw new Error('올바른 광고 상태를 선택해 주세요.');
  const current = records[listingId] ?? { listingId, status: '미등록', history: [] };
  if (current.status === status) return records;
  const event = { id, from: current.status, to: status, note: String(note).trim(), changedAt };
  return { ...records, [listingId]: { listingId, status, history: [event, ...current.history] } };
}

export function removeAdListing(records, listingId) {
  const next = { ...records };
  delete next[listingId];
  return next;
}
