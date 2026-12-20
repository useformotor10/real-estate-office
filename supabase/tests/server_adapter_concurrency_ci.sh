#!/usr/bin/env bash
set -Eeuo pipefail

: "\${PGHOST:=127.0.0.1}"
: "\${PGPORT:=5432}"
: "\${PGUSER:=postgres}"
: "\${PGPASSWORD:=postgres}"
: "\${PGDATABASE:=real_office_test}"
export PGHOST PGPORT PGUSER PGPASSWORD PGDATABASE

listing_id="20000000-0000-4000-8000-000000000020"
office_id="20000000-0000-4000-8000-000000000010"
owner_id="20000000-0000-4000-8000-000000000001"
log_file="$(mktemp)"
cleanup() {
  if [[ -n "\${writer_pid:-}" ]]; then wait "$writer_pid" 2>/dev/null || true; fi
  rm -f "$log_file"
  psql -v ON_ERROR_STOP=1 -c "delete from public.listings where id='\${listing_id}'" >/dev/null
}
trap cleanup EXIT

psql -v ON_ERROR_STOP=1 <<SQL
insert into public.listings(id,office_id,listing_code,title,property_type,deal_type,status,assigned_user_id,created_by)
values ('\${listing_id}','\${office_id}','SYN-CONCURRENT-001','before','apartment','sale','review','\${owner_id}','\${owner_id}')
on conflict (id) do update set listing_code=excluded.listing_code,title='before',version=1;
SQL

# Writer A obtains the row lock and commits version 2 after a short hold.
psql -v ON_ERROR_STOP=1 >"$log_file" 2>&1 <<SQL &
begin;
update public.listings set title='writer A wins'
where id='\${listing_id}' and version=1;
\\echo CONCURRENCY_WRITER_A_LOCKED
select pg_sleep(2);
commit;
SQL
writer_pid=$!

for attempt in $(seq 1 50); do
  if grep -q 'CONCURRENCY_WRITER_A_LOCKED' "$log_file"; then break; fi
  if ! kill -0 "$writer_pid" 2>/dev/null; then cat "$log_file"; echo "Writer A exited before lock marker"; exit 1; fi
  sleep 0.1
done
grep -q 'CONCURRENCY_WRITER_A_LOCKED' "$log_file" || { cat "$log_file"; echo "Writer A lock marker timed out"; exit 1; }

# Writer B starts while A holds the row lock. Under READ COMMITTED its
# version=1 predicate is rechecked after A commits and therefore updates zero rows.
rows_updated="$(psql -X -A -t -v ON_ERROR_STOP=1 -c "
with changed as (
  update public.listings set title='writer B must lose'
  where id='\${listing_id}' and version=1
  returning id
)
select count(*) from changed;
")"
wait "$writer_pid"
writer_pid=""

[[ "$rows_updated" == "0" ]] || {
  cat "$log_file"
  echo "CONCURRENCY FAIL: stale writer changed $rows_updated rows (expected 0)"
  exit 1
}
version="$(psql -X -A -t -v ON_ERROR_STOP=1 -c "select version from public.listings where id='\${listing_id}'")"
[[ "$version" == "2" ]] || { echo "CONCURRENCY FAIL: expected version 2, got $version"; exit 1; }

echo "CONCURRENCY_CAS_PASS: writer A committed version 2; stale writer B updated 0 rows"
