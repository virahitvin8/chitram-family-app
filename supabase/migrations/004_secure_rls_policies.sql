-- Migration 004: Secure RLS policies hardening for chat_messages, family_users, and app_config
-- Forward-only production migration hardening table-level and row-level access.

begin;

-- ============================================================================
-- 1. Hardening chat_messages RLS
-- ============================================================================
alter table public.chat_messages enable row level security;

drop policy if exists "read_chat" on public.chat_messages;
drop policy if exists "write_chat" on public.chat_messages;
drop policy if exists "update_chat" on public.chat_messages;
drop policy if exists "chat_select_room_member" on public.chat_messages;
drop policy if exists "chat_insert_room_member" on public.chat_messages;
drop policy if exists "chat_update_room_member" on public.chat_messages;

create policy "chat_select_room_member"
  on public.chat_messages for select
  using (
    room_id is not null
    and public.is_room_member(room_id)
  );

create policy "chat_insert_room_member"
  on public.chat_messages for insert
  with check (
    room_id is not null
    and public.is_room_member(room_id)
    and (sender_id is null or sender_id = auth.uid())
  );

create policy "chat_update_room_member"
  on public.chat_messages for update
  using (
    room_id is not null
    and public.is_room_member(room_id)
  )
  with check (
    room_id is not null
    and public.is_room_member(room_id)
  );

create policy "chat_delete_sender_or_owner"
  on public.chat_messages for delete
  using (
    room_id is not null
    and (sender_id = auth.uid() or public.is_room_owner(room_id))
  );


-- ============================================================================
-- 2. Hardening family_users RLS
-- ============================================================================
alter table public.family_users enable row level security;

drop policy if exists "read_family_users" on public.family_users;
drop policy if exists "write_family_users" on public.family_users;
drop policy if exists "update_family_users" on public.family_users;
drop policy if exists "family_users_self_only" on public.family_users;

create policy "family_users_room_member_select"
  on public.family_users for select
  using (
    auth.uid() = user_id
    or (room_id is not null and public.is_room_member(room_id))
  );

create policy "family_users_self_insert"
  on public.family_users for insert
  with check (
    auth.uid() = user_id
  );

create policy "family_users_self_update"
  on public.family_users for update
  using (
    auth.uid() = user_id
  )
  with check (
    auth.uid() = user_id
  );

create policy "family_users_self_delete"
  on public.family_users for delete
  using (
    auth.uid() = user_id
  );


-- ============================================================================
-- 3. Hardening app_config RLS
-- ============================================================================
alter table public.app_config enable row level security;

drop policy if exists "read_config" on public.app_config;
drop policy if exists "write_config" on public.app_config;
drop policy if exists "update_config" on public.app_config;
drop policy if exists "config_public_read" on public.app_config;
drop policy if exists "config_service_write" on public.app_config;

create policy "config_public_read"
  on public.app_config for select
  using (true);

create policy "config_service_write"
  on public.app_config for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

commit;
