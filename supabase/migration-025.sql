-- Private storage for paid downloads (the Team Leader interview kit). No policies on purpose: only the server's
-- service key can read it, and /api/kit/[file] hands out two-minute links after checking the buyer.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('kits', 'kits', false, 10485760, array['application/pdf', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'])
on conflict (id) do nothing;
