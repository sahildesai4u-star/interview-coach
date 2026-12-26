-- Migration 016 (30 Nov 2026): support tickets by email. Tickets can be opened by email (no account needed),
-- every ticket has a private reply address, and messages remember whether they came from the website or email.
-- Safe to run more than once.
alter table public.support_tickets alter column user_id drop not null;
alter table public.support_tickets
  add column if not exists email_token text,
  add column if not exists source text not null default 'web',
  add column if not exists contact_name text;
update public.support_tickets set email_token = replace(gen_random_uuid()::text, '-', '') where email_token is null;
alter table public.support_tickets alter column email_token set default replace(gen_random_uuid()::text, '-', '');
alter table public.support_tickets alter column email_token set not null;
create unique index if not exists support_tickets_email_token_idx on public.support_tickets(email_token);
alter table public.support_tickets drop constraint if exists support_tickets_source_check;
alter table public.support_tickets add constraint support_tickets_source_check check (source in ('web','email'));
create index if not exists support_tickets_email_idx on public.support_tickets(lower(email));

alter table public.ticket_messages
  add column if not exists source text not null default 'web',
  add column if not exists message_id text,
  add column if not exists author_email text;
alter table public.ticket_messages drop constraint if exists ticket_messages_source_check;
alter table public.ticket_messages add constraint ticket_messages_source_check check (source in ('web','email'));
create unique index if not exists ticket_messages_message_id_idx on public.ticket_messages(message_id) where message_id is not null;
