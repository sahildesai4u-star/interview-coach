-- Migration 023 (22 Dec 2026): enquiries from the Proveo Studio site (studio.proveo.in/enquire).
-- Written only by /api/studio-enquiry with the service key; each one is also emailed to the support inbox.
create table if not exists public.studio_enquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  business text,
  email text not null,
  phone text,
  needs text[] not null default '{}',
  message text not null,
  page text,
  emailed boolean not null default false
);
create index if not exists studio_enquiries_created_idx on public.studio_enquiries(created_at desc);
create index if not exists studio_enquiries_email_idx on public.studio_enquiries(email, created_at desc);
alter table public.studio_enquiries enable row level security;   -- no policies: server only
revoke all on public.studio_enquiries from anon, authenticated;
