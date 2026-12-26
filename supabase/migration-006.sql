-- Migration 006 (applied 24 Nov 2026): "For Employers" (recruiter side) — organizations, members, job roles,
-- CV screens, candidate invites, quota RPC.
-- Run once in Supabase: Dashboard → SQL Editor → New query → paste → Run. Safe to re-run.
--
-- Access model (same as the rest of the app):
--   * Members READ their own organization's rows through RLS (the paywall lives in the database).
--   * ALL writes happen on the server with the service key — there are deliberately no
--     insert/update/delete policies, so a logged-in browser can never change a row,
--     a plan, or a quota counter.
--   * Organizations are created by an admin only (approval gate). No public/anon policies exist;
--     the public /invite/[token] page reads through the server.

-- ---------------------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------------------

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  status text not null default 'pending' check (status in ('pending','active','suspended')),
  plan text not null default 'trial' check (plan in ('trial','starter','growth','enterprise','payg','founding')),
  included_interviews int not null default 10 check (included_interviews >= 0),
  included_screens int not null default 100 check (included_screens >= 0),
  used_interviews int not null default 0 check (used_interviews >= 0),
  used_screens int not null default 0 check (used_screens >= 0),
  period_start timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.org_members (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'recruiter' check (role in ('owner','recruiter')),
  created_at timestamptz not null default now(),
  unique (org_id, user_id)
);
create index if not exists org_members_user_idx on public.org_members(user_id);

-- A job opening. questions is locked (questions_locked) before any invite is sent, so
-- every candidate gets the same questions.
create table if not exists public.org_roles (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  title text not null,
  jd_text text,
  questions jsonb not null default '[]'::jsonb,
  questions_locked boolean not null default false,
  threshold int not null default 70 check (threshold between 0 and 100),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists org_roles_org_idx on public.org_roles(org_id, created_at desc);

-- Candidate CV screened against a role. There is NO rejected status: the score assists, it
-- never decides. Below-threshold candidates stay in the table and are only hidden by a filter.
create table if not exists public.cv_screens (
  id uuid primary key default gen_random_uuid(),
  org_role_id uuid not null references public.org_roles(id) on delete cascade,
  candidate_name text,
  candidate_email text,
  storage_path text,                 -- path in the private "org-cvs" bucket: <org_id>/<role_id>/<file>
  match_pct int check (match_pct between 0 and 100),
  summary text,
  missing_must_haves jsonb not null default '[]'::jsonb,
  status text not null default 'screened' check (status in ('screened','invited','started','completed')),
  created_at timestamptz not null default now()
);
create index if not exists cv_screens_role_idx on public.cv_screens(org_role_id, match_pct desc);

-- One invite per shortlisted candidate. token is the secret in the public invite link.
create table if not exists public.candidate_invites (
  id uuid primary key default gen_random_uuid(),
  -- 64 hex chars (two random UUIDs, dashes stripped); built-in, no pgcrypto dependency.
  token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  cv_screen_id uuid not null references public.cv_screens(id) on delete cascade,
  org_role_id uuid not null references public.org_roles(id) on delete cascade,
  interview_id uuid references public.interviews(id) on delete set null,
  consent_at timestamptz,            -- candidate accepted the AI-review notice (DPDP consent record)
  expires_at timestamptz not null default (now() + interval '14 days'),
  created_at timestamptz not null default now()
);
create index if not exists candidate_invites_screen_idx on public.candidate_invites(cv_screen_id);
create index if not exists candidate_invites_role_idx on public.candidate_invites(org_role_id);

-- ---------------------------------------------------------------------------------
-- 2. Helpers used by the policies (security definer so the policies can't recurse into
--    org_members' own RLS). Callable by logged-in users only.
-- ---------------------------------------------------------------------------------

create or replace function public.is_org_member(p_org uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.org_members m
    where m.org_id = p_org and m.user_id = auth.uid()
  );
$$;
revoke all on function public.is_org_member(uuid) from public, anon;
grant execute on function public.is_org_member(uuid) to authenticated;

-- Same check, starting from a role id (cv_screens and candidate_invites hang off a role).
create or replace function public.is_org_role_member(p_role uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.org_roles r
    join public.org_members m on m.org_id = r.org_id
    where r.id = p_role and m.user_id = auth.uid()
  );
$$;
revoke all on function public.is_org_role_member(uuid) from public, anon;
grant execute on function public.is_org_role_member(uuid) to authenticated;

-- ---------------------------------------------------------------------------------
-- 3. Row Level Security: a member sees only rows of organizations they belong to.
--    Read-only for browsers; the server (service key) does every write.
-- ---------------------------------------------------------------------------------

alter table public.organizations enable row level security;
alter table public.org_members enable row level security;
alter table public.org_roles enable row level security;
alter table public.cv_screens enable row level security;
alter table public.candidate_invites enable row level security;

drop policy if exists "members read org" on public.organizations;
create policy "members read org" on public.organizations for select using (public.is_org_member(id));

drop policy if exists "members read members" on public.org_members;
create policy "members read members" on public.org_members for select using (public.is_org_member(org_id));

drop policy if exists "members read roles" on public.org_roles;
create policy "members read roles" on public.org_roles for select using (public.is_org_member(org_id));

drop policy if exists "members read screens" on public.cv_screens;
create policy "members read screens" on public.cv_screens for select using (public.is_org_role_member(org_role_id));

drop policy if exists "members read invites" on public.candidate_invites;
create policy "members read invites" on public.candidate_invites for select using (public.is_org_role_member(org_role_id));

-- ---------------------------------------------------------------------------------
-- 4. Private storage bucket for recruiter-uploaded CVs. Path: <org_id>/<role_id>/<file>.
--    Members can read their own org's folder; uploads are done by the server.
-- ---------------------------------------------------------------------------------

insert into storage.buckets (id, name, public) values ('org-cvs', 'org-cvs', false)
  on conflict (id) do nothing;

drop policy if exists "org members read cvs" on storage.objects;
create policy "org members read cvs" on storage.objects for select using (
  bucket_id = 'org-cvs'
  and (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
  and public.is_org_member(((storage.foldername(name))[1])::uuid)
);

-- ---------------------------------------------------------------------------------
-- 5. Quota. Server-only RPC (service key): cannot be called from the browser.
--    p_kind: 'interview' | 'screen'. Atomic, so two parallel requests can't both pass.
--    Returns true if the unit was charged, false if it must be refused:
--      * organization is not active (pending / suspended), or
--      * trial plan: past its 30 days, or already at its included amount.
--    Paid plans keep counting past the included amount — that is billable overage
--    (used_* minus included_*), not a block.
-- ---------------------------------------------------------------------------------

create or replace function public.consume_org_quota(p_org uuid, p_kind text)
returns boolean language plpgsql security definer set search_path = public as $$
declare ok boolean := false;
begin
  if p_kind = 'interview' then
    update public.organizations o
       set used_interviews = o.used_interviews + 1
     where o.id = p_org
       and o.status = 'active'
       and (o.plan <> 'trial'
            or (o.used_interviews < o.included_interviews and now() <= o.period_start + interval '30 days'))
    returning true into ok;
  elsif p_kind = 'screen' then
    update public.organizations o
       set used_screens = o.used_screens + 1
     where o.id = p_org
       and o.status = 'active'
       and (o.plan <> 'trial'
            or (o.used_screens < o.included_screens and now() <= o.period_start + interval '30 days'))
    returning true into ok;
  end if;
  return coalesce(ok, false);
end; $$;
revoke all on function public.consume_org_quota(uuid, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------------
-- TEST (run after the migration, in the SQL editor — each block is independent)
--
-- a) RLS: pretend to be a user who belongs to no organization → must return 0 rows.
--      begin;
--      set local role authenticated;
--      select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000000"}', true);
--      select count(*) from public.organizations;        -- 0
--      select count(*) from public.org_roles;            -- 0
--      select count(*) from public.cv_screens;           -- 0
--      select count(*) from public.candidate_invites;    -- 0
--      rollback;
--
-- b) Quota: an active trial org stops at its included amount.
--      insert into public.organizations (name, slug, status, included_screens)
--        values ('Test Org', 'test-org-006', 'active', 2) returning id;   -- copy the id
--      select public.consume_org_quota('<id>', 'screen');   -- true
--      select public.consume_org_quota('<id>', 'screen');   -- true
--      select public.consume_org_quota('<id>', 'screen');   -- false (trial cap)
--      delete from public.organizations where slug = 'test-org-006';
--
-- c) Browsers can't call the quota RPC (run as authenticated → "permission denied").
--      begin; set local role authenticated;
--      select public.consume_org_quota('00000000-0000-0000-0000-000000000000', 'screen');
--      rollback;
-- ---------------------------------------------------------------------------------
