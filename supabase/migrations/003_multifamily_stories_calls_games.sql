-- FamilyPlayer 003_multifamily_stories_calls_games.sql
-- Forward-only migration tightening multi-family RLS, invite validation, OTA security,
-- private Storage buckets, 7-day Family Stories expiry, durable calls, push tokens,
-- opt-in family locations, activity feed, and authoritative game rooms.

create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. Helper functions & family membership hardening
-- ============================================================================
create or replace function public.is_room_member(target_room uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.room_members
    where room_id = target_room and user_id = auth.uid()
  );
$$;

create or replace function public.is_room_owner(target_room uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.room_members
    where room_id = target_room and user_id = auth.uid() and role = 'owner'
  );
$$;

create table if not exists public.family_invites (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.family_rooms(id) on delete cascade,
  code_hash text not null unique,
  code_hint text,
  expires_at timestamptz not null default (now() + interval '14 days'),
  max_uses integer not null default 25,
  uses integer not null default 0,
  created_by uuid not null references auth.users(id) on delete cascade,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.family_invites enable row level security;

drop policy if exists "invites_select_owner" on public.family_invites;
drop policy if exists "invites_insert_owner" on public.family_invites;
drop policy if exists "invites_update_owner" on public.family_invites;

create policy "invites_select_owner"
  on public.family_invites for select
  using (public.is_room_owner(room_id));

create policy "invites_insert_owner"
  on public.family_invites for insert
  with check (public.is_room_owner(room_id) and auth.uid() = created_by);

create policy "invites_update_owner"
  on public.family_invites for update
  using (public.is_room_owner(room_id))
  with check (public.is_room_owner(room_id));

-- Prevent self-insertion directly into room_members without going through validated RPC
drop policy if exists "members_insert_self" on public.room_members;
drop policy if exists "members_insert_owner_only" on public.room_members;
create policy "members_insert_owner_only"
  on public.room_members for insert
  with check (
    public.is_room_owner(room_id)
    or exists (
      select 1 from public.family_rooms r
      where r.id = room_id and r.created_by = auth.uid()
    )
  );

drop policy if exists "members_delete_self_or_owner" on public.room_members;
create policy "members_delete_self_or_owner"
  on public.room_members for delete
  using (auth.uid() = user_id or public.is_room_owner(room_id));

create or replace function public.create_family_room_secure(
  p_room_name text,
  p_display_name text,
  p_invite_code text default null
)
returns table (room_id uuid, room_name text, invite_code text)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_code text;
  v_room_id uuid;
  v_hash text;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  v_code := upper(coalesce(
    nullif(regexp_replace(trim(coalesce(p_invite_code, '')), '[^A-Za-z0-9\-]', '', 'g'), ''),
    substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)
  ));

  insert into public.family_rooms (name, invite_code, created_by)
  values (
    coalesce(nullif(trim(p_room_name), ''), 'My Family Room'),
    v_code,
    v_uid
  )
  returning id into v_room_id;

  insert into public.room_members (room_id, user_id, display_name, role)
  values (
    v_room_id,
    v_uid,
    coalesce(nullif(trim(p_display_name), ''), 'Family Owner'),
    'owner'
  )
  on conflict (room_id, user_id) do update
    set display_name = excluded.display_name;

  v_hash := encode(digest(v_code, 'sha256'), 'hex');
  insert into public.family_invites (room_id, code_hash, code_hint, created_by)
  values (v_room_id, v_hash, substr(v_code, 1, 3) || '***', v_uid)
  on conflict (code_hash) do nothing;

  return query select v_room_id, coalesce(nullif(trim(p_room_name), ''), 'My Family Room'), v_code;
end;
$$;

create or replace function public.join_room_by_code(p_code text, p_display_name text)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_clean text := upper(trim(coalesce(p_code, '')));
  v_hash text;
  v_room_id uuid;
  v_invite_id uuid;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;
  if length(v_clean) < 4 then
    raise exception 'Invalid invite code format';
  end if;

  v_hash := encode(digest(v_clean, 'sha256'), 'hex');

  select i.id, i.room_id into v_invite_id, v_room_id
  from public.family_invites i
  where i.code_hash = v_hash
    and i.revoked_at is null
    and i.expires_at > now()
    and i.uses < i.max_uses
  limit 1;

  if v_room_id is null then
    -- Legacy compatibility lookup against existing family_rooms invite_code
    select r.id into v_room_id
    from public.family_rooms r
    where upper(r.invite_code) = v_clean
    limit 1;
  end if;

  if v_room_id is null then
    raise exception 'Invite code not found or expired';
  end if;

  if v_invite_id is not null then
    update public.family_invites
    set uses = uses + 1
    where id = v_invite_id;
  end if;

  insert into public.room_members (room_id, user_id, display_name, role)
  values (
    v_room_id,
    v_uid,
    coalesce(nullif(trim(p_display_name), ''), 'Family Member'),
    'member'
  )
  on conflict (room_id, user_id) do update
    set display_name = excluded.display_name;

  return v_room_id;
end;
$$;

grant execute on function public.create_family_room_secure(text, text, text) to authenticated;
grant execute on function public.join_room_by_code(text, text) to authenticated;

-- ============================================================================
-- 2. User profiles scoped by auth.uid() + room_id
-- ============================================================================
create table if not exists public.member_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  avatar_emoji text not null default '🌿',
  avatar_url text,
  avatar_style text,
  avatar_seed text,
  show_presence boolean not null default true,
  last_seen timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.member_profiles enable row level security;

drop policy if exists "profiles_read_shared_family" on public.member_profiles;
drop policy if exists "profiles_upsert_self" on public.member_profiles;
drop policy if exists "profiles_update_self" on public.member_profiles;

create policy "profiles_read_shared_family"
  on public.member_profiles for select
  using (
    auth.uid() = user_id
    or exists (
      select 1
      from public.room_members a
      join public.room_members b on a.room_id = b.room_id
      where a.user_id = auth.uid() and b.user_id = member_profiles.user_id
    )
  );

create policy "profiles_upsert_self"
  on public.member_profiles for insert
  with check (auth.uid() = user_id);

create policy "profiles_update_self"
  on public.member_profiles for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================================
-- 3. Lock down legacy permissive policies (002_familyplayer_chat_ota & movies)
-- ============================================================================
alter table public.chat_messages
  add column if not exists room_id uuid references public.family_rooms(id) on delete cascade,
  add column if not exists sender_id uuid references auth.users(id) on delete set null,
  add column if not exists delivery_status text not null default 'sent';

create index if not exists idx_chat_messages_room_channel_ts
  on public.chat_messages(room_id, channel_id, timestamp desc);

drop policy if exists "read_chat" on public.chat_messages;
drop policy if exists "write_chat" on public.chat_messages;
drop policy if exists "update_chat" on public.chat_messages;
drop policy if exists "chat_select_room_member" on public.chat_messages;
drop policy if exists "chat_insert_room_member" on public.chat_messages;
drop policy if exists "chat_update_room_member" on public.chat_messages;

create policy "chat_select_room_member"
  on public.chat_messages for select
  using (room_id is not null and public.is_room_member(room_id));

create policy "chat_insert_room_member"
  on public.chat_messages for insert
  with check (
    room_id is not null
    and public.is_room_member(room_id)
    and (sender_id is null or sender_id = auth.uid())
  );

create policy "chat_update_room_member"
  on public.chat_messages for update
  using (room_id is not null and public.is_room_member(room_id));

-- Lock down legacy global family_users so arbitrary anonymous callers cannot enumerate all families
drop policy if exists "read_family_users" on public.family_users;
drop policy if exists "write_family_users" on public.family_users;
drop policy if exists "update_family_users" on public.family_users;
alter table public.family_users
  add column if not exists user_id uuid references auth.users(id) on delete cascade,
  add column if not exists room_id uuid references public.family_rooms(id) on delete cascade;

create policy "family_users_self_only"
  on public.family_users for all
  using (auth.uid() = user_id or (room_id is not null and public.is_room_member(room_id)))
  with check (auth.uid() = user_id);

-- Lock down app_config writes (only service_role / CI publishing identity may write)
drop policy if exists "read_config" on public.app_config;
drop policy if exists "write_config" on public.app_config;
drop policy if exists "update_config" on public.app_config;
create policy "config_public_read"
  on public.app_config for select
  using (true);
create policy "config_service_write"
  on public.app_config for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

-- Lock down legacy movies table (owner-managed read for authenticated users; service_role writes)
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'movies') then
    drop policy if exists "read_movies" on public.movies;
    drop policy if exists "write_movies" on public.movies;
    drop policy if exists "delete_movies" on public.movies;
    drop policy if exists "update_movies" on public.movies;
    create policy "movies_auth_read"
      on public.movies for select
      using (auth.role() = 'authenticated' or auth.role() = 'service_role');
    create policy "movies_service_write"
      on public.movies for all
      using (auth.role() = 'service_role')
      with check (auth.role() = 'service_role');
  end if;
end $$;

-- ============================================================================
-- 4. Family Stories (7-day expiry + cleanup queue)
-- ============================================================================
create table if not exists public.family_stories (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.family_rooms(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null,
  media_type text not null check (media_type in ('image', 'video', 'audio')),
  storage_path text not null,
  thumb_path text,
  caption text,
  duration_seconds integer,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days')
);

create index if not exists idx_family_stories_room_expires
  on public.family_stories(room_id, expires_at desc);

alter table public.family_stories enable row level security;
create policy "stories_select_member"
  on public.family_stories for select
  using (public.is_room_member(room_id) and expires_at > now());
create policy "stories_insert_member"
  on public.family_stories for insert
  with check (public.is_room_member(room_id) and auth.uid() = owner_id);
create policy "stories_delete_owner"
  on public.family_stories for delete
  using (auth.uid() = owner_id or public.is_room_owner(room_id));

create table if not exists public.storage_cleanup_queue (
  id bigserial primary key,
  bucket_id text not null,
  storage_path text not null,
  queued_at timestamptz not null default now(),
  processed_at timestamptz
);
alter table public.storage_cleanup_queue enable row level security;
create policy "cleanup_queue_service_only"
  on public.storage_cleanup_queue for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

create or replace function public.purge_expired_stories()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  with expired as (
    delete from public.family_stories
    where expires_at <= now()
    returning storage_path, thumb_path
  ),
  queued as (
    insert into public.storage_cleanup_queue (bucket_id, storage_path)
    select 'stories', storage_path from expired where storage_path is not null
    union all
    select 'stories', thumb_path from expired where thumb_path is not null
  )
  select count(*) into v_count from expired;
  return coalesce(v_count, 0);
end;
$$;

-- ============================================================================
-- 5. Notification tokens, Durable Calls, Family Activity, Opt-in Location & Games
-- ============================================================================
create table if not exists public.notification_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  platform text not null check (platform in ('android', 'ios', 'web')),
  token text not null,
  device_id text not null,
  updated_at timestamptz not null default now(),
  unique (user_id, device_id)
);
alter table public.notification_tokens enable row level security;
create policy "tokens_manage_self"
  on public.notification_tokens for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create table if not exists public.call_sessions (
  id text primary key,
  room_id uuid not null references public.family_rooms(id) on delete cascade,
  channel_id text not null,
  caller_id uuid not null references auth.users(id) on delete cascade,
  caller_name text not null,
  callee_id uuid references auth.users(id) on delete set null,
  callee_name text,
  media_type text not null check (media_type in ('audio', 'video')),
  status text not null default 'ringing' check (
    status in ('created', 'ringing', 'accepted', 'connecting', 'connected', 'reconnecting', 'ended', 'rejected', 'missed', 'failed')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  ended_at timestamptz,
  end_reason text
);
create index if not exists idx_call_sessions_room on public.call_sessions(room_id, created_at desc);
alter table public.call_sessions enable row level security;
create policy "calls_member_rw"
  on public.call_sessions for all
  using (public.is_room_member(room_id))
  with check (public.is_room_member(room_id));

create table if not exists public.family_activity_events (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.family_rooms(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  actor_name text not null,
  event_type text not null check (event_type in ('message', 'story', 'call', 'media', 'member', 'game')),
  title text not null,
  target_tab text,
  created_at timestamptz not null default now()
);
create index if not exists idx_activity_room_ts on public.family_activity_events(room_id, created_at desc);
alter table public.family_activity_events enable row level security;
create policy "activity_member_rw"
  on public.family_activity_events for all
  using (public.is_room_member(room_id))
  with check (public.is_room_member(room_id));

create table if not exists public.family_locations (
  room_id uuid not null references public.family_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null,
  avatar_emoji text default '🌿',
  avatar_url text,
  lat double precision not null,
  lng double precision not null,
  accuracy_m integer,
  sharing_enabled boolean not null default false,
  sharing_until timestamptz not null default (now() + interval '30 minutes'),
  updated_at timestamptz not null default now(),
  primary key (room_id, user_id)
);
alter table public.family_locations enable row level security;
create policy "locations_select_fresh_member"
  on public.family_locations for select
  using (
    public.is_room_member(room_id)
    and sharing_enabled = true
    and sharing_until > now()
  );
create policy "locations_upsert_self"
  on public.family_locations for all
  using (auth.uid() = user_id and public.is_room_member(room_id))
  with check (auth.uid() = user_id and public.is_room_member(room_id));

create table if not exists public.game_rooms (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.family_rooms(id) on delete cascade,
  join_code text not null unique,
  game_type text not null check (game_type in ('chess', 'jigsaw', 'tictactoe', 'memory', 'snakes', 'ludo', 'rps', 'country', 'math', 'trivia')),
  host_id uuid not null references auth.users(id) on delete cascade,
  state_json jsonb not null default '{}'::jsonb,
  players_json jsonb not null default '[]'::jsonb,
  turn_user_id uuid,
  winner_id uuid,
  version integer not null default 1,
  status text not null default 'waiting' check (status in ('waiting', 'active', 'finished')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_game_rooms_room on public.game_rooms(room_id, updated_at desc);
alter table public.game_rooms enable row level security;
create policy "game_rooms_member_rw"
  on public.game_rooms for all
  using (public.is_room_member(room_id))
  with check (public.is_room_member(room_id));

-- Vault media_items enhancement (private user vs shared family)
alter table public.media_items
  add column if not exists visibility text not null default 'family' check (visibility in ('private', 'family'));

drop policy if exists "media_select_member" on public.media_items;
create policy "media_select_scoped"
  on public.media_items for select
  using (
    public.is_room_member(room_id)
    and (visibility = 'family' or added_by = auth.uid())
  );

-- Enable Realtime cleanly where publication exists
do $$
declare
  tbl text;
begin
  for tbl in select unnest(array['family_stories', 'call_sessions', 'family_activity_events', 'family_locations', 'game_rooms']) loop
    begin
      if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = tbl
      ) then
        execute format('alter publication supabase_realtime add table public.%I', tbl);
      end if;
    exception when others then null;
    end;
  end loop;
end $$;

-- ============================================================================
-- 6. Storage buckets & policies (run via SQL Editor / privileged migration)
-- ============================================================================
insert into storage.buckets (id, name, public)
values
  ('ota-bundles', 'ota-bundles', true),
  ('stories', 'stories', false),
  ('chat-media', 'chat-media', false),
  ('vault', 'vault', false),
  ('avatars', 'avatars', true)
on conflict (id) do nothing;

-- Scoped policies on storage.objects
drop policy if exists "fp_stories_member_rw" on storage.objects;
create policy "fp_stories_member_rw"
  on storage.objects for all
  using (
    bucket_id in ('stories', 'chat-media', 'vault')
    and auth.role() = 'authenticated'
    and exists (
      select 1 from public.room_members rm
      where rm.user_id = auth.uid()
        and rm.room_id::text = split_part(name, '/', 1)
    )
  )
  with check (
    bucket_id in ('stories', 'chat-media', 'vault')
    and auth.role() = 'authenticated'
    and exists (
      select 1 from public.room_members rm
      where rm.user_id = auth.uid()
        and rm.room_id::text = split_part(name, '/', 1)
    )
  );

drop policy if exists "fp_avatars_auth_rw" on storage.objects;
create policy "fp_avatars_auth_rw"
  on storage.objects for all
  using (bucket_id = 'avatars' and (auth.role() = 'authenticated' or auth.role() = 'anon'))
  with check (bucket_id = 'avatars' and auth.uid()::text = split_part(name, '/', 1));
