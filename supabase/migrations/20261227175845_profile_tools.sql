alter table public.profiles
  drop column city,
  drop column practice,
  drop column languages,
  drop column bio,
  add column avatar_data text check (
    octet_length(avatar_data) <= 160000
    and avatar_data ~ '^data:image/jpeg;base64,/9j/[A-Za-z0-9+/]+={0,2}$'
  );

create table public.residency_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  filters jsonb not null check (jsonb_typeof(filters) = 'object' and octet_length(filters::text) <= 16384)
);

create table public.favorite_groups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (
    length(name) between 1 and 40 and name !~ '^[[:space:]]|[[:space:]]$'
    and lower(name) not in ('默认分组', 'default', 'default group', '全部收藏', 'all', 'all saved')
  ),
  created_at timestamptz not null default now(),
  unique (user_id, id)
);

create unique index favorite_group_names on public.favorite_groups(user_id, lower(name));

-- NULL is the permanent default group. Removing a group must keep its saves intact.
alter table public.saved_opportunities
  add column group_id uuid,
  add column note text not null default '' check (length(note) <= 2000),
  add column reminder_days smallint check (reminder_days in (3, 7, 14)),
  add constraint saved_group_owner foreign key (user_id, group_id)
    references public.favorite_groups(user_id, id) on delete set null (group_id);

create index saved_opportunities_group_idx on public.saved_opportunities(user_id, group_id);

alter table public.favorite_groups enable row level security;
alter table public.residency_preferences enable row level security;
revoke all on public.favorite_groups, public.residency_preferences from public, anon, authenticated;
grant select, insert, delete, update(name) on public.favorite_groups to authenticated;
grant select, insert, update on public.residency_preferences to authenticated;
grant update(group_id, note, reminder_days) on public.saved_opportunities to authenticated;

create policy "manage own groups" on public.favorite_groups for all to authenticated
using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "manage own preferences" on public.residency_preferences for all to authenticated
using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "edit own saves" on public.saved_opportunities for update to authenticated
using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- A refreshed token from an old session is insufficient for account deletion.
create schema if not exists private;
create function private.delete_my_account() returns void
language plpgsql security definer set search_path = ''
as $$
declare
  owner_id uuid := auth.uid();
begin
  if not exists (
    select 1 from auth.sessions s
    where s.id = (auth.jwt() ->> 'session_id')::uuid and s.user_id = owner_id
      and s.created_at >= now() - interval '2 minutes'
      and (s.not_after is null or s.not_after > now())
      and (auth.jwt() -> 'amr') @> '[{"method":"password"}]'::jsonb
  ) then
    raise insufficient_privilege using message = 'Sign in again with your password';
  end if;
  delete from auth.users where id = owner_id;
end;
$$;

create function public.delete_my_account() returns void
language sql security invoker set search_path = ''
as $$ select private.delete_my_account() $$;

revoke all on function private.delete_my_account(), public.delete_my_account() from public, anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function private.delete_my_account(), public.delete_my_account() to authenticated;
