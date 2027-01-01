import React, { useEffect, useMemo, useState } from 'react';
import { Link2, Trash2 } from 'lucide-react';
import { customerStorageKey } from './customers.js';
import { createCustomerListingLink, customerListingLinksKey, removeCustomerListingLink, validCustomerListingLinks } from './customerListingLinks.js';
import './CustomerListingLinks.css';

export default function CustomerListingLinks({ officeId, listings }) {
  const [customers, setCustomers] = useState([]);
  const [links, setLinks] = useState([]);
  const [customerId, setCustomerId] = useState('');
  const [listingId, setListingId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  useEffect(() => {
    try {
      const customerData = JSON.parse(localStorage.getItem(customerStorageKey(officeId)) || 'null');
      setCustomers(Array.isArray(customerData?.customers) ? customerData.customers : [
        { id: 'demo-customer-1', name: '테스트 고객 A' },
        { id: 'demo-customer-2', name: '테스트 고객 B' }
      ]);
      const saved = JSON.parse(localStorage.getItem(customerListingLinksKey(officeId)) || '[]');
      setLinks(Array.isArray(saved) ? saved : []);
    } catch { setError('저장된 연결 정보를 읽지 못했습니다.'); }
    function syncCustomers(event) {
      if (event.detail?.officeId !== officeId || !Array.isArray(event.detail.customers)) return;
      setCustomers(event.detail.customers);
      setCustomerId(current => event.detail.customers.some(item => item.id === current) ? current : '');
    }
    window.addEventListener('real-office:customers-updated', syncCustomers);
    return () => window.removeEventListener('real-office:customers-updated', syncCustomers);
  }, [officeId]);
  const validLinks = useMemo(() => validCustomerListingLinks(links, customers.map(x => x.id), listings.map(x => x.id)), [links, customers, listings]);
  function persist(next, successMessage = '') {
    try {
      localStorage.setItem(customerListingLinksKey(officeId), JSON.stringify(next));
      setLinks(next); setError(''); setNotice(successMessage); return true;
    } catch { setNotice(''); setError('브라우저 저장에 실패했습니다.'); return false; }
  }
  function addLink(event) {
    event.preventDefault();
    try {
      const next = createCustomerListingLink(validLinks, { customerId, listingId }, customers.map(x => x.id), listings.map(x => x.id), 'link-' + (globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + '-' + Math.random().toString(36).slice(2)));
      if (persist(next, '고객과 매물을 연결했습니다.')) setListingId('');
    } catch (reason) { setNotice(''); setError(reason.message); }
  }
  const customerName = id => customers.find(x => x.id === id)?.name ?? '삭제된 고객';
  const listingName = id => listings.find(x => x.id === id)?.title ?? '삭제된 매물';
  return <section className="panel customer-listing-links">
    <div className="panel-head"><div><h2>고객 · 매물 연결</h2><p>고객의 관심 매물과 담당 매물을 연결합니다.</p></div><Link2 size={18}/></div>
    <form className="link-form" onSubmit={addLink}>
      <label>고객<select aria-label="연결할 고객" value={customerId} onChange={e=>setCustomerId(e.target.value)} required><option value="">고객 선택</option>{customers.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
      <label>매물<select aria-label="연결할 매물" value={listingId} onChange={e=>setListingId(e.target.value)} required><option value="">매물 선택</option>{listings.map(x=><option key={x.id} value={x.id}>{x.title} · {x.id}</option>)}</select></label>
      <button className="primary" type="submit" disabled={!customers.length || !listings.length}>연결 저장</button>
    </form>
    {error && <p role="alert" className="form-error">{error}</p>}
    {notice && <p role="status" className="link-feedback">{notice}</p>}
    <div className="link-list">{validLinks.map(link=><div className="link-row" key={link.id}><span><b>{customerName(link.customerId)}</b><small>↔ {listingName(link.listingId)}</small></span><button type="button" className="row-action danger" aria-label={customerName(link.customerId)+' 연결 삭제'} onClick={()=>persist(removeCustomerListingLink(validLinks, link.id), '고객·매물 연결을 삭제했습니다.')}><Trash2 size={14}/></button></div>)}
    {!validLinks.length && <p className="empty">연결된 고객·매물이 없습니다.</p>}</div>
    <p className="notice">연결 정보는 이 브라우저의 사무소별 합성 POC 데이터입니다. 고객·매물 원본을 삭제해도 연결 기록은 자동 동기화되지 않으며, 화면에서는 유효한 연결만 표시합니다.</p>
  </section>;
}
