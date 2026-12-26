-- 020: job posting end dates and CV retention (3 Dec 2026)
-- Each job posting runs for at most 45 days (default 30). When it ends, the posting closes and the candidates'
-- CV files and CV text are deleted. Scores, summaries and interview reports stay for the employer's records.
alter table public.org_roles add column if not exists ends_at timestamptz;
alter table public.org_roles add column if not exists closed_at timestamptz;
alter table public.org_roles add column if not exists cvs_deleted_at timestamptz;

-- Existing postings: 45 days from creation, but never less than 7 days from today (nobody loses CVs overnight).
update public.org_roles
   set ends_at = greatest(created_at + interval '45 days', now() + interval '7 days')
 where ends_at is null;

alter table public.org_roles alter column ends_at set default (now() + interval '30 days');
alter table public.org_roles alter column ends_at set not null;
create index if not exists org_roles_ends_idx on public.org_roles(ends_at) where cvs_deleted_at is null;
