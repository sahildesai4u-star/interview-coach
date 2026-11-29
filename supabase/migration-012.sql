-- Migration 012 (29 Nov 2026): direct invites (employer invites anyone by email with an uploaded CV; no CV screen charge).
alter table public.candidate_invites add column if not exists mode text check (mode in ('audio','video'));  -- employer's choice for this invite; null = role default
alter table public.candidate_invites add column if not exists direct boolean not null default false;      -- true = invited directly, never shown on the candidate side
