-- CI-only Supabase Auth compatibility layer. Never deployed to a real project.
\set ON_ERROR_STOP on
create schema if not exists auth;
do $$
begin
 if not exists(select 1 from pg_catalog.pg_roles where rolname='anon') then create role anon nologin; end if;
 if not exists(select 1 from pg_catalog.pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
end $$;
create table if not exists auth.users(
 id uuid primary key,
 email text unique,
 email_confirmed_at timestamptz
);
alter table auth.users add column if not exists email text unique;
alter table auth.users add column if not exists email_confirmed_at timestamptz;
create or replace function auth.uid() returns uuid language sql stable as $$
 select nullif(pg_catalog.current_setting('request.jwt.claim.sub',true),'')::uuid;
$$;
grant usage on schema auth to anon,authenticated;
grant execute on function auth.uid() to public;
select 'CI auth shim ready' as status;
