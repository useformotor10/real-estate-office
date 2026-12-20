-- REAL OFFICE: office isolation and role-based listing access.
-- Apply after supabase/schema.sql. Test with synthetic users before any real data.
begin;

create or replace function public.is_office_member(target_office_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.office_members m
    where m.office_id = target_office_id
      and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.has_office_role(target_office_id uuid, allowed_roles text[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.office_members m
    where m.office_id = target_office_id
      and m.user_id = (select auth.uid())
      and m.role = any(allowed_roles)
  );
$$;

revoke all on function public.is_office_member(uuid) from public;
revoke all on function public.has_office_role(uuid, text[]) from public;
grant execute on function public.is_office_member(uuid) to authenticated;
grant execute on function public.has_office_role(uuid, text[]) to authenticated;

alter table public.offices enable row level security;
alter table public.office_members enable row level security;
alter table public.listings enable row level security;

drop policy if exists offices_select_member on public.offices;
create policy offices_select_member on public.offices
for select to authenticated
using (public.is_office_member(id));

drop policy if exists offices_update_owner on public.offices;
create policy offices_update_owner on public.offices
for update to authenticated
using (public.has_office_role(id, array['owner']))
with check (public.has_office_role(id, array['owner']));

drop policy if exists office_members_select_same_office on public.office_members;
create policy office_members_select_same_office on public.office_members
for select to authenticated
using (public.is_office_member(office_id));

-- Membership changes are intentionally not directly writable by clients.
-- A later invitation flow must validate the inviter's role and invitee identity.

drop policy if exists listings_select_member on public.listings;
create policy listings_select_member on public.listings
for select to authenticated
using (public.is_office_member(office_id));

drop policy if exists listings_insert_member on public.listings;
create policy listings_insert_member on public.listings
for insert to authenticated
with check (
  public.is_office_member(office_id)
  and (
    public.has_office_role(office_id, array['owner','manager'])
    or assigned_user_id = (select auth.uid())
  )
);

drop policy if exists listings_update_authorized on public.listings;
create policy listings_update_authorized on public.listings
for update to authenticated
using (
  public.has_office_role(office_id, array['owner','manager'])
  or (
    public.has_office_role(office_id, array['agent'])
    and assigned_user_id = (select auth.uid())
  )
)
with check (
  public.is_office_member(office_id)
  and (
    public.has_office_role(office_id, array['owner','manager'])
    or (
      public.has_office_role(office_id, array['agent'])
      and assigned_user_id = (select auth.uid())
    )
  )
);

drop policy if exists listings_delete_management on public.listings;
create policy listings_delete_management on public.listings
for delete to authenticated
using (public.has_office_role(office_id, array['owner','manager']));

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists listings_set_updated_at on public.listings;
create trigger listings_set_updated_at
before update on public.listings
for each row execute function public.set_updated_at();

-- Safe first-office bootstrap: the authenticated caller becomes its owner.
create or replace function public.create_office(office_name text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_office_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if office_name is null or length(trim(office_name)) < 2 or length(trim(office_name)) > 100 then
    raise exception 'Office name must be between 2 and 100 characters';
  end if;

  insert into public.offices(name)
  values (trim(office_name))
  returning id into new_office_id;

  insert into public.office_members(office_id, user_id, role)
  values (new_office_id, auth.uid(), 'owner');

  return new_office_id;
end;
$$;

revoke all on function public.create_office(text) from public;
grant execute on function public.create_office(text) to authenticated;

commit;
