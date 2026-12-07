begin;
select plan(23);

insert into public.catalog_collection_items(source_url)
values ('https://on-the-move.org/news/test-source-tier');

create temporary table source_tier_fixture as
select jsonb_build_object(
  'schemaVersion', 1,
  'organization', jsonb_build_object('slug','tier-test-host','nameEn','Source Host','publicationStatus','published'),
  'residencyProgram', jsonb_build_object(
    'slug','tier-test-program','nameEn','Source Programme','summaryEn','Source summary',
    'descriptionEn','Source programme description','categoryCode','interdisciplinary',
    'regionCode','europe','disciplineCodes','[]'::jsonb,'publicationStatus','published'),
  'opportunity', jsonb_build_object(
    'slug','tier-test-opportunity','titleEn','Source Opportunity',
    'deadline',jsonb_build_object('type','fixed','precision','date_only','rawText','31 December 2027','date','2027-12-31','sourceLanguage','en'),
    'applicationUrl','https://host.example/call','sourceName','On the Move',
    'sourceUrl','https://on-the-move.org/news/test-source-tier',
    'verificationStatus','source_listed','publicationStatus','published',
    'sourceCollectedAt','2026-12-06T08:00:00Z',
    'collectionSourceUrl','https://on-the-move.org/news/test-source-tier',
    'collectionContentHash',repeat('a',32),'destinationCountryCodes','["IT","FR"]'::jsonb,
    'fundingType','unknown','applicationFee',jsonb_build_object('status','unknown'),
    'programFee',jsonb_build_object('status','unknown'),'accommodationStatus','unknown',
    'studioStatus','unknown','stipendStatus','unknown','travelSupportStatus','unknown')
) as payload;

insert into public.catalog_import_drafts(opportunity_slug,payload)
select 'tier-test-opportunity',payload from source_tier_fixture;
select lives_ok($$select public.publish_catalog_import_draft('tier-test-opportunity')$$, 'source listing publishes through the existing transaction');
select is((select verification_status from public.opportunities where slug='tier-test-opportunity'),'source_listed','tier is preserved');
select ok((select verified_at is null and source_checked_at is null from public.opportunities where slug='tier-test-opportunity'),'source listing never claims official verification dates');

set local role anon;
select is((select count(*)::integer from public.opportunities where slug='tier-test-opportunity'),1,'anon reads the published source listing');
select ok(not has_table_privilege('anon','public.opportunities','INSERT,UPDATE,DELETE'),'anon cannot modify catalog');
select ok(not has_table_privilege('anon','public.catalog_import_drafts','SELECT'),'anon cannot read drafts');
reset role;
select ok(not has_table_privilege('authenticated','public.opportunities','INSERT,UPDATE,DELETE'),'authenticated cannot modify catalog');
select ok(not has_function_privilege('anon','public.publish_catalog_import_draft(text,boolean)','EXECUTE'),'anon cannot publish');

select throws_ok($$update public.opportunities set verified_at=now() where slug='tier-test-opportunity'$$,'23514',null,'source tier rejects a fabricated verification time');
select throws_ok($$update public.opportunities set source_checked_at=current_date where slug='tier-test-opportunity'$$,'23514',null,'source tier rejects a fabricated source check date');
select throws_ok($$update public.opportunities set collection_source_url=null where slug='tier-test-opportunity'$$,'23514',null,'source tier requires collection evidence');

insert into public.catalog_import_drafts(opportunity_slug,payload)
select 'tier-test-opportunity',payload from source_tier_fixture;
select is(public.publish_source_listing_draft('tier-test-opportunity','{}'::jsonb),false,'automation cannot publish a different or edited draft');
select is((select count(*)::integer from public.opportunities where slug='tier-test-opportunity' and publication_status='published'),1,'saving a new draft keeps the existing record published');
select is(public.publish_source_listing_draft('tier-test-opportunity',(select payload from source_tier_fixture)),true,'automation atomically publishes only its exact source draft');
select is((select count(*)::integer from public.opportunities where slug='tier-test-opportunity'),1,'repeat publication creates no duplicate');

insert into public.catalog_import_drafts(opportunity_slug,payload)
select 'tier-invalid-opportunity',
 jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(payload,
 '{organization,slug}','"tier-invalid-host"'),
 '{residencyProgram,slug}','"tier-invalid-program"'),
 '{opportunity,slug}','"tier-invalid-opportunity"'),
 '{opportunity,collectionSourceUrl}','"https://on-the-move.org/news/missing-evidence"'),
 '{opportunity,sourceUrl}','"https://on-the-move.org/news/missing-evidence"')
from source_tier_fixture;
select throws_ok($$select public.publish_catalog_import_draft('tier-invalid-opportunity')$$,'23503',null,'missing evidence rejects the complete publication');
select is((select count(*)::integer from public.organizations where slug='tier-invalid-host'),0,'failed publication rolls back the organization');
select is((select count(*)::integer from public.residency_programs where slug='tier-invalid-program'),0,'failed publication rolls back the programme');

update public.opportunities set publication_status='archived' where slug='tier-test-opportunity';
insert into public.catalog_import_drafts(opportunity_slug,payload)
select 'tier-test-opportunity',payload from source_tier_fixture;
select throws_ok($$select public.publish_catalog_import_draft('tier-test-opportunity')$$,'P0001',null,'normal source publication cannot reactivate an archive');
select is((select publication_status from public.opportunities where slug='tier-test-opportunity'),'archived','archive remains archived');
select ok((select relrowsecurity from pg_class where oid='public.opportunities'::regclass),'catalog RLS remains enabled');
select ok(not has_function_privilege('anon','public.publish_source_listing_draft(text,jsonb)','EXECUTE'),'anon cannot use the source publisher');
select ok(has_function_privilege('service_role','public.publish_source_listing_draft(text,jsonb)','EXECUTE'),'service role can use the source publisher');

select * from finish();
rollback;
