-- NULL means that no primary programme type has been established.
-- The seven existing category codes and all existing records are preserved.
alter table public.residency_programs alter column category_code drop not null;
alter table public.residency_programs add column classification_evidence jsonb;

create or replace function public.publish_program_classification_draft(target_slug text, expected_payload jsonb)
returns boolean
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  payload jsonb;
  opportunity public.opportunities%rowtype;
  program public.residency_programs%rowtype;
  next_category text;
begin
  select d.payload into payload from public.catalog_import_drafts d
   where d.opportunity_slug = target_slug for update;
  if payload is null or payload is distinct from expected_payload then return false; end if;
  if payload ->> 'kind' is distinct from 'program_classification'
     or payload ->> 'schemaVersion' is distinct from '1'
     or payload ->> 'opportunitySlug' is distinct from target_slug
     or not (payload ? 'categoryCode')
     or jsonb_typeof(payload -> 'disciplineCodes') is distinct from 'array'
     or jsonb_typeof(payload #> '{evidence,suggestions,categories}') is distinct from 'array'
     or jsonb_typeof(payload #> '{evidence,suggestions,disciplines}') is distinct from 'array'
     or payload #>> '{evidence,rulesVersion}' is distinct from '1' then
    raise exception 'Invalid classification draft';
  end if;
  next_category := payload ->> 'categoryCode';
  if next_category is not null and next_category not in
    ('community','ecology','exhibition','interdisciplinary','production','research','technology') then
    raise exception 'Unknown programme category';
  end if;
  if next_category is not null and not exists (
    select 1 from jsonb_array_elements(payload #> '{evidence,suggestions,categories}') item
    where item ->> 'code' = next_category and length(btrim(item ->> 'evidence')) > 0
      and item ->> 'method' in ('source_field','title_rule','body_rule')
  ) then raise exception 'Classification evidence is required'; end if;
  if exists (
    select 1 from jsonb_array_elements(payload -> 'disciplineCodes') code
     where jsonb_typeof(code) <> 'string' or (code #>> '{}') !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
       or not exists (select 1 from jsonb_array_elements(payload #> '{evidence,suggestions,disciplines}') item
         where item ->> 'code' = code #>> '{}' and length(btrim(item ->> 'evidence')) > 0
           and item ->> 'method' in ('source_field','title_rule','body_rule'))
  ) then raise exception 'Discipline evidence is required'; end if;

  select * into opportunity from public.opportunities o where o.slug = target_slug for update;
  if opportunity.id is null or opportunity.publication_status <> 'published'
     or opportunity.verification_status <> 'source_listed'
     or opportunity.updated_at is distinct from (payload ->> 'expectedOpportunityUpdatedAt')::timestamptz
     or opportunity.collection_content_hash is distinct from payload ->> 'expectedCollectionContentHash'
     or opportunity.collection_source_url is distinct from payload #>> '{evidence,sourceUrl}' then return false; end if;
  if opportunity.application_open_at > now()
     or (opportunity.deadline_precision = 'exact_timestamp' and (opportunity.deadline_at is null or opportunity.deadline_at <= now()))
     or (opportunity.deadline_precision in ('date_only','ambiguous') and (opportunity.deadline_date is null
       or now() >= ((opportunity.deadline_date + 1)::timestamp at time zone 'Asia/Shanghai'))) then return false; end if;
  select * into program from public.residency_programs p where p.id = opportunity.residency_program_id for update;
  if program.slug is distinct from payload ->> 'programSlug' or program.publication_status <> 'published'
     or program.updated_at is distinct from (payload ->> 'expectedProgramUpdatedAt')::timestamptz
     or exists (select 1 from public.opportunities o where o.residency_program_id = program.id and o.id <> opportunity.id)
     then return false; end if;

  update public.residency_programs set category_code = next_category,
    discipline_codes = array(select jsonb_array_elements_text(payload -> 'disciplineCodes')),
    classification_evidence = payload -> 'evidence'
    where id = program.id;
  delete from public.catalog_import_drafts where opportunity_slug = target_slug;
  return true;
end;
$$;

revoke all on function public.publish_program_classification_draft(text,jsonb) from public, anon, authenticated;
grant execute on function public.publish_program_classification_draft(text,jsonb) to service_role;
