-- Migration 026: narrow what the browser-side roles may do.
-- All writes go through the server's own key, so signed-out and signed-in visitors only ever need to read,
-- and only the tables that carry a read policy. Row rules stay exactly as they are.
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('revoke all on table public.%I from anon, authenticated', t.tablename);
  end loop;
  for t in select distinct tablename from pg_policies where schemaname = 'public' and cmd in ('SELECT', 'ALL') loop
    execute format('grant select on table public.%I to authenticated', t.tablename);
  end loop;
end $$;

revoke all on all sequences in schema public from anon, authenticated;

-- New tables start closed: each one is opened by the migration that adds its read policy.
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
