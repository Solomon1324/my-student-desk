create table if not exists public.student_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 100),
  program text not null default '' check (char_length(program) <= 120),
  year_of_study smallint check (year_of_study between 1 and 8),
  phone text check (phone is null or char_length(phone) <= 32),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.student_profiles enable row level security;

revoke all on public.student_profiles from anon;
grant select, insert, update on public.student_profiles to authenticated;

drop policy if exists "Students can read their own profile" on public.student_profiles;
create policy "Students can read their own profile"
  on public.student_profiles for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Students can add their own profile" on public.student_profiles;
create policy "Students can add their own profile"
  on public.student_profiles for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Students can update their own profile" on public.student_profiles;
create policy "Students can update their own profile"
  on public.student_profiles for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create table if not exists public.student_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  course text not null default '' check (char_length(course) <= 120),
  title text not null check (char_length(title) between 1 and 160),
  content text not null check (char_length(content) <= 12000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists student_notes_owner_updated_idx
  on public.student_notes (user_id, updated_at desc);

alter table public.student_notes enable row level security;
revoke all on public.student_notes from anon;
grant select, insert, update, delete on public.student_notes to authenticated;
drop policy if exists "Students manage their own notes" on public.student_notes;
create policy "Students manage their own notes"
  on public.student_notes for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create table if not exists public.student_assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  course text not null default '' check (char_length(course) <= 120),
  title text not null check (char_length(title) between 1 and 160),
  due_date date not null,
  is_done boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists student_assignments_owner_due_idx
  on public.student_assignments (user_id, due_date asc);

alter table public.student_assignments enable row level security;
revoke all on public.student_assignments from anon;
grant select, insert, update, delete on public.student_assignments to authenticated;
drop policy if exists "Students manage their own assignments" on public.student_assignments;
create policy "Students manage their own assignments"
  on public.student_assignments for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create table if not exists public.study_plan_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  course text not null default '' check (char_length(course) <= 120),
  title text not null check (char_length(title) between 1 and 160),
  study_date date not null,
  is_done boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists study_plan_items_owner_date_idx
  on public.study_plan_items (user_id, study_date asc);

alter table public.study_plan_items enable row level security;
revoke all on public.study_plan_items from anon;
grant select, insert, update, delete on public.study_plan_items to authenticated;
drop policy if exists "Students manage their own study plans" on public.study_plan_items;
create policy "Students manage their own study plans"
  on public.study_plan_items for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
