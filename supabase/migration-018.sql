-- 018: storage hardening (3 Dec 2026)
-- CVs are only ever uploaded by the server (service key), so signed-in users don't need direct write access
-- to the cvs bucket; without these policies nobody can push arbitrary files into storage with the public key.
drop policy if exists "own cv upload" on storage.objects;
drop policy if exists "own cv update" on storage.objects;

-- Size and type limits on both CV buckets (they apply to the server's uploads too).
update storage.buckets
set file_size_limit = 5242880,
    allowed_mime_types = array['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document']
where id in ('cvs','org-cvs');
