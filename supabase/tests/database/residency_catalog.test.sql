begin;

select plan(17);

insert into public.organizations (
  id, slug, official_name, name_zh, name_en, description_zh, description_en,
  website_url, country_code, publication_status
) values (
  '00000000-0000-0000-0000-000000000001',
  'published-organization',
  'Published Organization',
  '已发布机构',
  'Published Organization',
  '机构说明',
  'Organization description',
  'https://example.org',
  'US',
  'published'
), (
  '00000000-0000-0000-0000-000000000002',
  'draft-organization',
  'Draft Organization',
  '草稿机构',
  'Draft Organization',
  '机构说明',
  'Organization description',
  'https://draft.example.org',
  'US',
  'draft'
);

insert into public.residency_programs (
  id, organization_id, slug, name_zh, name_en, summary_zh, summary_en,
  description_zh, description_en, category_code, region_code, country_code,
  publication_status
) values (
  '00000000-0000-0000-0000-000000000011',
  '00000000-0000-0000-0000-000000000001',
  'published-program',
  '已发布项目',
  'Published Program',
  '项目摘要',
  'Program summary',
  '项目说明',
  'Program description',
  'research',
  'north_america',
  'US',
  'published'
);

insert into public.opportunities (
  id, residency_program_id, slug, title_zh, title_en,
  deadline_type, deadline_precision, deadline_raw_text, deadline_source_language,
  deadline_date, duration_zh, duration_en, application_url, source_name,
  source_url, source_checked_at, verification_status, verified_at,
  publication_status, published_at, funding_type, application_fee_status,
  program_fee_status, accommodation_status, studio_status, stipend_status,
  travel_support_status, cost_details_zh, cost_details_en,
  support_details_zh, support_details_en
) values (
  '00000000-0000-0000-0000-000000000021',
  '00000000-0000-0000-0000-000000000011',
  'published-opportunity',
  '已发布机会',
  'Published Opportunity',
  'fixed',
  'date_only',
  'October 15, 2026',
  'en',
  '2026-10-15',
  '四周',
  'Four weeks',
  'https://example.org/apply',
  'Official source',
  'https://example.org/opportunity',
  '2026-09-01',
  'verified',
  now(),
  'published',
  now(),
  'unknown',
  'free',
  'free',
  'provided',
  'shared',
  'unknown',
  'unknown',
  '费用说明',
  'Cost details',
  '支持说明',
  'Support details'
);

insert into public.catalog_import_drafts (opportunity_slug, payload) values (
  'published-opportunity',
  jsonb_build_object(
    'organization', jsonb_build_object('publicationStatus', 'published'),
    'residencyProgram', jsonb_build_object('publicationStatus', 'published'),
    'opportunity', jsonb_build_object(
      'slug', 'published-opportunity',
      'publicationStatus', 'published',
      'verificationStatus', 'verified',
      'verifiedAt', '2026-09-01T00:00:00Z'
    )
  )
);

select has_table('public', 'organizations', 'organizations table exists');
select has_table('public', 'residency_programs', 'residency_programs table exists');
select has_table('public', 'opportunities', 'opportunities table exists');
select has_table('public', 'catalog_import_drafts', 'draft staging table exists');
select has_function(
  'public', 'publish_catalog_import_draft', array['text', 'boolean'],
  'catalog publication function exists'
);
select has_function(
  'public', 'archive_catalog_opportunity', array['text'],
  'catalog archive function exists'
);
select col_is_unique('public', 'opportunities', 'slug', 'opportunity slug is unique');
select fk_ok(
  'public', 'opportunities', 'residency_program_id',
  'public', 'residency_programs', 'id',
  'opportunity belongs to a residency program'
);

set local role anon;

select results_eq(
  $$select count(*)::bigint from public.organizations
    where slug in ('published-organization', 'draft-organization')$$,
  array[1::bigint],
  'anonymous visitors only see published organizations'
);
select results_eq(
  $$select count(*)::bigint from public.opportunities
    where slug = 'published-opportunity'$$,
  array[1::bigint],
  'anonymous visitors see verified published opportunities'
);
select throws_ok(
  $$update public.opportunities set title_en = 'Changed' where slug = 'published-opportunity'$$,
  '42501',
  null,
  'anonymous visitors cannot update opportunities'
);
select throws_ok(
  $$insert into public.catalog_import_drafts (opportunity_slug, payload) values ('blocked', '{}'::jsonb)$$,
  '42501',
  null,
  'anonymous visitors cannot stage imports'
);
select throws_ok(
  $$select public.archive_catalog_opportunity('published-opportunity')$$,
  '42501',
  null,
  'anonymous visitors cannot call catalog administration functions'
);

reset role;

select throws_ok(
  $$insert into public.opportunities (
    residency_program_id, slug, title_zh, title_en, deadline_type,
    deadline_precision, deadline_raw_text, deadline_source_language,
    deadline_at, deadline_date, duration_zh, duration_en, application_url,
    source_name, source_url, source_checked_at, funding_type,
    application_fee_status, program_fee_status, accommodation_status,
    studio_status, stipend_status, travel_support_status, cost_details_zh,
    cost_details_en, support_details_zh, support_details_en
  ) values (
    '00000000-0000-0000-0000-000000000011', 'invalid-deadline', '错误', 'Invalid',
    'fixed', 'date_only', 'October 15, 2026', 'en', now(), '2026-10-15',
    '四周', 'Four weeks', 'https://example.org/apply', 'Official source',
    'https://example.org/opportunity', '2026-09-01', 'unknown', 'unknown',
    'unknown', 'unknown', 'unknown', 'unknown', 'unknown', '费用', 'Costs',
    '支持', 'Support'
  )$$,
  '23514',
  null,
  'date-only deadlines cannot contain a timestamp'
);

select throws_ok(
  $$delete from public.residency_programs where slug = 'published-program'$$,
  '23503',
  null,
  'program deletion is restricted while opportunities exist'
);

select lives_ok(
  $$select public.archive_catalog_opportunity('published-opportunity')$$,
  'explicit archive operation succeeds'
);
select throws_ok(
  $$select public.publish_catalog_import_draft('published-opportunity', false)$$,
  'P0001',
  'Opportunity published-opportunity is archived; use an explicit reactivation',
  'normal repeated publication cannot reactivate an archived opportunity'
);

select * from finish();
rollback;
