begin;
select plan(77);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000401', 'applicant1@example.org'),
  ('00000000-0000-0000-0000-000000000402', 'applicant2@example.org');
insert into auth.sessions (id, user_id, created_at)
select id, id, now() from auth.users where id in
  ('00000000-0000-0000-0000-000000000401', '00000000-0000-0000-0000-000000000402');
insert into public.organizations (slug, name_en, publication_status)
values ('checklist-host', 'Host', 'published');
insert into public.residency_programs (organization_id, slug, name_en, summary_en, description_en, publication_status)
select id, 'checklist-program', 'Program', 'Summary', 'Description', 'published'
from public.organizations where slug = 'checklist-host';
insert into public.opportunities (
  residency_program_id, slug, title_en, application_open_at, deadline_type, deadline_precision,
  deadline_at, deadline_timezone, deadline_date, deadline_raw_text, deadline_source_language,
  application_url, source_name, source_url, source_checked_at, verification_status, verified_at,
  publication_status, published_at, funding_type, application_fee_status, program_fee_status,
  accommodation_status, studio_status, stipend_status, travel_support_status
)
select p.id, o.slug, 'Call', o.opens_at, case when o.precision = 'not_applicable' then 'rolling' else 'fixed' end,
  o.precision, o.closes_at, case when o.closes_at is not null then 'UTC' end,
  (now() at time zone 'Asia/Shanghai')::date + o.day_offset, 'Deadline', 'en',
  'https://example.org/apply', 'Source', 'https://example.org', current_date, 'verified', now(),
  o.status, now(), 'unknown', 'free', 'free', 'unknown', 'unknown', 'unknown', 'unknown'
from public.residency_programs p cross join (values
  ('checklist-open', 'published', null, 'exact_timestamp', now() + interval '1 day', null),
  ('checklist-closed', 'published', null, 'exact_timestamp', now(), null),
  ('checklist-today', 'published', null, 'date_only', null, 0),
  ('checklist-past', 'published', null, 'date_only', null, -1),
  ('checklist-rolling', 'published', null, 'not_applicable', null, null),
  ('checklist-early', 'published', now() + interval '1 day', 'not_applicable', null, null),
  ('checklist-hidden', 'draft', null, 'not_applicable', null, null)
) as o(slug, status, opens_at, precision, closes_at, day_offset)
where p.slug = 'checklist-program';

select ok(not has_table_privilege('anon', relation, 'SELECT,INSERT,UPDATE,DELETE'), relation || ' is private')
from unnest(array['public.applications', 'public.application_steps', 'public.application_attachments',
  'public.material_library', 'public.application_custom_items']) as relation;
select is_empty($$select column_name from information_schema.columns
  where table_schema = 'public' and table_name = 'material_library'
    and column_name not in ('id', 'user_id', 'name', 'size', 'category', 'reusable', 'created_at')$$,
  'the material library stores metadata only');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000401","session_id":"00000000-0000-0000-0000-000000000401","amr":[{"method":"password"}]}';

select throws_ok(format('insert into public.applications(user_id,opportunity_slug) values (auth.uid(), %L)', slug),
  '42501', null, slug || ' cannot be added')
from unnest(array['checklist-closed', 'checklist-past', 'checklist-early', 'checklist-hidden']) as slug;
select throws_ok($$insert into public.applications(user_id,opportunity_slug) values
  ('00000000-0000-0000-0000-000000000402', 'checklist-open')$$, '42501', null, 'cannot apply on another account');
insert into public.applications(id,user_id,opportunity_slug)
values ('00000000-0000-0000-0000-000000000411', auth.uid(), 'checklist-open');
insert into public.applications(user_id,opportunity_slug) values
  (auth.uid(),'checklist-open'), (auth.uid(),'checklist-today'), (auth.uid(),'checklist-rolling')
on conflict (user_id, opportunity_slug) do nothing;
select is((select count(*) from public.applications), 3::bigint,
  'current calls, including the Beijing deadline day and rolling calls, can be added once');
select throws_ok($$update public.applications set opportunity_slug = 'checklist-hidden'$$,
  '42501', null, 'an application cannot be reassigned to bypass availability checks');

insert into public.application_steps values (auth.uid(),'00000000-0000-0000-0000-000000000411','review-call','done');
insert into public.application_steps values (auth.uid(),'00000000-0000-0000-0000-000000000411','review-call','excluded')
on conflict (user_id, application_id, item_id) do update set state = excluded.state;
select is((select state from public.application_steps), 'excluded', 'a step can be updated without duplicating it');
select throws_ok($$update public.application_steps set state = 'approved'$$, '23514', null, 'invalid step status rejected');
select throws_ok($$update public.application_steps set item_id = '../invalid'$$, '23514', null, 'invalid step identifier rejected');

select throws_ok($$insert into public.material_library(user_id,name,size,category,reusable)
  values ('00000000-0000-0000-0000-000000000402','CV.pdf',1024,'cv',true)$$,
  '42501', null, 'cannot add material records to another account');
insert into public.material_library(id,user_id,name,size,category,reusable)
values ('00000000-0000-0000-0000-000000000421',auth.uid(),'简历.pdf',1024,'cv',true);
select ok((select name = '简历.pdf' and category = 'cv' and reusable and size = 1024 from public.material_library),
  'the author can read their material record');
update public.material_library set category = null, reusable = false;
select ok((select category is null and not reusable from public.material_library), 'the author can opt out of reuse');
select throws_ok($$update public.material_library set reusable = true$$,
  '23514', null, 'reuse requires a category');
select throws_ok($$update public.material_library set category = 'unsupported'$$,
  '23514', null, 'unknown categories rejected');
select throws_ok(format('insert into public.material_library(user_id,name,size,reusable) values (auth.uid(),%L,%s,false)',
  name, size), '23514', null, message)
from (values ('',1,'empty names rejected'), (E' \t ',1,'blank names rejected'), (repeat('a',256),1,'long names rejected'),
  ('empty.pdf',0,'zero size rejected'), ('too-large.pdf',9007199254740992,'unsafe integer size rejected')
) as invalid(name,size,message);
with registered as (
  insert into public.material_library(user_id,name,size)
  values (auth.uid(),'A',1), (auth.uid(),repeat('画',255),9007199254740991)
  returning category, reusable
)
select is((select count(*) from registered where category is null and not reusable), 2::bigint,
  'both filename and size boundaries are valid and unclassified records start with reuse off');
delete from public.material_library where id <> '00000000-0000-0000-0000-000000000421';
select throws_ok($$update public.material_library set name = 'changed.pdf'$$,
  '42501', null, 'classification changes cannot overwrite the recorded filename');
select throws_ok($$update public.material_library set size = 2$$,
  '42501', null, 'classification changes cannot overwrite the recorded size');

insert into public.application_attachments values
  (auth.uid(),'00000000-0000-0000-0000-000000000411','cv','00000000-0000-0000-0000-000000000421',true);
update public.application_attachments set linked = false;
select is((select linked from public.application_attachments), false, 'detaching records the manual override');
select throws_ok($$update public.application_attachments set item_id = ''$$,
  '23514', null, 'invalid attachment identifier rejected');

insert into public.application_custom_items(user_id,application_id,group_id,kind,label) values
  (auth.uid(),'00000000-0000-0000-0000-000000000411','portfolio','file','作品授权书'),
  (auth.uid(),'00000000-0000-0000-0000-000000000411','submission','check',repeat('字',100));
select is((select count(*) from public.application_custom_items where item_id like 'custom-%'), 2::bigint,
  'materials and checks get distinct generated identifiers and accept 100 characters');
select throws_ok(format($$insert into public.application_custom_items(user_id,application_id,group_id,kind,label)
  values (auth.uid(),'00000000-0000-0000-0000-000000000411',%L,%L,%L)$$, group_id, kind, label),
  '23514', null, message)
from (values ('unknown','file','A','unknown group rejected'), ('visa','other','A','unknown kind rejected'),
  ('visa','file','','empty label rejected'), ('visa','check',E' \t ','blank label rejected'),
  ('visa','check',repeat('字',101),'long label rejected')) as invalid(group_id,kind,label,message);
select throws_ok($$insert into public.application_custom_items(user_id,application_id,item_id,group_id,kind,label)
  values (auth.uid(),'00000000-0000-0000-0000-000000000411','cv','profile','file','A')$$,
  '42501', null, 'custom items cannot take over a built-in identifier');
select throws_ok($$update public.application_custom_items set kind = 'file'$$,
  '42501', null, 'custom items cannot be reassigned');
select throws_ok($$insert into public.application_steps(user_id,application_id,item_id,state)
  select auth.uid(), a.id, i.item_id, 'done' from public.applications a cross join public.application_custom_items i
  where a.opportunity_slug = 'checklist-today' and i.kind = 'check'$$,
  '23503', null, 'a custom step cannot be checked in another project');
select throws_ok($$insert into public.application_attachments(user_id,application_id,item_id,material_id,linked)
  select auth.uid(), a.id, i.item_id, m.id, true from public.applications a
  cross join public.application_custom_items i cross join public.material_library m
  where a.opportunity_slug = 'checklist-today' and i.kind = 'file'$$,
  '23503', null, 'a custom file cannot be linked in another project');
insert into public.application_steps(user_id,application_id,item_id,state)
select user_id, application_id, item_id, 'done' from public.application_custom_items;
insert into public.application_attachments(user_id,application_id,item_id,material_id,linked)
select i.user_id, i.application_id, i.item_id, m.id, true
from public.application_custom_items i cross join public.material_library m where i.kind = 'file';
select is((select count(*) from public.application_steps s join public.application_attachments a
  using (user_id,application_id,item_id) where s.state = 'done' and a.linked), 1::bigint,
  'the owner can mark a custom material ready and link a record');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000402","session_id":"00000000-0000-0000-0000-000000000402","amr":[{"method":"password"}]}';
select is_empty(format('select * from %s', relation), relation || ' hides records belonging to others')
from unnest(array['public.applications', 'public.application_steps', 'public.application_attachments',
  'public.material_library', 'public.application_custom_items']) as relation;
with removed as (delete from public.application_custom_items returning 1)
select is((select count(*) from removed), 0::bigint, 'other accounts cannot remove custom items');
select throws_ok($$insert into public.application_custom_items(user_id,application_id,group_id,kind,label)
  values (auth.uid(),'00000000-0000-0000-0000-000000000411','visa','check','A')$$,
  '23503', null, 'custom items must reference an owned application');
select throws_ok($$insert into public.application_custom_items(user_id,application_id,group_id,kind,label)
  values ('00000000-0000-0000-0000-000000000401','00000000-0000-0000-0000-000000000411','visa','check','A')$$,
  '42501', null, 'cannot add custom items as another account');
with removed as (delete from public.material_library returning 1)
select is((select count(*) from removed), 0::bigint, 'other accounts cannot delete material records');
with edited as (update public.material_library set category = 'portfolio', reusable = true returning 1)
select is((select count(*) from edited), 0::bigint, 'other accounts cannot change reuse settings');
with edited as (update public.application_attachments set linked = true returning 1)
select is((select count(*) from edited), 0::bigint, 'other accounts cannot change material links');
with removed as (delete from public.applications returning 1)
select is((select count(*) from removed), 0::bigint, 'other accounts cannot remove a checklist');
with edited as (update public.application_steps set state = 'done' returning 1)
select is((select count(*) from edited), 0::bigint, 'other accounts cannot check off a step');
insert into public.applications(id,user_id,opportunity_slug)
values ('00000000-0000-0000-0000-000000000412', auth.uid(), 'checklist-open');
insert into public.application_custom_items(user_id,application_id,group_id,kind,label)
values (auth.uid(),'00000000-0000-0000-0000-000000000412','visa','check','A');
select throws_ok($$insert into public.application_steps values
  (auth.uid(),'00000000-0000-0000-0000-000000000411','bio','done')$$,
  '23503', null, 'steps must reference an application owned by the same account');
select throws_ok($$insert into public.application_steps values
  ('00000000-0000-0000-0000-000000000401','00000000-0000-0000-0000-000000000411','bio','done')$$,
  '42501', null, 'cannot create a step using another account and its application');
insert into public.material_library(id,user_id,name,size,category,reusable)
values ('00000000-0000-0000-0000-000000000422',auth.uid(),'简历.pdf',1024,'cv',true);
select throws_ok($$insert into public.application_attachments values
  (auth.uid(),'00000000-0000-0000-0000-000000000412','cv','00000000-0000-0000-0000-000000000421',true)$$,
  '23503', null, 'cannot attach a foreign record to an owned checklist');
select throws_ok($$insert into public.application_attachments values
  (auth.uid(),'00000000-0000-0000-0000-000000000411','cv','00000000-0000-0000-0000-000000000422',true)$$,
  '23503', null, 'cannot attach an owned record to a foreign checklist');
select throws_ok($$insert into public.application_attachments values
  ('00000000-0000-0000-0000-000000000401','00000000-0000-0000-0000-000000000411','bio','00000000-0000-0000-0000-000000000421',true)$$,
  '42501', null, 'cannot create an attachment using another account and its records');
insert into public.application_steps values (auth.uid(),'00000000-0000-0000-0000-000000000412','cv','done');
insert into public.application_attachments values
  (auth.uid(),'00000000-0000-0000-0000-000000000412','cv','00000000-0000-0000-0000-000000000422',true);
select lives_ok($$select public.delete_my_account()$$, 'a fresh login can delete the account and its material records');
reset role;
select is_empty(format('select * from %s where user_id = %L', relation, '00000000-0000-0000-0000-000000000402'),
  'deletion cleans up ' || relation)
from unnest(array['public.applications', 'public.application_steps', 'public.application_attachments',
  'public.material_library', 'public.application_custom_items']) as relation;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000401"}';
delete from public.application_custom_items where kind = 'file';
select is((select array_agg(item_id order by item_id) from public.application_steps),
  array[(select item_id from public.application_custom_items where kind = 'check'), 'review-call'],
  'removing one material leaves the custom check and built-in step');
select is((select item_id from public.application_attachments), 'cv', 'only the custom link is removed');
select is((select count(*) from public.material_library), 1::bigint, 'removing a custom item retains its material');
delete from public.applications where opportunity_slug = 'checklist-open';
select is_empty('select * from public.application_custom_items', 'removing a checklist removes its custom checks');
select is_empty('select * from public.application_steps', 'removing a checklist removes its steps');
select is_empty('select * from public.application_attachments', 'removing a checklist removes its links');
select is((select count(*) from public.material_library), 1::bigint, 'removing a checklist retains material records');
insert into public.application_attachments(user_id,application_id,item_id,material_id,linked)
select auth.uid(), a.id, 'cv', m.id, true from public.applications a cross join public.material_library m;
select is((select count(*) from public.application_attachments), 2::bigint, 'one material can serve multiple projects');
insert into public.application_steps(user_id,application_id,item_id,state)
select auth.uid(), id, 'cv', 'done' from public.applications where opportunity_slug = 'checklist-rolling';
delete from public.material_library;
select is_empty('select * from public.application_attachments', 'deleting a material record removes every link');
select is((select count(*) from public.applications), 2::bigint, 'deleting a material keeps projects intact');
select is((select state from public.application_steps), 'done', 'deleting a material preserves manual completion');

select * from finish();
rollback;
