-- REAL OFFICE RLS integration tests for ephemeral PostgreSQL in GitHub Actions.
-- Uses synthetic identities only. Run after ci-bootstrap.sql, schema.sql and RLS migration.
\set ON_ERROR_STOP on

-- Fixed synthetic users, two offices, and cross-office / cross-agent listings.
insert into auth.users(id) values
 ('00000000-0000-4000-8000-000000000001'), -- A-owner
 ('00000000-0000-4000-8000-000000000002'), -- A-manager
 ('00000000-0000-4000-8000-000000000003'), -- A-agent
 ('00000000-0000-4000-8000-000000000004'), -- A-agent peer
 ('00000000-0000-4000-8000-000000000005'), -- B-owner
 ('00000000-0000-4000-8000-000000000006')  -- outsider
on conflict do nothing;

insert into public.offices(id,name) values
 ('10000000-0000-4000-8000-000000000001','CI Synthetic Office A'),
 ('10000000-0000-4000-8000-000000000002','CI Synthetic Office B')
on conflict do nothing;

insert into public.office_members(office_id,user_id,role) values
 ('10000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000001','owner'),
 ('10000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','manager'),
 ('10000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000003','agent'),
 ('10000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000004','agent'),
 ('10000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000005','owner')
on conflict do nothing;

insert into public.listings(id,office_id,listing_code,title,property_type,deal_type,status,assigned_user_id,created_by) values
 ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','CI-A-OWN','A agent own listing','apartment','sale','active','00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000001'),
 ('20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','CI-A-PEER','A peer listing','office','rent','review','00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000001'),
 ('20000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000002','CI-B-OWN','B owner listing','house','sale','active','00000000-0000-4000-8000-000000000005','00000000-0000-4000-8000-000000000005')
on conflict do nothing;

-- RLS-01: anon has no direct SELECT grant on protected business tables.
set role anon;
select set_config('request.jwt.claim.sub','',false);
do $$
begin
  begin
    perform count(*) from public.offices;
    raise exception 'RLS-01 FAIL: anon unexpectedly selected offices';
  exception when insufficient_privilege then
    raise notice 'RLS-01 PASS: anon cannot select offices';
  end;
  begin
    perform count(*) from public.listings;
    raise exception 'RLS-01 FAIL: anon unexpectedly selected listings';
  exception when insufficient_privilege then
    raise notice 'RLS-01 PASS: anon cannot select listings';
  end;
end
$$;
reset role;

-- RLS-02: A-owner sees only the office and listings belonging to office A.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
do $$
declare office_count integer; listing_count integer;
begin
  select count(*) into office_count from public.offices;
  select count(*) into listing_count from public.listings;
  if office_count <> 1 or listing_count <> 2 then
    raise exception 'RLS-02 FAIL: expected office A and its 2 listings; got offices %, listings %', office_count, listing_count;
  end if;
  raise notice 'RLS-02 PASS: A-owner sees only office A and its listings';
end
$$;

-- RLS-03: owner can rename the office and create/update/delete listings;
-- manager can manage listings but cannot rename the office.
do $$
declare affected integer; new_id uuid := '20000000-0000-4000-8000-000000000013';
begin
  update public.offices set name='CI Synthetic Office A Renamed'
  where id='10000000-0000-4000-8000-000000000001';
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'RLS-03 FAIL: owner office update affected % rows', affected; end if;

  insert into public.listings(id,office_id,listing_code,title,property_type,deal_type,assigned_user_id,created_by)
  values(new_id,'10000000-0000-4000-8000-000000000001','CI-RLS03-OWNER','Owner created','apartment','sale',
    '00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000001');
  update public.listings set title='Owner updated' where id=new_id;
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'RLS-03 FAIL: owner listing update affected % rows', affected; end if;
  delete from public.listings where id=new_id;
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'RLS-03 FAIL: owner listing delete affected % rows', affected; end if;
end
$$;
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',false);
do $$
declare affected integer; new_id uuid := '20000000-0000-4000-8000-000000000014';
begin
  update public.offices set name='Manager must not rename'
  where id='10000000-0000-4000-8000-000000000001';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'RLS-03 FAIL: manager unexpectedly renamed office'; end if;

  insert into public.listings(id,office_id,listing_code,title,property_type,deal_type,assigned_user_id,created_by)
  values(new_id,'10000000-0000-4000-8000-000000000001','CI-RLS03-MANAGER','Manager created','apartment','sale',
    '00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000002');
  update public.listings set title='Manager updated' where id=new_id;
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'RLS-03 FAIL: manager listing update affected % rows', affected; end if;
  delete from public.listings where id=new_id;
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'RLS-03 FAIL: manager listing delete affected % rows', affected; end if;
  raise notice 'RLS-03 PASS: owner/manager listing management; owner-only office rename';
end
$$;
reset role;

-- RLS-04: agent can read and update a listing assigned to themselves.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',false);
do $$
declare affected integer; visible_count integer;
begin
  select count(*) into visible_count from public.listings
  where id='20000000-0000-4000-8000-000000000001';
  if visible_count <> 1 then raise exception 'RLS-04 FAIL: agent cannot read own assigned listing'; end if;
  update public.listings set title='Agent updated own listing'
  where id='20000000-0000-4000-8000-000000000001';
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'RLS-04 FAIL: agent update affected % rows', affected; end if;
  raise notice 'RLS-04 PASS: agent reads and updates own assigned listing';
end
$$;

-- RLS-05: agent cannot update another agent's listing (RLS filters row to zero).
do $$
declare affected integer;
begin
  update public.listings set title='Unauthorized edit'
  where id='20000000-0000-4000-8000-000000000002';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'RLS-05 FAIL: agent changed peer listing'; end if;
  raise notice 'RLS-05 PASS: agent cannot update peer listing';
end
$$;

-- RLS-06: agent cannot delete even their own assigned listing.
do $$
declare affected integer;
begin
  delete from public.listings where id='20000000-0000-4000-8000-000000000001';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'RLS-06 FAIL: agent deleted assigned listing'; end if;
  raise notice 'RLS-06 PASS: agent delete is blocked';
end
$$;

-- RLS-07: agent can create a listing assigned to themselves.
do $$
declare visible_count integer;
begin
  insert into public.listings(id,office_id,listing_code,title,property_type,deal_type,assigned_user_id,created_by)
  values('20000000-0000-4000-8000-000000000007','10000000-0000-4000-8000-000000000001',
    'CI-RLS07','Agent self assigned','apartment','rent',
    '00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000003');
  select count(*) into visible_count from public.listings where id='20000000-0000-4000-8000-000000000007';
  if visible_count <> 1 then raise exception 'RLS-07 FAIL: inserted row not visible'; end if;
  raise notice 'RLS-07 PASS: agent creates self-assigned listing';
end
$$;

-- RLS-08: agent cannot create a listing assigned to a different user.
do $$
begin
  begin
    insert into public.listings(id,office_id,listing_code,title,property_type,deal_type,assigned_user_id,created_by)
    values('20000000-0000-4000-8000-000000000008','10000000-0000-4000-8000-000000000001',
      'CI-RLS08','Agent assigned to peer','apartment','rent',
      '00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000003');
    raise exception 'RLS-08 FAIL: agent created listing assigned to peer';
  exception when insufficient_privilege then
    raise notice 'RLS-08 PASS: agent cannot create listing for another user';
  end;
end
$$;
reset role;

-- RLS-09: B-owner cannot see or modify office A data.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',false);
do $$
declare visible_count integer; affected integer;
begin
  select count(*) into visible_count from public.offices
  where id='10000000-0000-4000-8000-000000000001';
  if visible_count <> 0 then raise exception 'RLS-09 FAIL: B-owner read office A'; end if;
  select count(*) into visible_count from public.listings
  where id='20000000-0000-4000-8000-000000000001';
  if visible_count <> 0 then raise exception 'RLS-09 FAIL: B-owner read A listing'; end if;
  update public.listings set title='Cross-office attack'
  where id='20000000-0000-4000-8000-000000000001';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'RLS-09 FAIL: B-owner modified A listing'; end if;
  raise notice 'RLS-09 PASS: office B cannot read or modify office A';
end
$$;
reset role;

-- RLS-10: outsider sees no listings and cannot create into office A.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000006',false);
do $$
declare visible_count integer;
begin
  select count(*) into visible_count from public.listings;
  if visible_count <> 0 then raise exception 'RLS-10 FAIL: outsider saw % listings', visible_count; end if;
  begin
    insert into public.listings(id,office_id,listing_code,title,property_type,deal_type,assigned_user_id,created_by)
    values('20000000-0000-4000-8000-000000000010','10000000-0000-4000-8000-000000000001',
      'CI-RLS10','Outsider insert','apartment','rent',
      '00000000-0000-4000-8000-000000000006','00000000-0000-4000-8000-000000000006');
    raise exception 'RLS-10 FAIL: outsider inserted into office A';
  exception when insufficient_privilege then
    raise notice 'RLS-10 PASS: outsider cannot read or insert listings';
  end;
end
$$;
reset role;

-- RLS-11: membership table is read-only for authenticated clients.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',false);
do $$
begin
  if has_table_privilege('authenticated','public.office_members','INSERT')
     or has_table_privilege('authenticated','public.office_members','UPDATE')
     or has_table_privilege('authenticated','public.office_members','DELETE') then
    raise exception 'RLS-11 FAIL: authenticated has direct membership write privileges';
  end if;
  raise notice 'RLS-11 PASS: direct membership insert/update/delete privileges revoked';
end
$$;
reset role;

-- RLS-12: anon cannot execute the private office bootstrap RPC.
set role anon;
select set_config('request.jwt.claim.sub','',false);
do $$
begin
  begin
    perform private.create_office('Anon must fail');
    raise exception 'RLS-12 FAIL: anon called private.create_office';
  exception when insufficient_privilege then
    raise notice 'RLS-12 PASS: anon cannot execute private.create_office';
  end;
end
$$;
reset role;

-- RLS-13: authenticated owner can create an office and is inserted as its owner.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
do $$
declare new_office_id uuid; member_role text;
begin
  new_office_id := private.create_office('CI Created Office');
  select role into member_role from public.office_members
  where office_id=new_office_id and user_id=auth.uid();
  if member_role is distinct from 'owner' then
    raise exception 'RLS-13 FAIL: creator membership role is %, expected owner', member_role;
  end if;
  raise notice 'RLS-13 PASS: office creator is registered as owner';
end
$$;
reset role;

select 'ALL 13 RLS SCENARIOS PASSED' as result;
