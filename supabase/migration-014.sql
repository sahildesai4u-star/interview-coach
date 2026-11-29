-- Migration 014 (29 Nov 2026): reminder emails to candidates who finished an interview but haven't unlocked the report.
alter table public.interviews add column if not exists nudge1_at timestamptz;
alter table public.interviews add column if not exists nudge2_at timestamptz;
alter table public.profiles add column if not exists email_optout boolean not null default false;
