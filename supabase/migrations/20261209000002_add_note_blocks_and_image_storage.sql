-- Migration: add public.notes.blocks (jsonb array), default content_md to '', and create the
--   note-images Storage bucket (public read via object URL, owner-only write under <auth.uid()>/...)
-- Rollback:
--   drop policy if exists "Owner can delete own note images" on storage.objects;
--   drop policy if exists "Owner can update own note images" on storage.objects;
--   drop policy if exists "Owner can upload own note images" on storage.objects;
--   drop policy if exists "Owner can read own note images" on storage.objects;
--   -- Caveat: empty the bucket through the Storage API/dashboard first; direct SQL deletes on
--   -- storage.objects are blocked and leave orphaned files. Then:
--   delete from storage.buckets where id = 'note-images';
--   alter table public.notes alter column content_md drop default;
--   alter table public.notes drop constraint if exists notes_blocks_is_array;
--   alter table public.notes drop column if exists blocks;  -- destroys stored block content

alter table public.notes
  add column if not exists blocks jsonb not null default '[]'::jsonb;
alter table public.notes
  drop constraint if exists notes_blocks_is_array;
alter table public.notes
  add constraint notes_blocks_is_array check (jsonb_typeof(blocks) = 'array');
alter table public.notes
  alter column content_md set default '';

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'note-images', 'note-images', true, 5242880,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif']
)
on conflict (id) do nothing;

create policy "Owner can read own note images"
  on storage.objects for select to authenticated
  using (bucket_id = 'note-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Owner can upload own note images"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'note-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Owner can update own note images"
  on storage.objects for update to authenticated
  using (bucket_id = 'note-images' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'note-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Owner can delete own note images"
  on storage.objects for delete to authenticated
  using (bucket_id = 'note-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
