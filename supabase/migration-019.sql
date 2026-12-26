-- 019: fixes from the Gemini round-1 review (3 Dec 2026)

-- 1. Pay-as-you-go packs are capped at what was bought (they used to be uncapped). Trial and Tests stay as before;
--    Starter/Growth keep allowing extra usage, which is billed at the next renewal.
create or replace function public.consume_org_quota(p_org uuid, p_kind text)
returns boolean language plpgsql security definer set search_path = public as $$
declare ok boolean := false;
begin
  if p_kind = 'interview' then
    update public.organizations o set used_interviews = o.used_interviews + 1
     where o.id = p_org and o.status = 'active' and o.plan <> 'tests'
       and (o.plan not in ('trial','payg') or o.used_interviews < o.included_interviews)
       and (o.plan <> 'trial' or now() <= coalesce(o.period_end, o.period_start + interval '30 days'))
    returning true into ok;
  elsif p_kind = 'screen' then
    update public.organizations o set used_screens = o.used_screens + 1
     where o.id = p_org and o.status = 'active' and o.plan <> 'tests'
       and (o.plan not in ('trial','payg') or o.used_screens < o.included_screens)
       and (o.plan <> 'trial' or now() <= coalesce(o.period_end, o.period_start + interval '30 days'))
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
grant execute on function public.consume_org_quota(uuid, text) to service_role;

-- 2. Test packs are added in one statement (no read-then-write race).
create or replace function public.add_org_tests(p_org uuid, p_n int)
returns void language sql security definer set search_path = public as $$
  update public.organizations set included_tests = included_tests + greatest(p_n, 0) where id = p_org;
$$;
revoke all on function public.add_org_tests(uuid, int) from public, anon, authenticated;
grant execute on function public.add_org_tests(uuid, int) to service_role;

-- 3. An interview being scored is claimed first, so parallel "finish" calls can't each run the AI evaluation.
alter table public.interviews add column if not exists scoring_at timestamptz;

-- 4. Saving one answer merges just that answer into the JSON (parallel saves no longer overwrite each other).
--    p_once: employer interviews allow one attempt per question.
create or replace function public.save_interview_answer(p_id uuid, p_qid text, p_answer jsonb, p_once boolean, p_tab_switches int)
returns boolean language plpgsql security definer set search_path = public as $$
declare ok boolean := false;
begin
  update public.interviews i
     set answers = coalesce(i.answers, '{}'::jsonb) || jsonb_build_object(p_qid, p_answer),
         integrity = case when p_tab_switches is null then i.integrity
                          else coalesce(i.integrity, '{}'::jsonb) || jsonb_build_object('tab_switches', greatest(coalesce((i.integrity->>'tab_switches')::int, 0), p_tab_switches)) end
   where i.id = p_id and i.status = 'in_progress' and i.scoring_at is null
     and (not p_once or coalesce(i.answers->p_qid->>'text', '') = '')
  returning true into ok;
  return coalesce(ok, false);
end; $$;
revoke all on function public.save_interview_answer(uuid, text, jsonb, boolean, int) from public, anon, authenticated;
grant execute on function public.save_interview_answer(uuid, text, jsonb, boolean, int) to service_role;

-- 5. Server transcription attempts are counted atomically per interview.
create or replace function public.count_transcription(p_id uuid, p_max int)
returns boolean language plpgsql security definer set search_path = public as $$
declare ok boolean := false;
begin
  update public.interviews i
     set integrity = coalesce(i.integrity, '{}'::jsonb) || jsonb_build_object('transcriptions', coalesce((i.integrity->>'transcriptions')::int, 0) + 1)
   where i.id = p_id and i.status = 'in_progress' and coalesce((i.integrity->>'transcriptions')::int, 0) < p_max
  returning true into ok;
  return coalesce(ok, false);
end; $$;
revoke all on function public.count_transcription(uuid, int) from public, anon, authenticated;
grant execute on function public.count_transcription(uuid, int) to service_role;
