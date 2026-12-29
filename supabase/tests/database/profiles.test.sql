begin;
select plan(48);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000101', 'artist1@example.org'),
  ('00000000-0000-0000-0000-000000000102', 'artist2@example.org');

insert into public.organizations (slug, name_en, publication_status)
values ('profile-host', 'Profile host', 'published');
insert into public.residency_programs (organization_id, slug, name_en, summary_en, description_en, publication_status)
select id, 'profile-program', 'Program', 'Summary', 'Description', 'published'
from public.organizations where slug = 'profile-host';
insert into public.opportunities (
  residency_program_id, slug, title_en, application_open_at, deadline_type, deadline_precision,
  deadline_raw_text, deadline_source_language, application_url, source_name, source_url,
  source_checked_at, verification_status, verified_at, publication_status, published_at,
  funding_type, application_fee_status, program_fee_status, accommodation_status,
  studio_status, stipend_status, travel_support_status
)
select p.id, o.slug, 'Opportunity', o.opens_at, 'rolling', 'not_applicable',
  'Rolling', 'en', 'https://example.org/apply', 'Source', 'https://example.org',
  current_date, 'verified', now(), o.status, now(),
  'unknown', 'free', 'free', 'unknown', 'unknown', 'unknown', 'unknown'
from public.residency_programs p cross join (values
  ('profile-visible', 'published', null),
  ('profile-hidden', 'draft', null),
  ('profile-future', 'published', now() + interval '1 day')
) as o(slug, status, opens_at)
where p.slug = 'profile-program';

select ok(not has_table_privilege('anon', 'public.profiles', 'SELECT,INSERT,UPDATE,DELETE'),
  'anonymous users cannot access profiles');
select ok(not has_table_privilege('anon', 'public.saved_opportunities', 'SELECT,INSERT,UPDATE,DELETE'),
  'anonymous users cannot access saved opportunities');
select ok(not has_table_privilege('authenticated', 'public.profiles', 'DELETE'),
  'users cannot delete profiles');
select ok(not has_table_privilege('authenticated', 'public.saved_opportunities', 'UPDATE'),
  'users only have column-specific update privileges');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000101"}';

insert into public.profiles (user_id, display_name) values (auth.uid(), 'Artist');
insert into public.profiles (user_id, display_name, avatar_data) values (auth.uid(), 'Artist 1', 'data:image/jpeg;base64,/9j/AAAA')
on conflict (user_id) do update set display_name = excluded.display_name, avatar_data = excluded.avatar_data;
select is((select display_name || avatar_data from public.profiles),
  'Artist 1data:image/jpeg;base64,/9j/AAAA', 'users can create and upsert their own profile with an avatar');
select throws_ok($$update public.profiles set display_name = '   '$$,
  '23514', null, 'blank names are rejected');
select throws_ok($$update public.profiles set display_name = repeat('甲', 51)$$,
  '23514', null, 'profile text length is bounded');
select throws_ok($$insert into public.profiles (user_id, display_name)
  values ('00000000-0000-0000-0000-000000000102', 'Wrong owner')$$,
  '42501', null, 'users cannot create a profile for another account');
select throws_ok($$update public.profiles set user_id = '00000000-0000-0000-0000-000000000102'$$,
  '42501', null, 'users cannot transfer their profile');

select throws_ok($$insert into public.saved_opportunities (user_id, opportunity_slug)
  values ('00000000-0000-0000-0000-000000000102', 'profile-visible')$$,
  '42501', null, 'users cannot save on behalf of someone else');
select throws_ok($$insert into public.saved_opportunities (user_id, opportunity_slug)
  values (auth.uid(), 'profile-hidden')$$, '42501', null, 'users cannot save drafts');
select throws_ok($$insert into public.saved_opportunities (user_id, opportunity_slug)
  values (auth.uid(), 'profile-future')$$, '42501', null, 'users cannot save unopened opportunities');

insert into public.saved_opportunities (user_id, opportunity_slug) values (auth.uid(), 'profile-visible');
insert into public.saved_opportunities (user_id, opportunity_slug) values (auth.uid(), 'profile-visible')
on conflict (user_id, opportunity_slug) do nothing;
select is((select count(*) from public.saved_opportunities), 1::bigint, 'repeated saves are idempotent');

select throws_ok($$update public.profiles set avatar_data = 'data:image/svg+xml,<svg/>'$$,
  '23514', null, 'only JPEG data URLs are accepted');
select throws_ok($$update public.profiles set avatar_data = 'data:image/jpeg;base64,/9j/' || repeat('A',160000)$$,
  '23514', null, 'avatars have a bounded size');
select ok(not has_table_privilege('anon', 'public.favorite_groups', 'SELECT,INSERT,UPDATE,DELETE'),
  'anonymous users cannot access groups');
select ok(not has_table_privilege('anon', 'public.residency_preferences', 'SELECT,INSERT,UPDATE,DELETE'),
  'anonymous users cannot access preferences');
select ok(not has_function_privilege('anon', 'public.delete_my_account()', 'EXECUTE'),
  'anonymous users cannot invoke deletion');
select is((select group_id from public.saved_opportunities), null::uuid, 'saves start in the default group');
insert into public.residency_preferences values (auth.uid(), '{"region":"europe"}');
select throws_ok($$update public.residency_preferences set filters = '[]'$$, '23514', null, 'invalid preferences rejected');
insert into public.favorite_groups (id, user_id, name)
  values ('00000000-0000-0000-0000-000000000201', auth.uid(), 'Spring');
select throws_ok($$insert into public.favorite_groups (user_id,name) values (auth.uid(), 'spring')$$,
  '23505', null, 'group names are unique ignoring case');
select throws_ok($$insert into public.favorite_groups (user_id,name) values (auth.uid(), '默认分组')$$,
  '23514', null, 'default name is reserved');
select throws_ok($$update public.saved_opportunities set reminder_days = 1$$,
  '23514', null, 'unsupported reminder intervals rejected');
select throws_ok($$update public.saved_opportunities set note = repeat('甲', 2001)$$,
  '23514', null, 'note length bounded');
select throws_ok($$update public.saved_opportunities set opportunity_slug = 'profile-hidden'$$,
  '42501', null, 'editing a save cannot bypass catalog visibility');
update public.saved_opportunities
  set group_id = '00000000-0000-0000-0000-000000000201', note = 'Private', reminder_days = 7;

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000102"}';
select is_empty('select * from public.profiles', 'profiles are private');
select is_empty('select * from public.saved_opportunities', 'saved opportunities are private');
with changed as (update public.profiles set display_name = 'Changed' returning 1)
select is((select count(*) from changed), 0::bigint, 'another account cannot edit the profile');
with removed as (delete from public.saved_opportunities returning 1)
select is((select count(*) from removed), 0::bigint, 'another account cannot remove the saved opportunity');
insert into public.saved_opportunities (user_id, opportunity_slug) values (auth.uid(), 'profile-visible');
select is((select user_id from public.saved_opportunities), auth.uid(), 'two users can save the same opportunity');

select is_empty('select * from public.favorite_groups', 'groups are private');
select is_empty('select * from public.residency_preferences', 'preferences are private');
with changed as (update public.saved_opportunities set note = 'Changed' returning 1)
select is((select count(*) from changed), 1::bigint, 'only own notes can be edited');
with removed as (delete from public.favorite_groups returning 1)
select is((select count(*) from removed), 0::bigint, 'cannot delete another user group');
select throws_ok($$update public.saved_opportunities set group_id = '00000000-0000-0000-0000-000000000201'$$,
  '23503', null, 'group ownership is enforced for saved opportunities');
select throws_ok($$insert into public.residency_preferences values ('00000000-0000-0000-0000-000000000101','{}')
  on conflict (user_id) do update set filters = '{}'$$, '42501', null, 'preference upserts cannot cross accounts');
insert into public.favorite_groups (user_id,name) values (auth.uid(), 'Spring');

reset role;
update public.opportunities set publication_status = 'archived' where slug = 'profile-visible';
set local role authenticated;
with removed as (delete from public.saved_opportunities returning opportunity_slug)
select is((select opportunity_slug from removed), 'profile-visible', 'users can remove their own archived opportunity');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000101"}';
delete from public.favorite_groups;
select ok((select group_id is null and note = 'Private' and reminder_days = 7 from public.saved_opportunities),
  'deleting a group preserves the note and reminder in the default group');
insert into public.favorite_groups (user_id,name) values (auth.uid(), 'Autumn');
update public.saved_opportunities set group_id = (select id from public.favorite_groups);
select throws_ok($$select public.delete_my_account()$$, '42501', null, 'deletion requires reauthentication');
reset role;
insert into auth.sessions(id, user_id, created_at) values
  ('00000000-0000-0000-0000-000000000301','00000000-0000-0000-0000-000000000101',now() - interval '1 hour'),
  ('00000000-0000-0000-0000-000000000302','00000000-0000-0000-0000-000000000101',now());
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000101","session_id":"00000000-0000-0000-0000-000000000301","amr":[{"method":"password"}]}';
select throws_ok($$select public.delete_my_account()$$, '42501', null, 'old password sessions cannot delete accounts');
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000101","session_id":"00000000-0000-0000-0000-000000000302","amr":[{"method":"otp"}]}';
select throws_ok($$select public.delete_my_account()$$, '42501', null, 'a fresh non-password session cannot delete accounts');
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000102","session_id":"00000000-0000-0000-0000-000000000302","amr":[{"method":"password"}]}';
select throws_ok($$select public.delete_my_account()$$, '42501', null, 'session must belong to the current user');
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000101","session_id":"00000000-0000-0000-0000-000000000302","amr":[{"method":"password"}]}';
select lives_ok($$select public.delete_my_account()$$, 'a fresh password session can delete its account');
reset role;
select is_empty($$select * from public.residency_preferences where user_id = '00000000-0000-0000-0000-000000000101'$$,
  'deletion removes preferences');
select is_empty($$select * from public.favorite_groups where user_id = '00000000-0000-0000-0000-000000000101'$$,
  'deletion removes groups');
select is((select count(*) from public.favorite_groups where user_id = '00000000-0000-0000-0000-000000000102'), 1::bigint,
  'deletion leaves other accounts intact');
select is_empty($$select * from public.profiles where user_id = '00000000-0000-0000-0000-000000000101'$$,
  'account deletion removes the profile');
select is_empty($$select * from public.saved_opportunities where opportunity_slug = 'profile-visible'$$,
  'account deletion removes saved opportunities');

select * from finish();
rollback;
