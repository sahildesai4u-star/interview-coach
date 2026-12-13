-- 023: customer call test, and several tests sent in one email (13 Dec 2026). Additive only.

-- The customer call test is a new kind of assessment.
alter table public.assessments drop constraint if exists assessments_kind_check;
alter table public.assessments add constraint assessments_kind_check check (kind in ('english','aptitude','typing','call'));

-- Tests sent together share a bundle: the candidate gets one email and moves from one test to the next.
alter table public.assessments add column if not exists bundle_id uuid;
create index if not exists assessments_bundle_idx on public.assessments(bundle_id) where bundle_id is not null;
