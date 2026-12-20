-- Secure office invitation RPC tests. Run after RLS-13 and invitation migration.
\set ON_ERROR_STOP on
insert into auth.users(id,email,email_confirmed_at) values
 ('00000000-0000-4000-8000-000000000007','manager.invitee@example.test',now()),
 ('00000000-0000-4000-8000-000000000008','agent.invitee@example.test',now()),
 ('00000000-0000-4000-8000-000000000009','wrong.person@example.test',now()),
 ('00000000-0000-4000-8000-000000000010','unverified@example.test',null),
 ('00000000-0000-4000-8000-000000000011','expired.invitee@example.test',now()),
 ('00000000-0000-4000-8000-000000000012','revoked.invitee@example.test',now())
on conflict(id) do update set email=excluded.email,email_confirmed_at=excluded.email_confirmed_at;

-- INV-01: public RPC creates an office and registers caller as owner.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
do $$
declare new_office uuid; new_role text;
begin
 new_office:=public.create_office('CI RPC Created Office');
 select role into new_role from public.office_members where office_id=new_office and user_id=auth.uid();
 if new_role is distinct from 'owner' then raise exception 'INV-01 FAIL: creator not owner'; end if;
 raise notice 'INV-01 PASS: public office RPC creates owner membership';
end $$;
reset role;

-- Owner invites manager; manager invites agent. Email is normalized and role is fixed in DB.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
select set_config('test.manager_invite',public.invite_office_member(
 '10000000-0000-4000-8000-000000000001',' MANAGER.INVITEE@example.test ','manager')::text,false);
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',false);
select set_config('test.agent_invite',public.invite_office_member(
 '10000000-0000-4000-8000-000000000001','agent.invitee@example.test','agent')::text,false);
reset role;

-- INV-02: manager cannot invite a manager.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',false);
do $$
begin
 begin
  perform public.invite_office_member('10000000-0000-4000-8000-000000000001','manager2@example.test','manager');
  raise exception 'INV-02 FAIL: manager invited manager';
 exception when others then
  if sqlerrm like 'INV-02 FAIL:%' then raise; end if;
  raise notice 'INV-02 PASS: manager cannot invite manager';
 end;
end $$;
reset role;

-- INV-03: agent cannot invite anyone.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',false);
do $$
begin
 begin
  perform public.invite_office_member('10000000-0000-4000-8000-000000000001','blocked@example.test','agent');
  raise exception 'INV-03 FAIL: agent issued invitation';
 exception when others then
  if sqlerrm like 'INV-03 FAIL:%' then raise; end if;
  raise notice 'INV-03 PASS: agent cannot invite';
 end;
end $$;
reset role;

-- INV-04: another verified email cannot claim the invitation.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000009',false);
do $$
begin
 begin
  perform public.accept_office_invitation(current_setting('test.manager_invite')::uuid);
  raise exception 'INV-04 FAIL: wrong email accepted invitation';
 exception when others then
  if sqlerrm like 'INV-04 FAIL:%' then raise; end if;
  raise notice 'INV-04 PASS: invitation is bound to verified email';
 end;
end $$;
reset role;

-- INV-05: unverified email cannot claim the invitation.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000010',false);
do $$
begin
 begin
  perform public.accept_office_invitation(current_setting('test.manager_invite')::uuid);
  raise exception 'INV-05 FAIL: unverified email accepted invitation';
 exception when others then
  if sqlerrm like 'INV-05 FAIL:%' then raise; end if;
  raise notice 'INV-05 PASS: unverified email rejected';
 end;
end $$;
reset role;

-- INV-06: intended manager joins the targeted office with manager role.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000007',false);
do $$
declare joined_office uuid; new_role text;
begin
 joined_office:=public.accept_office_invitation(current_setting('test.manager_invite')::uuid);
 select role into new_role from public.office_members where office_id=joined_office and user_id=auth.uid();
 if joined_office<>'10000000-0000-4000-8000-000000000001'::uuid or new_role<>'manager' then
  raise exception 'INV-06 FAIL: office/role mismatch';
 end if;
 raise notice 'INV-06 PASS: invited manager joins only the target office';
end $$;
reset role;

-- INV-07: intended agent joins with agent role; invite cannot be accepted twice.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000008',false);
do $$
declare joined_office uuid; new_role text;
begin
 joined_office:=public.accept_office_invitation(current_setting('test.agent_invite')::uuid);
 select role into new_role from public.office_members where office_id=joined_office and user_id=auth.uid();
 if new_role<>'agent' then raise exception 'INV-07 FAIL: agent role mismatch'; end if;
 begin
  perform public.accept_office_invitation(current_setting('test.agent_invite')::uuid);
  raise exception 'INV-07 FAIL: invitation accepted twice';
 exception when others then
  if sqlerrm like 'INV-07 FAIL:%' then raise; end if;
 end;
 raise notice 'INV-07 PASS: agent role assigned and invitation is one-time';
end $$;
reset role;

-- INV-08: agent cannot read or directly insert invitations.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000008',false);
do $$
declare visible_count integer;
begin
 select count(*) into visible_count from public.office_invitations;
 if visible_count<>0 then raise exception 'INV-08 FAIL: agent can read invitations'; end if;
 begin
  insert into public.office_invitations(office_id,invited_email,role,invited_by)
  values('10000000-0000-4000-8000-000000000001','direct@example.test','agent',auth.uid());
  raise exception 'INV-08 FAIL: direct invitation insert allowed';
 exception when insufficient_privilege then
  raise notice 'INV-08 PASS: agent cannot read or directly insert invitations';
 end;
end $$;
reset role;

-- INV-09: manager sees the two office A invitation records, not other offices.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',false);
do $$
declare visible_count integer;
begin
 select count(*) into visible_count from public.office_invitations;
 if visible_count<>2 then raise exception 'INV-09 FAIL: manager sees % invitation rows, expected 2',visible_count; end if;
 raise notice 'INV-09 PASS: manager reads invitations scoped to own office';
end $$;
reset role;

-- Owner creates expired and revoked invitations.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
select set_config('test.expired_invite',public.invite_office_member(
 '10000000-0000-4000-8000-000000000001','expired.invitee@example.test','agent')::text,false);
select set_config('test.revoked_invite',public.invite_office_member(
 '10000000-0000-4000-8000-000000000001','revoked.invitee@example.test','agent')::text,false);
reset role;
update public.office_invitations set expires_at=now()-interval '1 second'
where id=current_setting('test.expired_invite')::uuid;

-- INV-10: expired invitations cannot be claimed.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000011',false);
do $$
begin
 begin
  perform public.accept_office_invitation(current_setting('test.expired_invite')::uuid);
  raise exception 'INV-10 FAIL: expired invitation accepted';
 exception when others then
  if sqlerrm like 'INV-10 FAIL:%' then raise; end if;
  raise notice 'INV-10 PASS: expired invitation rejected';
 end;
end $$;
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
select public.revoke_office_invitation(current_setting('test.revoked_invite')::uuid);
reset role;

-- INV-11: revoked invitations cannot be claimed.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000012',false);
do $$
begin
 begin
  perform public.accept_office_invitation(current_setting('test.revoked_invite')::uuid);
  raise exception 'INV-11 FAIL: revoked invitation accepted';
 exception when others then
  if sqlerrm like 'INV-11 FAIL:%' then raise; end if;
  raise notice 'INV-11 PASS: revoked invitation rejected';
 end;
end $$;
reset role;

-- INV-12: B-owner cannot see or revoke office A invitations.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',false);
do $$
declare visible_count integer;
begin
 select count(*) into visible_count from public.office_invitations;
 if visible_count<>0 then raise exception 'INV-12 FAIL: cross-office invitation read'; end if;
 begin
  perform public.revoke_office_invitation(current_setting('test.expired_invite')::uuid);
  raise exception 'INV-12 FAIL: cross-office revoke allowed';
 exception when others then
  if sqlerrm like 'INV-12 FAIL:%' then raise; end if;
  raise notice 'INV-12 PASS: invitations isolated by office';
 end;
end $$;
reset role;

-- INV-13: anonymous users cannot execute authenticated RPCs.
set role anon;
select set_config('request.jwt.claim.sub','',false);
do $$
begin
 begin
  perform public.create_office('Anon forbidden');
  raise exception 'INV-13 FAIL: anon called office creation';
 exception when insufficient_privilege then
  raise notice 'INV-13 PASS: anon cannot execute office RPC';
 end;
end $$;
reset role;

select 'ALL 13 INVITATION/AUTHORIZATION SCENARIOS PASSED' as result;
