-- Migration 010 (29 Nov 2026): unpaid extra usage carried to the next payment.
alter table public.organizations add column if not exists overage_due_inr int not null default 0 check (overage_due_inr >= 0);
