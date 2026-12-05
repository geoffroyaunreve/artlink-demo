begin;

select plan(23);

create temp table map_test_payload (payload jsonb not null);
insert into map_test_payload (payload) values (jsonb_build_object(
  'schemaVersion', 1,
  'organization', jsonb_build_object(
    'slug', 'map-test-host', 'officialName', 'Map Test Host',
    'nameZh', '测试机构', 'nameEn', 'Map Test Host',
    'descriptionZh', '测试机构说明', 'descriptionEn', 'Host description',
    'websiteUrl', 'https://example.org', 'countryCode', 'IT',
    'cityZh', '罗马', 'cityEn', 'Rome', 'publicationStatus', 'published'
  ),
  'residencyProgram', jsonb_build_object(
    'slug', 'map-test-program', 'nameZh', '测试驻留', 'nameEn', 'Map Test Program',
    'summaryZh', '项目摘要', 'summaryEn', 'Program summary',
    'descriptionZh', '项目说明', 'descriptionEn', 'Program description',
    'categoryCode', 'research', 'regionCode', 'europe', 'countryCode', 'IT',
    'cityZh', '罗马', 'cityEn', 'Rome',
    'disciplineCodes', '[]'::jsonb, 'mediumCodes', '[]'::jsonb,
    'themeCodes', '[]'::jsonb, 'publicationStatus', 'published',
    'mapLocation', jsonb_build_object(
      'latitude', 41.89, 'longitude', 12.48,
      'sourceUrl', 'https://www.wikidata.org/wiki/Q220'
    )
  ),
  'opportunity', jsonb_build_object(
    'slug', 'map-test-opportunity', 'titleZh', '测试机会', 'titleEn', 'First title',
    'applicationOpenAt', null,
    'deadline', jsonb_build_object(
      'type', 'fixed', 'precision', 'date_only', 'rawText', 'October 15, 2027',
      'sourceLanguage', 'en', 'at', null, 'date', '2027-10-15',
      'timezone', null, 'notesZh', null, 'notesEn', null
    ),
    'residencyStartOn', null, 'residencyEndOn', null,
    'durationZh', '四周', 'durationEn', 'Four weeks',
    'applicationUrl', 'https://example.org/apply',
    'sourceName', 'Official source', 'sourceUrl', 'https://example.org/call',
    'sourceCheckedAt', '2026-09-28', 'verificationStatus', 'verified',
    'verifiedAt', '2026-09-28T00:00:00Z', 'publicationStatus', 'published',
    'featuredRank', null, 'fundingType', 'unknown',
    'applicationFee', jsonb_build_object('status', 'free', 'amount', null, 'currency', null),
    'programFee', jsonb_build_object('status', 'free', 'amount', null, 'currency', null),
    'accommodationStatus', 'provided', 'studioStatus', 'shared',
    'stipendStatus', 'unknown', 'travelSupportStatus', 'unknown',
    'costDetailsZh', '费用说明', 'costDetailsEn', 'Costs',
    'supportDetailsZh', '支持说明', 'supportDetailsEn', 'Support',
    'requirementsZh', '[]'::jsonb, 'requirementsEn', '[]'::jsonb,
    'eligibilityZh', '[]'::jsonb, 'eligibilityEn', '[]'::jsonb,
    'riskNotesZh', '[]'::jsonb, 'riskNotesEn', '[]'::jsonb,
    'applicationLanguages', '["en"]'::jsonb,
    'acceptsInternational', true, 'acceptsStudents', null,
    'suitableForEmergingArtists', null
  )
));

insert into public.catalog_import_drafts (opportunity_slug, payload)
select 'map-test-opportunity', payload from map_test_payload;
select lives_ok(
  $$select public.publish_catalog_import_draft('map-test-opportunity')$$,
  'initial draft publication succeeds with city coordinates'
);
select results_eq(
  $$select map_latitude, map_longitude from public.residency_programs where slug = 'map-test-program'$$,
  $$values (41.89000::numeric, 12.48000::numeric)$$,
  'approved coordinates are published with the program'
);
select is((select count(*) from public.catalog_import_drafts where opportunity_slug = 'map-test-opportunity'), 0::bigint,
  'published draft is removed');

update map_test_payload set payload = jsonb_set(
  jsonb_set(payload, '{opportunity,titleEn}', '"Approved update"'),
  '{residencyProgram,mapLocation}',
  '{"latitude":41.90,"longitude":12.49,"sourceUrl":"https://www.wikidata.org/wiki/Q220"}'::jsonb
);
insert into public.catalog_import_drafts (opportunity_slug, payload)
select 'map-test-opportunity', payload from map_test_payload;
select results_eq(
  $$select o.title_en, p.map_latitude from public.opportunities o
    join public.residency_programs p on p.id = o.residency_program_id
    where o.slug = 'map-test-opportunity'$$,
  $$values ('First title'::text, 41.89000::numeric)$$,
  'staging an update never changes the published opportunity or location'
);
select lives_ok(
  $$select public.publish_catalog_import_draft('map-test-opportunity')$$,
  'explicit publication atomically applies the approved update'
);
select results_eq(
  $$select o.title_en, p.map_latitude from public.opportunities o
    join public.residency_programs p on p.id = o.residency_program_id
    where o.slug = 'map-test-opportunity'$$,
  $$values ('Approved update'::text, 41.90000::numeric)$$,
  'title and coordinates change together only after publication'
);

insert into public.catalog_import_drafts (opportunity_slug, payload)
select 'map-test-opportunity', payload from map_test_payload;
select lives_ok(
  $$select public.publish_catalog_import_draft('map-test-opportunity')$$,
  'repeating the same approved publication succeeds'
);
select results_eq(
  $$select (select count(*) from public.organizations where slug = 'map-test-host'),
    (select count(*) from public.residency_programs where slug = 'map-test-program'),
    (select count(*) from public.opportunities where slug = 'map-test-opportunity')$$,
  $$values (1::bigint, 1::bigint, 1::bigint)$$,
  'repeat publication creates no duplicate hierarchy rows'
);

update map_test_payload set payload = payload #- '{residencyProgram,mapLocation}';
insert into public.catalog_import_drafts (opportunity_slug, payload)
select 'map-test-opportunity', payload from map_test_payload;
select lives_ok(
  $$select public.publish_catalog_import_draft('map-test-opportunity')$$,
  'an older draft without mapLocation remains publishable'
);
select is((select map_latitude from public.residency_programs where slug = 'map-test-program'), 41.90000::numeric,
  'omitting mapLocation preserves the published coordinate');

update map_test_payload set payload = jsonb_set(payload, '{residencyProgram,mapLocation}', 'null'::jsonb);
insert into public.catalog_import_drafts (opportunity_slug, payload)
select 'map-test-opportunity', payload from map_test_payload;
select lives_ok(
  $$select public.publish_catalog_import_draft('map-test-opportunity')$$,
  'explicit null can clear the published location'
);
select is((select map_latitude from public.residency_programs where slug = 'map-test-program'), null::numeric,
  'explicit null clears coordinates');

select throws_ok(
  $$update public.residency_programs set map_latitude = 41 where slug = 'map-test-program'$$,
  '23514', null, 'partial coordinates violate the database constraint'
);
select throws_ok(
  $$update public.residency_programs set map_latitude = 91, map_longitude = 12,
    map_coordinate_source_url = 'https://example.org' where slug = 'map-test-program'$$,
  '23514', null, 'out-of-range coordinates violate the database constraint'
);

select throws_ok(
  $$update public.residency_programs set map_latitude = 41, map_longitude = null,
    map_coordinate_source_url = 'https://example.org' where slug = 'map-test-program'$$,
  '23514', null, 'latitude and source without longitude are rejected'
);
select throws_ok(
  $$update public.residency_programs set map_latitude = null, map_longitude = 12,
    map_coordinate_source_url = 'https://example.org' where slug = 'map-test-program'$$,
  '23514', null, 'longitude and source without latitude are rejected'
);
select throws_ok(
  $$update public.residency_programs set map_latitude = null, map_longitude = null,
    map_coordinate_source_url = 'https://example.org' where slug = 'map-test-program'$$,
  '23514', null, 'a coordinate source without either coordinate is rejected'
);
select lives_ok(
  $$update public.residency_programs set map_latitude = 0, map_longitude = 0,
    map_coordinate_source_url = 'https://example.org' where slug = 'map-test-program'$$,
  'complete zero-valued coordinates remain valid'
);

set local role anon;
select is((select count(*) from public.residency_programs where slug = 'map-test-program'), 1::bigint,
  'anon can read a published mapped program');
select throws_ok(
  $$update public.residency_programs set map_latitude = 10 where slug = 'map-test-program'$$,
  '42501', null, 'anon cannot edit program coordinates'
);
select throws_ok(
  $$select payload from public.catalog_import_drafts$$,
  '42501', null, 'anon cannot read catalog drafts'
);
select throws_ok(
  $$select public.publish_catalog_import_draft('map-test-opportunity')$$,
  '42501', null, 'anon cannot invoke the publication function'
);
reset role;

set local role authenticated;
select throws_ok(
  $$update public.residency_programs set map_latitude = 10 where slug = 'map-test-program'$$,
  '42501', null, 'authenticated users cannot edit program coordinates'
);
reset role;

select * from finish();
rollback;
