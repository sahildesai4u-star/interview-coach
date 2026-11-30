-- Migration 015 (30 Nov 2026): new pricing. Interview Week Pass, CV rewrite credits, interview date,
-- Proveo Verified certificates, a "Tests only" employer plan with a test allowance, self-serve trials.
-- Safe to run more than once.

-- ---------- Candidates
alter table public.profiles
  add column if not exists pass_until timestamptz,                  -- Interview Week Pass active until
  add column if not exists pass_reports int not null default 0,     -- reports left on the pass
  add column if not exists cv_credits int not null default 0,       -- prepaid CV rewrites
  add column if not exists interview_date date;                     -- the real interview the candidate is preparing for

-- Pack credits first, then an active pass.
create or replace function public.use_credit(p_user uuid, p_mode text)
returns boolean language plpgsql security definer set search_path = public as $$
declare ok boolean := false;
begin
  if p_mode = 'audio' then
    update profiles set credits_audio = credits_audio - 1 where id = p_user and credits_audio > 0 returning true into ok;
  elsif p_mode = 'video' then
    update profiles set credits_video = credits_video - 1 where id = p_user and credits_video > 0 returning true into ok;
  end if;
  if not coalesce(ok, false) and p_mode in ('audio','video') then
    update profiles set pass_reports = pass_reports - 1
     where id = p_user and pass_reports > 0 and pass_until > now()
    returning true into ok;
  end if;
  return coalesce(ok, false);
end; $$;
revoke all on function public.use_credit(uuid, text) from public, anon, authenticated;

-- Give back a credit that was taken for an interview that failed to start. Prefers the pass when one is active.
create or replace function public.refund_credit(p_user uuid, p_mode text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update profiles set pass_reports = pass_reports + 1 where id = p_user and pass_until > now();
  if not found then
    if p_mode = 'audio' then update profiles set credits_audio = credits_audio + 1 where id = p_user;
    elsif p_mode = 'video' then update profiles set credits_video = credits_video + 1 where id = p_user; end if;
  end if;
end; $$;
revoke all on function public.refund_credit(uuid, text) from public, anon, authenticated;

create or replace function public.add_pass(p_user uuid, p_days int, p_reports int)
returns void language plpgsql security definer set search_path = public as $$
begin
  update profiles
     set pass_until = greatest(coalesce(pass_until, now()), now()) + make_interval(days => p_days),
         pass_reports = case when pass_until > now() then pass_reports else 0 end + p_reports
   where id = p_user;
end; $$;
revoke all on function public.add_pass(uuid, int, int) from public, anon, authenticated;

create or replace function public.add_cv_credit(p_user uuid, p_n int)
returns void language sql security definer set search_path = public as $$
  update profiles set cv_credits = cv_credits + greatest(p_n, 0) where id = p_user;
$$;
revoke all on function public.add_cv_credit(uuid, int) from public, anon, authenticated;

create or replace function public.use_cv_credit(p_user uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare ok boolean := false;
begin
  update profiles set cv_credits = cv_credits - 1 where id = p_user and cv_credits > 0 returning true into ok;
  return coalesce(ok, false);
end; $$;
revoke all on function public.use_cv_credit(uuid) from public, anon, authenticated;

-- Proveo Verified: a frozen, shareable snapshot of a candidate's results. Server-only (no policies).
create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  user_id uuid not null references auth.users(id) on delete cascade,
  paid boolean not null default false,
  snapshot jsonb not null default '{}'::jsonb,
  revoked boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists certificates_user_idx on public.certificates(user_id);
alter table public.certificates enable row level security;
alter table public.payments add column if not exists certificate_id uuid references public.certificates(id) on delete set null;

-- ---------- Employers
alter table public.organizations
  add column if not exists included_tests int not null default 0 check (included_tests >= 0),
  add column if not exists used_tests int not null default 0 check (used_tests >= 0),
  add column if not exists billing_cycle text not null default 'monthly',
  add column if not exists self_serve boolean not null default false;   -- created by the instant trial sign-up

alter table public.organizations drop constraint if exists organizations_plan_check;
alter table public.organizations add constraint organizations_plan_check
  check (plan in ('trial','starter','growth','enterprise','payg','founding','tests'));
alter table public.organizations drop constraint if exists organizations_pending_plan_check;
alter table public.organizations add constraint organizations_pending_plan_check
  check (pending_plan is null or pending_plan in ('trial','starter','growth','enterprise','payg','founding','tests'));
alter table public.organizations drop constraint if exists organizations_billing_cycle_check;
alter table public.organizations add constraint organizations_billing_cycle_check check (billing_cycle in ('monthly','annual'));

-- Trials end on period_end when it is set (14-day self-serve trials), otherwise 30 days after the start.
-- "Tests only" workspaces get no screens or interviews. Tests count on the trial and the Tests plan only.
create or replace function public.consume_org_quota(p_org uuid, p_kind text)
returns boolean language plpgsql security definer set search_path = public as $$
declare ok boolean := false;
begin
  if p_kind = 'interview' then
    update public.organizations o set used_interviews = o.used_interviews + 1
     where o.id = p_org and o.status = 'active' and o.plan <> 'tests'
       and (o.plan <> 'trial' or (o.used_interviews < o.included_interviews and now() <= coalesce(o.period_end, o.period_start + interval '30 days')))
    returning true into ok;
  elsif p_kind = 'screen' then
    update public.organizations o set used_screens = o.used_screens + 1
     where o.id = p_org and o.status = 'active' and o.plan <> 'tests'
       and (o.plan <> 'trial' or (o.used_screens < o.included_screens and now() <= coalesce(o.period_end, o.period_start + interval '30 days')))
    returning true into ok;
  elsif p_kind = 'test' then
    update public.organizations o set used_tests = o.used_tests + case when o.plan in ('trial','tests') then 1 else 0 end
     where o.id = p_org and o.status = 'active'
       and (o.plan not in ('trial','tests') or o.used_tests < o.included_tests)
       and (o.plan <> 'trial' or now() <= coalesce(o.period_end, o.period_start + interval '30 days'))
    returning true into ok;
  end if;
  return coalesce(ok, false);
end; $$;
revoke all on function public.consume_org_quota(uuid, text) from public, anon, authenticated;

-- Give a test back if sending it failed.
create or replace function public.release_org_test(p_org uuid)
returns void language sql security definer set search_path = public as $$
  update public.organizations set used_tests = greatest(used_tests - 1, 0) where id = p_org and plan in ('trial','tests');
$$;
revoke all on function public.release_org_test(uuid) from public, anon, authenticated;

-- Existing trial workspaces keep their 30 days, and get 10 tests.
update public.organizations set included_tests = greatest(included_tests, 10) where plan = 'trial';

-- Retire the blanket 50% launch offer (the ₹19 first report replaces it).
update public.app_settings set value = '{"pct": 0, "ends_at": null}', updated_at = now() where key = 'launch_offer';
