-- Migration 013 (29 Nov 2026): spoken English test (candidates and employers) and aptitude test (employers).
create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  kind text not null check (kind in ('english','aptitude')),
  source text not null check (source in ('self','employer')),
  user_id uuid references auth.users(id) on delete set null,   -- the person taking it (set when they start an employer test)
  email text,
  candidate_name text,
  org_id uuid references public.organizations(id) on delete cascade,
  org_role_id uuid references public.org_roles(id) on delete set null,
  cv_screen_id uuid references public.cv_screens(id) on delete set null,
  via_credit boolean not null default false,                  -- self English test: paid for with a credit (not the free one)
  status text not null default 'invited' check (status in ('invited','in_progress','completed')),
  items jsonb not null default '[]'::jsonb,
  answers jsonb,
  result jsonb,
  score int check (score between 0 and 100),
  consent_at timestamptz,
  email_status text not null default 'pending',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  completed_at timestamptz,
  expires_at timestamptz not null default (now() + interval '14 days')
);
create index if not exists assessments_user_idx on public.assessments(user_id, kind);
create index if not exists assessments_org_idx on public.assessments(org_id, created_at desc);
create index if not exists assessments_role_idx on public.assessments(org_role_id);
create index if not exists assessments_email_idx on public.assessments(email);
alter table public.assessments enable row level security;   -- no policies: server only (service key)

alter table public.profiles add column if not exists english_credits int not null default 0 check (english_credits >= 0);

create or replace function public.add_english_credit(p_user uuid, p_n int default 1) returns void
language sql security definer set search_path = public as $$
  update public.profiles set english_credits = english_credits + greatest(p_n, 0) where id = p_user;
$$;
create or replace function public.consume_english_credit(p_user uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare ok boolean;
begin
  update public.profiles set english_credits = english_credits - 1 where id = p_user and english_credits > 0 returning true into ok;
  return coalesce(ok, false);
end $$;
revoke all on function public.add_english_credit(uuid, int) from public, anon, authenticated;
revoke all on function public.consume_english_credit(uuid) from public, anon, authenticated;
grant execute on function public.add_english_credit(uuid, int) to service_role;
grant execute on function public.consume_english_credit(uuid) to service_role;
