-- 021: autopay monthly bills with extra usage, and the typing test (3 Dec 2026)

-- Autopay: 10 days before each renewal we issue a bill (plan + extra usage so far). Extra usage is added to the
-- Razorpay subscription as an add-on, so the renewal charge collects it. overage_billed_inr is the extra usage
-- already billed for the current period (subtracted when the period is settled, so nothing is charged twice).
alter table public.organizations add column if not exists overage_billed_inr int not null default 0;

create table if not exists public.org_bills (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  period_end timestamptz not null,           -- the renewal (charge) date this bill is for
  plan text not null,
  plan_inr int not null,
  plan_gst_inr int not null default 0,
  extra_inr int not null default 0,          -- extra usage up to the bill date
  extra_gst_inr int not null default 0,
  total_inr int not null,
  usage jsonb not null default '{}'::jsonb,  -- used/included interviews and screens at the bill date
  addon_ref text,                            -- Razorpay add-on id when the extra rides on the autopay charge
  status text not null default 'scheduled' check (status in ('scheduled','pay_extra','paid','failed')),
  emailed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (org_id, period_end)
);
alter table public.org_bills enable row level security;
drop policy if exists "org members read bills" on public.org_bills;
create policy "org members read bills" on public.org_bills for select using (public.is_org_member(org_id));

-- Typing test: a new kind of assessment.
alter table public.assessments drop constraint if exists assessments_kind_check;
alter table public.assessments add constraint assessments_kind_check check (kind in ('english','aptitude','typing'));
