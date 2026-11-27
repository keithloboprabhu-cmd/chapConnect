-- Chap Connect — alumni platform: rich profiles, affinity groups, Ask a Chap
-- Run once in the Supabase SQL editor. Safe to re-run.
--
-- The app works BEFORE this runs: new profile details (jobs, minor, identity,
-- LinkedIn, groups, mailing address) are saved inside user_profiles.post_grad_program
-- as JSON, the way alumni details already are, and Ask a Chap falls back to
-- localStorage. Running this adds real columns and tables so the data can be
-- queried and protected properly.

-- 1. Profile columns -------------------------------------------------------
alter table public.user_profiles
  add column if not exists minor text,
  add column if not exists college_grad_year int,
  add column if not exists grad_school text,
  add column if not exists gender text,                 -- opt-in
  add column if not exists background text,             -- opt-in
  add column if not exists share_identity boolean not null default false,
  add column if not exists metro_area text,
  add column if not exists linkedin_url text,
  add column if not exists mailing_address text,        -- staff only, never shown to alumni
  add column if not exists is_prominent_connector boolean not null default false;

-- 2. Work history (one profile, many jobs) ---------------------------------
create table if not exists public.work_experiences (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  company text,
  role text,
  industry text,
  location text,
  start_date date,
  end_date date,
  is_current boolean not null default false,
  created_at timestamptz default now()
);
create index if not exists work_experiences_user_idx on public.work_experiences (user_id);
create index if not exists work_experiences_company_idx on public.work_experiences (lower(company));

-- 3. Affinity group membership ---------------------------------------------
create table if not exists public.group_memberships (
  user_id text not null,
  group_id text not null,
  joined_at timestamptz default now(),
  primary key (user_id, group_id)
);

-- 4. Ask a Chap -------------------------------------------------------------
create table if not exists public.chap_questions (
  id text primary key,
  asker_id text not null,
  asker_label text not null,          -- what alumni see, e.g. "Class of 2027 student"
  asker_email text,                   -- see the note below
  question text not null,
  tags jsonb not null default '{}',
  routed_to text[] not null default '{}',
  answers jsonb not null default '[]',
  connect_with text[] not null default '{}',
  created_at timestamptz default now()
);
create index if not exists chap_questions_asker_idx on public.chap_questions (asker_id);
create index if not exists chap_questions_routed_idx on public.chap_questions using gin (routed_to);

-- PRIVACY NOTE: the app hides asker_email and alum contact details in the UI
-- until both sides agree to connect, but anything the anon key can select is
-- readable by a determined user. Before real students use this, move
-- asker_email and mailing_address behind row-level security tied to
-- auth.uid() (guest sessions have no auth.uid()), or behind a server function.
