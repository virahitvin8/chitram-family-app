-- FamilyPlayer 002_familyplayer_chat_ota.sql
-- Upgrades existing Chitram chat_messages for Telegram/WhatsApp-style Group + Personal DM chats,
-- FamilyPlayer rich link sharing, emoji reactions, and OTA update config.

alter table if exists public.chat_messages
  add column if not exists channel_id text not null default 'family_group',
  add column if not exists shared_media jsonb,
  add column if not exists reactions jsonb default '{}'::jsonb;

create index if not exists idx_chat_messages_channel_ts
  on public.chat_messages(channel_id, timestamp asc);

drop policy if exists "update_chat" on public.chat_messages;
create policy "update_chat" on public.chat_messages for update using (true);

-- Registered family members presence / directory for Personal DMs & Group
create table if not exists public.family_users (
  name text primary key,
  family_surname text,
  avatar_emoji text default '👤',
  age_bracket text default 'adult',
  last_seen bigint not null default 0
);

alter table public.family_users enable row level security;
drop policy if exists "read_family_users" on public.family_users;
drop policy if exists "write_family_users" on public.family_users;
drop policy if exists "update_family_users" on public.family_users;
create policy "read_family_users" on public.family_users for select using (true);
create policy "write_family_users" on public.family_users for insert with check (true);
create policy "update_family_users" on public.family_users for update using (true);

-- Ensure OTA config keys exist in app_config
insert into public.app_config (key, value, updated_at) values
  ('latest_version', '3.0.0', extract(epoch from now()) * 1000),
  ('ota_version', '3.0.0', extract(epoch from now()) * 1000),
  ('ota_bundle_url', 'https://virahitvin8.github.io/chitram-family-app/familyplayer-ota-bundle.zip', extract(epoch from now()) * 1000),
  ('apk_download_url', 'https://github.com/virahitvin8/chitram-family-app/releases/latest/download/app-release.apk', extract(epoch from now()) * 1000)
on conflict (key) do nothing;
