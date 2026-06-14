
export const SQL_SCHEMA = `
-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. Teachers Table
create table if not exists public.teachers (
  id text primary key,
  name text not null,
  email text not null unique,
  password text not null,
  profile_picture text
);

-- 2. Students Table
create table if not exists public.students (
  id text primary key,
  name text not null,
  roll_no text not null unique,
  sem text not null,
  year text not null,
  branch text not null,
  section text,
  email text not null unique,
  password text not null,
  is_first_login boolean default true,
  profile_picture text
);

-- 3. Classes Table
create table if not exists public.classes (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  subject text not null,
  teacher_id text references public.teachers(id),
  student_ids text[] default '{}'::text[]
);

-- 4. Attendance Table
create table if not exists public.attendance (
  id uuid default uuid_generate_v4() primary key,
  class_id uuid references public.classes(id) on delete cascade,
  date text not null,
  present_student_ids text[] default '{}'::text[]
);

-- 5. Assignments Table
create table if not exists public.assignments (
  id uuid default uuid_generate_v4() primary key,
  class_id uuid references public.classes(id) on delete cascade,
  title text not null,
  description text,
  due_date text,
  attachment jsonb,
  created_at timestamp with time zone default now()
);

-- 6. Notifications Table
create table if not exists public.notifications (
  id uuid default uuid_generate_v4() primary key,
  user_id text not null,
  message text not null,
  type text not null,
  related_id text,
  is_read boolean default false,
  created_at timestamp with time zone default now()
);

-- 7. Exams Table
create table if not exists public.exams (
  id uuid default uuid_generate_v4() primary key,
  class_id uuid references public.classes(id) on delete cascade,
  title text not null,
  duration_minutes integer not null,
  questions jsonb not null,
  is_active boolean default true,
  created_at timestamp with time zone default now()
);

-- 8. Exam Schedules Table
create table if not exists public.exam_schedules (
  id uuid default uuid_generate_v4() primary key,
  teacher_id text references public.teachers(id),
  class_id uuid references public.classes(id) on delete cascade,
  exam_date text not null,
  subject text not null,
  syllabus_explanation text not null,
  exam_id uuid references public.exams(id),
  created_at timestamp with time zone default now()
);

-- 9. Prep Materials Table
create table if not exists public.prep_materials (
  id uuid default uuid_generate_v4() primary key,
  teacher_id text references public.teachers(id),
  class_id uuid references public.classes(id) on delete cascade,
  title text not null,
  type text not null, -- 'QUIZ' | 'FLASHCARDS'
  content jsonb not null,
  created_at timestamp with time zone default now()
);

-- 10. Submissions Table
create table if not exists public.submissions (
  id uuid default uuid_generate_v4() primary key,
  exam_id uuid references public.exams(id) on delete cascade,
  student_id text references public.students(id),
  answers jsonb not null,
  score integer not null,
  total_questions integer not null,
  submitted_at timestamp with time zone default now()
);

-- 11. Semester Results Table
create table if not exists public.semester_results (
  id uuid default uuid_generate_v4() primary key,
  student_id text references public.students(id),
  semester text not null,
  subjects jsonb not null,
  sgpa numeric not null,
  cgpa numeric not null,
  attachment jsonb,
  published_at timestamp with time zone default now()
);

-- 12. Job Applications Table
create table if not exists public.job_applications (
  id uuid default uuid_generate_v4() primary key,
  student_id text references public.students(id),
  teacher_id text references public.teachers(id),
  resume_file jsonb not null,
  status text not null,
  ai_analysis text,
  exam_id uuid references public.exams(id),
  created_at timestamp with time zone default now()
);

-- 13. Student Certificates Table
create table if not exists public.student_certificates (
  id uuid default uuid_generate_v4() primary key,
  student_id text references public.students(id),
  title text not null,
  issuer text not null,
  issue_date text not null,
  file_data jsonb not null,
  created_at timestamp with time zone default now()
);

-- Enable RLS
alter table public.teachers enable row level security;
alter table public.students enable row level security;
alter table public.classes enable row level security;
alter table public.attendance enable row level security;
alter table public.assignments enable row level security;
alter table public.notifications enable row level security;
alter table public.exams enable row level security;
alter table public.exam_schedules enable row level security;
alter table public.prep_materials enable row level security;
alter table public.submissions enable row level security;
alter table public.semester_results enable row level security;
alter table public.job_applications enable row level security;
alter table public.student_certificates enable row level security;

create policy "Public access teachers" on public.teachers for all using (true) with check (true);
create policy "Public access students" on public.students for all using (true) with check (true);
create policy "Public access classes" on public.classes for all using (true) with check (true);
create policy "Public access attendance" on public.attendance for all using (true) with check (true);
create policy "Public access assignments" on public.assignments for all using (true) with check (true);
create policy "Public access notifications" on public.notifications for all using (true) with check (true);
create policy "Public access exams" on public.exams for all using (true) with check (true);
create policy "Public access exam_schedules" on public.exam_schedules for all using (true) with check (true);
create policy "Public access prep_materials" on public.prep_materials for all using (true) with check (true);
create policy "Public access submissions" on public.submissions for all using (true) with check (true);
create policy "Public access semester_results" on public.semester_results for all using (true) with check (true);
create policy "Public access job_applications" on public.job_applications for all using (true) with check (true);
create policy "Public access student_certificates" on public.student_certificates for all using (true) with check (true);
`;
