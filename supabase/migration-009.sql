-- Migration 009 (29 Nov 2026): employer billing. Billing dates, cancellation, scheduled plan changes, autopay,
-- admin-only overrides and seat limits. Safe to run more than once.

alter table public.organizations
  add column if not exists period_end timestamptz,          -- end of the paid month = next billing / due date
  add column if not exists cancel_at timestamptz,           -- set when the employer cancels: access ends on this date
  add column if not exists autopay boolean not null default false,
  add column if not exists autopay_ref text,                -- Razorpay subscription id when autopay is on
  add column if not exists pending_plan text,               -- plan that starts at the next billing date
  add column if not exists pending_effective timestamptz,
  add column if not exists payment_status text not null default 'paid',
  add column if not exists last_paid_at timestamptz;

alter table public.organizations drop constraint if exists organizations_pending_plan_check;
alter table public.organizations add constraint organizations_pending_plan_check
  check (pending_plan is null or pending_plan in ('trial','starter','growth','enterprise','payg','founding'));
alter table public.organizations drop constraint if exists organizations_payment_status_check;
alter table public.organizations add constraint organizations_payment_status_check
  check (payment_status in ('paid','due','overdue','waived'));

update public.organizations set period_end = period_start + interval '30 days' where period_end is null;

-- Internal billing notes and overrides. RLS is on with NO policies, so only the service key can read or write it:
-- employers (who can read their own organizations row) never see overrides or internal reasons.
create table if not exists public.org_billing_admin (
  org_id uuid primary key references public.organizations(id) on delete cascade,
  override_until timestamptz,          -- access continues regardless of payment until this date
  override_reason text,
  override_by uuid references auth.users(id) on delete set null,
  price_override_inr int check (price_override_inr is null or price_override_inr >= 0),
  seats_override int check (seats_override is null or seats_override >= 1),
  updated_at timestamptz not null default now()
);
alter table public.org_billing_admin enable row level security;

-- Payments made by employers for plan months (order id is unique so a payment is applied exactly once).
create table if not exists public.org_payments (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  plan text not null,
  amount_inr int not null check (amount_inr >= 0),
  gst_inr int not null default 0,
  provider_order_id text unique,
  provider_payment_id text,
  status text not null default 'created' check (status in ('created','paid','failed')),
  period_for timestamptz,              -- the billing date this payment covers
  created_at timestamptz not null default now()
);
alter table public.org_payments enable row level security;
drop policy if exists "org members read payments" on public.org_payments;
create policy "org members read payments" on public.org_payments for select
  using (public.is_org_member(org_id));

-- Plan change and cancellation requests are raised as support tickets; remember which org and what was asked.
alter table public.support_tickets add column if not exists org_id uuid references public.organizations(id) on delete set null;
alter table public.support_tickets add column if not exists kind text;  -- 'plan_change' | 'cancellation' | null
alter table public.support_tickets add column if not exists payload jsonb;

alter table public.support_tickets drop constraint if exists support_tickets_category_check;
alter table public.support_tickets add constraint support_tickets_category_check
  check (category in ('payment','report','technical','account','feedback','other','plan_change','cancellation'));
