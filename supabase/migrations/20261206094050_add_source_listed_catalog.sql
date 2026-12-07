-- Two public verification tiers. No tables, columns or catalog rows are removed.
-- Replaces only the old single-tier checks and relaxes missing source translations.
alter table public.opportunities
  drop constraint opportunities_verification_status_check,
  drop constraint opportunities_published_is_verified,
  add column destination_country_codes text[] not null default '{}',
  add column collection_source_url text unique references public.catalog_collection_items(source_url),
  add column collection_content_hash text check (collection_content_hash ~ '^[a-f0-9]{32}$'),
  add column source_collected_at timestamptz,
  add column preparation_fingerprint text check (preparation_fingerprint ~ '^[a-f0-9]{32}$'),
  add column source_summary_en text,
  add column source_description_en text,
  add constraint opportunities_verification_status_check
    check (verification_status in ('draft','verified','source_listed','rejected')),
  add constraint opportunities_destination_countries check (
    array_position(destination_country_codes, null) is null and
    (cardinality(destination_country_codes) = 0 or array_to_string(destination_country_codes, ',') ~ '^[A-Z]{2}(,[A-Z]{2})*$')
  ),
  add constraint opportunities_source_listing_evidence check (
    verification_status <> 'source_listed' or (
      verified_at is null and source_checked_at is null
      and source_collected_at is not null
      and collection_source_url is not null and collection_content_hash is not null
      and source_url = collection_source_url
      and cardinality(destination_country_codes) > 0
    )
  ),
  add constraint opportunities_published_has_verification_tier check (
    publication_status <> 'published' or (
      published_at is not null and (
        (verification_status = 'verified' and verified_at is not null and source_checked_at is not null)
        or verification_status = 'source_listed'
      )
    )
  );

alter table public.organizations
  alter column official_name drop not null,
  alter column name_zh drop not null,
  alter column description_zh drop not null,
  alter column description_en drop not null,
  alter column website_url drop not null,
  alter column country_code drop not null;

alter table public.residency_programs
  alter column name_zh drop not null,
  alter column summary_zh drop not null,
  alter column description_zh drop not null,
  alter column country_code drop not null,
  alter column region_code drop not null;

alter table public.opportunities
  alter column title_zh drop not null,
  alter column duration_zh drop not null,
  alter column duration_en drop not null,
  alter column cost_details_zh drop not null,
  alter column cost_details_en drop not null,
  alter column support_details_zh drop not null,
  alter column support_details_en drop not null,
  alter column source_checked_at drop not null;

alter policy "public reads verified published opportunities" on public.opportunities
  using (publication_status = 'published' and verification_status in ('verified','source_listed'));

create or replace function public.publish_catalog_import_draft(
  target_slug text,
  reactivate_archived boolean default false
)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  draft_payload jsonb;
  organization_payload jsonb;
  program_payload jsonb;
  opportunity_payload jsonb;
  deadline_payload jsonb;
  application_fee_payload jsonb;
  program_fee_payload jsonb;
  target_organization_id uuid;
  target_program_id uuid;
  existing_status text;
begin
  select payload
    into draft_payload
    from public.catalog_import_drafts
   where opportunity_slug = target_slug
   for update;

  if draft_payload is null then
    raise exception 'No import draft exists for opportunity %', target_slug;
  end if;

  organization_payload := draft_payload -> 'organization';
  program_payload := draft_payload -> 'residencyProgram';
  opportunity_payload := draft_payload -> 'opportunity';
  deadline_payload := opportunity_payload -> 'deadline';
  application_fee_payload := opportunity_payload -> 'applicationFee';
  program_fee_payload := opportunity_payload -> 'programFee';

  if opportunity_payload ->> 'slug' is distinct from target_slug then
    raise exception 'Draft slug does not match target opportunity %', target_slug;
  end if;

  if opportunity_payload ->> 'publicationStatus' is distinct from 'published'
     or coalesce(opportunity_payload ->> 'verificationStatus', '') not in ('verified', 'source_listed') then
    raise exception 'Opportunity % must have a public verification tier and explicit publication approval', target_slug;
  end if;

  if organization_payload ->> 'publicationStatus' <> 'published'
     or program_payload ->> 'publicationStatus' <> 'published' then
    raise exception 'Organization and residency program must be approved for publication';
  end if;

  select publication_status into existing_status
    from public.opportunities where slug = target_slug for update;
  if existing_status = 'archived' and not reactivate_archived then
    raise exception 'Opportunity % is archived; use an explicit reactivation', target_slug;
  end if;

  if opportunity_payload ->> 'verificationStatus' = 'source_listed'
     and exists(select 1 from public.opportunities where slug = target_slug and verification_status = 'verified') then
    raise exception 'Officially checked records cannot be downgraded by source imports';
  end if;

  select publication_status into existing_status
    from public.organizations where slug = organization_payload ->> 'slug' for update;
  if existing_status = 'archived' and not reactivate_archived then
    raise exception 'Organization % is archived; use an explicit reactivation', organization_payload ->> 'slug';
  end if;

  select publication_status into existing_status
    from public.residency_programs where slug = program_payload ->> 'slug' for update;
  if existing_status = 'archived' and not reactivate_archived then
    raise exception 'Residency program % is archived; use an explicit reactivation', program_payload ->> 'slug';
  end if;

  if opportunity_payload ->> 'verificationStatus' = 'verified'
     and (nullif(opportunity_payload ->> 'verifiedAt', '') is null
          or nullif(opportunity_payload ->> 'sourceCheckedAt', '') is null) then
    raise exception 'Officially checked opportunities require verification evidence and dates';
  end if;

  if opportunity_payload ->> 'verificationStatus' = 'source_listed'
     and (opportunity_payload ->> 'verifiedAt' is not null
          or opportunity_payload ->> 'sourceCheckedAt' is not null) then
    raise exception 'Source listings must not claim official verification dates';
  end if;

  insert into public.organizations (
    slug, official_name, name_zh, name_en, description_zh, description_en,
    website_url, country_code, city_zh, city_en, publication_status
  ) values (
    organization_payload ->> 'slug',
    organization_payload ->> 'officialName',
    organization_payload ->> 'nameZh',
    organization_payload ->> 'nameEn',
    organization_payload ->> 'descriptionZh',
    organization_payload ->> 'descriptionEn',
    organization_payload ->> 'websiteUrl',
    organization_payload ->> 'countryCode',
    organization_payload ->> 'cityZh',
    organization_payload ->> 'cityEn',
    'published'
  )
  on conflict (slug) do update set
    official_name = case when opportunity_payload ->> 'verificationStatus' = 'source_listed' then coalesce(organizations.official_name, excluded.official_name) else excluded.official_name end,
    name_zh = case when opportunity_payload ->> 'verificationStatus' = 'source_listed' then coalesce(organizations.name_zh, excluded.name_zh) else excluded.name_zh end,
    name_en = case when opportunity_payload ->> 'verificationStatus' = 'source_listed' then coalesce(organizations.name_en, excluded.name_en) else excluded.name_en end,
    description_zh = case when opportunity_payload ->> 'verificationStatus' = 'source_listed' then coalesce(organizations.description_zh, excluded.description_zh) else excluded.description_zh end,
    description_en = case when opportunity_payload ->> 'verificationStatus' = 'source_listed' then coalesce(organizations.description_en, excluded.description_en) else excluded.description_en end,
    website_url = case when opportunity_payload ->> 'verificationStatus' = 'source_listed' then coalesce(organizations.website_url, excluded.website_url) else excluded.website_url end,
    country_code = case when opportunity_payload ->> 'verificationStatus' = 'source_listed' then coalesce(organizations.country_code, excluded.country_code) else excluded.country_code end,
    city_zh = case when opportunity_payload ->> 'verificationStatus' = 'source_listed' then coalesce(organizations.city_zh, excluded.city_zh) else excluded.city_zh end,
    city_en = case when opportunity_payload ->> 'verificationStatus' = 'source_listed' then coalesce(organizations.city_en, excluded.city_en) else excluded.city_en end,
    publication_status = 'published'
  returning id into target_organization_id;

  insert into public.residency_programs (
    organization_id, slug, name_zh, name_en, summary_zh, summary_en,
    description_zh, description_en, category_code, region_code, country_code,
    city_zh, city_en, discipline_codes, medium_codes, theme_codes,
    publication_status
  ) values (
    target_organization_id,
    program_payload ->> 'slug',
    program_payload ->> 'nameZh',
    program_payload ->> 'nameEn',
    program_payload ->> 'summaryZh',
    program_payload ->> 'summaryEn',
    program_payload ->> 'descriptionZh',
    program_payload ->> 'descriptionEn',
    program_payload ->> 'categoryCode',
    program_payload ->> 'regionCode',
    program_payload ->> 'countryCode',
    program_payload ->> 'cityZh',
    program_payload ->> 'cityEn',
    coalesce(array(select jsonb_array_elements_text(program_payload -> 'disciplineCodes')), '{}'),
    coalesce(array(select jsonb_array_elements_text(program_payload -> 'mediumCodes')), '{}'),
    coalesce(array(select jsonb_array_elements_text(program_payload -> 'themeCodes')), '{}'),
    'published'
  )
  on conflict (slug) do update set
    organization_id = case when opportunity_payload ->> 'verificationStatus' = 'source_listed' then coalesce(residency_programs.organization_id, excluded.organization_id) else excluded.organization_id end,
    name_zh = case when opportunity_payload ->> 'verificationStatus' = 'source_listed' then coalesce(residency_programs.name_zh, excluded.name_zh) else excluded.name_zh end,
    name_en = case when opportunity_payload ->> 'verificationStatus' = 'source_listed' then coalesce(residency_programs.name_en, excluded.name_en) else excluded.name_en end,
    summary_zh = case when opportunity_payload ->> 'verificationStatus' = 'source_listed' then coalesce(residency_programs.summary_zh, excluded.summary_zh) else excluded.summary_zh end,
    summary_en = case when opportunity_payload ->> 'verificationStatus' = 'source_listed' then coalesce(residency_programs.summary_en, excluded.summary_en) else excluded.summary_en end,
    description_zh = case when opportunity_payload ->> 'verificationStatus' = 'source_listed' then coalesce(residency_programs.description_zh, excluded.description_zh) else excluded.description_zh end,
    description_en = case when opportunity_payload ->> 'verificationStatus' = 'source_listed' then coalesce(residency_programs.description_en, excluded.description_en) else excluded.description_en end,
    category_code = case when opportunity_payload ->> 'verificationStatus' = 'source_listed' then coalesce(residency_programs.category_code, excluded.category_code) else excluded.category_code end,
    region_code = case when opportunity_payload ->> 'verificationStatus' = 'source_listed' then coalesce(residency_programs.region_code, excluded.region_code) else excluded.region_code end,
    country_code = case when opportunity_payload ->> 'verificationStatus' = 'source_listed' then coalesce(residency_programs.country_code, excluded.country_code) else excluded.country_code end,
    city_zh = case when opportunity_payload ->> 'verificationStatus' = 'source_listed' then coalesce(residency_programs.city_zh, excluded.city_zh) else excluded.city_zh end,
    city_en = case when opportunity_payload ->> 'verificationStatus' = 'source_listed' then coalesce(residency_programs.city_en, excluded.city_en) else excluded.city_en end,
    discipline_codes = case when opportunity_payload ->> 'verificationStatus' = 'source_listed' then coalesce(residency_programs.discipline_codes, excluded.discipline_codes) else excluded.discipline_codes end,
    medium_codes = case when opportunity_payload ->> 'verificationStatus' = 'source_listed' then coalesce(residency_programs.medium_codes, excluded.medium_codes) else excluded.medium_codes end,
    theme_codes = case when opportunity_payload ->> 'verificationStatus' = 'source_listed' then coalesce(residency_programs.theme_codes, excluded.theme_codes) else excluded.theme_codes end,
    publication_status = 'published'
  returning id into target_program_id;

  -- Coordinates are staged with the program and applied only by this explicit
  -- publication transaction. Missing means "keep existing"; JSON null clears.
  if program_payload ? 'mapLocation' then
    update public.residency_programs
       set map_latitude = (program_payload #>> '{mapLocation,latitude}')::numeric,
           map_longitude = (program_payload #>> '{mapLocation,longitude}')::numeric,
           map_coordinate_source_url = program_payload #>> '{mapLocation,sourceUrl}'
     where id = target_program_id;
  end if;

  insert into public.opportunities (
    residency_program_id, slug, title_zh, title_en, application_open_at,
    deadline_type, deadline_precision, deadline_raw_text,
    deadline_source_language, deadline_at, deadline_date, deadline_timezone,
    deadline_notes_zh, deadline_notes_en, residency_start_on,
    residency_end_on, duration_zh, duration_en, application_url, source_name,
    source_url, source_checked_at, verification_status, verified_at,
    publication_status, published_at, featured_rank, funding_type,
    application_fee_status, application_fee_amount,
    application_fee_currency, program_fee_status, program_fee_amount,
    program_fee_currency, accommodation_status, studio_status, stipend_status,
    travel_support_status, cost_details_zh, cost_details_en,
    support_details_zh, support_details_en, requirements_zh, requirements_en,
    eligibility_zh, eligibility_en, risk_notes_zh, risk_notes_en,
    application_languages, accepts_international, accepts_students,
    suitable_for_emerging_artists, destination_country_codes, collection_source_url,
    collection_content_hash, source_collected_at, source_summary_en, source_description_en, preparation_fingerprint
  ) values (
    target_program_id,
    opportunity_payload ->> 'slug',
    opportunity_payload ->> 'titleZh',
    opportunity_payload ->> 'titleEn',
    nullif(opportunity_payload ->> 'applicationOpenAt', '')::timestamptz,
    deadline_payload ->> 'type',
    deadline_payload ->> 'precision',
    deadline_payload ->> 'rawText',
    deadline_payload ->> 'sourceLanguage',
    nullif(deadline_payload ->> 'at', '')::timestamptz,
    nullif(deadline_payload ->> 'date', '')::date,
    deadline_payload ->> 'timezone',
    deadline_payload ->> 'notesZh',
    deadline_payload ->> 'notesEn',
    nullif(opportunity_payload ->> 'residencyStartOn', '')::date,
    nullif(opportunity_payload ->> 'residencyEndOn', '')::date,
    opportunity_payload ->> 'durationZh',
    opportunity_payload ->> 'durationEn',
    opportunity_payload ->> 'applicationUrl',
    opportunity_payload ->> 'sourceName',
    opportunity_payload ->> 'sourceUrl',
    (opportunity_payload ->> 'sourceCheckedAt')::date,
    opportunity_payload ->> 'verificationStatus',
    (opportunity_payload ->> 'verifiedAt')::timestamptz,
    'published',
    now(),
    nullif(opportunity_payload ->> 'featuredRank', '')::smallint,
    opportunity_payload ->> 'fundingType',
    application_fee_payload ->> 'status',
    nullif(application_fee_payload ->> 'amount', '')::numeric,
    application_fee_payload ->> 'currency',
    program_fee_payload ->> 'status',
    nullif(program_fee_payload ->> 'amount', '')::numeric,
    program_fee_payload ->> 'currency',
    opportunity_payload ->> 'accommodationStatus',
    opportunity_payload ->> 'studioStatus',
    opportunity_payload ->> 'stipendStatus',
    opportunity_payload ->> 'travelSupportStatus',
    opportunity_payload ->> 'costDetailsZh',
    opportunity_payload ->> 'costDetailsEn',
    opportunity_payload ->> 'supportDetailsZh',
    opportunity_payload ->> 'supportDetailsEn',
    coalesce(array(select jsonb_array_elements_text(opportunity_payload -> 'requirementsZh')), '{}'),
    coalesce(array(select jsonb_array_elements_text(opportunity_payload -> 'requirementsEn')), '{}'),
    coalesce(array(select jsonb_array_elements_text(opportunity_payload -> 'eligibilityZh')), '{}'),
    coalesce(array(select jsonb_array_elements_text(opportunity_payload -> 'eligibilityEn')), '{}'),
    coalesce(array(select jsonb_array_elements_text(opportunity_payload -> 'riskNotesZh')), '{}'),
    coalesce(array(select jsonb_array_elements_text(opportunity_payload -> 'riskNotesEn')), '{}'),
    coalesce(array(select jsonb_array_elements_text(opportunity_payload -> 'applicationLanguages')), '{}'),
    nullif(opportunity_payload ->> 'acceptsInternational', '')::boolean,
    nullif(opportunity_payload ->> 'acceptsStudents', '')::boolean,
    nullif(opportunity_payload ->> 'suitableForEmergingArtists', '')::boolean,
    coalesce(array(select jsonb_array_elements_text(opportunity_payload -> 'destinationCountryCodes')), '{}'),
    opportunity_payload ->> 'collectionSourceUrl',
    opportunity_payload ->> 'collectionContentHash',
    nullif(opportunity_payload ->> 'sourceCollectedAt', '')::timestamptz,
    opportunity_payload ->> 'sourceSummaryEn',
    opportunity_payload ->> 'sourceDescriptionEn',
    opportunity_payload ->> 'preparationFingerprint'
  )
  on conflict (slug) do update set
    residency_program_id = excluded.residency_program_id,
    title_zh = excluded.title_zh,
    title_en = excluded.title_en,
    application_open_at = excluded.application_open_at,
    deadline_type = excluded.deadline_type,
    deadline_precision = excluded.deadline_precision,
    deadline_raw_text = excluded.deadline_raw_text,
    deadline_source_language = excluded.deadline_source_language,
    deadline_at = excluded.deadline_at,
    deadline_date = excluded.deadline_date,
    deadline_timezone = excluded.deadline_timezone,
    deadline_notes_zh = excluded.deadline_notes_zh,
    deadline_notes_en = excluded.deadline_notes_en,
    residency_start_on = excluded.residency_start_on,
    residency_end_on = excluded.residency_end_on,
    duration_zh = excluded.duration_zh,
    duration_en = excluded.duration_en,
    application_url = excluded.application_url,
    source_name = excluded.source_name,
    source_url = excluded.source_url,
    source_checked_at = excluded.source_checked_at,
    verification_status = excluded.verification_status,
    verified_at = excluded.verified_at,
    publication_status = 'published',
    published_at = coalesce(opportunities.published_at, now()),
    featured_rank = excluded.featured_rank,
    funding_type = excluded.funding_type,
    application_fee_status = excluded.application_fee_status,
    application_fee_amount = excluded.application_fee_amount,
    application_fee_currency = excluded.application_fee_currency,
    program_fee_status = excluded.program_fee_status,
    program_fee_amount = excluded.program_fee_amount,
    program_fee_currency = excluded.program_fee_currency,
    accommodation_status = excluded.accommodation_status,
    studio_status = excluded.studio_status,
    stipend_status = excluded.stipend_status,
    travel_support_status = excluded.travel_support_status,
    cost_details_zh = excluded.cost_details_zh,
    cost_details_en = excluded.cost_details_en,
    support_details_zh = excluded.support_details_zh,
    support_details_en = excluded.support_details_en,
    requirements_zh = excluded.requirements_zh,
    requirements_en = excluded.requirements_en,
    eligibility_zh = excluded.eligibility_zh,
    eligibility_en = excluded.eligibility_en,
    risk_notes_zh = excluded.risk_notes_zh,
    risk_notes_en = excluded.risk_notes_en,
    application_languages = excluded.application_languages,
    accepts_international = excluded.accepts_international,
    accepts_students = excluded.accepts_students,
    suitable_for_emerging_artists = excluded.suitable_for_emerging_artists,
    destination_country_codes = case when opportunity_payload ? 'destinationCountryCodes'
      then excluded.destination_country_codes else opportunities.destination_country_codes end,
    collection_source_url = coalesce(excluded.collection_source_url, opportunities.collection_source_url),
    collection_content_hash = coalesce(excluded.collection_content_hash, opportunities.collection_content_hash),
    source_collected_at = coalesce(excluded.source_collected_at, opportunities.source_collected_at),
    source_summary_en = excluded.source_summary_en,
    source_description_en = excluded.source_description_en,
    preparation_fingerprint = coalesce(excluded.preparation_fingerprint, opportunities.preparation_fingerprint);

  delete from public.catalog_import_drafts where opportunity_slug = target_slug;
  return target_slug;
end;
$$;


-- This narrow entry point atomically verifies that automation is publishing
-- its own exact source-tier draft, never a concurrently edited manual draft.
create or replace function public.publish_source_listing_draft(target_slug text, expected_payload jsonb)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_payload jsonb;
begin
  select payload into current_payload from public.catalog_import_drafts
   where opportunity_slug = target_slug for update;
  if current_payload is distinct from expected_payload
     or expected_payload #>> '{opportunity,verificationStatus}' is distinct from 'source_listed' then
    return false;
  end if;
  perform public.publish_catalog_import_draft(target_slug, false);
  return true;
end;
$$;
revoke all on function public.publish_source_listing_draft(text,jsonb) from public, anon, authenticated;
grant execute on function public.publish_source_listing_draft(text,jsonb) to service_role;
