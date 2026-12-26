-- Migration 011 (29 Nov 2026): CV Studio ATS check limit (1 free per account per week, extra checks are paid).
alter table public.profiles add column if not exists ats_credits int not null default 0 check (ats_credits >= 0);
alter table public.ats_checks add column if not exists source text not null default 'check';   -- 'check' | 'build'
alter table public.ats_checks add column if not exists via_credit boolean not null default false;

create or replace function public.add_ats_credit(p_user uuid, p_n int default 1) returns void
language sql security definer set search_path = public as $$
  update public.profiles set ats_credits = ats_credits + greatest(p_n, 0) where id = p_user;
$$;

create or replace function public.consume_ats_credit(p_user uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare ok boolean;
begin
  update public.profiles set ats_credits = ats_credits - 1 where id = p_user and ats_credits > 0 returning true into ok;
  return coalesce(ok, false);
end $$;

revoke all on function public.add_ats_credit(uuid, int) from public, anon, authenticated;
revoke all on function public.consume_ats_credit(uuid) from public, anon, authenticated;
grant execute on function public.add_ats_credit(uuid, int) to service_role;
grant execute on function public.consume_ats_credit(uuid) to service_role;
