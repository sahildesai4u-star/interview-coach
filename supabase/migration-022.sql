-- Migration 022 (applied 11 Dec 2026): guest "try 2 questions" table and tighter function grants.

-- Guest try runs: no answers stored, only the role, score and where the visitor came from.
create table if not exists public.guest_tries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  ip_hash text not null,
  role text not null,
  score int,
  source text,
  user_id uuid references auth.users(id) on delete set null,
  claimed_at timestamptz
);
create index if not exists guest_tries_created_idx on public.guest_tries (created_at desc);
create index if not exists guest_tries_ip_idx on public.guest_tries (ip_hash, created_at desc);
alter table public.guest_tries enable row level security;
-- Service role only (no policies): the API writes and the admin page reads with the service key.

-- Trigger functions never need to be callable through the API (triggers still fire without EXECUTE).
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
