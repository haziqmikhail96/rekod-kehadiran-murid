-- Rekod Kehadiran Murid — Supabase Postgres Schema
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

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.classes to anon, authenticated;
grant select, insert, update, delete on public.students to anon, authenticated;
grant select, insert, update, delete on public.attendance to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

alter table public.classes enable row level security;
alter table public.students enable row level security;
alter table public.attendance enable row level security;

-- Nota: Polisi terbuka untuk kegunaan demo tanpa log masuk.
-- Untuk kegunaan produksi sekolah, tambah Supabase Auth dan ketatkan polisi RLS.
create policy "classes_public_all" on public.classes
  for all to anon, authenticated using (true) with check (true);
create policy "students_public_all" on public.students
  for all to anon, authenticated using (true) with check (true);
create policy "attendance_public_all" on public.attendance
  for all to anon, authenticated using (true) with check (true);
