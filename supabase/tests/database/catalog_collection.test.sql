begin;
select plan(14);

select has_table('public', 'catalog_collection_items', 'collection inbox exists');
select has_table('public', 'catalog_collection_runs', 'collection run log exists');
select ok((select relrowsecurity from pg_class where oid = 'public.catalog_collection_items'::regclass), 'inbox RLS enabled');
select ok((select relrowsecurity from pg_class where oid = 'public.catalog_collection_runs'::regclass), 'run log RLS enabled');
select ok(not has_table_privilege('anon', 'public.catalog_collection_items', 'SELECT'), 'anon cannot read collected content');
select ok(not has_table_privilege('authenticated', 'public.catalog_collection_items', 'INSERT'), 'authenticated cannot write inbox');
select ok(not has_table_privilege('authenticated', 'public.catalog_collection_runs', 'SELECT'), 'authenticated cannot read runs');
select ok(not has_function_privilege('anon', 'public.record_catalog_collection_item(text,jsonb)', 'EXECUTE'), 'anon cannot collect');
select ok(not has_function_privilege('authenticated', 'public.record_catalog_collection_item(text,jsonb)', 'EXECUTE'), 'authenticated cannot collect');

set local role service_role;
select is(public.record_catalog_collection_item('on_the_move_rss', '{"schemaVersion":1,"sourceUrl":"https://on-the-move.org/news/test-collection","title":"RSS title"}'), true, 'first observation saved');
select is(public.record_catalog_collection_item('on_the_move_rss', '{"schemaVersion":1,"sourceUrl":"https://on-the-move.org/news/test-collection","title":"RSS title"}'), false, 'unchanged repeat is idempotent');
select is(public.record_catalog_collection_item('on_the_move_directory', '{"schemaVersion":1,"sourceUrl":"https://on-the-move.org/news/test-collection","title":"Directory title"}'), true, 'second channel retains its observation');
select is((select count(*)::integer from public.catalog_collection_items where source_url = 'https://on-the-move.org/news/test-collection'), 1, 'two channels do not duplicate an opportunity');
select is((select observations -> 'on_the_move_rss' -> 'payload' ->> 'title' from public.catalog_collection_items where source_url = 'https://on-the-move.org/news/test-collection'), 'RSS title', 'other channel does not erase earlier evidence');

reset role;
select * from finish();
rollback;
