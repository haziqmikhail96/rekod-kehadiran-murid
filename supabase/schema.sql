-- Rekod Kehadiran Murid — Supabase Postgres Schema (Hardened RLS + Admin Panel)

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null check (char_length(trim(email)) between 3 and 255),
  full_name text not null default '' check (char_length(full_name) <= 120),
  role text not null default 'guru' check (role in ('admin', 'guru')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_role on public.profiles(role);

create table if not exists public.classes (
  id bigint generated always as identity primary key,
  name text not null unique check (char_length(trim(name)) between 1 and 80),
  teacher_name text not null default '' check (char_length(teacher_name) <= 100),
  created_at timestamptz not null default now()
);

create table if not exists public.students (
  id bigint generated always as identity primary key,
  class_id bigint not null references public.classes(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 1 and 120),
  student_code text not null default '' check (char_length(student_code) <= 30),
  gender text not null default 'L' check (gender in ('L', 'P')),
  created_at timestamptz not null default now()
);

create index if not exists idx_students_class_id on public.students(class_id);

create table if not exists public.attendance (
  id bigint generated always as identity primary key,
  student_id bigint not null references public.students(id) on delete cascade,
  attendance_date date not null default current_date,
  status text not null check (status in ('Hadir', 'Tidak Hadir', 'Lewat', 'Bersebab')),
  note text not null default '' check (char_length(note) <= 250),
  updated_at timestamptz not null default now(),
  constraint uq_attendance_student_date unique (student_id, attendance_date)
);

create index if not exists idx_attendance_date on public.attendance(attendance_date);
create index if not exists idx_attendance_student_id on public.attendance(student_id);

-- Private helper functions
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
      and is_active = true
  );
$$;

create or replace function private.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and is_active = true
  );
$$;

revoke all on function private.is_admin() from public, anon;
revoke all on function private.is_active_user() from public, anon;
grant execute on function private.is_admin() to authenticated;
grant execute on function private.is_active_user() to authenticated;

-- Auto-create profile trigger (first user becomes admin)
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  assigned_role text := 'guru';
begin
  perform pg_advisory_xact_lock(72839104);
  if not exists (select 1 from public.profiles) then
    assigned_role := 'admin';
  end if;

  insert into public.profiles (id, email, full_name, role, is_active)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(coalesce(new.email, 'Pengguna'), '@', 1)),
    assigned_role,
    true
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Prevent non-admin privilege escalation
create or replace function private.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null and not private.is_admin() then
    if new.role is distinct from old.role then
      raise exception 'Hanya admin boleh menukar peranan pengguna';
    end if;
    if new.is_active is distinct from old.is_active then
      raise exception 'Hanya admin boleh menukar status aktif akaun';
    end if;
    if new.email is distinct from old.email then
      raise exception 'Emel tidak boleh diubah di sini';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists tr_protect_profile_fields on public.profiles;
create trigger tr_protect_profile_fields
  before update on public.profiles
  for each row execute function private.protect_profile_fields();

-- Revoke anonymous access
revoke all on public.classes from anon;
revoke all on public.students from anon;
revoke all on public.attendance from anon;
revoke all on public.profiles from anon;

grant select, insert, update, delete on public.classes to authenticated;
grant select, insert, update, delete on public.students to authenticated;
grant select, insert, update, delete on public.attendance to authenticated;
grant select, update, delete on public.profiles to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Enable RLS
alter table public.profiles enable row level security;
alter table public.classes enable row level security;
alter table public.students enable row level security;
alter table public.attendance enable row level security;

-- Policies
create policy "profiles_select_own_or_admin" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id or (select private.is_admin()));

create policy "profiles_update_own_or_admin" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id or (select private.is_admin()))
  with check ((select auth.uid()) = id or (select private.is_admin()));

create policy "profiles_delete_admin" on public.profiles
  for delete to authenticated
  using ((select private.is_admin()) and id <> (select auth.uid()));

create policy "classes_active_all" on public.classes
  for all to authenticated
  using ((select private.is_active_user()))
  with check ((select private.is_active_user()));

create policy "students_active_all" on public.students
  for all to authenticated
  using ((select private.is_active_user()))
  with check ((select private.is_active_user()));

create policy "attendance_active_all" on public.attendance
  for all to authenticated
  using ((select private.is_active_user()))
  with check ((select private.is_active_user()));
