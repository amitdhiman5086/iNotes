-- Migration: create public.notes table with strict single-owner RLS
-- Rollback:
--   drop trigger if exists notes_set_updated_at on public.notes;
--   drop function if exists public.set_notes_updated_at();
--   drop table if exists public.notes;

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  slug text not null unique,
  title text not null,
  topic text not null default 'General',
  tags text[] not null default '{}',
  content_md text not null,
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);

create index if not exists notes_status_published_idx
  on public.notes (status, published_at desc);

create index if not exists notes_slug_idx
  on public.notes (slug);

create or replace function public.set_notes_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists notes_set_updated_at on public.notes;
create trigger notes_set_updated_at
  before update on public.notes
  for each row
  execute function public.set_notes_updated_at();

alter table public.notes enable row level security;

create policy "Public can read published notes"
  on public.notes
  for select
  to anon, authenticated
  using (status = 'published');

create policy "Owner can read own notes"
  on public.notes
  for select
  to authenticated
  using ((select auth.uid()) = owner_id);

create policy "Owner can insert own notes"
  on public.notes
  for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "Owner can update own notes"
  on public.notes
  for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "Owner can delete own notes"
  on public.notes
  for delete
  to authenticated
  using ((select auth.uid()) = owner_id);
