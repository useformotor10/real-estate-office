import test from 'node:test';
import assert from 'node:assert/strict';
import { createMockAuthAdapter } from '../src/auth.js';

test('mock 로그인, 로그아웃, 사무소 선택 및 사무소 범위 검증', async () => {
  const auth = createMockAuthAdapter();
  assert.equal(await auth.getSession(), null);
  await auth.signIn('owner@example.test', 'demo1234');
  assert.equal((await auth.getContext()).role, 'owner');
  const offices = await auth.listOffices();
  assert.equal(offices.length, 1);
  await assert.rejects(auth.selectOffice('office-suyeong'), /접근 권한/);
  await auth.signOut();
  await assert.rejects(auth.getContext(), /로그인/);
});

test('owner는 manager/agent 초대, manager는 agent만 초대하고 agent는 초대 불가', async () => {
  const auth = createMockAuthAdapter();
  await auth.signIn('owner@example.test', 'demo1234');
  const managerInvite = await auth.inviteMember('new-manager@example.test', 'manager');
  assert.equal(managerInvite.role, 'manager');
  assert.equal(managerInvite.invitationId, managerInvite.id);
  await auth.signOut();
  await auth.signIn('manager@example.test', 'demo1234');
  assert.equal((await auth.inviteMember('new-agent@example.test', 'agent')).role, 'agent');
  await assert.rejects(auth.inviteMember('blocked@example.test', 'manager'), /agent 역할/);
  await auth.signOut();
  await auth.signIn('agent@example.test', 'demo1234');
  await assert.rejects(auth.inviteMember('blocked@example.test', 'agent'), /권한/);
});

test('초대는 verified email 일치 시 1회 수락, 취소 후 수락 불가', async () => {
  const auth = createMockAuthAdapter();
  await auth.signIn('owner@example.test', 'demo1234');
  const invite = await auth.inviteMember('new-agent@example.test', 'agent');
  const cancelled = await auth.inviteMember('cancelled@example.test', 'agent');
  await auth.signOut();
  await auth.signIn('manager@example.test', 'demo1234');
  await assert.rejects(auth.acceptInvitation(invite.id), /이메일과 초대 이메일/);
  await auth.signOut();
  await auth.signIn('new-agent@example.test', 'demo1234');
  const accepted = await auth.acceptInvitation(invite.id);
  assert.equal(accepted.role, 'agent');
  assert.equal(accepted.officeId, accepted.office.id);
  await assert.rejects(auth.acceptInvitation(invite.id), /유효하지/);
  await auth.signOut();
  await auth.signIn('owner@example.test', 'demo1234');
  assert.deepEqual(await auth.revokeInvitation(cancelled.id), { revoked: true });
  await auth.signOut();
  await auth.signIn('cancelled@example.test', 'demo1234');
  await assert.rejects(auth.acceptInvitation(cancelled.id), /유효하지/);
});

test('manager는 자기 사무소의 초대만 관리하고 manager 초대를 취소할 수 없다', async () => {
  const auth = createMockAuthAdapter();
  await auth.signIn('owner@example.test', 'demo1234');
  const invite = await auth.inviteMember('other-manager@example.test', 'manager');
  await auth.signOut();
  await auth.signIn('manager@example.test', 'demo1234');
  await assert.rejects(auth.revokeInvitation(invite.id), /manager 초대/);
  assert.equal((await auth.listInvitations()).length, 1);
});

test('잘못된 계정/비밀번호는 세션을 만들지 않고 만료 세션은 보호된 작업을 거부한다', async () => {
  const auth = createMockAuthAdapter();
  await assert.rejects(auth.signIn('unknown@example.test', 'demo1234'), /등록된 데모 계정/);
  await assert.rejects(auth.signIn('owner@example.test', 'wrong'), /비밀번호/);
  assert.equal(await auth.getSession(), null);
  await auth.signIn('owner@example.test', 'demo1234');
  await auth.expireSession();
  assert.equal(await auth.getSession(), null);
  await assert.rejects(auth.listOffices(), /세션이 만료/);
});

test('복수 사무소 멤버는 허용된 사무소만 전환하고 역할과 현재 컨텍스트가 변경된다', async () => {
  const auth = createMockAuthAdapter();
  await auth.signIn('multi-office@example.test', 'demo1234');
  assert.deepEqual((await auth.listOffices()).map(({id,role}) => [id,role]), [
    ['office-haeundae','agent'], ['office-suyeong','manager']
  ]);
  assert.equal((await auth.getContext()).role, 'agent');
  await auth.selectOffice('office-suyeong');
  assert.equal((await auth.getContext()).office.id, 'office-suyeong');
  assert.equal((await auth.getContext()).role, 'manager');
  await assert.rejects(auth.selectOffice('office-not-member'), /접근 권한/);
});

test('세션이 없는 사용자는 사무소와 직원 데이터를 조회할 수 없다', async () => {
  const auth = createMockAuthAdapter();
  await assert.rejects(auth.listOffices(), /로그인이 필요/);
  await assert.rejects(auth.listMembers(), /로그인이 필요/);
});


test('Auth provider는 SQL create_office RPC와 호환되는 사무소 생성 메서드를 제공한다', async () => {
  const auth = createMockAuthAdapter();
  await assert.rejects(auth.createOffice('신규 사무소'), /로그인이 필요/);
  await auth.signIn('owner@example.test', 'demo1234');
  const context = await auth.createOffice('신규 합성 사무소');
  assert.equal(context.office.name, '신규 합성 사무소');
  assert.equal(context.officeId, context.office.id);
  assert.equal(context.role, 'owner');
  assert.equal((await auth.listOffices()).some((office) => office.id === context.office.id && office.role === 'owner'), true);
  await assert.rejects(auth.createOffice('x'), /2~100자/);
});
