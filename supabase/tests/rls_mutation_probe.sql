-- REAL OFFICE RLS mutation probe.
-- Test-only policy weakening inside an explicit transaction; never alters migrations.
\set ON_ERROR_STOP on
BEGIN;
CREATE POLICY ci_mutation_probe_listings_select
  ON public.listings AS PERMISSIVE FOR SELECT TO authenticated USING (true);
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
DO $mutation_probe$
DECLARE leaked_count integer; diagnostic_message text;
BEGIN
  SELECT count(*) INTO leaked_count FROM public.listings
  WHERE id='20000000-0000-4000-8000-000000000001';
  IF leaked_count > 0 THEN
    RAISE EXCEPTION USING ERRCODE='P0001',
      MESSAGE=format('MUTATION_PROBE_EXPECTED_FAILURE: B-owner exposed %s A-office listing(s)',leaked_count);
  END IF;
  RAISE EXCEPTION USING ERRCODE='P0001',
    MESSAGE='MUTATION_PROBE_NOT_DETECTED: weakened SELECT policy did not expose A-office fixture';
EXCEPTION WHEN SQLSTATE 'P0001' THEN
  GET STACKED DIAGNOSTICS diagnostic_message=MESSAGE_TEXT;
  IF diagnostic_message LIKE 'MUTATION_PROBE_EXPECTED_FAILURE:%' THEN
    RAISE NOTICE '%',diagnostic_message;
  ELSE
    RAISE;
  END IF;
END
$mutation_probe$;
RESET ROLE;
ROLLBACK;
DO $rollback_check$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public'
    AND tablename='listings' AND policyname='ci_mutation_probe_listings_select') THEN
    RAISE EXCEPTION 'MUTATION_PROBE_ROLLBACK_FAILED: temporary policy still exists';
  END IF;
  RAISE NOTICE 'MUTATION_PROBE_ROLLBACK_CONFIRMED';
END
$rollback_check$;
SELECT 'MUTATION_PROBE_PASS' AS result;
