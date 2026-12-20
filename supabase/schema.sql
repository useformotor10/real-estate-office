-- REAL OFFICE POC schema. Do not use real customer data until RLS is enabled and tested.
create extension if not exists pgcrypto;
create table public.offices (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);
create table public.office_members (
  office_id uuid not null references public.offices(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','manager','agent')),
  created_at timestamptz not null default now(),
  primary key (office_id,user_id)
);
create table public.listings (
  id uuid primary key default gen_random_uuid(),
  office_id uuid not null references public.offices(id) on delete cascade,
  listing_code text,
  title text not null,
  property_type text not null,
  deal_type text not null,
  price_text text,
  address_text text,
  status text not null default 'review' check (status in ('draft','review','active','paused','closed')),
  assigned_user_id uuid references auth.users(id),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index listings_office_status_idx on public.listings(office_id,status);
create index listings_office_updated_idx on public.listings(office_id,updated_at desc);
-- RLS policies are not enabled in this starter. Add and test membership-based
-- policies before connecting real data. Never expose service_role keys in the browser.