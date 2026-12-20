-- REAL OFFICE server-adapter prerequisite contract.
-- Apply after 20261220000200_office_invitations.sql.
-- This migration is CI-tested on ephemeral PostgreSQL only; it is not deployed to Supabase.
begin;

-- Preserve legacy display codes, but make every existing row addressable before
-- enforcing office-scoped uniqueness. Duplicate legacy codes keep the first row;
-- later duplicates receive deterministic synthetic legacy identifiers.
with ranked as (
  select id, office_id, listing_code,
         row_number() over (
           partition by office_id, nullif(btrim(listing_code), '')
           order by created_at, id
         ) as ordinal
  from public.listings
  where nullif(btrim(listing_code), '') is not null
)
update public.listings l
set listing_code = 'LEGACY-' || replace(l.id::text, '-', '')
from ranked r
where r.id = l.id and r.ordinal > 1;

update public.listings
set listing_code = 'LEGACY-' || replace(id::text, '-', '')
where nullif(btrim(listing_code), '') is null;

alter table public.listings
  alter column listing_code set not null;
alter table public.listings
  add constraint listings_listing_code_nonblank_check
  check (length(btrim(listing_code)) > 0);
create unique index listings_office_listing_code_uidx
  on public.listings(office_id, listing_code);

-- Explicit monotonically increasing compare-and-swap token. A PostgREST update
-- must filter both id and version=expectedVersion; a zero-row result is CONFLICT.
alter table public.listings
  add column version bigint not null default 1,
  add constraint listings_version_positive_check check (version > 0);

create or replace function private.bump_listing_version()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.version := old.version + 1;
  new.updated_at := pg_catalog.clock_timestamp();
  return new;
end;
$$;

drop trigger if exists listings_set_updated_at on public.listings;
create trigger listings_bump_version
before update on public.listings
for each row execute function private.bump_listing_version();

-- Durable idempotency ledger. The unique scope prevents a caller from replaying
-- a key in another office or under another actor. Writes must be wrapped with the
-- listing mutation in one transaction before the real adapter is enabled.
create table private.listing_request_deduplication (
  id uuid primary key default gen_random_uuid(),
  office_id uuid not null references public.offices(id) on delete cascade,
  actor_user_id uuid not null references auth.users(id) on delete restrict,
  request_key uuid not null,
  operation text not null check (operation in ('create','update','delete')),
  request_hash text not null check (request_hash ~ '^[0-9a-f]{64}$'),
  state text not null default 'pending' check (state in ('pending','completed')),
  response_payload jsonb,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  constraint listing_request_idempotency_scope_uidx
    unique (office_id, actor_user_id, request_key),
  constraint listing_request_idempotency_completion_check check (
    (state = 'pending' and response_payload is null and completed_at is null)
    or
    (state = 'completed' and response_payload is not null and completed_at is not null)
  )
);
alter table private.listing_request_deduplication enable row level security;
revoke all on table private.listing_request_deduplication from public, anon, authenticated;
revoke all on sequence private.listing_request_deduplication_id_seq from public, anon, authenticated;
create index listing_request_deduplication_created_idx
  on private.listing_request_deduplication(created_at);

-- Display names are labels, never identities. The stable assigned_user_id is the
-- office_members.user_id UUID. Case/whitespace-insensitive uniqueness prevents
-- ambiguous display-name -> UUID resolution inside one office.
create table public.office_member_profiles (
  office_id uuid not null,
  user_id uuid not null,
  display_name text not null check (
    length(btrim(display_name)) between 1 and 80
  ),
  normalized_display_name text generated always as (lower(btrim(display_name))) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (office_id, user_id),
  constraint office_member_profiles_membership_fk
    foreign key (office_id, user_id)
    references public.office_members(office_id, user_id) on delete cascade,
  constraint office_member_profiles_name_uidx
    unique (office_id, normalized_display_name)
);
alter table public.office_member_profiles enable row level security;
revoke all on table public.office_member_profiles from public, anon, authenticated;
grant select on table public.office_member_profiles to authenticated;
create policy office_member_profiles_select_same_office
  on public.office_member_profiles
  for select to authenticated
  using ((select private.is_office_member(office_id)));

create or replace function public.set_my_office_display_name(
  p_office_id uuid,
  p_display_name text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_id uuid := (select auth.uid());
  normalized_name text := pg_catalog.btrim(p_display_name);
begin
  if caller_id is null then raise exception 'Authentication required'; end if;
  if normalized_name is null
     or pg_catalog.length(normalized_name) not between 1 and 80 then
    raise exception 'Display name must be between 1 and 80 characters';
  end if;
  if not exists (
    select 1 from public.office_members m
    where m.office_id = p_office_id and m.user_id = caller_id
  ) then
    raise exception 'Office membership required';
  end if;

  insert into public.office_member_profiles(office_id, user_id, display_name)
  values (p_office_id, caller_id, normalized_name)
  on conflict (office_id, user_id)
  do update set display_name = excluded.display_name,
                updated_at = pg_catalog.clock_timestamp();
  return normalized_name;
end;
$$;
revoke all on function public.set_my_office_display_name(uuid,text) from public, anon, authenticated;
grant execute on function public.set_my_office_display_name(uuid,text) to authenticated;

commit;
