-- Migration: create public.folders (tree, position, status, owner/public RLS)
--   and add folder_id/position to public.notes
-- Rollback:
--   drop index if exists public.notes_folder_position_idx;
--   alter table public.notes drop column if exists position, drop column if exists folder_id;
--   drop trigger if exists folders_prevent_cycle on public.folders;
--   drop trigger if exists folders_set_updated_at on public.folders;
--   drop function if exists public.prevent_folder_cycle();
--   drop table if exists public.folders;
--   -- public.set_notes_updated_at() is owned by the notes migration; keep it.

create table if not exists public.folders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  parent_id uuid references public.folders(id) on delete cascade,
  slug text not null unique,
  title text not null,
  description text,
  position integer not null default 0,
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint folders_parent_not_self check (parent_id is null or parent_id <> id)
);

create index if not exists folders_parent_position_idx
  on public.folders (parent_id, position);

create index if not exists folders_status_position_idx
  on public.folders (status, position);

create index if not exists folders_owner_idx
  on public.folders (owner_id);

create or replace function public.prevent_folder_cycle()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.parent_id is null then
    return new;
  end if;

  if exists (
    with recursive ancestors(id, parent_id) as (
      select f.id, f.parent_id
      from public.folders f
      where f.id = new.parent_id
      union
      select f.id, f.parent_id
      from public.folders f
      join ancestors a on f.id = a.parent_id
    )
    select 1 from ancestors where id = new.id
  ) then
    raise exception 'folder cycle detected' using errcode = '23514';
  end if;

  return new;
end;
$$;

drop trigger if exists folders_set_updated_at on public.folders;
create trigger folders_set_updated_at
  before update on public.folders
  for each row
  execute function public.set_notes_updated_at();

drop trigger if exists folders_prevent_cycle on public.folders;
create trigger folders_prevent_cycle
  before insert or update of parent_id on public.folders
  for each row
  execute function public.prevent_folder_cycle();

alter table public.folders enable row level security;

create policy "Public can read published folders"
  on public.folders
  for select
  to anon, authenticated
  using (status = 'published');

create policy "Owner can read own folders"
  on public.folders
  for select
  to authenticated
  using ((select auth.uid()) = owner_id);

create policy "Owner can insert own folders"
  on public.folders
  for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "Owner can update own folders"
  on public.folders
  for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "Owner can delete own folders"
  on public.folders
  for delete
  to authenticated
  using ((select auth.uid()) = owner_id);

alter table public.notes
  add column if not exists folder_id uuid references public.folders(id) on delete set null,
  add column if not exists position integer not null default 0;

create index if not exists notes_folder_position_idx
  on public.notes (folder_id, position);
