-- REAL OFFICE atomic listing mutation RPCs.
-- One function call = one PostgreSQL transaction for both the listing mutation
-- and its durable idempotency result. CI-only verification uses ephemeral PostgreSQL.
begin;

-- Once atomic RPCs exist, authenticated clients must not bypass the ledger
-- through direct PostgREST table writes. SELECT remains available under RLS.
revoke insert, update, delete on table public.listings from public, anon, authenticated;
grant select on table public.listings to authenticated;

-- pgcrypto is created by the base schema. Resolve its installed schema rather
-- than assuming public vs extensions (Supabase installations vary).
create or replace function private.listing_request_sha256(p_payload jsonb)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  crypto_schema text;
  result_hash text;
begin
  select n.nspname into crypto_schema
  from pg_catalog.pg_extension e
  join pg_catalog.pg_namespace n on n.oid = e.extnamespace
  where e.extname = 'pgcrypto';

  if crypto_schema is null then
    raise exception 'pgcrypto extension is required for idempotency request hashing';
  end if;

  execute pg_catalog.format(
    'select pg_catalog.encode(%I.digest($1, %L), %L)',
    crypto_schema, 'sha256', 'hex'
  )
  into result_hash
  using p_payload::text;

  return result_hash;
end;
$$;
revoke all on function private.listing_request_sha256(jsonb) from public, anon, authenticated;

create or replace function private.mutate_listing_atomically(
  p_operation text,
  p_office_id uuid,
  p_request_key uuid,
  p_request jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
set row_security = off
as $$
declare
  caller_id uuid := (select auth.uid());
  caller_role text;
  request_hash text;
  inserted_rows integer;
  existing_operation text;
  existing_hash text;
  existing_state text;
  existing_response jsonb;
  v_response_payload jsonb;
  listing_input jsonb;
  patch_input jsonb;
  assigned_id uuid;
  listing_id uuid;
  expected_version bigint;
  listing_row public.listings%rowtype;
  allowed_keys text[];
  unknown_key text;
begin
  if caller_id is null then
    raise exception using errcode = '42501', message = 'AUTHENTICATION_REQUIRED';
  end if;
  if p_office_id is null or p_request_key is null
     or pg_catalog.jsonb_typeof(p_request) is distinct from 'object' then
    raise exception using errcode = '22023', message = 'INVALID_MUTATION_REQUEST';
  end if;
  if p_operation not in ('create','update','delete') then
    raise exception using errcode = '22023', message = 'UNSUPPORTED_LISTING_OPERATION';
  end if;

  -- Lock the membership row so a concurrent membership/role change cannot
  -- race the authorization decision made for this mutation.
  select m.role into caller_role
  from public.office_members m
  where m.office_id = p_office_id and m.user_id = caller_id
  for share;
  if caller_role is null then
    raise exception using errcode = '42501', message = 'OFFICE_MEMBERSHIP_REQUIRED';
  end if;
  if p_operation = 'delete' and caller_role not in ('owner','manager') then
    raise exception using errcode = '42501', message = 'LISTING_DELETE_FORBIDDEN';
  end if;
  if caller_role not in ('owner','manager','agent') then
    raise exception using errcode = '42501', message = 'LISTING_OPERATION_FORBIDDEN';
  end if;

  request_hash := private.listing_request_sha256(
    pg_catalog.jsonb_build_object(
      'operation', p_operation,
      'office_id', p_office_id,
      'request', p_request
    )
  );

  -- The unique key serializes concurrent requests. A competing INSERT waits
  -- for the first transaction: after commit it sees the completed response;
  -- after rollback it can become the transaction that performs the mutation.
  insert into private.listing_request_deduplication(
    office_id, actor_user_id, request_key, operation, request_hash, state
  ) values (
    p_office_id, caller_id, p_request_key, p_operation, request_hash, 'pending'
  )
  on conflict on constraint listing_request_idempotency_scope_uidx do nothing;
  get diagnostics inserted_rows = row_count;

  if inserted_rows = 0 then
    select d.operation, d.request_hash, d.state, d.response_payload
    into existing_operation, existing_hash, existing_state, existing_response
    from private.listing_request_deduplication d
    where d.office_id = p_office_id
      and d.actor_user_id = caller_id
      and d.request_key = p_request_key
    for update;

    if not found then
      raise exception using errcode = '40001', message = 'IDEMPOTENCY_RETRY_REQUIRED';
    end if;
    if existing_operation <> p_operation or existing_hash <> request_hash then
      raise exception using errcode = '22023', message = 'IDEMPOTENCY_KEY_REUSED_WITH_DIFFERENT_PAYLOAD';
    end if;
    if existing_state <> 'completed' or existing_response is null then
      raise exception using errcode = '40001', message = 'IDEMPOTENCY_REQUEST_NOT_COMPLETED';
    end if;
    -- A member whose role/assignment has since been reduced must not use an
    -- old idempotency key to retrieve a listing they can no longer access.
    if caller_role = 'agent' and p_operation = 'create' then
      if not exists (
        select 1 from public.listings l
        where l.id = (existing_response #>> '{listing,id}')::uuid
          and l.office_id = p_office_id
          and l.assigned_user_id = caller_id
      ) then
        raise exception using errcode = '42501', message = 'AGENT_NO_LONGER_HAS_LISTING_ACCESS';
      end if;
    elsif caller_role = 'agent' and p_operation = 'update' then
      if not exists (
        select 1 from public.listings l
        where l.id = (p_request ->> 'listing_id')::uuid
          and l.office_id = p_office_id
          and l.assigned_user_id = caller_id
      ) then
        raise exception using errcode = '42501', message = 'AGENT_NO_LONGER_HAS_LISTING_ACCESS';
      end if;
    end if;
    -- Version checks are intentionally not re-run on a valid authorized replay.
    return existing_response;
  end if;

  if p_operation = 'create' then
    listing_input := p_request -> 'listing';
    if pg_catalog.jsonb_typeof(listing_input) is distinct from 'object' then
      raise exception using errcode = '22023', message = 'LISTING_OBJECT_REQUIRED';
    end if;
    select k.key into unknown_key
    from pg_catalog.jsonb_object_keys(listing_input) as k(key)
    where k.key <> all(array[
      'listing_code','title','property_type','deal_type','price_text',
      'address_text','status','assigned_user_id'
    ])
    limit 1;
    if unknown_key is not null then
      raise exception using errcode = '22023', message = 'UNSUPPORTED_LISTING_FIELD';
    end if;
    if nullif(pg_catalog.btrim(listing_input ->> 'listing_code'), '') is null
       or nullif(pg_catalog.btrim(listing_input ->> 'title'), '') is null
       or nullif(pg_catalog.btrim(listing_input ->> 'property_type'), '') is null
       or nullif(pg_catalog.btrim(listing_input ->> 'deal_type'), '') is null then
      raise exception using errcode = '22023', message = 'REQUIRED_LISTING_FIELD_MISSING';
    end if;

    if listing_input ? 'assigned_user_id' then
      assigned_id := nullif(listing_input ->> 'assigned_user_id', '')::uuid;
    elsif caller_role = 'agent' then
      assigned_id := caller_id;
    else
      assigned_id := null;
    end if;

    if caller_role = 'agent' and assigned_id is distinct from caller_id then
      raise exception using errcode = '42501', message = 'AGENT_MUST_CREATE_OWN_ASSIGNED_LISTING';
    end if;
    if caller_role not in ('owner','manager','agent') then
      raise exception using errcode = '42501', message = 'LISTING_CREATE_FORBIDDEN';
    end if;
    if assigned_id is not null and not exists (
      select 1 from public.office_members m
      where m.office_id = p_office_id and m.user_id = assigned_id
    ) then
      raise exception using errcode = '22023', message = 'ASSIGNED_USER_MUST_BE_OFFICE_MEMBER';
    end if;

    insert into public.listings(
      office_id, listing_code, title, property_type, deal_type,
      price_text, address_text, status, assigned_user_id, created_by
    ) values (
      p_office_id,
      pg_catalog.btrim(listing_input ->> 'listing_code'),
      pg_catalog.btrim(listing_input ->> 'title'),
      pg_catalog.btrim(listing_input ->> 'property_type'),
      pg_catalog.btrim(listing_input ->> 'deal_type'),
      listing_input ->> 'price_text',
      listing_input ->> 'address_text',
      coalesce(listing_input ->> 'status', 'review'),
      assigned_id,
      caller_id
    )
    returning * into listing_row;

    v_response_payload := pg_catalog.jsonb_build_object(
      'operation','create','listing',pg_catalog.to_jsonb(listing_row)
    );

  elsif p_operation = 'update' then
    listing_id := nullif(p_request ->> 'listing_id','')::uuid;
    expected_version := nullif(p_request ->> 'expected_version','')::bigint;
    patch_input := p_request -> 'patch';
    if listing_id is null or expected_version is null or expected_version < 1
       or pg_catalog.jsonb_typeof(patch_input) is distinct from 'object'
       or patch_input = '{}'::jsonb then
      raise exception using errcode = '22023', message = 'INVALID_LISTING_UPDATE_REQUEST';
    end if;

    select k.key into unknown_key
    from pg_catalog.jsonb_object_keys(patch_input) as k(key)
    where k.key <> all(array[
      'listing_code','title','property_type','deal_type','price_text',
      'address_text','status','assigned_user_id'
    ])
    limit 1;
    if unknown_key is not null then
      raise exception using errcode = '22023', message = 'UNSUPPORTED_LISTING_FIELD';
    end if;
    if (patch_input ? 'listing_code' and nullif(pg_catalog.btrim(patch_input ->> 'listing_code'), '') is null)
       or (patch_input ? 'title' and nullif(pg_catalog.btrim(patch_input ->> 'title'), '') is null)
       or (patch_input ? 'property_type' and nullif(pg_catalog.btrim(patch_input ->> 'property_type'), '') is null)
       or (patch_input ? 'deal_type' and nullif(pg_catalog.btrim(patch_input ->> 'deal_type'), '') is null) then
      raise exception using errcode = '22023', message = 'REQUIRED_LISTING_FIELD_MISSING';
    end if;

    select l.* into listing_row
    from public.listings l
    where l.id = listing_id and l.office_id = p_office_id
    for update;
    if not found then
      raise exception using errcode = '42501', message = 'LISTING_NOT_FOUND_OR_FORBIDDEN';
    end if;
    if caller_role = 'agent' and listing_row.assigned_user_id is distinct from caller_id then
      raise exception using errcode = '42501', message = 'AGENT_CANNOT_UPDATE_OTHER_LISTING';
    elsif caller_role not in ('owner','manager','agent') then
      raise exception using errcode = '42501', message = 'LISTING_UPDATE_FORBIDDEN';
    end if;
    if listing_row.version <> expected_version then
      raise exception using errcode = '40001', message = 'LISTING_VERSION_CONFLICT';
    end if;

    if patch_input ? 'assigned_user_id' then
      assigned_id := nullif(patch_input ->> 'assigned_user_id','')::uuid;
      if caller_role = 'agent' and assigned_id is distinct from caller_id then
        raise exception using errcode = '42501', message = 'AGENT_CANNOT_REASSIGN_LISTING';
      end if;
      if assigned_id is not null and not exists (
        select 1 from public.office_members m
        where m.office_id = p_office_id and m.user_id = assigned_id
      ) then
        raise exception using errcode = '22023', message = 'ASSIGNED_USER_MUST_BE_OFFICE_MEMBER';
      end if;
    end if;

    update public.listings l set
      listing_code = case when patch_input ? 'listing_code' then pg_catalog.btrim(patch_input ->> 'listing_code') else l.listing_code end,
      title = case when patch_input ? 'title' then pg_catalog.btrim(patch_input ->> 'title') else l.title end,
      property_type = case when patch_input ? 'property_type' then pg_catalog.btrim(patch_input ->> 'property_type') else l.property_type end,
      deal_type = case when patch_input ? 'deal_type' then pg_catalog.btrim(patch_input ->> 'deal_type') else l.deal_type end,
      price_text = case when patch_input ? 'price_text' then patch_input ->> 'price_text' else l.price_text end,
      address_text = case when patch_input ? 'address_text' then patch_input ->> 'address_text' else l.address_text end,
      status = case when patch_input ? 'status' then patch_input ->> 'status' else l.status end,
      assigned_user_id = case when patch_input ? 'assigned_user_id' then assigned_id else l.assigned_user_id end
    where l.id = listing_id and l.office_id = p_office_id
    returning l.* into listing_row;

    v_response_payload := pg_catalog.jsonb_build_object(
      'operation','update','listing',pg_catalog.to_jsonb(listing_row)
    );

  else
    listing_id := nullif(p_request ->> 'listing_id','')::uuid;
    expected_version := nullif(p_request ->> 'expected_version','')::bigint;
    if listing_id is null or expected_version is null or expected_version < 1 then
      raise exception using errcode = '22023', message = 'INVALID_LISTING_DELETE_REQUEST';
    end if;
    if caller_role not in ('owner','manager') then
      raise exception using errcode = '42501', message = 'LISTING_DELETE_FORBIDDEN';
    end if;

    select l.* into listing_row
    from public.listings l
    where l.id = listing_id and l.office_id = p_office_id
    for update;
    if not found then
      raise exception using errcode = '42501', message = 'LISTING_NOT_FOUND_OR_FORBIDDEN';
    end if;
    if listing_row.version <> expected_version then
      raise exception using errcode = '40001', message = 'LISTING_VERSION_CONFLICT';
    end if;

    delete from public.listings l
    where l.id = listing_id and l.office_id = p_office_id;
    v_response_payload := pg_catalog.jsonb_build_object(
      'operation','delete','deleted',true,'listing',pg_catalog.to_jsonb(listing_row)
    );
  end if;

  update private.listing_request_deduplication d
  set state = 'completed',
      response_payload = v_response_payload,
      completed_at = pg_catalog.clock_timestamp()
  where d.office_id = p_office_id
    and d.actor_user_id = caller_id
    and d.request_key = p_request_key
    and d.state = 'pending';
  get diagnostics inserted_rows = row_count;
  if inserted_rows <> 1 then
    raise exception using errcode = '40001', message = 'IDEMPOTENCY_COMPLETION_WRITE_FAILED';
  end if;

  return v_response_payload;
end;
$$;
revoke all on function private.mutate_listing_atomically(text,uuid,uuid,jsonb) from public, anon, authenticated;

create or replace function public.create_listing_idempotent(
  p_office_id uuid,
  p_request_key uuid,
  p_listing jsonb
)
returns jsonb
language sql
security definer
set search_path = ''
set row_security = off
as $$
  select private.mutate_listing_atomically(
    'create', p_office_id, p_request_key,
    pg_catalog.jsonb_build_object('listing', p_listing)
  );
$$;

create or replace function public.update_listing_idempotent(
  p_office_id uuid,
  p_request_key uuid,
  p_listing_id uuid,
  p_expected_version bigint,
  p_patch jsonb
)
returns jsonb
language sql
security definer
set search_path = ''
set row_security = off
as $$
  select private.mutate_listing_atomically(
    'update', p_office_id, p_request_key,
    pg_catalog.jsonb_build_object(
      'listing_id', p_listing_id,
      'expected_version', p_expected_version,
      'patch', p_patch
    )
  );
$$;

create or replace function public.delete_listing_idempotent(
  p_office_id uuid,
  p_request_key uuid,
  p_listing_id uuid,
  p_expected_version bigint
)
returns jsonb
language sql
security definer
set search_path = ''
set row_security = off
as $$
  select private.mutate_listing_atomically(
    'delete', p_office_id, p_request_key,
    pg_catalog.jsonb_build_object(
      'listing_id', p_listing_id,
      'expected_version', p_expected_version
    )
  );
$$;

revoke all on function public.create_listing_idempotent(uuid,uuid,jsonb) from public, anon, authenticated;
revoke all on function public.update_listing_idempotent(uuid,uuid,uuid,bigint,jsonb) from public, anon, authenticated;
revoke all on function public.delete_listing_idempotent(uuid,uuid,uuid,bigint) from public, anon, authenticated;
grant execute on function public.create_listing_idempotent(uuid,uuid,jsonb) to authenticated;
grant execute on function public.update_listing_idempotent(uuid,uuid,uuid,bigint,jsonb) to authenticated;
grant execute on function public.delete_listing_idempotent(uuid,uuid,uuid,bigint) to authenticated;

comment on function public.create_listing_idempotent(uuid,uuid,jsonb) is
  'Atomically creates a listing and stores its idempotent response. Caller identity is auth.uid().';
comment on function public.update_listing_idempotent(uuid,uuid,uuid,bigint,jsonb) is
  'Atomically updates a listing with expected-version CAS and stores its idempotent response.';
comment on function public.delete_listing_idempotent(uuid,uuid,uuid,bigint) is
  'Atomically deletes a listing with expected-version CAS and stores its idempotent response.';

commit;
