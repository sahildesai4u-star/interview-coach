-- Migration 027 (prepared 26 Dec 2026, NOT applied yet): what the shared admin panel keeps.
-- Server only: row security is on with no policies, and the browser-side roles get nothing.

-- 1. Each admin's authenticator (locked), paper-code fingerprints, and which alerts were seen.
create table if not exists public.admin_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  second jsonb,
  v int not null default 0,
  alerts_seen_at timestamptz,
  alerts_done jsonb not null default '[]'::jsonb,
  last_in_at timestamptz,
  created_at timestamptz not null default now()
);

-- 2. Notes the team keeps about a person, employer, ticket or website. Never shown to them.
create table if not exists public.admin_notes (
  id uuid primary key default gen_random_uuid(),
  about text not null,
  body text not null,
  by_email text,
  created_at timestamptz not null default now()
);
create index if not exists admin_notes_about_idx on public.admin_notes (about, created_at desc);

-- 3. Problems, one row each with a count. The same problem opens again if it comes back.
create table if not exists public.app_errors (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  side text not null default 'interviews',
  title text not null,
  detail text,
  count int not null default 1,
  status text not null default 'open' check (status in ('open','fixed')),
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  fixed_at timestamptz,
  fixed_by text
);
create index if not exists app_errors_last_idx on public.app_errors (status, last_at desc);
create or replace function public.note_error(p_key text, p_side text, p_title text, p_detail text)
returns void language sql security definer set search_path = public as $$
  insert into public.app_errors as e (key, side, title, detail) values (p_key, p_side, p_title, p_detail)
  on conflict (key) do update set count = e.count + 1, last_at = now(), title = excluded.title, detail = excluded.detail, status = 'open', fixed_at = null, fixed_by = null;
$$;
revoke all on function public.note_error(text, text, text, text) from public, anon, authenticated;
grant execute on function public.note_error(text, text, text, text) to service_role;

-- 4. Runs of the daily jobs.
create table if not exists public.job_runs (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  side text not null default 'interviews',
  job text not null,
  ms int not null default 0,
  ok boolean not null,
  note text,
  by_email text
);
create index if not exists job_runs_job_idx on public.job_runs (job, created_at desc);

-- 5. What each AI step used. No words from anyone's CV or answers, only sizes and cost (millionths of a dollar).
create table if not exists public.ai_usage (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  side text not null default 'interviews',
  feature text not null,
  model text not null,
  input int not null default 0,
  output int not null default 0,
  micro bigint not null default 0,
  ms int not null default 0,
  ok boolean not null default true
);
create index if not exists ai_usage_created_idx on public.ai_usage (created_at desc);

-- 6. Which emails went out (never what they said).
create table if not exists public.email_log (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  side text not null default 'interviews',
  kind text not null,
  to_email text not null,
  subject text not null,
  status text not null,
  ref text
);
create index if not exists email_log_created_idx on public.email_log (created_at desc);
create index if not exists email_log_to_idx on public.email_log (to_email, created_at desc);

-- 7. Refunds. A refunded payment gets its own status, so it no longer counts as income or as a right to download.
alter table public.payments drop constraint if exists payments_status_check;
alter table public.payments add constraint payments_status_check check (status in ('created','paid','failed','refunded'));
create table if not exists public.refunds (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  amount_inr int not null check (amount_inr > 0),
  reason text not null,
  status text not null check (status in ('sending','sent','failed')),
  provider_refund_id text,
  by_email text,
  created_at timestamptz not null default now()
);
-- Two presses, or two admins, can never refund the same payment twice.
create unique index if not exists refunds_one_per_payment on public.refunds (payment_id) where status in ('sending','sent');

-- 8. People asking for a copy, a correction or a deletion of their data.
create table if not exists public.privacy_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  email text not null,
  user_id uuid references auth.users(id) on delete set null,
  kind text not null check (kind in ('copy','delete','correct','other')),
  status text not null default 'open' check (status in ('open','done')),
  due_at timestamptz not null default now() + interval '7 days',
  note text,
  closed_at timestamptz,
  by_email text,
  source text
);
create index if not exists privacy_requests_status_idx on public.privacy_requests (status, due_at);

-- 9. Where a website enquiry stands.
alter table public.studio_enquiries add column if not exists status text not null default 'new';

do $$
declare t text;
begin
  foreach t in array array['admin_state','admin_notes','app_errors','job_runs','ai_usage','email_log','refunds','privacy_requests'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

-- 10. Old records don't pile up: called once a day by the billing job.
create or replace function public.tidy_admin_records()
returns void language sql security definer set search_path = public as $$
  delete from public.email_log where created_at < now() - interval '90 days';
  delete from public.job_runs where created_at < now() - interval '90 days';
  delete from public.ai_usage where created_at < now() - interval '400 days';
  delete from public.app_errors where status = 'fixed' and last_at < now() - interval '90 days';
$$;
revoke all on function public.tidy_admin_records() from public, anon, authenticated;
grant execute on function public.tidy_admin_records() to service_role;
