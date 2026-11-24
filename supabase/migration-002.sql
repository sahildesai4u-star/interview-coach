-- Migration 002 (applied 24 Nov 2026): identity lock, CV change limits, credits for packs, payment purpose
alter table public.profiles add column if not exists identity_name text;
alter table public.profiles add column if not exists cv_uploads_30d int default 0;
alter table public.profiles add column if not exists cv_window_start timestamptz;
alter table public.profiles add column if not exists credits_audio int not null default 0;
alter table public.profiles add column if not exists credits_video int not null default 0;
alter table public.payments add column if not exists purpose text not null default 'unlock';

-- All profile writes go through the server (identity check), so users can only read.
drop policy if exists "own profile update" on public.profiles;

create or replace function public.use_credit(p_user uuid, p_mode text)
returns boolean language plpgsql security definer set search_path = public as $$
declare ok boolean := false;
begin
  if p_mode = 'audio' then
    update profiles set credits_audio = credits_audio - 1 where id = p_user and credits_audio > 0 returning true into ok;
  elsif p_mode = 'video' then
    update profiles set credits_video = credits_video - 1 where id = p_user and credits_video > 0 returning true into ok;
  end if;
  return coalesce(ok, false);
end; $$;
revoke all on function public.use_credit(uuid, text) from public, anon, authenticated;

create or replace function public.add_credits(p_user uuid, p_mode text, p_n int)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_mode = 'audio' then update profiles set credits_audio = credits_audio + p_n where id = p_user;
  elsif p_mode = 'video' then update profiles set credits_video = credits_video + p_n where id = p_user; end if;
end; $$;
revoke all on function public.add_credits(uuid, text, int) from public, anon, authenticated;

update public.profiles set identity_name = coalesce(identity_name, cv_summary->>'name', full_name) where cv_text is not null;
