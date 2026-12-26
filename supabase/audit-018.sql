-- Proveo security audit (read-only). Run in the Supabase SQL editor; every query should return 0 rows.

-- 1. Tables in public without Row Level Security
select 'rls_off' as check, c.relname as item
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity

union all
-- 2. Policies that let signed-in users or the public write (insert/update/delete/all)
select 'write_policy', tablename || ' / ' || policyname || ' / ' || cmd
from pg_policies where schemaname = 'public' and cmd in ('INSERT','UPDATE','DELETE','ALL')

union all
-- 3. SECURITY DEFINER functions callable by anon or authenticated (each should be intended)
select 'definer_exec', p.proname || ' -> ' || r.rolname
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
cross join (values ('anon'),('authenticated')) r(rolname)
where n.nspname = 'public' and p.prosecdef
  and has_function_privilege(r.rolname, p.oid, 'EXECUTE')
  and p.proname not in ('is_org_member','is_org_role_member')

union all
-- 4. Storage buckets that are public
select 'public_bucket', id from storage.buckets where public;
