begin;
create table public.office_invitations (
 id uuid primary key default gen_random_uuid(),
 office_id uuid not null references public.offices(id) on delete cascade,
 invited_email text not null check (invited_email=lower(btrim(invited_email)) and length(invited_email) between 5 and 254),
 role text not null check (role in ('manager','agent')),
 invited_by uuid not null references auth.users(id),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default (now()+interval '7 days'),
 accepted_at timestamptz,
 revoked_at timestamptz,
 check (not (accepted_at is not null and revoked_at is not null))
);
create unique index office_invitations_pending_email_idx on public.office_invitations(office_id,invited_email) where accepted_at is null and revoked_at is null;
create index office_invitations_office_created_idx on public.office_invitations(office_id,created_at desc);
alter table public.office_invitations enable row level security;
revoke all on table public.office_invitations from public,anon,authenticated;
grant select on table public.office_invitations to authenticated;
create policy office_invitations_select_managers on public.office_invitations for select to authenticated
using ((select private.has_office_role(office_id,array['owner','manager'])));

create or replace function public.create_office(office_name text) returns uuid
language plpgsql security definer set search_path=''
as $$ begin return private.create_office(office_name); end; $$;
revoke all on function public.create_office(text) from public,anon,authenticated;
grant execute on function public.create_office(text) to authenticated;

create or replace function public.invite_office_member(p_office_id uuid,p_email text,p_role text) returns uuid
language plpgsql security definer set search_path=''
as $$
declare
 caller_id uuid := (select auth.uid());
 normalized_email text := pg_catalog.lower(pg_catalog.btrim(p_email));
 owner_ok boolean;
 manager_ok boolean;
 invitation_id uuid;
begin
 if caller_id is null then raise exception 'Authentication required'; end if;
 if normalized_email is null or length(normalized_email) not between 5 and 254
   or normalized_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then
   raise exception 'A valid invitation email is required';
 end if;
 if p_role not in ('manager','agent') then raise exception 'Only manager or agent roles can be invited'; end if;
 owner_ok := (select private.has_office_role(p_office_id,array['owner']));
 manager_ok := (select private.has_office_role(p_office_id,array['manager']));
 if not owner_ok and not manager_ok then raise exception 'Only office owners or managers can invite members'; end if;
 if manager_ok and not owner_ok and p_role <> 'agent' then raise exception 'Managers can invite agents only'; end if;
 if exists (
   select 1 from public.office_members m join auth.users u on u.id=m.user_id
   where m.office_id=p_office_id and lower(u.email)=normalized_email
 ) then raise exception 'This email is already a member of the office'; end if;
 update public.office_invitations set revoked_at=now()
 where office_id=p_office_id and invited_email=normalized_email
   and accepted_at is null and revoked_at is null and expires_at<=now();
 insert into public.office_invitations(office_id,invited_email,role,invited_by)
 values(p_office_id,normalized_email,p_role,caller_id) returning id into invitation_id;
 return invitation_id;
exception when unique_violation then
 raise exception 'A pending invitation already exists for this email';
end;
$$;
revoke all on function public.invite_office_member(uuid,text,text) from public,anon,authenticated;
grant execute on function public.invite_office_member(uuid,text,text) to authenticated;

create or replace function public.accept_office_invitation(p_invitation_id uuid) returns uuid
language plpgsql security definer set search_path=''
as $$
declare
 caller_id uuid := (select auth.uid());
 caller_email text;
 verified_at timestamptz;
 invitation public.office_invitations%rowtype;
begin
 if caller_id is null then raise exception 'Authentication required'; end if;
 select email,email_confirmed_at into caller_email,verified_at from auth.users where id=caller_id;
 if caller_email is null or verified_at is null then raise exception 'A verified email address is required'; end if;
 select * into invitation from public.office_invitations where id=p_invitation_id for update;
 if not found then raise exception 'Invitation not found'; end if;
 if invitation.accepted_at is not null or invitation.revoked_at is not null then raise exception 'Invitation is no longer active'; end if;
 if invitation.expires_at<=now() then raise exception 'Invitation has expired'; end if;
 if invitation.invited_email<>lower(btrim(caller_email)) then raise exception 'This invitation belongs to a different email address'; end if;
 if exists(select 1 from public.office_members where office_id=invitation.office_id and user_id=caller_id) then
   raise exception 'User is already a member of this office';
 end if;
 insert into public.office_members(office_id,user_id,role) values(invitation.office_id,caller_id,invitation.role);
 update public.office_invitations set accepted_at=now(),invited_email='accepted-'||id::text||'@invalid.local' where id=invitation.id;
 return invitation.office_id;
end;
$$;
revoke all on function public.accept_office_invitation(uuid) from public,anon,authenticated;
grant execute on function public.accept_office_invitation(uuid) to authenticated;

create or replace function public.revoke_office_invitation(p_invitation_id uuid) returns boolean
language plpgsql security definer set search_path=''
as $$
declare
 caller_id uuid := (select auth.uid());
 invitation public.office_invitations%rowtype;
 owner_ok boolean;
 manager_ok boolean;
begin
 if caller_id is null then raise exception 'Authentication required'; end if;
 select * into invitation from public.office_invitations where id=p_invitation_id for update;
 if not found then raise exception 'Invitation not found'; end if;
 owner_ok := (select private.has_office_role(invitation.office_id,array['owner']));
 manager_ok := (select private.has_office_role(invitation.office_id,array['manager']));
 if not owner_ok and not manager_ok then raise exception 'Only office owners or managers can revoke invitations'; end if;
 if manager_ok and not owner_ok and invitation.role<>'agent' then raise exception 'Managers can revoke agent invitations only'; end if;
 if invitation.accepted_at is not null or invitation.revoked_at is not null then raise exception 'Invitation is no longer active'; end if;
 update public.office_invitations set revoked_at=now(),invited_email='revoked-'||id::text||'@invalid.local' where id=invitation.id;
 return true;
end;
$$;
revoke all on function public.revoke_office_invitation(uuid) from public,anon,authenticated;
grant execute on function public.revoke_office_invitation(uuid) to authenticated;
commit;
