-- Migration 024 (23 Dec 2026): remembers which sign-ups and unfinished interviews the team has been emailed about,
-- so each one is reported once. Written only by the server (there is no update policy on either table).
alter table public.profiles add column if not exists team_notified_at timestamptz;
alter table public.interviews add column if not exists team_notified_at timestamptz;

-- Accounts that existed before this went live are not news.
update public.profiles set team_notified_at = now() where team_notified_at is null;
