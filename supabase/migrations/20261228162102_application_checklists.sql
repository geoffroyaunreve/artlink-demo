create table public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  opportunity_slug text not null references public.opportunities(slug) on update cascade on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, opportunity_slug),
  unique (user_id, id)
);

create index applications_slug_idx on public.applications(opportunity_slug);
alter table public.applications enable row level security;
revoke all on public.applications from public, anon, authenticated;
grant select, insert, delete on public.applications to authenticated;

create policy "read own applications" on public.applications for select to authenticated
using (user_id = (select auth.uid()));
create policy "remove own applications" on public.applications for delete to authenticated
using (user_id = (select auth.uid()));
create policy "start an open application" on public.applications for insert to authenticated
with check (
  user_id = (select auth.uid()) and exists (
    select 1 from public.opportunities o
    join public.residency_programs p on p.id = o.residency_program_id
    join public.organizations org on org.id = p.organization_id
    where o.slug = opportunity_slug
      and (o.application_open_at is null or o.application_open_at <= now())
      and case o.deadline_precision
        when 'not_applicable' then true
        when 'exact_timestamp' then o.deadline_at > now()
        else o.deadline_date >= (now() at time zone 'Asia/Shanghai')::date
      end
  )
);

create table public.application_steps (
  user_id uuid not null,
  application_id uuid not null,
  item_id text not null check (item_id ~ '^[a-z0-9-]{1,60}$'),
  state text not null check (state in ('done', 'excluded')),
  primary key (user_id, application_id, item_id),
  foreign key (user_id, application_id) references public.applications(user_id, id) on delete cascade
);

-- Only the local file's display name, byte count and classification are recorded.
create table public.material_library (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(name) between 1 and 255 and name ~ '[^[:space:]]'),
  size bigint not null check (size between 1 and 9007199254740991),
  category text check (category in ('portfolio','cv','bio','portrait','artist-statement','proposal','passport','visa','insurance')),
  reusable boolean not null default false check (not reusable or category is not null),
  created_at timestamptz not null default now(),
  unique (user_id, id)
);

-- An explicit unlink prevents automatic reuse from undoing the user's choice.
create table public.application_attachments (
  user_id uuid not null,
  application_id uuid not null,
  item_id text not null check (item_id ~ '^[a-z0-9-]{1,60}$'),
  material_id uuid not null,
  linked boolean not null,
  primary key (user_id, application_id, item_id, material_id),
  foreign key (user_id, application_id) references public.applications(user_id, id) on delete cascade,
  foreign key (user_id, material_id) references public.material_library(user_id, id) on delete cascade
);
create index application_material_idx on public.application_attachments(user_id, material_id);

alter table public.application_steps enable row level security;
alter table public.application_attachments enable row level security;
alter table public.material_library enable row level security;
revoke all on public.application_steps, public.application_attachments, public.material_library from public, anon, authenticated;
grant select, insert, update, delete on public.application_steps, public.application_attachments to authenticated;
grant select, insert, delete, update(category, reusable) on public.material_library to authenticated;

create policy "manage own application steps" on public.application_steps for all to authenticated
using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "manage own application attachments" on public.application_attachments for all to authenticated
using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "manage own material records" on public.material_library for all to authenticated
using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
