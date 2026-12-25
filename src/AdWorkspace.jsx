import React, { useEffect, useMemo, useState } from 'react';
import { History, Megaphone } from 'lucide-react';
import { AD_STATUSES, advertisingStorageKey, changeAdStatus } from './advertising.js';
import './AdWorkspace.css';

export default function AdWorkspace({ officeId, listings }) {
  const [records, setRecords] = useState({});
  const [selectedId, setSelectedId] = useState('');
  const [status, setStatus] = useState('광고 준비');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    try { const saved=JSON.parse(localStorage.getItem(advertisingStorageKey(officeId))||'{}'); setRecords(saved && typeof saved==='object' && !Array.isArray(saved) ? saved : {}); }
    catch { setError('광고 이력을 읽지 못했습니다.'); }
  }, [officeId]);
  const selected = listings.find(x=>x.id===selectedId) ?? null;
  const rows = useMemo(()=>listings.map(listing=>({listing,record:records[listing.id]??{status:'미등록',history:[]}})),[listings,records]);
  function save(next) {
    try { localStorage.setItem(advertisingStorageKey(officeId),JSON.stringify(next)); setRecords(next); setError(''); }
    catch { setError('브라우저 저장에 실패했습니다.'); }
  }
  function update(event) {
    event.preventDefault();
    try {
      const next=changeAdStatus(records,selectedId,status,note,'ad-event-'+globalThis.crypto.randomUUID());
      save(next); setNote('');
    } catch(reason) { setError(reason.message); }
  }
  return <section className="panel ad-workspace">
    <div className="panel-head"><div><h2>매물 광고 상태</h2><p>광고 진행 상태와 변경 이력을 사무소별로 관리합니다.</p></div><Megaphone size={19}/></div>
    <div className="ad-summary">{AD_STATUSES.map(value=><div key={value}><small>{value}</small><b>{rows.filter(row=>row.record.status===value).length}</b></div>)}</div>
    <div className="ad-table-wrap"><table><thead><tr><th>매물</th><th>광고 상태</th><th>이력</th></tr></thead><tbody>{rows.map(({listing,record})=><tr key={listing.id}><td><b>{listing.title}</b><small>{listing.id} · {listing.address}</small></td><td><span className="status review">{record.status}</span></td><td>{record.history.length}건</td></tr>)}</tbody></table></div>
    <form className="ad-update-form" onSubmit={update}>
      <label>대상 매물<select aria-label="광고 상태 변경 매물" value={selectedId} onChange={e=>setSelectedId(e.target.value)} required><option value="">매물 선택</option>{listings.map(x=><option key={x.id} value={x.id}>{x.title}</option>)}</select></label>
      <label>변경 상태<select aria-label="변경할 광고 상태" value={status} onChange={e=>setStatus(e.target.value)}>{AD_STATUSES.map(x=><option key={x}>{x}</option>)}</select></label>
      <label>변경 메모<input maxLength={240} value={note} onChange={e=>setNote(e.target.value)} placeholder="예: 광고 소재 검토 완료"/></label>
      <button className="primary" type="submit" disabled={!selected}>상태 변경 기록</button>
    </form>
    {error&&<p role="alert" className="form-error">{error}</p>}
    <div className="ad-history"><div className="panel-head"><div><h2>광고 변경 이력</h2><p>최신 변경부터 표시합니다.</p></div><History size={18}/></div>
      {selected ? (records[selected.id]?.history??[]).map(event=><article className="ad-history-item" key={event.id}><b>{event.from} → {event.to}</b><small>{new Date(event.changedAt).toLocaleString('ko-KR')}</small>{event.note&&<p>{event.note}</p>}</article>) : <p className="empty">매물을 선택하면 해당 광고 이력을 볼 수 있습니다.</p>}
      {selected && !(records[selected.id]?.history?.length) && <p className="empty">광고 상태 변경 이력이 없습니다.</p>}
    </div>
    <p className="notice">광고 상태는 내부 업무용 시뮬레이션입니다. 외부 부동산 플랫폼 게시·수정·광고비 결제는 실행하지 않습니다.</p>
  </section>;
}
