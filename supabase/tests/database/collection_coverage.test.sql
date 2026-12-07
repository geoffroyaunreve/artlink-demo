begin;
select plan(37);

create temporary table coverage_cases(channel text, url text);
insert into coverage_cases values
  ('artist_communities_ongoing', 'https://artistcommunities.org/directory/open-calls/test-coverage'),
  ('res_artis', 'https://resartis.org/open-call/test_%F0%9F%8D%81/'),
  ('artconnect', 'https://www.artconnect.com/opportunity/Test_Case123'),
  ('artrabbit', 'https://www.artrabbit.com/artist-opportunities/2026/december/test-coverage'),
  ('artquest', 'https://artquest.org.uk/opportunity/test-coverage/'),
  ('air_j', 'https://air-j.info/en/program/test-%E3%80%90hyogo%E3%80%91/'),
  ('china_residencies', 'https://www.chinaresidencies.org/residencies/test-coverage'),
  ('creative_west', 'https://opportunities.wearecreativewest.org/opportunity/12345/CAFE'),
  ('residency_unlimited', 'https://residencyunlimited.org/programs/test-coverage/'),
  ('e_flux', 'https://www.e-flux.com/announcements/12345/test-coverage'),
  ('culture360', 'https://culture360.asef.org/opportunities/test-coverage/');
grant select on coverage_cases to service_role;

set local role service_role;
select lives_ok(format('insert into public.catalog_collection_runs(source_key) values (%L)', channel), channel || ' run accepted') from coverage_cases;
select is(public.record_catalog_collection_item(channel, jsonb_build_object('schemaVersion', 1, 'sourceUrl', url, 'title', 'Contract test')), true, channel || ' candidate accepted') from coverage_cases;
select is(public.record_catalog_collection_item(channel, jsonb_build_object('schemaVersion', 1, 'sourceUrl', url, 'title', 'Contract test')), false, channel || ' repeat is idempotent') from coverage_cases;
select throws_ok($$select public.record_catalog_collection_item('artconnect', '{"schemaVersion":1,"sourceUrl":"https://resartis.org/open-call/test-coverage/"}')$$,
  'P0001', 'Invalid collection channel or candidate', 'new source cannot submit another publisher URL');
select throws_ok($$select public.record_catalog_collection_item('air_j', '{"schemaVersion":1,"sourceUrl":"https://air-j.info.evil.example/en/program/test/"}')$$,
  'P0001', 'Invalid collection channel or candidate', 'lookalike source host rejected');
reset role;
select ok(not (select prosecdef from pg_proc where oid = 'public.record_catalog_collection_item(text,jsonb)'::regprocedure), 'collection function remains security invoker');
select ok(not has_function_privilege('anon', 'public.record_catalog_collection_item(text,jsonb)', 'EXECUTE'), 'expanded function remains private');

select * from finish();
rollback;
