-- =====================================================================
-- Ema's Side Quests — Supabase schema
-- Paste this whole file into Supabase → SQL Editor → New query → Run.
-- Safe to re-run.
-- =====================================================================

-- 1. Who is the owner? (exactly one row: your auth user id)
create table if not exists public.app_owner (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.app_owner enable row level security; -- no policies = nobody can read/write it via the API

create or replace function public.is_owner()
returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.app_owner where user_id = auth.uid()) $$;
grant execute on function public.is_owner() to anon, authenticated;

-- 2. One row per revealed quest (one per day)
create table if not exists public.quest_log (
  id           uuid primary key default gen_random_uuid(),
  quest_id     int  not null check (quest_id between 1 and 1000),
  cycle        int  not null default 1,           -- goes to 2 after all 1,000 quests are used
  reveal_date  date not null unique,               -- one quest per day
  status       text not null default 'in_progress' check (status in ('in_progress', 'completed', 'skipped')),
  title        text not null,
  category     text not null,
  difficulty   text not null check (difficulty in ('Easy', 'Medium', 'Boss Level')),
  hook         text,
  notes        text not null default '',
  xp           int  not null default 0,
  favourite    boolean not null default false,
  completed_at timestamptz,
  created_at   timestamptz not null default now(),
  unique (quest_id, cycle)                          -- never repeat a quest within a cycle
);

-- 3. Uploaded work: photos, videos, links
create table if not exists public.quest_media (
  id           uuid primary key default gen_random_uuid(),
  log_id       uuid not null references public.quest_log (id) on delete cascade,
  kind         text not null check (kind in ('image', 'video', 'link')),
  url          text not null,
  storage_path text,
  label        text,
  position     int  not null default 0,
  created_at   timestamptz not null default now()
);
create index if not exists quest_media_log_id_idx on public.quest_media (log_id);

-- 4. Row Level Security: visitors see completed quests only; only the owner can write.
alter table public.quest_log enable row level security;
alter table public.quest_media enable row level security;

drop policy if exists "read completed or owner" on public.quest_log;
create policy "read completed or owner" on public.quest_log
  for select using (status = 'completed' or public.is_owner());
drop policy if exists "owner inserts" on public.quest_log;
create policy "owner inserts" on public.quest_log for insert with check (public.is_owner());
drop policy if exists "owner updates" on public.quest_log;
create policy "owner updates" on public.quest_log for update using (public.is_owner()) with check (public.is_owner());
drop policy if exists "owner deletes" on public.quest_log;
create policy "owner deletes" on public.quest_log for delete using (public.is_owner());

drop policy if exists "read media of completed or owner" on public.quest_media;
create policy "read media of completed or owner" on public.quest_media
  for select using (
    public.is_owner()
    or exists (select 1 from public.quest_log l where l.id = log_id and l.status = 'completed')
  );
drop policy if exists "owner writes media" on public.quest_media;
create policy "owner writes media" on public.quest_media for all using (public.is_owner()) with check (public.is_owner());

-- 5. Storage bucket for photos & videos (public read so the portfolio can show them)
insert into storage.buckets (id, name, public)
values ('quest-media', 'quest-media', true)
on conflict (id) do update set public = true;

drop policy if exists "owner uploads quest media" on storage.objects;
create policy "owner uploads quest media" on storage.objects
  for insert to authenticated with check (bucket_id = 'quest-media' and public.is_owner());
drop policy if exists "owner updates quest media" on storage.objects;
create policy "owner updates quest media" on storage.objects
  for update to authenticated using (bucket_id = 'quest-media' and public.is_owner());
drop policy if exists "owner deletes quest media" on storage.objects;
create policy "owner deletes quest media" on storage.objects
  for delete to authenticated using (bucket_id = 'quest-media' and public.is_owner());

-- =====================================================================
-- 6. LAST STEP — after creating your login user (Authentication → Users → Add user),
--    make it the owner. Replace the email and run just this line:
--
--    insert into public.app_owner (user_id)
--    select id from auth.users where email = 'you@example.com';
-- =====================================================================
