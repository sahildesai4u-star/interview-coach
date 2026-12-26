-- Migration 003: admin role, blocking, support tickets, admin audit log

alter table public.profiles add column if not exists is_admin boolean not null default false;
alter table public.profiles add column if not exists blocked boolean not null default false;

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  email text,
  subject text not null,
  category text not null default 'other' check (category in ('payment','report','technical','account','feedback','other')),
  interview_id uuid references public.interviews(id) on delete set null,
  status text not null default 'open' check (status in ('open','in_progress','resolved')),
  unread_by_user boolean not null default false,
  unread_by_admin boolean not null default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index if not exists tickets_status_idx on public.support_tickets(status, updated_at desc);
create index if not exists tickets_user_idx on public.support_tickets(user_id, updated_at desc);

create table if not exists public.ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  author_id uuid references auth.users(id) on delete set null,
  is_admin boolean not null default false,
  body text not null,
  created_at timestamptz default now()
);
create index if not exists ticket_messages_idx on public.ticket_messages(ticket_id, created_at);

create table if not exists public.admin_actions (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references auth.users(id) on delete set null,
  action text not null,
  target_user uuid,
  target_email text,
  details jsonb,
  created_at timestamptz default now()
);

alter table public.support_tickets enable row level security;
alter table public.ticket_messages enable row level security;
alter table public.admin_actions enable row level security;

drop policy if exists "own tickets read" on public.support_tickets;
create policy "own tickets read" on public.support_tickets for select using (auth.uid() = user_id);
drop policy if exists "own ticket messages read" on public.ticket_messages;
create policy "own ticket messages read" on public.ticket_messages for select using (
  exists (select 1 from public.support_tickets t where t.id = ticket_id and t.user_id = auth.uid())
);
-- admin_actions: no user policies (server only). All writes go through the server.

update public.profiles set is_admin = true where lower(email) = 'sahildesai4u@gmail.com';
