export const customerListingLinksKey = (officeId) => 'real-office:customer-listing-links:v1:' + officeId;

export function createCustomerListingLink(links, input, customerIds, listingIds, id) {
  const customerId = String(input?.customerId ?? '').trim();
  const listingId = String(input?.listingId ?? '').trim();
  if (!customerIds.includes(customerId)) throw new Error('고객을 선택해 주세요.');
  if (!listingIds.includes(listingId)) throw new Error('매물을 선택해 주세요.');
  if (links.some((link) => link.customerId === customerId && link.listingId === listingId)) {
    throw new Error('이미 연결된 고객과 매물입니다.');
  }
  return [{ id, customerId, listingId, createdAt: new Date().toISOString() }, ...links];
}

export function removeCustomerListingLink(links, id) {
  return links.filter((link) => link.id !== id);
}

export function validCustomerListingLinks(links, customerIds, listingIds) {
  return links.filter((link) => customerIds.includes(link.customerId) && listingIds.includes(link.listingId));
}
