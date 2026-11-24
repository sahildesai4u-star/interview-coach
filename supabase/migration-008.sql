-- Migration 008: give back one unit of quota when starting a sponsored interview fails after charging. Server only.
create or replace function public.refund_org_quota(p_org uuid, p_kind text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_kind = 'interview' then
    update public.organizations set used_interviews = greatest(used_interviews - 1, 0) where id = p_org;
  elsif p_kind = 'screen' then
    update public.organizations set used_screens = greatest(used_screens - 1, 0) where id = p_org;
  end if;
end; $$;
revoke all on function public.refund_org_quota(uuid, text) from public, anon, authenticated;
