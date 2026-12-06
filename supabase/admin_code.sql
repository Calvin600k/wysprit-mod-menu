-- Sets the admin code the history needs. Replace TON-CODE by your code (the same one the app asks for), run it in
-- the SQL Editor, and don't commit the filled-in copy.
insert into public.wysprit_admin (id, salt, code_hash)
select 1, s, encode(extensions.digest(s || upper('TON-CODE'), 'sha256'), 'hex')
from (select encode(extensions.gen_random_bytes(16), 'hex') as s) x
on conflict (id) do update set salt = excluded.salt, code_hash = excluded.code_hash;
