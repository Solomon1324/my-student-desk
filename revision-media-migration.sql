insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'revision-media',
  'revision-media',
  false,
  52428800,
  array[
    'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif',
    'video/mp4', 'video/webm', 'video/quicktime', 'video/x-m4v', 'video/3gpp'
  ]
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create table if not exists public.student_revision_media (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  object_path text not null unique,
  file_name text not null check (char_length(file_name) between 1 and 255),
  mime_type text not null check (mime_type like 'image/%' or mime_type like 'video/%'),
  title text not null check (char_length(title) between 1 and 160),
  course text not null default '' check (char_length(course) <= 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint student_revision_media_owner_path check (split_part(object_path, '/', 1) = user_id::text)
);

create index if not exists student_revision_media_owner_updated_idx
  on public.student_revision_media (user_id, updated_at desc);

alter table public.student_revision_media enable row level security;
revoke all on public.student_revision_media from anon;
grant select, insert, update, delete on public.student_revision_media to authenticated;

drop policy if exists "Students manage their own revision media" on public.student_revision_media;
create policy "Students manage their own revision media"
  on public.student_revision_media for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Students read their own revision files" on storage.objects;
create policy "Students read their own revision files"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'revision-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Students upload their own revision files" on storage.objects;
create policy "Students upload their own revision files"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'revision-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Students delete their own revision files" on storage.objects;
create policy "Students delete their own revision files"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'revision-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
