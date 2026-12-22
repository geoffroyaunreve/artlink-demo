begin;
select plan(16);
insert into public.catalog_collection_items(source_url) values ('https://on-the-move.org/news/classification-test');
insert into public.catalog_import_drafts(opportunity_slug,payload) values ('classification-test', jsonb_build_object(
  'schemaVersion',1,
  'organization',jsonb_build_object('slug','classification-host','nameEn','Classification Host','publicationStatus','published'),
  'residencyProgram',jsonb_build_object('slug','classification-program','nameEn','Classification Programme',
    'summaryEn','Programme summary','descriptionEn','Programme description','categoryCode','interdisciplinary',
    'regionCode','europe','disciplineCodes','[]'::jsonb,'publicationStatus','published'),
  'opportunity',jsonb_build_object('slug','classification-test','titleEn','Classification Test',
    'deadline',jsonb_build_object('type','fixed','precision','date_only','rawText','31 December 2027','date','2027-12-31','sourceLanguage','en'),
    'applicationUrl','https://host.example/apply','sourceName','Test Source','sourceUrl','https://on-the-move.org/news/classification-test',
    'verificationStatus','source_listed','publicationStatus','published','sourceCollectedAt',now(),
    'collectionSourceUrl','https://on-the-move.org/news/classification-test','collectionContentHash',repeat('a',32),
    'destinationCountryCodes','["IT"]'::jsonb,'fundingType','unknown','applicationFee',jsonb_build_object('status','unknown'),
    'programFee',jsonb_build_object('status','unknown'),'accommodationStatus','unknown','studioStatus','unknown',
    'stipendStatus','unknown','travelSupportStatus','unknown')));
do $$ begin perform public.publish_catalog_import_draft('classification-test'); end $$;
create temp table classification_before as select to_jsonb(o) as opportunity,
  to_jsonb(p)-array['category_code','discipline_codes','classification_evidence','updated_at'] as other_program
  from public.opportunities o join public.residency_programs p on p.id=o.residency_program_id where o.slug='classification-test';
create temp table classification_review as select jsonb_build_object(
  'schemaVersion',1,'kind','program_classification','opportunitySlug',o.slug,'programSlug',p.slug,
  'expectedOpportunityUpdatedAt',o.updated_at,'expectedProgramUpdatedAt',p.updated_at,
  'expectedCollectionContentHash',o.collection_content_hash,'categoryCode','research','disciplineCodes','["photography"]'::jsonb,
  'evidence',jsonb_build_object('rulesVersion',1,'sourceUrl',o.collection_source_url,'suggestions',jsonb_build_object(
    'categories',jsonb_build_array(jsonb_build_object('code','research','evidence','Research residency','method','title_rule')),
    'disciplines',jsonb_build_array(jsonb_build_object('code','photography','evidence','Photography','method','source_field'))))) as payload
  from public.opportunities o join public.residency_programs p on p.id=o.residency_program_id where o.slug='classification-test';
insert into public.catalog_import_drafts(opportunity_slug,payload) select 'classification-test',payload from classification_review;
select is((select category_code from public.residency_programs where slug='classification-program'),'interdisciplinary','staging does not change the public category');
select is((select publication_status from public.opportunities where slug='classification-test'),'published','staging never unpublishes the opportunity');
select ok(not has_function_privilege('anon','public.publish_program_classification_draft(text,jsonb)','EXECUTE'),'anon cannot classify');
select ok(not has_function_privilege('authenticated','public.publish_program_classification_draft(text,jsonb)','EXECUTE'),'authenticated cannot classify');
select ok(has_function_privilege('service_role','public.publish_program_classification_draft(text,jsonb)','EXECUTE'),'service role can explicitly publish classification');
select ok(not has_table_privilege('anon','public.catalog_import_drafts','SELECT'),'classification drafts remain private');
select is(public.publish_program_classification_draft('classification-test','{}'::jsonb),false,'a different reviewed payload cannot publish');
update public.catalog_import_drafts set payload=jsonb_set(payload,'{expectedProgramUpdatedAt}','"2000-01-01T00:00:00Z"') where opportunity_slug='classification-test';
select is(public.publish_program_classification_draft('classification-test',(select payload from public.catalog_import_drafts where opportunity_slug='classification-test')),false,'a stale program snapshot is held');
update public.catalog_import_drafts set payload=(select payload from classification_review) where opportunity_slug='classification-test';
select is(public.publish_program_classification_draft('classification-test',(select payload from classification_review)),true,'matching draft publishes atomically');
select is((select category_code from public.residency_programs where slug='classification-program'),'research','primary category is applied');
select is((select discipline_codes from public.residency_programs where slug='classification-program'),array['photography'],'independent disciplines are applied');
select is((select to_jsonb(o) from public.opportunities o where slug='classification-test'),(select opportunity from classification_before),'deadlines, verification and all other opportunity fields stay unchanged');
select is((select to_jsonb(p)-array['category_code','discipline_codes','classification_evidence','updated_at'] from public.residency_programs p where slug='classification-program'),(select other_program from classification_before),'unrelated programme fields stay unchanged');
select is((select count(*)::integer from public.catalog_import_drafts where opportunity_slug='classification-test'),0,'the approved classification draft is consumed');
select is(public.publish_program_classification_draft('classification-test',(select payload from classification_review)),false,'a repeat publication is idempotent');
select lives_ok($$update public.residency_programs set category_code=null where slug='classification-program'$$,'unclassified is allowed without inventing an eighth category');
select * from finish();
rollback;
