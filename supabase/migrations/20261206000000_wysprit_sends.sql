-- Wysprit Mod Menu: the send history. Run this once in your Supabase project (SQL Editor), then run
-- supabase/admin_code.sql with your own code (see the README, "Historique des envois").

create extension if not exists pgcrypto with schema extensions;

-- one row per send back to a PS5, written by the app with the public (anon / publishable) key
create table if not exists public.wysprit_sends (
  id            bigint generated always as identity primary key,
  created_at    timestamptz not null default now(),
  install_id    uuid not null,
  app_version   text not null check (length(app_version) <= 20),
  os            text check (length(os) <= 40),
  status        text not null check (status in ('ok', 'error')),
  error_code    text check (length(error_code) <= 60),
  platform      text check (length(platform) <= 20),
  saves         int  not null default 0 check (saves between 0 and 100),
  changes       jsonb not null default '[]'::jsonb check (jsonb_typeof(changes) = 'array' and pg_column_size(changes) <= 16384),
  other_account boolean not null default false,
  test          boolean not null default false
);
create index if not exists wysprit_sends_created_at on public.wysprit_sends (created_at desc);

-- the app may only add rows: nobody reads, changes or deletes them with the public key
alter table public.wysprit_sends enable row level security;
drop policy if exists "app adds sends" on public.wysprit_sends;
create policy "app adds sends" on public.wysprit_sends for insert to anon, authenticated with check (true);
revoke all on public.wysprit_sends from anon, authenticated;
grant insert on public.wysprit_sends to anon, authenticated;

-- the admin code's hash, readable by nobody through the API
create table if not exists public.wysprit_admin (
  id        int primary key default 1 check (id = 1),
  salt      text not null,
  code_hash text not null
);
alter table public.wysprit_admin enable row level security;
revoke all on public.wysprit_admin from anon, authenticated;

-- the admin panel's history: every row, newest first, only with the right code
create or replace function public.wysprit_admin_history(code text, max_rows int default 200, skip int default 0)
returns setof public.wysprit_sends
language plpgsql
security definer
set search_path = public, extensions
as $$
declare a public.wysprit_admin;
begin
  select * into a from public.wysprit_admin where id = 1;
  if a is null or encode(extensions.digest(a.salt || upper(trim(code)), 'sha256'), 'hex') <> a.code_hash then
    perform pg_sleep(1);
    raise exception 'wrong_code' using errcode = '28000';
  end if;
  return query select * from public.wysprit_sends order by created_at desc
    limit least(greatest(max_rows, 1), 1000) offset greatest(skip, 0);
end $$;
revoke all on function public.wysprit_admin_history(text, int, int) from public;
grant execute on function public.wysprit_admin_history(text, int, int) to anon, authenticated;
