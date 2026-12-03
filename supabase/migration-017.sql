-- Migration 017 (3 Dec 2026): privacy-friendly visitor tracking. No cookies, no IP addresses, no user IDs on page views.
-- Safe to run more than once.
create table if not exists public.page_views (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  path text not null,
  landing boolean not null default false,      -- first page of a visit (one browser tab session)
  source text not null default 'direct',       -- google, meta, linkedin, whatsapp, share, other site host, direct
  medium text,
  campaign text,
  ref_host text,
  device text,                                  -- mobile | desktop
  country text
);
create index if not exists page_views_created_idx on public.page_views(created_at desc);
create index if not exists page_views_source_idx on public.page_views(source, created_at desc);
alter table public.page_views enable row level security;   -- server only (no policies)

alter table public.profiles
  add column if not exists signup_source text,
  add column if not exists signup_medium text,
  add column if not exists signup_campaign text,
  add column if not exists signup_landing text;
create index if not exists profiles_signup_source_idx on public.profiles(signup_source);
