import React, { useEffect, useMemo, useRef, useState } from 'react';
import { LayoutDashboard, Building2, Users, MessageSquare, Map, Megaphone, Settings, Search, Plus, Bell, Menu, X, ChevronDown, MapPin, MoreHorizontal, ArrowUpRight, Clock3, CheckCircle2, AlertCircle, Home, SlidersHorizontal, Pencil, Trash2 } from 'lucide-react';

import AuthWorkspace from './AuthWorkspace.jsx';
import CustomerWorkspace from './CustomerWorkspace.jsx';
import CustomerListingLinks from './CustomerListingLinks.jsx';
import AdWorkspace from './AdWorkspace.jsx';
import { createMockAuthAdapter } from './auth.js';
import { createMockListingRepository } from './repositories/listingRepository.js';
import { assertAuthProvider, assertListingRepository } from './providers/contracts.js';
import { filterListings } from './listings.js';
import { createNaverMapSearchUrl } from './mapLinks.js';

const nav = [{label:'업무 홈',icon:LayoutDashboard},{label:'매물 관리',icon:Building2},{label:'고객 관리',icon:Users},{label:'상담 및 문자',icon:MessageSquare},{label:'지도 · 로드뷰',icon:Map},{label:'광고 관리',icon:Megaphone}];

function ListingTable({items,setStatus,onEdit,onDelete,role,userId}) {
 return <div className="table-wrap" role="region" aria-label="매물 목록 가로 스크롤" tabIndex={0}><table><thead><tr><th>매물 정보</th><th>거래 유형</th><th>가격</th><th>담당자</th><th>상태</th><th>관리</th></tr></thead><tbody>
 {items.map(x=>{const canManage=['owner','manager'].includes(role);const canEdit=canManage||x.assignedUserId===userId;return <tr key={x.id}><td><b className="listing-title">{x.title}</b><small className="listing-sub">{x.id} · {x.address}</small>{createNaverMapSearchUrl(x) ? <a className="map-link" href={createNaverMapSearchUrl(x)} target="_blank" rel="noopener noreferrer" aria-label={x.title+" 네이버 지도에서 열기"}><MapPin size={12}/> 지도 열기</a> : <span className="map-link-disabled" aria-label={x.title+" 지도 위치 정보 없음"}>주소·좌표 없음</span>}</td><td>{x.deal}</td><td className="price">{x.price||'미입력'}</td><td>{x.owner}</td><td><span className={'status '+(x.status==='광고중'?'live':x.status==='검토중'?'review':'paused')}>{x.status}</span></td><td><div className="row-actions"><select className="row-select" aria-label={x.title+" 상태 변경"} value={x.status} disabled={!canEdit} onChange={e=>setStatus(x.id,e.target.value)}><option>광고중</option><option>검토중</option><option>광고중지</option></select><button type="button" className="row-action" aria-label={x.title+" 수정"} disabled={!canEdit} onClick={()=>onEdit(x)}><Pencil size={13}/></button>{canManage&&<button type="button" className="row-action danger" aria-label={x.title+" 삭제"} onClick={()=>onDelete(x.id)}><Trash2 size={13}/></button>}</div></td></tr>})}
 </tbody></table></div>;
}

function WorkspaceApp({auth,session,context,offices,onLogout,onSessionExpired,onOfficeChange,onContextChange,repository}){
 const [page,setPage]=useState('업무 홈');
 const activeOfficeIdRef=useRef(context.office.id);
 const pendingMutationRef=useRef(null);
 activeOfficeIdRef.current=context.office.id;
 const [listingState,setListingState]=useState(()=>({officeId:context.office.id,items:[],loaded:false}));
 const listings=listingState.officeId===context.office.id?listingState.items:[];
 useEffect(()=>{
  let active=true;
  setListingState({officeId:context.office.id,items:[],loaded:false});
  const officeId=context.office.id;
  const principal={userId:session.user.id,officeId,role:context.role};
  repository.list(officeId,{principal}).then(items=>{if(active)setListingState({officeId,items,loaded:true});}).catch(()=>{if(active)setStorageWarning(true);});
  return ()=>{active=false;};
 },[context.office.id,context.role,session.user.id,repository]);
 const [storageWarning,setStorageWarning]=useState(false);
 const [query,setQuery]=useState(''),[filter,setFilter]=useState('전체'),[showAdd,setShowAdd]=useState(false),[editingId,setEditingId]=useState(null),[formError,setFormError]=useState(''),[mobileNav,setMobileNav]=useState(false);
 const [isMobileViewport,setIsMobileViewport]=useState(()=>window.matchMedia('(max-width: 700px)').matches);
 const sidebarRef=useRef(null),closeNavButtonRef=useRef(null),mobileMenuButtonRef=useRef(null);
 useEffect(()=>{
  const media=window.matchMedia('(max-width: 700px)');
  const sync=()=>{setIsMobileViewport(media.matches);if(!media.matches)setMobileNav(false);};
  sync();
  media.addEventListener?.('change',sync);
  return ()=>media.removeEventListener?.('change',sync);
 },[]);
 useEffect(()=>{
  if(!isMobileViewport||!mobileNav)return;
  closeNavButtonRef.current?.focus();
  function handleNavigationKeys(event){
   if(event.key==='Escape'){
    event.preventDefault();setMobileNav(false);mobileMenuButtonRef.current?.focus();return;
   }
   if(event.key!=='Tab')return;
   const items=Array.from(sidebarRef.current?.querySelectorAll('button:not([disabled]),select:not([disabled]),a[href],input:not([disabled]),[tabindex]:not([tabindex="-1"])')||[]).filter(item=>!item.hasAttribute('hidden'));
   if(!items.length)return;
   const first=items[0],last=items[items.length-1];
   if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
   else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
  }
  document.addEventListener('keydown',handleNavigationKeys);
  return ()=>document.removeEventListener('keydown',handleNavigationKeys);
 },[isMobileViewport,mobileNav]);
 function closeMobileNavigation(){
  setMobileNav(false);
  if(isMobileViewport)mobileMenuButtonRef.current?.focus();
 }
 function navigateTo(nextPage){
  setPage(nextPage);
  closeMobileNavigation();
 }

 const [form,setForm]=useState({title:'',type:'아파트',deal:'매매',price:'',address:'',latitude:'',longitude:'',owner:session.user.name});
 const visible=useMemo(()=>filterListings(listings,{query,status:filter}),[listings,filter,query]);
 const stats=[{label:'전체 매물',value:listings.length,sub:'현재 관리 중',icon:Building2},{label:'광고 진행',value:listings.filter(x=>x.status==='광고중').length,sub:'내부 광고 상태 기준',icon:Megaphone},{label:'검토 필요',value:listings.filter(x=>x.status==='검토중').length,sub:'확인 후 처리',icon:Clock3},{label:'등록 중지',value:listings.filter(x=>x.status==='광고중지').length,sub:'재검토 가능',icon:AlertCircle}];
 const emptyForm={title:'',type:'아파트',deal:'매매',price:'',address:'',latitude:'',longitude:'',owner:session.user.name};
 function openCreate(){setEditingId(null);setForm(emptyForm);setFormError('');setShowAdd(true);}
 function openEdit(listing){setEditingId(listing.id);setForm({title:listing.title,type:listing.type,deal:listing.deal,price:listing.price||'',address:listing.address==='주소 미입력'?'':listing.address,latitude:listing.latitude??'',longitude:listing.longitude??'',owner:listing.owner});setFormError('');setShowAdd(true);}
 function closeForm(){setShowAdd(false);setEditingId(null);setFormError('');pendingMutationRef.current=null;}
 async function saveListing(e){
  e.preventDefault();
  const officeId=context.office.id;
  const principal={userId:session.user.id,officeId,role:context.role};
  const assignedUserId=({ '김민수':'user-owner','박지현':'user-manager','이준호':'user-agent','최서연':'user-second-owner','정다은':'user-multi-office' })[form.owner];
  const requestFingerprint=JSON.stringify({officeId,editingId,form});
  if(pendingMutationRef.current?.fingerprint!==requestFingerprint){
   pendingMutationRef.current={fingerprint:requestFingerprint,key:'ui-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2))};
  }
  const idempotencyKey=pendingMutationRef.current.key;
  try {
   const nextListings=editingId
    ? await repository.update(officeId,editingId,form,{expectedVersion:listings.find(item=>item.id===editingId)?.version,idempotencyKey,principal})
    : await repository.create(officeId,{...form,assignedUserId,id:'RO-'+Date.now().toString(36).toUpperCase()},{idempotencyKey,principal});
   if(activeOfficeIdRef.current!==officeId)return;
   setListingState({officeId,items:nextListings,loaded:true});setStorageWarning(false);pendingMutationRef.current=null;closeForm();setPage('매물 관리');
  } catch(error){if(activeOfficeIdRef.current===officeId){setStorageWarning(error.code==='STORAGE_FAILURE');setFormError(error.message||'매물 정보를 확인해 주세요.');}}
 }
 async function setStatus(id,status){
  const officeId=context.office.id;const current=listings.find(item=>item.id===id);if(!current)return;
  try{const next=await repository.update(officeId,id,{status},{expectedVersion:current.version,idempotencyKey:'status-'+id+'-'+current.version+'-'+status,principal:{userId:session.user.id,officeId,role:context.role}});if(activeOfficeIdRef.current===officeId){setListingState({officeId,items:next,loaded:true});setStorageWarning(false);}}
  catch(error){if(activeOfficeIdRef.current===officeId){setStorageWarning(error.code==='STORAGE_FAILURE');setFormError(error.message);}}
 }
 async function removeListing(id){
  const target=listings.find(item=>item.id===id);const officeId=context.office.id;
  if(target&&window.confirm('"'+target.title+'" 매물을 삭제할까요?')){
   try{const next=await repository.remove(officeId,id,{expectedVersion:target.version,idempotencyKey:'delete-'+id+'-'+target.version,principal:{userId:session.user.id,officeId,role:context.role}});if(activeOfficeIdRef.current===officeId){setListingState({officeId,items:next,loaded:true});setStorageWarning(false);}}
   catch(error){if(activeOfficeIdRef.current===officeId){setStorageWarning(error.code==='STORAGE_FAILURE');setFormError(error.message);}}
  }
 }
 return <div className="app">
  <aside id="workspace-navigation" ref={sidebarRef} aria-label="업무 메뉴" aria-hidden={isMobileViewport&&!mobileNav} inert={isMobileViewport&&!mobileNav} className={'sidebar '+(mobileNav?'open':'')}><div className="brand"><div className="brand-mark"><Home size={20}/></div><div><b>REAL OFFICE</b><small>부동산 통합 업무 시스템</small></div><button ref={closeNavButtonRef} type="button" className="close-nav" aria-label="메뉴 닫기" onClick={closeMobileNavigation}><X size={18}/></button></div>
   <label className="office-switch"><div className="office-avatar">{context.office.name.slice(0,1)}</div><div><b>접속 사무소</b><small>{context.role} 권한</small></div><select aria-label="업무 사무소 선택" value={context.office.id} onChange={e=>onOfficeChange(e.target.value)}>{offices.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
   <nav aria-label="주 메뉴"><p className="nav-caption">WORKSPACE</p>{nav.map(n=><button key={n.label} className={'nav-item '+(page===n.label?'active':'')} aria-current={page===n.label?'page':undefined} onClick={()=>navigateTo(n.label)}><n.icon size={18}/><span>{n.label}</span>{n.label==='상담 및 문자'&&<i>3</i>}</button>)}
   <p className="nav-caption management">MANAGEMENT</p><button className={'nav-item '+(page==='직원 및 권한'?'active':'')} aria-current={page==='직원 및 권한'?'page':undefined} onClick={()=>navigateTo('직원 및 권한')}><Settings size={18}/><span>직원 및 권한</span></button></nav>
   <div className="sidebar-bottom"><div className="profile"><div className="profile-avatar">{session.user.name.slice(0,1)}</div><div><b>{session.user.name}</b><small>{context.role} · {session.user.email}</small></div><MoreHorizontal size={18}/></div><small className="version">POC 0.1.0 · 테스트 데이터</small></div>
  </aside>
  {mobileNav&&<button type="button" className="scrim" aria-label="메뉴 닫기" onClick={closeMobileNavigation}/>}
  <main className="main"><header className="topbar"><button ref={mobileMenuButtonRef} type="button" className="mobile-menu" aria-label="메뉴 열기" aria-expanded={mobileNav} aria-controls="workspace-navigation" onClick={()=>setMobileNav(true)}><Menu/></button><div className="breadcrumb">{context.office.name} <span>/</span> <b>{page}</b></div><div className="top-actions"><span className="today">MOCK SESSION</span><button type="button" className="secondary" onClick={onSessionExpired}>세션 만료 테스트</button><button type="button" className="secondary" onClick={onLogout}>로그아웃</button><div className="top-avatar">{session.user.name.slice(0,1)}</div></div></header>
   <div className="content"><div className="welcome"><div><div className="eyebrow">OFFICE OVERVIEW</div><h1>{page==='업무 홈'?'안녕하세요, '+session.user.name+'님':page}</h1><p>{page==='업무 홈'?'오늘의 사무소 운영 현황을 확인하고 업무를 이어가세요.':page+' 현황을 확인하고 관리할 수 있습니다.'}</p></div><button className="primary" onClick={openCreate}><Plus size={17}/> 매물 등록</button></div>
   {storageWarning&&<div className="storage-alert" role="alert">브라우저 저장 공간에 기록하지 못했습니다. 변경 사항은 새로고침 후 사라질 수 있습니다.</div>}
   {page==='업무 홈'?<>
    <div className="stats">{stats.map((s,i)=><div className="stat-card" key={s.label}><div className="stat-top"><span>{s.label}</span><div className={'stat-icon c'+i}><s.icon size={18}/></div></div><strong>{s.value}<small>건</small></strong><p>{s.sub}</p></div>)}</div>
    <div className="section-grid"><section className="panel listing-panel"><div className="panel-head"><div><h2>최근 매물</h2><p>최근 등록 및 수정된 매물입니다.</p></div><button className="text-btn" onClick={()=>setPage('매물 관리')}>전체 보기 <ArrowUpRight size={15}/></button></div><ListingTable items={listings.slice(0,4)} setStatus={setStatus} onEdit={openEdit} onDelete={removeListing} role={context.role} userId={session.user.id}/></section>
    <section className="panel task-panel"><div className="panel-head"><div><h2>오늘 확인할 업무</h2><p>처리가 필요한 항목을 확인하세요.</p></div><span className="count-pill">3건</span></div>
    <div className="task"><div className="task-icon amber"><Clock3 size={17}/></div><div><b>신규 매물 정보 검토</b><small>검토중 매물 1건 · 매물 관리</small></div><ChevronDown size={16}/></div>
    <div className="task"><div className="task-icon blue"><MessageSquare size={17}/></div><div><b>고객 후속 연락 확인</b><small>고객 관리에서 후속 연락 일정 확인</small></div><ChevronDown size={16}/></div>
    <div className="task"><div className="task-icon green"><CheckCircle2 size={17}/></div><div><b>광고 상태 점검</b><small>광고중지 매물 1건 · 광고 관리</small></div><ChevronDown size={16}/></div>
    <div className="notice"><AlertCircle size={16}/><span>현재 표시되는 매물은 검증용 샘플 데이터입니다. 매물 변경 사항은 이 브라우저에 저장되며, 아직 직원 간 공유나 서버 백업은 지원하지 않습니다.{storageWarning ? ' 브라우저 저장에 실패했습니다.' : ''}</span></div></section></div>
    <section className="panel quick-panel"><div className="panel-head"><div><h2>빠른 업무</h2><p>자주 사용하는 메뉴로 바로 이동합니다.</p></div></div><div className="quick-grid">
    {[{label:'매물 등록',desc:'새로운 매물 정보 입력',icon:Plus,action:openCreate},{label:'고객 관리',desc:'고객 및 상담 이력 확인',icon:Users,action:()=>setPage('고객 관리')},{label:'지도 · 로드뷰',desc:'위치 및 주변 환경 확인',icon:MapPin,action:()=>setPage('지도 · 로드뷰')},{label:'광고 관리',desc:'매물별 광고 상태 확인',icon:Megaphone,action:()=>setPage('광고 관리')}].map(q=><button key={q.label} onClick={q.action}><q.icon size={19}/><span><b>{q.label}</b><small>{q.desc}</small></span><ArrowUpRight size={15}/></button>)}
    </div></section>
   </>:page==='매물 관리'?<section className="panel full-panel"><div className="toolbar"><div className="searchbox"><Search size={17}/><input aria-label="매물 검색" placeholder="매물명, 주소, 담당자 검색" value={query} onChange={e=>setQuery(e.target.value)}/></div><div className="filter"><SlidersHorizontal size={16}/><select aria-label="매물 상태 필터" value={filter} onChange={e=>setFilter(e.target.value)}><option>전체</option><option>광고중</option><option>검토중</option><option>광고중지</option></select></div><button className="primary" onClick={openCreate}><Plus size={16}/> 매물 등록</button></div><ListingTable items={visible} setStatus={setStatus} onEdit={openEdit} onDelete={removeListing} role={context.role} userId={session.user.id}/>{visible.length===0&&<div className="empty">검색 결과가 없습니다.</div>}<div className="table-foot">총 {visible.length}건 · 현재 브라우저에 저장됩니다. 다른 기기·직원과 공유되지 않습니다.{storageWarning ? ' 저장 공간에 기록하지 못했습니다. 브라우저 저장 공간을 확인하세요.' : ''}</div></section>
   :page==='광고 관리'?<AdWorkspace key={context.office.id} officeId={context.office.id} listings={listings}/>:page==='직원 및 권한'?<AuthWorkspace auth={auth} initialSession={session} onSignedOut={onLogout} onContextChange={onContextChange}/>:page==='고객 관리'?<><CustomerWorkspace key={context.office.id} officeId={context.office.id} userName={session.user.name} listings={listings}/><CustomerListingLinks key={'links-'+context.office.id} officeId={context.office.id} listings={listings}/></>:<section className="panel placeholder"><div className="placeholder-icon"><Settings size={25}/></div><h2>{page} 기능 준비 중</h2><p>{page==='상담 및 문자'?'고객별 상담 이력과 후속 연락 일정은 고객 관리에서 확인할 수 있습니다. 통합 상담함과 실제 문자 발송은 아직 지원하지 않습니다.':'현재는 매물·고객 업무 POC를 검증하고 있습니다. 지도·로드뷰 기능은 무료 공식 데이터와 약관을 확인한 뒤 단계적으로 검토합니다.'}</p><button className="secondary" onClick={()=>setPage('업무 홈')}>업무 홈으로 돌아가기</button></section>}
   <footer>REAL OFFICE <span>·</span> 고객 맞춤형 선행 개발 및 검증본 <span>·</span> 실제 고객 정보 입력 금지</footer></div>
  </main>
  {showAdd&&<div className="modal-backdrop" onClick={closeForm}><form className="modal" role="dialog" aria-modal="true" aria-labelledby="listing-form-title" noValidate onSubmit={saveListing} onClick={e=>e.stopPropagation()}><div className="modal-head"><div><h2 id="listing-form-title">{editingId?'매물 정보 수정':'신규 매물 등록'}</h2><p>{editingId?'변경할 매물 정보를 수정합니다.':'필수 정보를 입력해 매물을 추가합니다.'}</p></div><button type="button" className="icon-btn" onClick={closeForm}><X size={19}/></button></div>
   <label>매물명 <input required maxLength={120} aria-invalid={Boolean(formError)} placeholder="예: 해운대구 우동 아파트 84㎡" value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label>
   <div className="form-row"><label>매물 유형<select value={form.type} onChange={e=>setForm({...form,type:e.target.value})}><option>아파트</option><option>오피스텔</option><option>상가</option><option>주택</option><option>사무실</option><option>토지</option></select></label><label>거래 유형<select value={form.deal} onChange={e=>setForm({...form,deal:e.target.value})}><option>매매</option><option>전세</option><option>월세</option></select></label></div>
   <label>가격 정보<input maxLength={80} placeholder="예: 3억 5,000만 또는 보증금 2,000 / 월 100" value={form.price} onChange={e=>setForm({...form,price:e.target.value})}/></label>
   <label>주소<input maxLength={200} placeholder="주소 입력 (선택)" value={form.address} onChange={e=>setForm({...form,address:e.target.value})}/></label>
   <div className="form-row coordinate-row"><label>위도 (선택)<input type="number" inputMode="decimal" step="any" min="-90" max="90" aria-label="위도" placeholder="예: 37.5665" value={form.latitude} onChange={e=>setForm({...form,latitude:e.target.value})}/></label><label>경도 (선택)<input type="number" inputMode="decimal" step="any" min="-180" max="180" aria-label="경도" placeholder="예: 126.9780" value={form.longitude} onChange={e=>setForm({...form,longitude:e.target.value})}/></label></div>
   <p className="coordinate-hint">주소가 있으면 주소로 지도 검색합니다. 주소가 없으면 위도와 경도를 모두 입력해 위치 링크를 만들 수 있습니다. 위도 -90~90, 경도 -180~180.</p>
   <label>담당 직원<select value={form.owner} onChange={e=>setForm({...form,owner:e.target.value})}>{(['owner','manager'].includes(context.role)?['김민수','박지현','이준호','정다은','최서연']:[session.user.name]).map(name=><option key={name}>{name}</option>)}</select></label>
   {formError&&<p className="form-error" role="alert">{formError}</p>}<div className="modal-note"><AlertCircle size={15}/> {editingId?'수정 시 기존 매물 상태는 유지됩니다.':"등록 후 상태는 '검토중'으로 설정됩니다."}</div><div className="modal-actions"><button type="button" className="secondary" onClick={closeForm}>취소</button><button className="primary" type="submit">{editingId?'변경 저장':'매물 추가'}</button></div>
  </form></div>}
 </div>;
}
export default function App(){
 const [auth]=useState(()=>assertAuthProvider(createMockAuthAdapter()));
 const [repository]=useState(()=>assertListingRepository(createMockListingRepository()));
 const [session,setSession]=useState(null);
 const [context,setContext]=useState(null);
 const [offices,setOffices]=useState([]);
 const [loginNotice,setLoginNotice]=useState('');
 async function authenticated(next){
  setSession(next);
  const nextOffices=await auth.listOffices();
  setOffices(nextOffices);
  let nextContext=null;
  try { nextContext=await auth.getContext(); } catch (reason) { if(nextOffices.length) throw reason; }
  setContext(nextContext);
  setLoginNotice('');
 }
 async function selectOffice(officeId){
  await auth.selectOffice(officeId);
  const nextContext=await auth.getContext();
  setContext(nextContext);
  return nextContext;
 }
 async function logout(){
  await auth.signOut();
  setSession(null);setContext(null);setOffices([]);
  setLoginNotice('로그아웃했습니다. 업무 화면은 다시 로그인해야 접근할 수 있습니다.');
 }
 async function expireSession(){
  await auth.expireSession();
  setSession(null);setContext(null);setOffices([]);
  setLoginNotice('세션이 만료되었습니다. 다시 로그인해 주세요.');
 }
 useEffect(()=>{
  if(!session)return undefined;
  const timer=setInterval(async()=>{
   const current=await auth.getSession();
   if(!current){setSession(null);setContext(null);setOffices([]);setLoginNotice('세션이 만료되었습니다. 다시 로그인해 주세요.');}
  },5000);
  return ()=>clearInterval(timer);
 },[auth,session]);
 if(!session)return <div className="app auth-entry"><main className="main"><div className="content"><AuthWorkspace auth={auth} onAuthenticated={authenticated} onSignedOut={logout} loginNotice={loginNotice}/></div></main></div>;
 if(!context)return <div className="app auth-entry"><main className="main"><div className="content"><AuthWorkspace auth={auth} initialSession={session} onSignedOut={logout} onContextChange={setContext} loginNotice={loginNotice}/></div></main></div>;
 return <WorkspaceApp auth={auth} session={session} context={context} offices={offices} onLogout={logout} onSessionExpired={expireSession} onOfficeChange={selectOffice} onContextChange={setContext} repository={repository}/>;
}
