create table public.application_custom_items (
  user_id uuid not null,
  application_id uuid not null,
  item_id text not null default ('custom-' || gen_random_uuid()::text),
  group_id text not null check (group_id in ('profile','portfolio','statement','proposal','references','visa','submission')),
  kind text not null check (kind in ('file','check')),
  label text not null check (length(label) between 1 and 100 and label ~ '[^[:space:]]' and label = btrim(label)),
  created_at timestamptz not null default now(),
  primary key (user_id, application_id, item_id),
  foreign key (user_id, application_id) references public.applications(user_id, id) on delete cascade
);

alter table public.application_custom_items enable row level security;
revoke all on public.application_custom_items from public, anon, authenticated;
grant select, delete, insert (user_id, application_id, group_id, kind, label)
  on public.application_custom_items to authenticated;
create policy "manage own custom items" on public.application_custom_items for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Catalog items have no stored definition. Only custom IDs need a parent row.
alter table public.application_steps
  add column custom_item_id text generated always as
    (case when item_id like 'custom-%' then item_id end) stored,
  add foreign key (user_id, application_id, custom_item_id)
    references public.application_custom_items on delete cascade;
create index application_steps_custom_idx on public.application_steps(user_id, application_id, custom_item_id);

alter table public.application_attachments
  add column custom_item_id text generated always as
    (case when item_id like 'custom-%' then item_id end) stored,
  add foreign key (user_id, application_id, custom_item_id)
    references public.application_custom_items on delete cascade;
create index application_attachments_custom_idx on public.application_attachments(user_id, application_id, custom_item_id);
