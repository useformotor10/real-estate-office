import React, { useEffect, useState } from 'react';

export default function AuthWorkspace({ auth, initialSession = null, onAuthenticated, onSignedOut, onContextChange, loginNotice = '' }) {
  const [session, setSession] = useState(initialSession);
  const [context, setContext] = useState(null);
  const [offices, setOffices] = useState([]);
  const [members, setMembers] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [email, setEmail] = useState('owner@example.test');
  const [password, setPassword] = useState('demo1234');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('agent');
  const [inviteId, setInviteId] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  async function refresh() {
    const nextOffices = await auth.listOffices();
    setOffices(nextOffices);
    let nextContext = null;
    try { nextContext = await auth.getContext(); }
    catch (reason) { if (nextOffices.length) throw reason; }
    setContext(nextContext);
    setMembers(nextContext ? await auth.listMembers() : []);
    setInvitations(nextContext && ['owner', 'manager'].includes(nextContext.role) ? await auth.listInvitations() : []);
    onContextChange?.(nextContext);
  }

  useEffect(() => { if (initialSession) refresh().catch(() => onSignedOut?.()); }, [initialSession]);
  async function run(action) {
    setError(''); setNotice('');
    try { await action(); } catch (reason) { setError(reason.message || '요청을 처리하지 못했습니다.'); }
  }
  async function login(event) {
    event.preventDefault();
    await run(async () => { const next = await auth.signIn(email, password); setSession(next); await refresh(); onAuthenticated?.(next); setNotice('모의 로그인되었습니다. 실제 계정 인증은 수행하지 않았습니다.'); });
  }
  async function logout() {
    await run(async () => { await auth.signOut(); setSession(null); setContext(null); setOffices([]); setMembers([]); setInvitations([]); onSignedOut?.(); setNotice('모의 세션을 종료했습니다.'); });
  }
  async function chooseOffice(id) { await run(async () => { await auth.selectOffice(id); await refresh(); }); }
  async function sendInvite(event) {
    event.preventDefault();
    await run(async () => { const item = await auth.inviteMember(inviteEmail, inviteRole); setInviteEmail(''); await refresh(); setNotice('초대가 생성되었습니다. 초대 ID를 대상 직원에게 안전한 경로로 전달하세요: ' + item.id); });
  }
  async function acceptInvite(event) {
    event.preventDefault();
    await run(async () => { await auth.acceptInvitation(inviteId.trim()); setInviteId(''); await refresh(); setNotice('모의 초대를 수락했습니다.'); });
  }
  async function revoke(id) { await run(async () => { await auth.revokeInvitation(id); await refresh(); setNotice('초대를 취소했습니다.'); }); }

  return <section className="panel auth-workspace" aria-labelledby="auth-workspace-title">
    <div className="panel-head"><div><h2 id="auth-workspace-title">로그인 · 사무소 · 직원 권한</h2><p>실제 인증 서버가 연결되지 않은 독립 mock 데모입니다.</p></div><span className="mock-pill">MOCK ONLY</span></div>
    <div className="mock-warning" role="note">실제 계정/이메일을 사용하지 마세요. 아래 @example.test 합성 계정과 데모 비밀번호만 동작하며, 브라우저 새로고침 후 세션은 유지되지 않습니다.</div>
    {!session ? <form className="auth-login" onSubmit={login}>
      <h3>데모 로그인</h3>
      <label>합성 이메일<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} autoComplete="off"/></label>
      <label>데모 비밀번호<input type="password" required value={password} onChange={e=>setPassword(e.target.value)} autoComplete="off"/></label>
      <p className="auth-hint">owner@example.test · manager@example.test · agent@example.test · second-owner@example.test · multi-office@example.test</p>
      <button className="primary" type="submit">모의 로그인</button>
    </form> : <>
      <div className="auth-session">
        <div><b>{session.user.name}</b><small>{session.user.email} · 이메일 인증 상태: {session.user.verified ? '확인됨(합성)' : '미확인'}</small></div>
        
      </div>
      {context ? <div className="auth-context">
        <label>접속 사무소<select aria-label="접속 사무소 선택" value={context.office.id} onChange={e=>chooseOffice(e.target.value)}>{offices.map(item=><option key={item.id} value={item.id}>{item.name} · {item.role}</option>)}</select></label>
        <p>현재 역할: <strong>{context.role}</strong> · 사무소 데이터는 현재 선택한 사무소 범위로 제한됩니다.</p>
      </div> : <p className="auth-hint">아직 가입된 사무소가 없습니다. 초대받은 경우 아래 초대 ID를 입력해 가입하세요.</p>}
      <div className="auth-columns">
        {context && <section><h3>직원 목록</h3><ul className="auth-list">{members.map(item=><li key={item.id}><span><b>{item.name}</b><small>{item.email}</small></span><em>{item.role}</em></li>)}</ul></section>}
        <section><h3>초대 수락</h3><form onSubmit={acceptInvite}><label>초대 ID<input value={inviteId} onChange={e=>setInviteId(e.target.value)} placeholder="mock-invite-1" required/></label><button className="secondary" type="submit">초대 수락</button><p className="auth-hint">초대받은 이메일의 합성 계정으로 다시 로그인한 뒤 수락하세요.</p></form></section>
      </div>
      {['owner','manager'].includes(context?.role) && <section className="auth-invites">
        <h3>직원 초대 관리</h3>
        <form className="auth-invite-form" onSubmit={sendInvite}>
          <label>직원 이메일<input type="email" required placeholder="staff@example.test" value={inviteEmail} onChange={e=>setInviteEmail(e.target.value)}/></label>
          <label>초대 역할<select aria-label="초대 역할" value={inviteRole} onChange={e=>setInviteRole(e.target.value)}><option value="agent">agent</option>{context.role==='owner'&&<option value="manager">manager</option>}</select></label>
          <button className="primary" type="submit">초대 생성</button>
        </form>
        <ul className="auth-list">{invitations.map(item=><li key={item.id}><span><b>{item.email}</b><small>{item.id} · {item.accepted?'수락됨':item.revoked?'취소됨':'대기 중'}</small></span><em>{item.role}</em>{!item.accepted&&!item.revoked&&<button className="secondary" type="button" onClick={()=>revoke(item.id)}>취소</button>}</li>)}</ul>
      </section>}
    </>}
    {loginNotice&&!session&&<p className="auth-notice" role="status">{loginNotice}</p>}
    {error&&<p className="form-error" role="alert">{error}</p>}
    {notice&&<p className="auth-notice" role="status">{notice}</p>}
    <p className="auth-footnote">이 mock 어댑터는 메모리 내 합성 데이터만 사용합니다. 실제 Supabase Auth, RPC, 이메일 발송, 서버 저장과 동기화 기능이 아닙니다.</p>
  </section>;
}
