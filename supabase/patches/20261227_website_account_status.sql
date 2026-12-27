-- For an installation without the account-data schema. An existing table or routine aborts the patch.
-- This release exposes only status. It does not install export, erasure or processing functions.
begin;
create table public.website_account_deletions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique,
  email text,
  state text not null default 'requested' check (state in ('requested','processing','erased','completed')),
  requested_at timestamptz not null default now(),
  erased_at timestamptz,
  completed_at timestamptz,
  billing jsonb,
  media_paths jsonb not null default '[]'::jsonb,
  billing_done boolean not null default false,
  marketing_done boolean not null default false,
  media_done boolean not null default false,
  lease_token uuid,
  lease_until timestamptz,
  attempts integer not null default 0,
  last_error_code text,
  constraint website_account_destination_size check (email is null or char_length(email) between 3 and 254)
);
alter table public.website_account_deletions enable row level security;
revoke all on table public.website_account_deletions from public, anon, authenticated, service_role;

create function public.website_account_status(p_user_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $status$
  select coalesce((
    select pg_catalog.jsonb_build_object(
    'id', j.id,
    'state', j.state,
    'requested_at', j.requested_at,
    'erased_at', j.erased_at,
    'completed_at', j.completed_at,
    'last_error_code', j.last_error_code
  )
    from public.website_account_deletions as j
    where j.user_id = p_user_id
  ), 'null'::jsonb)
$status$;
revoke all on function public.website_account_status(uuid) from public, anon, authenticated, service_role;
grant execute on function public.website_account_status(uuid) to service_role;

commit;
