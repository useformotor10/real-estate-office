#!/usr/bin/env bash
set -Eeuo pipefail

: "\${PGHOST:=127.0.0.1}"
: "\${PGPORT:=5432}"
: "\${PGUSER:=postgres}"
: "\${PGPASSWORD:=postgres}"
: "\${PGDATABASE:=real_office_test}"
export PGHOST PGPORT PGUSER PGPASSWORD PGDATABASE

office_id="40000000-0000-4000-8000-000000000020"
actor_id="40000000-0000-4000-8000-000000000021"
request_key="41000000-0000-4000-8000-000000000020"
listing_code="SYN-IDEM-CONCURRENT-001"
log_a="$(mktemp)"
log_b="$(mktemp)"
cleanup() {
  if [[ -n "\${pid_a:-}" ]]; then wait "$pid_a" 2>/dev/null || true; fi
  if [[ -n "\${pid_b:-}" ]]; then wait "$pid_b" 2>/dev/null || true; fi
  psql -X -v ON_ERROR_STOP=1 <<SQL >/dev/null
drop trigger if exists ci_pause_idempotent_insert on public.listings;
drop function if exists public.ci_pause_idempotent_insert();
delete from public.offices where id='\${office_id}';
delete from auth.users where id='\${actor_id}';
SQL
  rm -f "$log_a" "$log_b"
}
trap cleanup EXIT

psql -X -v ON_ERROR_STOP=1 <<SQL
insert into auth.users(id,email,email_confirmed_at)
values ('\${actor_id}','atomic.concurrent@example.test',now())
on conflict(id) do update set email=excluded.email,email_confirmed_at=excluded.email_confirmed_at;
insert into public.offices(id,name)
values ('\${office_id}','Atomic concurrency synthetic office')
on conflict(id) do nothing;
insert into public.office_members(office_id,user_id,role)
values ('\${office_id}','\${actor_id}','owner')
on conflict do nothing;

create or replace function public.ci_pause_idempotent_insert()
returns trigger language plpgsql set search_path=''
as $trigger$
begin
  if new.listing_code = '\${listing_code}' then
    perform pg_catalog.pg_sleep(2);
  end if;
  return new;
end;
$trigger$;
drop trigger if exists ci_pause_idempotent_insert on public.listings;
create trigger ci_pause_idempotent_insert
before insert on public.listings
for each row execute function public.ci_pause_idempotent_insert();
SQL

# Writer A inserts the unique ledger key and pauses inside its listing INSERT.
psql -X -A -t -q -v ON_ERROR_STOP=1 >"$log_a" 2>&1 <<SQL &
begin;
set local role authenticated;
set local "request.jwt.claim.sub" = '\${actor_id}';
select public.create_listing_idempotent(
  '\${office_id}', '\${request_key}',
  '{"listing_code":"\${listing_code}","title":"Concurrent synthetic create","property_type":"apartment","deal_type":"sale"}'::jsonb
);
commit;
SQL
pid_a=$!

# Wait until writer A is demonstrably inside the trigger's pg_sleep.
observed=0
for attempt in $(seq 1 80); do
  active="$(psql -X -A -t -q -v ON_ERROR_STOP=1 -c "
    select count(*) from pg_stat_activity
    where pid <> pg_backend_pid()
      and datname = current_database()
      and state = 'active'
      and wait_event = 'PgSleep'
      and query like '%create_listing_idempotent%';
  ")"
  if [[ "$active" -ge 1 ]]; then observed=1; break; fi
  if ! kill -0 "$pid_a" 2>/dev/null; then cat "$log_a"; echo "Writer A exited before entering the mutation trigger"; exit 1; fi
  sleep 0.05
done
[[ "$observed" == "1" ]] || { cat "$log_a"; echo "Timed out waiting for writer A's mutation trigger"; exit 1; }

# Writer B races with A on the same (office, actor, request_key). Its INSERT
# waits on the unique constraint and must replay A's committed JSON response.
psql -X -A -t -q -v ON_ERROR_STOP=1 >"$log_b" 2>&1 <<SQL &
begin;
set local role authenticated;
set local "request.jwt.claim.sub" = '\${actor_id}';
select public.create_listing_idempotent(
  '\${office_id}', '\${request_key}',
  '{"listing_code":"\${listing_code}","title":"Concurrent synthetic create","property_type":"apartment","deal_type":"sale"}'::jsonb
);
commit;
SQL
pid_b=$!

wait "$pid_a"
pid_a=""
wait "$pid_b"
pid_b=""

result_a="$(tr -d '\\r\\n' <"$log_a")"
result_b="$(tr -d '\\r\\n' <"$log_b")"
[[ -n "$result_a" && "$result_a" == "$result_b" ]] || {
  echo "IDEMPOTENCY CONCURRENCY FAIL: concurrent responses differ"
  echo "writer A: $result_a"
  echo "writer B: $result_b"
  exit 1
}

listing_count="$(psql -X -A -t -q -v ON_ERROR_STOP=1 -c "
select count(*) from public.listings
where office_id='\${office_id}' and listing_code='\${listing_code}';
")"
ledger_count="$(psql -X -A -t -q -v ON_ERROR_STOP=1 -c "
select count(*) from private.listing_request_deduplication
where office_id='\${office_id}' and actor_user_id='\${actor_id}'
  and request_key='\${request_key}' and state='completed';
")"
[[ "$listing_count" == "1" && "$ledger_count" == "1" ]] || {
  echo "IDEMPOTENCY CONCURRENCY FAIL: listings=$listing_count ledger=$ledger_count"
  exit 1
}

echo "IDEMPOTENCY_CONCURRENCY_PASS: two overlapping callers received the same result; one listing and one completed ledger row"
