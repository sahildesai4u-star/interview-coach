-- Interview Coach — database schema
-- Run this once in Supabase: Dashboard → SQL Editor → New query → paste → Run.

-- 1. Profiles: one row per user, created automatically at sign-up
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  target_role text,
  experience_level text,          -- fresher | 1-3 | 3-6 | 6-10 | 10+
  industry text,
  interview_language text default 'English',
  cv_file_path text,              -- path in the "cvs" storage bucket
  cv_text text,                   -- plain text extracted from the CV
  cv_summary jsonb,               -- Claude's structured read of the CV
  onboarded boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 2. Interviews: one row per session
create table if not exists public.interviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mode text not null check (mode in ('text','audio','video')),
  status text not null default 'in_progress' check (status in ('in_progress','completed','abandoned')),
  target_role text,
  questions jsonb not null default '[]'::jsonb,   -- [{id, type, question, what_good_looks_like}]
  answers jsonb not null default '{}'::jsonb,     -- {questionId: {text, seconds, metrics}}
  overall_score int,                              -- free teaser shown before payment
  price_inr int not null default 0,
  paid boolean not null default false,
  created_at timestamptz default now(),
  completed_at timestamptz
);
create index if not exists interviews_user_idx on public.interviews(user_id, created_at desc);

-- 3. Feedback: detailed AI report, readable only once the interview is paid (or free)
create table if not exists public.interview_feedback (
  interview_id uuid primary key references public.interviews(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  report jsonb not null,
  created_at timestamptz default now()
);

-- 4. Payments
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  interview_id uuid references public.interviews(id) on delete set null,
  provider text not null default 'razorpay',
  provider_order_id text unique,
  provider_payment_id text,
  amount_inr int not null,
  status text not null default 'created' check (status in ('created','paid','failed')),
  created_at timestamptz default now()
);

-- Row Level Security: every user sees only their own data
alter table public.profiles enable row level security;
alter table public.interviews enable row level security;
alter table public.interview_feedback enable row level security;
alter table public.payments enable row level security;

drop policy if exists "own profile read" on public.profiles;
create policy "own profile read" on public.profiles for select using (auth.uid() = id);
drop policy if exists "own profile update" on public.profiles;
create policy "own profile update" on public.profiles for update using (auth.uid() = id);

drop policy if exists "own interviews read" on public.interviews;
create policy "own interviews read" on public.interviews for select using (auth.uid() = user_id);

-- Feedback is only readable when the interview is paid or free.
drop policy if exists "own paid feedback read" on public.interview_feedback;
create policy "own paid feedback read" on public.interview_feedback for select using (
  auth.uid() = user_id and exists (
    select 1 from public.interviews i
    where i.id = interview_id and (i.paid or i.price_inr = 0)
  )
);

drop policy if exists "own payments read" on public.payments;
create policy "own payments read" on public.payments for select using (auth.uid() = user_id);
-- All writes to interviews, feedback and payments happen on the server with the service key.

-- Create a profile automatically when someone signs up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'))
  on conflict (id) do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Private storage bucket for CVs (each user can only touch their own folder)
insert into storage.buckets (id, name, public) values ('cvs', 'cvs', false)
  on conflict (id) do nothing;

drop policy if exists "own cv upload" on storage.objects;
create policy "own cv upload" on storage.objects for insert
  with check (bucket_id = 'cvs' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "own cv read" on storage.objects;
create policy "own cv read" on storage.objects for select
  using (bucket_id = 'cvs' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "own cv update" on storage.objects;
create policy "own cv update" on storage.objects for update
  using (bucket_id = 'cvs' and (storage.foldername(name))[1] = auth.uid()::text);
