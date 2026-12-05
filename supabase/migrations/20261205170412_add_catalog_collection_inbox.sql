-- Collection is a private, unverified inbox. It cannot publish catalog rows.
create table public.catalog_collection_runs (
  id uuid primary key default gen_random_uuid(),
  source_key text not null check (source_key in ('on_the_move_rss', 'on_the_move_directory')),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  status text not null default 'running' check (status in ('running', 'succeeded', 'partial', 'failed')),
  discovered_count integer not null default 0 check (discovered_count >= 0),
  residency_count integer not null default 0 check (residency_count >= 0),
  changed_count integer not null default 0 check (changed_count >= 0),
  error_messages jsonb not null default '[]'::jsonb check (jsonb_typeof(error_messages) = 'array'),
  constraint collection_run_finished check ((status = 'running') = (finished_at is null))
);

create table public.catalog_collection_items (
  source_url text primary key check (source_url ~ '^https://on-the-move\.org/news/[a-z0-9-]+$'),
  -- One logical opportunity; each channel retains its own typed observation.
  -- A sparse RSS observation cannot erase a richer directory observation.
  observations jsonb not null default '{}'::jsonb check (jsonb_typeof(observations) = 'object'),
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  last_changed_at timestamptz not null default now()
);

alter table public.catalog_collection_runs enable row level security;
alter table public.catalog_collection_items enable row level security;
revoke all on table public.catalog_collection_runs from public, anon, authenticated;
revoke all on table public.catalog_collection_items from public, anon, authenticated;
grant select, insert, update on table public.catalog_collection_runs to service_role;
grant select, insert, update on table public.catalog_collection_items to service_role;

create index catalog_collection_runs_recent on public.catalog_collection_runs (started_at desc);

create function public.record_catalog_collection_item(channel text, candidate jsonb)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  target_url text := candidate ->> 'sourceUrl';
  content_hash text := md5(candidate::text);
  prior_hash text;
begin
  if channel not in ('on_the_move_rss', 'on_the_move_directory')
     or channel is null
     or jsonb_typeof(candidate) is distinct from 'object'
     or candidate ->> 'schemaVersion' is distinct from '1'
     or target_url is null
     or target_url !~ '^https://on-the-move\.org/news/[a-z0-9-]+$' then
    raise exception 'Invalid collection channel or candidate';
  end if;

  -- Serialize observations of this URL, including concurrent first inserts.
  perform pg_advisory_xact_lock(hashtextextended(target_url, 0));
  select observations -> channel ->> 'contentHash' into prior_hash
    from public.catalog_collection_items where source_url = target_url;

  insert into public.catalog_collection_items (source_url, observations)
  values (target_url, jsonb_build_object(channel, jsonb_build_object(
    'contentHash', content_hash, 'payload', candidate, 'fetchedAt', now()
  )))
  on conflict (source_url) do update set
    observations = catalog_collection_items.observations || excluded.observations,
    last_seen_at = now(),
    last_changed_at = case when prior_hash is distinct from content_hash
      then now() else catalog_collection_items.last_changed_at end;

  return prior_hash is distinct from content_hash;
end;
$$;

revoke all on function public.record_catalog_collection_item(text, jsonb) from public, anon, authenticated;
grant execute on function public.record_catalog_collection_item(text, jsonb) to service_role;
