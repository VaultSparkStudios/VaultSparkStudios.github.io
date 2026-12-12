-- Server-only functions are callable by the server only (S423).
-- Supabase default privileges grant EXECUTE on every new public function to anon and
-- authenticated. These functions trust their caller, so signed-out visitors lose all ten
-- and signed-in members keep only the investor KPI series read. service_role is unchanged.
do $migration$
declare
  fn record;
  found_count int := 0;
begin
  for fn in
    select p.oid::regprocedure as sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in (
      'add_reputation', 'consume_api_rate_limit', 'increment_follow_counts', 'decrement_follow_counts',
      'get_investor_kpi_series', 'get_investor_request_count', 'maybe_award_genesis_badge',
      'promote_verification_tier', 'update_interest_embedding', 'write_investor_kpi_snapshot')
  loop
    found_count := found_count + 1;
    execute format('revoke execute on function %s from public, anon', fn.sig);
    if fn.proname = 'get_investor_kpi_series' then
      execute format('grant execute on function %s to authenticated', fn.sig);
    else
      execute format('revoke execute on function %s from authenticated', fn.sig);
    end if;
    if has_function_privilege('anon', fn.sig, 'execute') then
      raise exception 'anon can still execute %', fn.sig;
    end if;
    if has_function_privilege('authenticated', fn.sig, 'execute') <> (fn.proname = 'get_investor_kpi_series') then
      raise exception 'unexpected member grant on %', fn.sig;
    end if;
    if not has_function_privilege('service_role', fn.sig, 'execute') then
      raise exception 'service_role lost %', fn.sig;
    end if;
  end loop;
  if found_count <> 10 then
    raise exception 'expected 10 functions, found %', found_count;
  end if;
end
$migration$;
