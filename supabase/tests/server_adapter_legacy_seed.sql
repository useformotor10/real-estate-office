-- Synthetic legacy rows intentionally violating the new constraints.
-- Run after existing RLS/invitation suites and immediately before migration 003.
\set ON_ERROR_STOP on
insert into auth.users(id,email,email_confirmed_at) values
 ('20000000-0000-4000-8000-000000000001','migration.owner@example.test',now()),
 ('20000000-0000-4000-8000-000000000002','migration.agent@example.test',now()),
 ('20000000-0000-4000-8000-000000000003','migration.other@example.test',now())
on conflict(id) do update set email=excluded.email,email_confirmed_at=excluded.email_confirmed_at;
insert into public.offices(id,name)
values ('20000000-0000-4000-8000-000000000010','Migration Synthetic Office')
on conflict(id) do nothing;
insert into public.office_members(office_id,user_id,role) values
 ('20000000-0000-4000-8000-000000000010','20000000-0000-4000-8000-000000000001','owner'),
 ('20000000-0000-4000-8000-000000000010','20000000-0000-4000-8000-000000000002','agent')
on conflict do nothing;
insert into public.listings(id,office_id,listing_code,title,property_type,deal_type,status,assigned_user_id,created_by)
values
 ('20000000-0000-4000-8000-000000000030','20000000-0000-4000-8000-000000000010','LEGACY-DUP','Legacy duplicate A','apartment','sale','review','20000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000001'),
 ('20000000-0000-4000-8000-000000000031','20000000-0000-4000-8000-000000000010','LEGACY-DUP','Legacy duplicate B','apartment','sale','review','20000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000001'),
 ('20000000-0000-4000-8000-000000000032','20000000-0000-4000-8000-000000000010','   ','Legacy blank','apartment','sale','review','20000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000001')
on conflict(id) do nothing;
select 'SERVER_ADAPTER_LEGACY_SEED_READY' as result;
