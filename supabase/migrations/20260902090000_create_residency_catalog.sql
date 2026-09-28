create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  official_name text not null check (length(btrim(official_name)) > 0),
  name_zh text not null check (length(btrim(name_zh)) > 0),
  name_en text not null check (length(btrim(name_en)) > 0),
  description_zh text not null check (length(btrim(description_zh)) > 0),
  description_en text not null check (length(btrim(description_en)) > 0),
  website_url text not null check (website_url ~ '^https://'),
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  city_zh text,
  city_en text,
  publication_status text not null default 'draft'
    check (publication_status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.residency_programs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name_zh text not null check (length(btrim(name_zh)) > 0),
  name_en text not null check (length(btrim(name_en)) > 0),
  summary_zh text not null check (length(btrim(summary_zh)) > 0),
  summary_en text not null check (length(btrim(summary_en)) > 0),
  description_zh text not null check (length(btrim(description_zh)) > 0),
  description_en text not null check (length(btrim(description_en)) > 0),
  category_code text not null check (
    category_code in (
      'community', 'ecology', 'exhibition', 'interdisciplinary',
      'production', 'research', 'technology'
    )
  ),
  region_code text not null check (
    region_code in (
      'africa', 'asia', 'europe', 'north_america',
      'oceania', 'online', 'south_america'
    )
  ),
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  city_zh text,
  city_en text,
  discipline_codes text[] not null default '{}',
  medium_codes text[] not null default '{}',
  theme_codes text[] not null default '{}',
  publication_status text not null default 'draft'
    check (publication_status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.opportunities (
  id uuid primary key default gen_random_uuid(),
  residency_program_id uuid not null references public.residency_programs(id) on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title_zh text not null check (length(btrim(title_zh)) > 0),
  title_en text not null check (length(btrim(title_en)) > 0),
  application_open_at timestamptz,
  deadline_type text not null check (deadline_type in ('fixed', 'rolling')),
  deadline_precision text not null check (
    deadline_precision in ('exact_timestamp', 'date_only', 'ambiguous', 'not_applicable')
  ),
  deadline_raw_text text not null check (length(btrim(deadline_raw_text)) > 0),
  deadline_source_language text not null check (deadline_source_language ~ '^[a-z]{2}(?:-[A-Z]{2})?$'),
  deadline_at timestamptz,
  deadline_date date,
  deadline_timezone text,
  deadline_notes_zh text,
  deadline_notes_en text,
  residency_start_on date,
  residency_end_on date,
  duration_zh text not null check (length(btrim(duration_zh)) > 0),
  duration_en text not null check (length(btrim(duration_en)) > 0),
  application_url text not null check (application_url ~ '^https://'),
  source_name text not null check (length(btrim(source_name)) > 0),
  source_url text not null check (source_url ~ '^https://'),
  source_checked_at date not null,
  verification_status text not null default 'draft'
    check (verification_status in ('draft', 'verified', 'rejected')),
  verified_at timestamptz,
  publication_status text not null default 'draft'
    check (publication_status in ('draft', 'published', 'archived')),
  published_at timestamptz,
  featured_rank smallint check (featured_rank is null or featured_rank > 0),
  funding_type text not null check (
    funding_type in ('fully_funded', 'partially_funded', 'self_funded', 'unknown')
  ),
  application_fee_status text not null check (
    application_fee_status in ('free', 'paid', 'unknown')
  ),
  application_fee_amount numeric(12, 2) check (application_fee_amount is null or application_fee_amount >= 0),
  application_fee_currency text check (application_fee_currency is null or application_fee_currency ~ '^[A-Z]{3}$'),
  program_fee_status text not null check (
    program_fee_status in ('free', 'paid', 'unknown')
  ),
  program_fee_amount numeric(12, 2) check (program_fee_amount is null or program_fee_amount >= 0),
  program_fee_currency text check (program_fee_currency is null or program_fee_currency ~ '^[A-Z]{3}$'),
  accommodation_status text not null check (
    accommodation_status in ('provided', 'subsidized', 'self_arranged', 'unknown')
  ),
  studio_status text not null check (
    studio_status in ('provided', 'shared', 'not_provided', 'unknown')
  ),
  stipend_status text not null check (
    stipend_status in ('provided', 'not_provided', 'unknown')
  ),
  travel_support_status text not null check (
    travel_support_status in ('provided', 'partial', 'not_provided', 'unknown')
  ),
  cost_details_zh text not null check (length(btrim(cost_details_zh)) > 0),
  cost_details_en text not null check (length(btrim(cost_details_en)) > 0),
  support_details_zh text not null check (length(btrim(support_details_zh)) > 0),
  support_details_en text not null check (length(btrim(support_details_en)) > 0),
  requirements_zh text[] not null default '{}',
  requirements_en text[] not null default '{}',
  eligibility_zh text[] not null default '{}',
  eligibility_en text[] not null default '{}',
  risk_notes_zh text[] not null default '{}',
  risk_notes_en text[] not null default '{}',
  application_languages text[] not null default '{}',
  accepts_international boolean,
  accepts_students boolean,
  suitable_for_emerging_artists boolean,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint opportunities_deadline_shape check (
    (
      deadline_type = 'rolling'
      and deadline_precision = 'not_applicable'
      and deadline_at is null
      and deadline_date is null
      and deadline_timezone is null
    )
    or
    (
      deadline_type = 'fixed'
      and deadline_precision = 'exact_timestamp'
      and deadline_at is not null
      and deadline_date is null
      and deadline_timezone is not null
    )
    or
    (
      deadline_type = 'fixed'
      and deadline_precision in ('date_only', 'ambiguous')
      and deadline_at is null
      and deadline_date is not null
    )
  ),
  constraint opportunities_residency_dates check (
    residency_start_on is null
    or residency_end_on is null
    or residency_start_on <= residency_end_on
  ),
  constraint opportunities_application_fee_pair check (
    (application_fee_amount is null) = (application_fee_currency is null)
  ),
  constraint opportunities_program_fee_pair check (
    (program_fee_amount is null) = (program_fee_currency is null)
  ),
  constraint opportunities_free_application_fee check (
    application_fee_status <> 'free'
    or application_fee_amount is null
    or application_fee_amount = 0
  ),
  constraint opportunities_free_program_fee check (
    program_fee_status <> 'free'
    or program_fee_amount is null
    or program_fee_amount = 0
  ),
  constraint opportunities_published_is_verified check (
    publication_status <> 'published'
    or (
      verification_status = 'verified'
      and verified_at is not null
      and published_at is not null
    )
  )
);

-- Draft payloads are isolated from the public catalog. Publishing one draft is
-- performed by a single database function call so an existing public row never
-- disappears while an approved update is being prepared.
create table public.catalog_import_drafts (
  opportunity_slug text primary key check (opportunity_slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index residency_programs_organization_id_idx
  on public.residency_programs(organization_id);
create index opportunities_program_id_idx
  on public.opportunities(residency_program_id);
create index opportunities_public_deadline_idx
  on public.opportunities(publication_status, verification_status, deadline_at, deadline_date);
create index opportunities_featured_idx
  on public.opportunities(featured_rank)
  where publication_status = 'published' and verification_status = 'verified';

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger organizations_set_updated_at
before update on public.organizations
for each row execute function public.set_updated_at();

create trigger residency_programs_set_updated_at
before update on public.residency_programs
for each row execute function public.set_updated_at();

create trigger opportunities_set_updated_at
before update on public.opportunities
for each row execute function public.set_updated_at();

create trigger catalog_import_drafts_set_updated_at
before update on public.catalog_import_drafts
for each row execute function public.set_updated_at();

alter table public.organizations enable row level security;
alter table public.residency_programs enable row level security;
alter table public.opportunities enable row level security;
alter table public.catalog_import_drafts enable row level security;

revoke all on table public.organizations from anon, authenticated;
revoke all on table public.residency_programs from anon, authenticated;
revoke all on table public.opportunities from anon, authenticated;
revoke all on table public.catalog_import_drafts from anon, authenticated;

grant select on table public.organizations to anon, authenticated;
grant select on table public.residency_programs to anon, authenticated;
grant select on table public.opportunities to anon, authenticated;
grant all on table public.organizations to service_role;
grant all on table public.residency_programs to service_role;
grant all on table public.opportunities to service_role;
grant all on table public.catalog_import_drafts to service_role;

create policy "public reads published organizations"
on public.organizations for select
to anon, authenticated
using (publication_status = 'published');

create policy "public reads published programs"
on public.residency_programs for select
to anon, authenticated
using (publication_status = 'published');

create policy "public reads verified published opportunities"
on public.opportunities for select
to anon, authenticated
using (
  publication_status = 'published'
  and verification_status = 'verified'
);

-- The importer only writes to catalog_import_drafts. This function is the one
-- explicit publication boundary: all hierarchy updates commit together, so a
-- published opportunity remains visible until its approved replacement is
-- ready. Archived records require reactivate_archived = true.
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

  if opportunity_payload ->> 'publicationStatus' <> 'published'
     or opportunity_payload ->> 'verificationStatus' <> 'verified'
     or nullif(opportunity_payload ->> 'verifiedAt', '') is null then
    raise exception 'Opportunity % must be verified and approved for publication', target_slug;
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
    official_name = excluded.official_name,
    name_zh = excluded.name_zh,
    name_en = excluded.name_en,
    description_zh = excluded.description_zh,
    description_en = excluded.description_en,
    website_url = excluded.website_url,
    country_code = excluded.country_code,
    city_zh = excluded.city_zh,
    city_en = excluded.city_en,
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
    organization_id = excluded.organization_id,
    name_zh = excluded.name_zh,
    name_en = excluded.name_en,
    summary_zh = excluded.summary_zh,
    summary_en = excluded.summary_en,
    description_zh = excluded.description_zh,
    description_en = excluded.description_en,
    category_code = excluded.category_code,
    region_code = excluded.region_code,
    country_code = excluded.country_code,
    city_zh = excluded.city_zh,
    city_en = excluded.city_en,
    discipline_codes = excluded.discipline_codes,
    medium_codes = excluded.medium_codes,
    theme_codes = excluded.theme_codes,
    publication_status = 'published'
  returning id into target_program_id;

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
    suitable_for_emerging_artists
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
    'verified',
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
    nullif(opportunity_payload ->> 'suitableForEmergingArtists', '')::boolean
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
    verification_status = 'verified',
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
    suitable_for_emerging_artists = excluded.suitable_for_emerging_artists;

  delete from public.catalog_import_drafts where opportunity_slug = target_slug;
  return target_slug;
end;
$$;

create or replace function public.archive_catalog_opportunity(target_slug text)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.opportunities
     set publication_status = 'archived'
   where slug = target_slug;
  if not found then
    raise exception 'Opportunity % does not exist', target_slug;
  end if;
  return target_slug;
end;
$$;

revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.publish_catalog_import_draft(text, boolean) from public, anon, authenticated;
revoke all on function public.archive_catalog_opportunity(text) from public, anon, authenticated;
grant execute on function public.publish_catalog_import_draft(text, boolean) to service_role;
grant execute on function public.archive_catalog_opportunity(text) to service_role;
