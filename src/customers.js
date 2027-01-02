export const customerStorageKey = (officeId) => 'real-office:customers:v1:' + officeId;

const CUSTOMER_TYPES = ['매수', '매도', '임대', '임차', '기타'];
const CONTACT_METHODS = ['전화', '문자', '방문', '기타'];

export function normalizeCustomer(input, id) {
  const name = String(input?.name ?? '').trim();
  if (!name) throw Object.assign(new Error('고객명을 입력해 주세요.'), { code: 'CUSTOMER_NAME_REQUIRED' });
  if (name.length > 80) throw Object.assign(new Error('고객명은 80자 이내로 입력해 주세요.'), { code: 'CUSTOMER_NAME_TOO_LONG' });
  const type = String(input?.type ?? '기타');
  if (!CUSTOMER_TYPES.includes(type)) throw Object.assign(new Error('올바른 고객 유형을 선택해 주세요.'), { code: 'INVALID_CUSTOMER_TYPE' });
  return { id, name, phone: String(input?.phone ?? '').trim().slice(0, 40), type, interest: String(input?.interest ?? '').trim().slice(0, 160), memo: String(input?.memo ?? '').trim().slice(0, 1000), createdAt: input?.createdAt ?? new Date().toISOString() };
}

export function createCustomer(customers, input, id) {
  if (!Array.isArray(customers)) throw new TypeError('고객 목록 형식이 올바르지 않습니다.');
  if (customers.some((item) => item.id === id)) throw Object.assign(new Error('이미 사용 중인 고객 ID입니다.'), { code: 'DUPLICATE_CUSTOMER_ID' });
  return [normalizeCustomer(input, id), ...customers];
}

export function createConsultation(consultations, input, id, customerIds, listingIds = []) {
  if (!Array.isArray(consultations)) throw new TypeError('상담 목록 형식이 올바르지 않습니다.');
  if (!customerIds.includes(input?.customerId)) throw Object.assign(new Error('상담할 고객을 선택해 주세요.'), { code: 'CUSTOMER_NOT_FOUND' });
  const note = String(input?.note ?? '').trim();
  if (!note) throw Object.assign(new Error('상담 내용을 입력해 주세요.'), { code: 'CONSULTATION_NOTE_REQUIRED' });
  if (note.length > 2000) throw Object.assign(new Error('상담 내용은 2,000자 이내로 입력해 주세요.'), { code: 'CONSULTATION_NOTE_TOO_LONG' });
  const method = String(input?.method ?? '전화');
  if (!CONTACT_METHODS.includes(method)) throw Object.assign(new Error('올바른 상담 방법을 선택해 주세요.'), { code: 'INVALID_CONTACT_METHOD' });
  const followUp = String(input?.followUp ?? '');
  if (followUp && !/^\d{4}-\d{2}-\d{2}$/.test(followUp)) throw Object.assign(new Error('후속 연락 날짜를 확인해 주세요.'), { code: 'INVALID_FOLLOW_UP' });
  const listingId = String(input?.listingId ?? '').trim();
  if (listingId && listingIds.length && !listingIds.includes(listingId)) throw Object.assign(new Error('선택한 관심 매물을 확인해 주세요.'), { code: 'LISTING_NOT_FOUND' });
  return [{ id, customerId: input.customerId, method, note, followUp, ...(listingId ? { listingId } : {}), createdAt: new Date().toISOString() }, ...consultations];
}

export function searchCustomers(customers, query = '') {
  const needle = String(query).trim().toLocaleLowerCase();
  if (!needle) return [...customers];
  return customers.filter((item) => [item.name, item.phone, item.type, item.interest].some((value) => String(value ?? '').toLocaleLowerCase().includes(needle)));
}


export function completeConsultationFollowUp(consultations, consultationId, completedAt = new Date().toISOString()) {
  if (!Array.isArray(consultations)) throw new TypeError('상담 목록 형식이 올바르지 않습니다.');
  const target = consultations.find((item) => item.id === consultationId);
  if (!target) throw Object.assign(new Error('상담 기록을 찾을 수 없습니다.'), { code: 'CONSULTATION_NOT_FOUND' });
  if (!target.followUp) throw Object.assign(new Error('후속 연락 일정이 등록되지 않은 상담입니다.'), { code: 'FOLLOW_UP_NOT_SCHEDULED' });
  if (target.followUpCompletedAt) return consultations;
  return consultations.map((item) => item.id === consultationId ? { ...item, followUpCompletedAt: completedAt } : item);
}
