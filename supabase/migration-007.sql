-- Migration 007: question banks, sponsored interviews, recruiter reports, hiring board, share links,
-- employer access requests, pending members, admin levels.
-- Safe to re-run. Same access model as 006: browsers READ through RLS; every write goes through the server.

-- 1. Roles: question bank settings ------------------------------------------------------------
alter table public.org_roles add column if not exists question_mode text not null default 'random';
alter table public.org_roles add column if not exists interview_mode text not null default 'video';
alter table public.org_roles add column if not exists areas jsonb not null default '[]'::jsonb;
do $$ begin
  alter table public.org_roles add constraint org_roles_question_mode_chk check (question_mode in ('random','fixed'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.org_roles add constraint org_roles_interview_mode_chk check (interview_mode in ('video','audio'));
exception when duplicate_object then null; end $$;

-- 2. CV screens: text for CV follow-ups, and the recruiter's own decisions ----------------------
alter table public.cv_screens add column if not exists cv_text text;
alter table public.cv_screens add column if not exists decision text;      -- set ONLY by a recruiter
alter table public.cv_screens add column if not exists rating int;
alter table public.cv_screens add column if not exists notes text;
alter table public.cv_screens add column if not exists decided_at timestamptz;
do $$ begin
  alter table public.cv_screens add constraint cv_screens_decision_chk check (decision in ('shortlisted','hired','not_progressing'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.cv_screens add constraint cv_screens_rating_chk check (rating between 1 and 5);
exception when duplicate_object then null; end $$;

-- 3. Invites: who it was sent to and when ----------------------------------------------------------
alter table public.candidate_invites add column if not exists email text;
alter table public.candidate_invites add column if not exists email_status text not null default 'pending';  -- pending | sent | link_only | failed
alter table public.candidate_invites add column if not exists sent_at timestamptz;
alter table public.candidate_invites add column if not exists reminded_at timestamptz;
alter table public.candidate_invites add column if not exists created_by uuid references auth.users(id) on delete set null;
create index if not exists candidate_invites_email_idx on public.candidate_invites(lower(email));

-- 4. Interviews: sponsored by an organization -----------------------------------------------------
alter table public.interviews add column if not exists org_id uuid references public.organizations(id) on delete set null;
alter table public.interviews add column if not exists invite_id uuid references public.candidate_invites(id) on delete set null;
alter table public.interviews add column if not exists integrity jsonb not null default '{}'::jsonb;
create index if not exists interviews_org_idx on public.interviews(org_id) where org_id is not null;

-- Candidates do not see sponsored interviews or their scores through the browser client: the result
-- goes to the employer. The candidate's own pages read sponsored interviews on the server only.
drop policy if exists "own interviews read" on public.interviews;
create policy "own interviews read" on public.interviews for select using (auth.uid() = user_id and org_id is null);

drop policy if exists "own paid feedback read" on public.interview_feedback;
create policy "own paid feedback read" on public.interview_feedback for select using (
  auth.uid() = user_id and exists (
    select 1 from public.interviews i
    where i.id = interview_id and i.org_id is null and (i.paid or i.price_inr = 0)
  )
);

-- 5. Recruiter-facing interview reports (never contains body-language data) ----------------------
create table if not exists public.org_interview_reports (
  interview_id uuid primary key references public.interviews(id) on delete cascade,
  cv_screen_id uuid not null references public.cv_screens(id) on delete cascade,
  org_role_id uuid not null references public.org_roles(id) on delete cascade,
  overall_score int check (overall_score between 0 and 100),
  report jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists org_reports_role_idx on public.org_interview_reports(org_role_id);
alter table public.org_interview_reports enable row level security;
drop policy if exists "members read reports" on public.org_interview_reports;
create policy "members read reports" on public.org_interview_reports for select using (public.is_org_role_member(org_role_id));

-- 6. Read-only share links for hiring managers (opened through the server by token) -------------
create table if not exists public.org_share_links (
  id uuid primary key default gen_random_uuid(),
  token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  org_role_id uuid not null references public.org_roles(id) on delete cascade,
  cv_screen_ids uuid[] not null,
  created_by uuid references auth.users(id) on delete set null,
  expires_at timestamptz not null default (now() + interval '7 days'),
  revoked boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.org_share_links enable row level security;
drop policy if exists "members read share links" on public.org_share_links;
create policy "members read share links" on public.org_share_links for select using (public.is_org_role_member(org_role_id));

-- 7. Employer access requests (public form → admin inbox) ----------------------------------------
create table if not exists public.employer_requests (
  id uuid primary key default gen_random_uuid(),
  company text not null,
  contact_name text not null,
  email text not null,
  phone text,
  team_size text,
  hiring_volume text,
  message text,
  status text not null default 'new' check (status in ('new','contacted','in_discussion','approved','not_going_ahead')),
  admin_notes text,
  org_id uuid references public.organizations(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists employer_requests_status_idx on public.employer_requests(status, created_at desc);
alter table public.employer_requests enable row level security;   -- no policies: server only

-- 8. Members invited by email before they have an account -----------------------------------------
create table if not exists public.org_pending_members (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  email text not null,
  role text not null default 'recruiter' check (role in ('owner','recruiter')),
  created_at timestamptz not null default now(),
  unique (org_id, email)
);
alter table public.org_pending_members enable row level security; -- no policies: server only

-- 9. Admin levels: super admins manage team, plans and switches; support admins handle the rest --
alter table public.profiles add column if not exists admin_level text;
do $$ begin
  alter table public.profiles add constraint profiles_admin_level_chk check (admin_level in ('super','support'));
exception when duplicate_object then null; end $$;
update public.profiles set admin_level = 'super' where is_admin and admin_level is null and lower(email) = 'sahildesai4u@gmail.com';
update public.profiles set admin_level = 'support' where is_admin and admin_level is null;
