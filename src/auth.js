const USERS = [
  { id: 'user-owner', email: 'owner@example.test', name: '김민수', verified: true },
  { id: 'user-manager', email: 'manager@example.test', name: '박지현', verified: true },
  { id: 'user-agent', email: 'agent@example.test', name: '이준호', verified: true },
  { id: 'user-new-agent', email: 'new-agent@example.test', name: '신규 직원', verified: true },
  { id: 'user-cancelled', email: 'cancelled@example.test', name: '초대 취소 대상', verified: true },
  { id: 'user-second-owner', email: 'second-owner@example.test', name: '최서연', verified: true },
  { id: 'user-multi-office', email: 'multi-office@example.test', name: '정다은', verified: true }
];
const OFFICES = [
  { id: 'office-haeundae', name: '해운대공인중개사' },
  { id: 'office-suyeong', name: '수영공인중개사' }
];
const MEMBERSHIPS = [
  { userId: 'user-owner', officeId: 'office-haeundae', role: 'owner' },
  { userId: 'user-manager', officeId: 'office-haeundae', role: 'manager' },
  { userId: 'user-agent', officeId: 'office-haeundae', role: 'agent' },
  { userId: 'user-second-owner', officeId: 'office-suyeong', role: 'owner' },
  { userId: 'user-multi-office', officeId: 'office-haeundae', role: 'agent' },
  { userId: 'user-multi-office', officeId: 'office-suyeong', role: 'manager' }
];

export function createMockAuthAdapter({ sessionDurationMs = 15 * 60 * 1000 } = {}) {
  let session = null;
  let activeOfficeId = null;
  let invitations = [];
  let sequence = 0;
  const offices = OFFICES.map((item) => ({ ...item }));
  const membership = MEMBERSHIPS.map((item) => ({ ...item }));
  const currentMembership = () => membership.find((item) => item.userId === session?.user.id && item.officeId === activeOfficeId);
  const expireIfNeeded = () => { if (session && session.expiresAt <= Date.now()) { session = null; activeOfficeId = null; } };
  const requireSession = () => { expireIfNeeded(); if (!session) throw new Error('로그인이 필요하거나 세션이 만료되었습니다.'); };
  const requireManager = () => {
    requireSession();
    const role = currentMembership()?.role;
    if (!['owner', 'manager'].includes(role)) throw new Error('직원 초대/관리 권한이 없습니다.');
    return role;
  };
  return {
    mode: 'mock',
    async createOffice(name) {
      requireSession();
      const normalized = String(name || '').trim();
      if (normalized.length < 2 || normalized.length > 100) throw new Error('사무소 이름은 2~100자로 입력해 주세요.');
      const office = { id: 'mock-office-' + (++sequence), name: normalized };
      offices.push(office);
      membership.push({ userId: session.user.id, officeId: office.id, role: 'owner' });
      activeOfficeId = office.id;
      return { ...await this.getContext(), officeId: office.id };
    },
    async signIn(email, password) {
      const normalized = String(email || '').trim().toLowerCase();
      if (password !== 'demo1234') throw new Error('데모 비밀번호가 올바르지 않습니다.');
      const user = USERS.find((item) => item.email === normalized);
      if (!user) throw new Error('등록된 데모 계정이 없습니다.');
      const issuedAt = Date.now();
      session = { user: { ...user }, issuedAt, expiresAt: issuedAt + sessionDurationMs };
      const first = membership.find((item) => item.userId === user.id);
      activeOfficeId = first?.officeId || null;
      return this.getSession();
    },
    async signOut() { session = null; activeOfficeId = null; },
    async expireSession() { if (session) session.expiresAt = Date.now() - 1; expireIfNeeded(); },
    async getSession() { expireIfNeeded(); return session ? { ...session, user: { ...session.user } } : null; },
    async listOffices() {
      requireSession();
      return membership.filter((item) => item.userId === session.user.id)
        .map((item) => ({ ...offices.find((office) => office.id === item.officeId), role: item.role }));
    },
    async selectOffice(officeId) {
      requireSession();
      if (!membership.some((item) => item.userId === session.user.id && item.officeId === officeId)) {
        throw new Error('접근 권한이 없는 사무소입니다.');
      }
      activeOfficeId = officeId;
      return this.getContext();
    },
    async getContext() {
      requireSession();
      const office = offices.find((item) => item.id === activeOfficeId);
      const member = currentMembership();
      if (!office || !member) throw new Error('사무소를 선택해 주세요.');
      return { user: { ...session.user }, office: { ...office }, role: member.role };
    },
    async listMembers() {
      requireSession();
      return membership.filter((item) => item.officeId === activeOfficeId)
        .map((item) => ({ ...USERS.find((user) => user.id === item.userId), role: item.role }));
    },
    async listInvitations() {
      requireManager();
      return invitations.filter((item) => item.officeId === activeOfficeId).map((item) => ({ ...item }));
    },
    async inviteMember(email, role) {
      const actorRole = requireManager();
      const normalized = String(email || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) throw new Error('올바른 이메일 주소를 입력해 주세요.');
      if (!['manager', 'agent'].includes(role)) throw new Error('초대할 수 없는 역할입니다.');
      if (actorRole === 'manager' && role !== 'agent') throw new Error('관리자는 직원을 agent 역할로만 초대할 수 있습니다.');
      if (invitations.some((item) => item.officeId === activeOfficeId && item.email === normalized && !item.revoked && !item.accepted)) {
        throw new Error('이미 대기 중인 초대가 있습니다.');
      }
      const invitation = { id: 'mock-invite-' + (++sequence), officeId: activeOfficeId, email: normalized, role, expiresAt: Date.now() + 7 * 86400000, accepted: false, revoked: false };
      invitations.push(invitation);
      return { ...invitation, invitationId: invitation.id };
    },
    async acceptInvitation(invitationId) {
      requireSession();
      if (!session.user.verified) throw new Error('인증된 이메일 계정만 초대를 수락할 수 있습니다.');
      const invite = invitations.find((item) => item.id === invitationId);
      if (!invite || invite.revoked || invite.accepted || invite.expiresAt <= Date.now()) throw new Error('유효하지 않거나 만료된 초대입니다.');
      if (invite.email !== session.user.email) throw new Error('로그인한 이메일과 초대 이메일이 일치하지 않습니다.');
      if (membership.some((item) => item.userId === session.user.id && item.officeId === invite.officeId)) throw new Error('이미 사무소 구성원입니다.');
      membership.push({ userId: session.user.id, officeId: invite.officeId, role: invite.role });
      invite.accepted = true;
      activeOfficeId = invite.officeId;
      return { ...await this.getContext(), officeId: invite.officeId };
    },
    async revokeInvitation(invitationId) {
      const actorRole = requireManager();
      const invite = invitations.find((item) => item.id === invitationId && item.officeId === activeOfficeId);
      if (!invite || invite.accepted || invite.revoked) throw new Error('취소할 수 없는 초대입니다.');
      if (actorRole === 'manager' && invite.role !== 'agent') throw new Error('관리자는 manager 초대를 취소할 수 없습니다.');
      invite.revoked = true;
      return { revoked: true };
    }
  };
}
