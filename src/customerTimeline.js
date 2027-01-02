const validTimestamp = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

export function buildCustomerTimeline({ consultations = [], customerLinks = [], listings = [] } = {}) {
  const events = [];
  const listingById = new Map(listings.map((listing) => [listing.id, listing]));
  const linkByCustomerAndListing = new Map(customerLinks.map((link) => [link.customerId + ':' + link.listingId, link]));
  const consultationContext = (consultation) => {
    if (!consultation.listingId) return '';
    const listing = listingById.get(consultation.listingId);
    const link = linkByCustomerAndListing.get(consultation.customerId + ':' + consultation.listingId);
    return ' · 관심 매물: ' + (listing?.title || '매물 정보 없음') + (link?.status ? ' · 현재 상태 ' + link.status : '');
  };
  const add = (event) => {
    const occurredAt = validTimestamp(event.occurredAt);
    if (occurredAt) events.push({ ...event, occurredAt });
  };

  for (const consultation of consultations) {
    const method = consultation.method || '기타';
    add({
      id: 'consultation:' + consultation.id,
      type: 'consultation',
      label: '상담',
      title: method + ' 상담',
      description: String(consultation.note || '상담 내용 없음') + consultationContext(consultation),
      occurredAt: consultation.createdAt
    });
    if (consultation.followUp) {
      add({
        id: 'follow-up-scheduled:' + consultation.id,
        type: 'follow-up-scheduled',
        label: '후속 예정',
        title: '후속 연락 예약',
        description: '예정일 ' + consultation.followUp + ' · ' + method + ' 상담에서 등록' + consultationContext(consultation),
        occurredAt: consultation.createdAt
      });
    }
    if (consultation.followUpCompletedAt) {
      add({
        id: 'follow-up-completed:' + consultation.id,
        type: 'follow-up-completed',
        label: '후속 완료',
        title: '후속 연락 완료',
        description: '예정일 ' + (consultation.followUp || '미지정') + '에 대한 후속 연락을 완료했습니다.' + consultationContext(consultation),
        occurredAt: consultation.followUpCompletedAt
      });
    }
  }

  for (const link of customerLinks) {
    const listing = listingById.get(link.listingId);
    const history = Array.isArray(link.history) && link.history.length
      ? link.history
      : [{ id: link.id + '-legacy', from: null, to: link.status || '관심', note: '기존 연결', createdAt: link.createdAt }];
    for (const [index, entry] of history.entries()) {
      const connected = !entry.from && entry.to === '관심';
      const statusText = entry.from ? entry.from + ' → ' + entry.to : entry.to;
      add({
        id: 'listing-history:' + link.id + ':' + (entry.id || index),
        type: connected ? 'listing-connected' : 'listing-status',
        label: connected ? '매물 연결' : '매물 상태',
        title: connected ? '관심 매물 연결' : '관심 매물 상태 변경',
        description: (listing?.title || '매물 정보 없음') + ' · ' + statusText + (entry.note ? ' · ' + entry.note : ''),
        occurredAt: entry.createdAt || link.createdAt
      });
    }
  }

  return events.sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt) || a.id.localeCompare(b.id));
}
