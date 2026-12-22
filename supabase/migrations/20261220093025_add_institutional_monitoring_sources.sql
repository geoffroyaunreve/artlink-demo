-- Add the four institutional source connectors and Artistcalls access monitoring.
-- No catalog rows, publishing functions, grants or RLS policies are changed.
alter table public.catalog_collection_runs
  drop constraint catalog_collection_runs_source_key_check,
  add constraint catalog_collection_runs_source_key_check check (source_key in (
    'on_the_move_rss', 'on_the_move_directory', 'artist_communities', 'transartists', 'nyfa',
    'artist_communities_ongoing', 'res_artis', 'artconnect', 'artrabbit', 'artquest', 'air_j', 'china_residencies', 'creative_west', 'residency_unlimited', 'e_flux', 'culture360',
    'banff_centre', 'hiap', 'tokas', 'kyoto_art_center', 'artistcalls'
  ));

alter table public.catalog_collection_items
  drop constraint catalog_collection_items_source_url_check,
  add constraint catalog_collection_items_source_url_check check (
    source_url ~ '^https://on-the-move\.org/news/[a-z0-9-]+$'
    or source_url ~ '^https://artistcommunities\.org/directory/open-calls/[a-z0-9-]+$'
    or source_url ~ '^https://www\.transartists\.org/en/news/[a-z0-9-]+$'
    or source_url ~ '^https://resartis\.org/open-call/([A-Za-z0-9_-]|%[0-9A-F]{2})+/$'
    or source_url ~ '^https://www\.artconnect\.com/opportunity/[A-Za-z0-9_-]+$'
    or source_url ~ '^https://www\.artrabbit\.com/artist-opportunities/[0-9]{4}/[a-z]+/[a-z0-9-]+$'
    or source_url ~ '^https://artquest\.org\.uk/opportunity/[a-z0-9-]+/$'
    or source_url ~ '^https://air-j\.info/en/program/([A-Za-z0-9-]|%[0-9A-F]{2})+/$'
    or source_url ~ '^https://www\.chinaresidencies\.org/residencies/[a-z0-9-]+$'
    or source_url ~ '^https://opportunities\.wearecreativewest\.org/opportunity/[1-9][0-9]*/[A-Z][A-Z0-9_]+$'
    or source_url ~ '^https://residencyunlimited\.org/programs/[a-z0-9-]+/$'
    or source_url ~ '^https://www\.e-flux\.com/announcements/[1-9][0-9]*/[a-z0-9-]+$'
    or source_url ~ '^https://culture360\.asef\.org/opportunities/[a-z0-9-]+/$'
    or source_url ~ '^https://www\.banffcentre\.ca/node/[1-9][0-9]*$'
    or source_url ~ '^https://www\.hiap\.fi/open-call/[a-z0-9-]+/$'
    or source_url ~ '^https://www\.tokyoartsandspace\.jp/en/archive/application/20[0-9]{2}/[0-9]{8}-[0-9]+\.html$'
    or source_url ~ '^https://www\.kac\.or\.jp/en/news/[0-9]{6,8}/$'
    or source_url ~ '^https://www\.nyfa\.org/opportunities/opportunity-info/\?id=[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  );

create or replace function public.record_catalog_collection_item(channel text, candidate jsonb)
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
  if jsonb_typeof(candidate) is distinct from 'object'
     or candidate ->> 'schemaVersion' is distinct from '1'
     or target_url is null
     or not coalesce(case channel
       when 'on_the_move_rss' then target_url ~ '^https://on-the-move\.org/news/[a-z0-9-]+$'
       when 'on_the_move_directory' then target_url ~ '^https://on-the-move\.org/news/[a-z0-9-]+$'
       when 'artist_communities' then target_url ~ '^https://artistcommunities\.org/directory/open-calls/[a-z0-9-]+$'
       when 'transartists' then target_url ~ '^https://www\.transartists\.org/en/news/[a-z0-9-]+$'
       when 'artist_communities_ongoing' then target_url ~ '^https://artistcommunities\.org/directory/open-calls/[a-z0-9-]+$'
       when 'res_artis' then target_url ~ '^https://resartis\.org/open-call/([A-Za-z0-9_-]|%[0-9A-F]{2})+/$'
       when 'artconnect' then target_url ~ '^https://www\.artconnect\.com/opportunity/[A-Za-z0-9_-]+$'
       when 'artrabbit' then target_url ~ '^https://www\.artrabbit\.com/artist-opportunities/[0-9]{4}/[a-z]+/[a-z0-9-]+$'
       when 'artquest' then target_url ~ '^https://artquest\.org\.uk/opportunity/[a-z0-9-]+/$'
       when 'air_j' then target_url ~ '^https://air-j\.info/en/program/([A-Za-z0-9-]|%[0-9A-F]{2})+/$'
       when 'china_residencies' then target_url ~ '^https://www\.chinaresidencies\.org/residencies/[a-z0-9-]+$'
       when 'creative_west' then target_url ~ '^https://opportunities\.wearecreativewest\.org/opportunity/[1-9][0-9]*/[A-Z][A-Z0-9_]+$'
       when 'residency_unlimited' then target_url ~ '^https://residencyunlimited\.org/programs/[a-z0-9-]+/$'
       when 'e_flux' then target_url ~ '^https://www\.e-flux\.com/announcements/[1-9][0-9]*/[a-z0-9-]+$'
       when 'culture360' then target_url ~ '^https://culture360\.asef\.org/opportunities/[a-z0-9-]+/$'
       when 'banff_centre' then target_url ~ '^https://www\.banffcentre\.ca/node/[1-9][0-9]*$'
       when 'hiap' then target_url ~ '^https://www\.hiap\.fi/open-call/[a-z0-9-]+/$'
       when 'tokas' then target_url ~ '^https://www\.tokyoartsandspace\.jp/en/archive/application/20[0-9]{2}/[0-9]{8}-[0-9]+\.html$'
       when 'kyoto_art_center' then target_url ~ '^https://www\.kac\.or\.jp/en/news/[0-9]{6,8}/$'
       when 'nyfa' then target_url ~ '^https://www\.nyfa\.org/opportunities/opportunity-info/\?id=[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       else false end, false) then
    raise exception 'Invalid collection channel or candidate';
  end if;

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
