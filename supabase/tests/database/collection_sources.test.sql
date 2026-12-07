begin;
select plan(18);

set local role service_role;
select lives_ok($$insert into public.catalog_collection_runs(source_key) values ('artist_communities')$$, 'ACA run accepted');
select lives_ok($$insert into public.catalog_collection_runs(source_key) values ('transartists')$$, 'TransArtists run accepted');
select lives_ok($$insert into public.catalog_collection_runs(source_key) values ('nyfa')$$, 'NYFA failed runs can be recorded');
select is(public.record_catalog_collection_item('artist_communities', '{"schemaVersion":1,"sourceUrl":"https://artistcommunities.org/directory/open-calls/test-collection","title":"ACA"}'), true, 'ACA observation saved');
select is(public.record_catalog_collection_item('transartists', '{"schemaVersion":1,"sourceUrl":"https://www.transartists.org/en/news/test-collection","title":"TA"}'), true, 'TransArtists observation saved');
select is(public.record_catalog_collection_item('nyfa', '{"schemaVersion":1,"sourceUrl":"https://www.nyfa.org/opportunities/opportunity-info/?id=12345678-1234-1234-1234-123456789abc","title":"NYFA"}'), true, 'NYFA stable ID accepted');
select is(public.record_catalog_collection_item('artist_communities', '{"schemaVersion":1,"sourceUrl":"https://artistcommunities.org/directory/open-calls/test-collection","title":"ACA"}'), false, 'ACA repeated observation is idempotent');
select is(public.record_catalog_collection_item('transartists', '{"schemaVersion":1,"sourceUrl":"https://www.transartists.org/en/news/test-collection","title":"TA"}'), false, 'TransArtists repeated observation is idempotent');
select is(public.record_catalog_collection_item('nyfa', '{"schemaVersion":1,"sourceUrl":"https://www.nyfa.org/opportunities/opportunity-info/?id=12345678-1234-1234-1234-123456789abc","title":"NYFA"}'), false, 'NYFA repeated observation is idempotent');
select is((select count(*)::integer from public.catalog_collection_items where source_url in (
  'https://artistcommunities.org/directory/open-calls/test-collection',
  'https://www.transartists.org/en/news/test-collection',
  'https://www.nyfa.org/opportunities/opportunity-info/?id=12345678-1234-1234-1234-123456789abc'
)), 3, 'repeats do not duplicate candidates');
select throws_ok($$select public.record_catalog_collection_item('artist_communities', '{"schemaVersion":1,"sourceUrl":"https://on-the-move.org/news/test-collection"}')$$,
  'P0001', 'Invalid collection channel or candidate', 'channel must match the source host');
select throws_ok($$select public.record_catalog_collection_item('unknown', '{"schemaVersion":1,"sourceUrl":"https://artistcommunities.org/directory/open-calls/test-collection"}')$$,
  'P0001', 'Invalid collection channel or candidate', 'unregistered source rejected');
select throws_ok($$select public.record_catalog_collection_item('nyfa', '{"schemaVersion":1,"sourceUrl":"https://www.nyfa.org/opportunities/opportunity-info/?id=not-a-uuid"}')$$,
  'P0001', 'Invalid collection channel or candidate', 'invalid NYFA identity rejected');
reset role;
select ok((select relrowsecurity from pg_class where oid = 'public.catalog_collection_items'::regclass), 'RLS remains enabled');
select ok(not has_table_privilege('anon', 'public.catalog_collection_items', 'SELECT'), 'anon still cannot read new source evidence');
select ok(not has_table_privilege('authenticated', 'public.catalog_collection_items', 'INSERT'), 'authenticated still cannot write candidates');
select ok(not has_function_privilege('authenticated', 'public.record_catalog_collection_item(text,jsonb)', 'EXECUTE'), 'authenticated cannot execute collection RPC');
select ok(has_function_privilege('service_role', 'public.record_catalog_collection_item(text,jsonb)', 'EXECUTE'), 'service role can collect');

select * from finish();
rollback;
