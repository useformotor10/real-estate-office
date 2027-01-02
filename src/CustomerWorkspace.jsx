import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Search, MessageSquare, Users, CalendarClock, AlertCircle, CheckCircle2, Clock3, MapPin } from 'lucide-react';
import { createNaverMapSearchUrl } from './mapLinks.js';
import { createConsultation, completeConsultationFollowUp, createCustomer, customerStorageKey, searchCustomers } from './customers.js';
import { changeCustomerListingStatus, customerListingLinksKey, validCustomerListingLinks, CUSTOMER_INTEREST_STATUSES } from './customerListingLinks.js';
import { buildCustomerTimeline } from './customerTimeline.js';
import './CustomerWorkspace.css';

const seedCustomers = [
  { id: 'demo-customer-1', name: '테스트 고객 A', phone: '010-0000-0001', type: '매수', interest: '해운대구 아파트', memo: '합성 시연 데이터', createdAt: '2026-12-20T09:00:00.000Z' },
  { id: 'demo-customer-2', name: '테스트 고객 B', phone: '010-0000-0002', type: '임대', interest: '수영구 상가', memo: '합성 시연 데이터', createdAt: '2026-12-21T09:00:00.000Z' }
];

function readData(officeId) {
  try {
    const saved = JSON.parse(localStorage.getItem(customerStorageKey(officeId)) || 'null');
    return { customers: Array.isArray(saved?.customers) ? saved.customers : seedCustomers, consultations: Array.isArray(saved?.consultations) ? saved.consultations : [] };
  } catch { return { customers: seedCustomers, consultations: [] }; }
}

function readCustomerLinks(officeId) {
  try { const saved = JSON.parse(localStorage.getItem(customerListingLinksKey(officeId)) || '[]'); return Array.isArray(saved) ? saved : []; }
  catch { return []; }
}

function localDateKey(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

function createId(prefix) {
  return prefix + (globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + '-' + Math.random().toString(36).slice(2));
}

export default function CustomerWorkspace({ officeId, userName, listings = [] }) {
  const [data, setData] = useState(() => readData(officeId));
  const [customerLinks, setCustomerLinks] = useState(() => readCustomerLinks(officeId));
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState('demo-customer-1');
  const [showCustomerForm, setShowCustomerForm] = useState(false);
  const [showConsultationForm, setShowConsultationForm] = useState(false);
  const [error, setError] = useState('');
  const [customerForm, setCustomerForm] = useState({ name: '', phone: '', type: '매수', interest: '', memo: '' });
  const [consultationForm, setConsultationForm] = useState({ customerId: 'demo-customer-1', method: '전화', note: '', followUp: '', listingId: '' });
  const visible = useMemo(() => searchCustomers(data.customers, query), [data.customers, query]);
  const selected = data.customers.find((item) => item.id === selectedId) ?? visible[0] ?? null;
  const selectedLinks = validCustomerListingLinks(customerLinks, data.customers.map(item => item.id), listings.map(item => item.id)).filter(link => link.customerId === selected?.id);
  const consultationListingLinks = validCustomerListingLinks(customerLinks, data.customers.map(item => item.id), listings.map(item => item.id))
    .filter(link => link.customerId === consultationForm.customerId && link.status !== '관심 종료');
  const timeline = buildCustomerTimeline({ consultations: data.consultations.filter(item => item.customerId === selected?.id), customerLinks: selectedLinks, listings });
  const today = localDateKey();
  const followUps = useMemo(() => data.consultations
    .filter((item) => item.followUp && !item.followUpCompletedAt && data.customers.some((customer) => customer.id === item.customerId))
    .slice().sort((a, b) => a.followUp.localeCompare(b.followUp) || b.createdAt.localeCompare(a.createdAt)), [data.consultations, data.customers]);
  const overdueCount = followUps.filter((item) => item.followUp < today).length;
  const todayCount = followUps.filter((item) => item.followUp === today).length;

  useEffect(() => {
    function syncLinks(event) { if (event.detail?.officeId === officeId && Array.isArray(event.detail.links)) setCustomerLinks(event.detail.links); }
    window.addEventListener('real-office:customer-listing-links-updated', syncLinks);
    return () => window.removeEventListener('real-office:customer-listing-links-updated', syncLinks);
  }, [officeId]);

  function persistCustomerLinks(next) {
    try {
      localStorage.setItem(customerListingLinksKey(officeId), JSON.stringify(next));
      setCustomerLinks(next);
      window.dispatchEvent(new CustomEvent('real-office:customer-listing-links-updated', { detail: { officeId, links: next } }));
      setError('');
    } catch { setError('관심 매물 상태를 저장하지 못했습니다.'); }
  }

  function updateInterestStatus(linkId, status) {
    try { persistCustomerLinks(changeCustomerListingStatus(customerLinks, linkId, status)); }
    catch (reason) { setError(reason.message); }
  }

  function persist(next) {
    try {
      localStorage.setItem(customerStorageKey(officeId), JSON.stringify(next));
      setData(next);
      window.dispatchEvent(new CustomEvent('real-office:customers-updated', { detail: { officeId, customers: next.customers } }));
      setError(''); return true;
    } catch { setError('브라우저 저장에 실패했습니다. 변경 사항을 저장하지 못했습니다.'); return false; }
  }

  function changeSearch(value) {
    setQuery(value);
    const matches = searchCustomers(data.customers, value);
    if (!matches.some((item) => item.id === selectedId)) setSelectedId(matches[0]?.id ?? '');
  }

  function selectCustomer(id) {
    setQuery('');
    setSelectedId(id);
  }

  function finishFollowUp(id) {
    try {
      const nextLogs = completeConsultationFollowUp(data.consultations, id);
      persist({ ...data, consultations: nextLogs });
    } catch (reason) { setError(reason.message); }
  }

  function saveCustomer(event) {
    event.preventDefault();
    try {
      const nextCustomers = createCustomer(data.customers, customerForm, createId('customer-'));
      if (!persist({ ...data, customers: nextCustomers })) return;
      setSelectedId(nextCustomers[0].id); setQuery('');
      setCustomerForm({ name: '', phone: '', type: '매수', interest: '', memo: '' }); setShowCustomerForm(false);
    } catch (reason) { setError(reason.message); }
  }

  function saveConsultation(event) {
    event.preventDefault();
    try {
      const nextLogs = createConsultation(data.consultations, consultationForm, createId('consult-'), data.customers.map((item) => item.id), listings.map((item) => item.id));
      if (!persist({ ...data, consultations: nextLogs })) return;
      setSelectedId(consultationForm.customerId); setQuery('');
      setConsultationForm({ ...consultationForm, note: '', followUp: '', listingId: '' }); setShowConsultationForm(false);
    } catch (reason) { setError(reason.message); }
  }

  return <section className="customer-workspace">
    <div className="customer-toolbar">
      <div className="searchbox"><Search size={17}/><input aria-label="고객 검색" placeholder="고객명, 연락처, 관심 유형 검색" value={query} onChange={(event) => changeSearch(event.target.value)}/></div>
      <button className="secondary" onClick={() => { setError(''); setConsultationForm({ ...consultationForm, customerId: selected?.id ?? data.customers[0]?.id ?? '', listingId: '' }); setShowConsultationForm(true); }} disabled={!data.customers.length}><MessageSquare size={15}/> 상담 기록</button>
      <button className="primary" onClick={() => { setError(''); setShowCustomerForm(true); }}><Plus size={15}/> 고객 등록</button>
    </div>

    <div className="customer-summary" aria-label="고객 및 후속 연락 요약">
      <div><span>전체 고객</span><b>{data.customers.length}명</b><small>현재 사무소</small></div>
      <div><span>오늘 연락 예정</span><b>{todayCount}건</b><small>오늘 처리할 후속 연락</small></div>
      <div className={overdueCount ? 'overdue' : ''}><span>기한 경과</span><b>{overdueCount}건</b><small>확인이 필요한 연락</small></div>
    </div>

    <div className="customer-grid">
      <section className="panel customer-list"><div className="panel-head"><div><h2>고객 목록</h2><p>{visible.length}명 표시 · 사무소별 브라우저 저장</p></div><Users size={18}/></div>
        {visible.map((item) => <button key={item.id} className={'customer-item '+(selected?.id===item.id?'selected':'')} aria-pressed={selected?.id===item.id} onClick={() => selectCustomer(item.id)}><span className="customer-avatar">{item.name.slice(0,1)}</span><span><b>{item.name}</b><small>{item.type} · {item.interest || '관심 매물 미입력'}</small></span><small>{data.consultations.filter((log)=>log.customerId===item.id).length}회</small></button>)}
        {!visible.length&&<div className="empty">검색 결과가 없습니다.</div>}
      </section>
      <section className="panel customer-detail">
        {selected ? <>
          <div className="panel-head"><div><h2>{selected.name}</h2><p>{selected.type} 고객 · {selected.phone || '연락처 미입력'}</p></div><span className="status review">POC 데이터</span></div>
          <div className="customer-info"><b>관심 조건</b><span>{selected.interest || '미입력'}</span><b>메모</b><span>{selected.memo || '메모 없음'}</span></div>
          <section className="customer-interest" aria-label="고객 관심 매물 현황">
            <div className="panel-head consultation-heading"><div><h2>관심 매물 현황</h2><p>매물별 현재 상태를 변경하면 고객 활동 타임라인에 이력이 추가됩니다.</p></div><span className="count-pill">{selectedLinks.length}건</span></div>
            {selectedLinks.map(link => {
              const listing = listings.find(item => item.id === link.listingId);
              return <article className="customer-interest-item" key={link.id}>
                <div className="customer-interest-head"><div><b>{listing?.title || '매물 정보 없음'}</b><small>{[listing?.type, listing?.deal, listing?.price, listing?.address].filter(Boolean).join(' · ')}</small>{listing && createNaverMapSearchUrl(listing) ? <a className="map-link" href={createNaverMapSearchUrl(listing)} target="_blank" rel="noopener noreferrer" aria-label={listing.title+" 네이버 지도에서 열기"}><MapPin size={12}/> 네이버 지도 열기</a> : <span className="map-link-disabled" aria-label={(listing?.title || '연결 매물')+" 지도 위치 정보 없음"}>주소·좌표 없음 · 위치 정보 필요</span>}</div>
                  <label><span className="visually-hidden">관심 상태</span><select aria-label={(listing?.title || '연결 매물')+' 관심 상태'} value={link.status || '관심'} onChange={event=>updateInterestStatus(link.id,event.target.value)}>{CUSTOMER_INTEREST_STATUSES.map(status=><option key={status}>{status}</option>)}</select></label>
                </div>
              </article>;
            })}
            {!selectedLinks.length && <div className="empty">연결된 관심 매물이 없습니다. 아래 고객·매물 연결에서 매물을 추가해 주세요.</div>}
          </section>
          <section className="customer-activity-timeline" aria-label="고객 활동 타임라인">
            <div className="panel-head consultation-heading"><div><h2>고객 활동 타임라인</h2><p>상담, 후속 연락, 관심 매물 연결과 상태 변경을 실제 발생 시각 순으로 확인합니다.</p></div><span className="count-pill">{timeline.length}건</span></div>
            {timeline.length ? <ol className="activity-timeline">{timeline.map(event => <li className="activity-event" data-event-type={event.type} key={event.id}>
              <span className={'activity-marker '+event.type} aria-hidden="true">{event.label}</span>
              <div className="activity-content"><div className="activity-heading"><b>{event.title}</b><time dateTime={event.occurredAt}>{new Date(event.occurredAt).toLocaleString('ko-KR')}</time></div><p>{event.description}</p></div>
            </li>)}</ol> : <div className="empty">아직 고객 활동이 없습니다. 상담을 기록하거나 관심 매물을 연결해 보세요.</div>}
          </section>
          <button className="primary consultation-add" onClick={()=>{setConsultationForm({...consultationForm,customerId:selected.id});setError('');setShowConsultationForm(true);}}><Plus size={15}/> 이 고객 상담 기록 추가</button>
        </> : <div className="empty">{query ? '검색 조건에 맞는 고객이 없습니다.' : '고객을 선택하거나 새로 등록해 주세요.'}</div>}
      </section>
    </div>

    <section className="panel follow-up-panel">
      <div className="panel-head"><div><h2>후속 연락 일정</h2><p>상담 기록에 지정한 날짜 기준 · 처리 우선순위 상위 5건</p></div><CalendarClock size={18}/></div>
      {followUps.slice(0, 5).map((item) => {
        const customer = data.customers.find((entry) => entry.id === item.customerId);
        const linkedListing = item.listingId ? listings.find((listing) => listing.id === item.listingId) : null;
        const linkedInterest = item.listingId ? customerLinks.find((link) => link.customerId === item.customerId && link.listingId === item.listingId) : null;
        const overdue = item.followUp < today;
        const dueToday = item.followUp === today;
        return <div className="follow-up-row" key={item.id}>
          <button className="follow-up-main" onClick={() => selectCustomer(item.customerId)} aria-label={customer?.name + ' 고객 상담 상세 보기'}>
            <span className={'follow-up-icon '+(overdue ? 'overdue' : dueToday ? 'today' : '')}>{overdue ? <AlertCircle size={16}/> : dueToday ? <Clock3 size={16}/> : <CheckCircle2 size={16}/>}</span>
            <span className="follow-up-copy"><b>{customer?.name}</b><small>{item.method} 상담 · {item.note}{linkedListing ? ' · 매물: ' + linkedListing.title + (linkedInterest?.status ? ' · ' + linkedInterest.status : '') : ' · 연결 매물 없음'}</small></span>
            <span className={'follow-up-date '+(overdue ? 'overdue' : dueToday ? 'today' : '')}>{overdue ? '지연' : dueToday ? '오늘' : '예정'} · {item.followUp}</span>
          </button>
          <button className="follow-up-complete" onClick={() => finishFollowUp(item.id)} aria-label={customer?.name + ' 후속 연락 완료 처리'}>완료 처리</button>
        </div>;
      })}
      {!followUps.length && <div className="empty">등록된 후속 연락 일정이 없습니다. 상담 기록에 날짜를 지정해 보세요.</div>}
    </section>

    <div className="notice"><AlertCircle size={15}/><span>데모 고객은 모두 합성 데이터입니다. 정보는 현재 브라우저와 사무소 범위에만 저장되며 서버 동기화·백업·실제 고객정보 운영을 지원하지 않습니다. 담당자: {userName}</span></div>
    {error&&<p role="alert" className="form-error">{error}</p>}
    {showCustomerForm&&<div className="modal-backdrop" onClick={()=>setShowCustomerForm(false)}><form className="modal" role="dialog" aria-modal="true" aria-labelledby="customer-form-title" onSubmit={saveCustomer} onClick={(event)=>event.stopPropagation()}><div className="modal-head"><div><h2 id="customer-form-title">고객 등록</h2><p>합성 정보만 입력해 업무 흐름을 검증합니다.</p></div><button type="button" className="icon-btn" aria-label="고객 등록 닫기" onClick={()=>setShowCustomerForm(false)}>×</button></div>
      <label>고객명<input required maxLength={80} value={customerForm.name} onChange={(event)=>setCustomerForm({...customerForm,name:event.target.value})} placeholder="예: 테스트 고객 C"/></label>
      <label>연락처<input maxLength={40} value={customerForm.phone} onChange={(event)=>setCustomerForm({...customerForm,phone:event.target.value})} placeholder="예: 010-0000-0003"/></label>
      <label>고객 유형<select value={customerForm.type} onChange={(event)=>setCustomerForm({...customerForm,type:event.target.value})}><option>매수</option><option>매도</option><option>임대</option><option>임차</option><option>기타</option></select></label>
      <label>관심 조건<input maxLength={160} value={customerForm.interest} onChange={(event)=>setCustomerForm({...customerForm,interest:event.target.value})} placeholder="예: 해운대구 아파트"/></label>
      <label>메모<input maxLength={1000} value={customerForm.memo} onChange={(event)=>setCustomerForm({...customerForm,memo:event.target.value})} placeholder="합성 메모"/></label>
      {error&&<p role="alert" className="form-error">{error}</p>}<div className="modal-actions"><button type="button" className="secondary" onClick={()=>setShowCustomerForm(false)}>취소</button><button className="primary" type="submit">고객 저장</button></div>
    </form></div>}
    {showConsultationForm&&<div className="modal-backdrop" onClick={()=>setShowConsultationForm(false)}><form className="modal" role="dialog" aria-modal="true" aria-labelledby="consultation-form-title" onSubmit={saveConsultation} onClick={(event)=>event.stopPropagation()}><div className="modal-head"><div><h2 id="consultation-form-title">상담 기록 등록</h2><p>상담 내용과 후속 연락 예정일을 기록합니다.</p></div><button type="button" className="icon-btn" aria-label="상담 기록 닫기" onClick={()=>setShowConsultationForm(false)}>×</button></div>
      <label>고객<select value={consultationForm.customerId} onChange={(event)=>setConsultationForm({...consultationForm,customerId:event.target.value,listingId:''})}>{data.customers.map((item)=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label>관심 매물 (선택)<select aria-label="상담 관심 매물" value={consultationForm.listingId} onChange={(event)=>setConsultationForm({...consultationForm,listingId:event.target.value})}><option value="">매물 연결 안 함</option>{consultationListingLinks.map(link=>{const listing=listings.find(item=>item.id===link.listingId);return listing?<option key={link.id} value={listing.id}>{listing.title} · {link.status}</option>:null;})}</select><small className="field-hint">선택한 고객에게 연결된 관심 매물만 표시합니다.</small></label>
      <label>상담 방법<select value={consultationForm.method} onChange={(event)=>setConsultationForm({...consultationForm,method:event.target.value})}><option>전화</option><option>문자</option><option>방문</option><option>기타</option></select></label>
      <label>상담 내용<input required maxLength={2000} value={consultationForm.note} onChange={(event)=>setConsultationForm({...consultationForm,note:event.target.value})} placeholder="합성 상담 내용을 입력해 주세요."/></label>
      <label>후속 연락 예정일<input type="date" value={consultationForm.followUp} onChange={(event)=>setConsultationForm({...consultationForm,followUp:event.target.value})}/></label>
      {error&&<p role="alert" className="form-error">{error}</p>}<div className="modal-actions"><button type="button" className="secondary" onClick={()=>setShowConsultationForm(false)}>취소</button><button className="primary" type="submit">상담 저장</button></div>
    </form></div>}
  </section>;
}
