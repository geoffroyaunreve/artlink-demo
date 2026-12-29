create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (
    length(display_name) between 1 and 50 and display_name !~ '^[[:space:]]|[[:space:]]$'
  ),
  city text not null default '' check (length(city) <= 80),
  practice text not null default '' check (length(practice) <= 100),
  languages text not null default '' check (length(languages) <= 100),
  bio text not null default '' check (length(bio) <= 500)
);

create table public.saved_opportunities (
  user_id uuid not null references auth.users(id) on delete cascade,
  opportunity_slug text not null references public.opportunities(slug) on update cascade on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, opportunity_slug)
);

create index saved_opportunities_slug_idx on public.saved_opportunities(opportunity_slug);

alter table public.profiles enable row level security;
alter table public.saved_opportunities enable row level security;

revoke all on table public.profiles, public.saved_opportunities from public, anon, authenticated;
grant select, insert, update on table public.profiles to authenticated;
grant select, insert, delete on table public.saved_opportunities to authenticated;

create policy "read own profile" on public.profiles for select to authenticated
using (user_id = (select auth.uid()));

create policy "create own profile" on public.profiles for insert to authenticated
with check (user_id = (select auth.uid()));

create policy "update own profile" on public.profiles for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy "read own saved opportunities" on public.saved_opportunities for select to authenticated
using (user_id = (select auth.uid()));

-- Catalog RLS filters out non-public opportunities, programs and organizations.
create policy "save visible opportunities" on public.saved_opportunities for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.opportunities o
    join public.residency_programs p on p.id = o.residency_program_id
    join public.organizations org on org.id = p.organization_id
    where o.slug = opportunity_slug
      and (o.application_open_at is null or o.application_open_at <= now())
  )
);

create policy "remove own saved opportunities" on public.saved_opportunities for delete to authenticated
using (user_id = (select auth.uid()));
