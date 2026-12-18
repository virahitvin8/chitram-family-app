-- FamilyPlayer 002_familyplayer_chat_ota.sql
-- Safe on both fresh Supabase Preview databases AND existing Chitram databases.
-- Upgrades chat_messages for Family Group + Personal 1-on-1 DMs, rich link cards,
-- voice notes, emoji reactions, and OTA / announcement app_config.

create table if not exists public.chat_messages (
  id            text primary key,
  channel_id    text not null default 'family_group',
  sender_name   text not null,
  message       text,
  media_url     text,
  media_type    text,
  shared_media  jsonb,
  reactions     jsonb default '{}'::jsonb,
  timestamp     bigint not null,
  reply_to      text
);

alter table public.chat_messages
  add column if not exists channel_id text not null default 'family_group',
  add column if not exists shared_media jsonb,
  add column if not exists reactions jsonb default '{}'::jsonb;

create index if not exists idx_chat_messages_channel_ts
  on public.chat_messages(channel_id, timestamp asc);

alter table public.chat_messages enable row level security;

drop policy if exists "read_chat" on public.chat_messages;
drop policy if exists "write_chat" on public.chat_messages;
drop policy if exists "update_chat" on public.chat_messages;
create policy "read_chat" on public.chat_messages for select using (true);
create policy "write_chat" on public.chat_messages for insert with check (true);
create policy "update_chat" on public.chat_messages for update using (true);

alter table public.chat_messages replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'chat_messages'
  ) then
    alter publication supabase_realtime add table public.chat_messages;
  end if;
exception when undefined_object then
  null;
end $$;

-- Registered family members presence / directory for Personal DMs, Map & Family Group
create table if not exists public.family_users (
  name text primary key,
  family_surname text,
  avatar_emoji text default '👤',
  avatar_url text,
  contact_info text,
  device_id text,
  lat double precision,
  lng double precision,
  location_updated_at bigint,
  age_bracket text default 'adult',
  last_seen bigint not null default 0
);

alter table public.family_users
  add column if not exists avatar_url text,
  add column if not exists contact_info text,
  add column if not exists device_id text,
  add column if not exists lat double precision,
  add column if not exists lng double precision,
  add column if not exists location_updated_at bigint;

alter table public.family_users enable row level security;
drop policy if exists "read_family_users" on public.family_users;
drop policy if exists "write_family_users" on public.family_users;
drop policy if exists "update_family_users" on public.family_users;
create policy "read_family_users" on public.family_users for select using (true);
create policy "write_family_users" on public.family_users for insert with check (true);
create policy "update_family_users" on public.family_users for update using (true);

-- App Config (OTA version tracking, APK URL, and Admin Broadcast Announcements)
create table if not exists public.app_config (
  key         text primary key,
  value       text not null,
  updated_at  bigint
);

alter table public.app_config enable row level security;
drop policy if exists "read_config" on public.app_config;
drop policy if exists "write_config" on public.app_config;
drop policy if exists "update_config" on public.app_config;
create policy "read_config" on public.app_config for select using (true);
create policy "write_config" on public.app_config for insert with check (true);
create policy "update_config" on public.app_config for update using (true);

insert into public.app_config (key, value, updated_at) values
  ('latest_version', '3.0.0', (extract(epoch from now()) * 1000)::bigint),
  ('ota_version', '3.0.0', (extract(epoch from now()) * 1000)::bigint),
  ('ota_bundle_url', 'https://virahitvin8.github.io/chitram-family-app/familyplayer-ota-bundle.zip', (extract(epoch from now()) * 1000)::bigint),
  ('apk_download_url', 'https://github.com/virahitvin8/chitram-family-app/releases/latest/download/FamilyPlayer.apk', (extract(epoch from now()) * 1000)::bigint),
  ('family_announcement', '', (extract(epoch from now()) * 1000)::bigint)
on conflict (key) do nothing;
