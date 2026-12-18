-- FamilyPlayer 001_init.sql (Metadata-only Family Rooms, Vault, Watch Progress, Saved Channels, YT Cache)
create extension if not exists "pgcrypto";

create table if not exists public.family_rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invite_code text not null unique,
  parent_pin_hash text,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.room_members (
  room_id uuid not null references public.family_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null default 'Family Member',
  age_profile text not null default '25-45' check (age_profile in ('0-8', '8-16', '16-25', '25-45', '45-80')),
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

create table if not exists public.media_items (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.family_rooms(id) on delete cascade,
  added_by uuid not null references auth.users(id) on delete set null,
  title text not null,
  source_type text not null check (source_type in ('direct_video', 'hls', 'google_drive', 'youtube_video', 'youtube_short', 'youtube_playlist')),
  source_url text not null,
  external_id text,
  thumbnail_url text,
  duration_seconds integer,
  collection text not null default 'Movies',
  min_age_profile text not null default '0-8' check (min_age_profile in ('0-8', '8-16', '16-25', '25-45', '45-80')),
  downloadable boolean not null default false,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.watch_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  media_key text not null,
  title text not null,
  thumbnail_url text,
  source_type text not null,
  source_url text not null,
  position_seconds double precision not null default 0,
  duration_seconds double precision,
  updated_at timestamptz not null default now(),
  primary key (user_id, media_key)
);

create table if not exists public.saved_channels (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.family_rooms(id) on delete cascade,
  channel_id text not null,
  channel_name text not null,
  avatar_url text,
  created_at timestamptz not null default now(),
  unique (room_id, channel_id)
);

create table if not exists public.youtube_search_cache (
  cache_key text primary key,
  results_json jsonb not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_media_items_room on public.media_items(room_id, created_at desc);
create index if not exists idx_watch_progress_user on public.watch_progress(user_id, updated_at desc);
create index if not exists idx_yt_cache_expires on public.youtube_search_cache(expires_at);

create or replace function public.is_room_member(target_room uuid)
returns boolean language sql security definer stable as $$
  select exists (
    select 1 from public.room_members where room_id = target_room and user_id = auth.uid()
  );
$$;

create or replace function public.join_room_by_code(p_code text, p_display_name text)
returns uuid language plpgsql security definer as $$
declare v_room_id uuid;
begin
  select id into v_room_id from public.family_rooms where upper(invite_code) = upper(trim(p_code));
  if v_room_id is null then raise exception 'Room invite code not found'; end if;
  insert into public.room_members (room_id, user_id, display_name, role)
  values (v_room_id, auth.uid(), coalesce(nullif(trim(p_display_name), ''), 'Family Member'), 'member')
  on conflict (room_id, user_id) do update set display_name = excluded.display_name;
  return v_room_id;
end;
$$;

alter table public.family_rooms enable row level security;
alter table public.room_members enable row level security;
alter table public.media_items enable row level security;
alter table public.watch_progress enable row level security;
alter table public.saved_channels enable row level security;
alter table public.youtube_search_cache enable row level security;

create policy "rooms_select_member" on public.family_rooms for select using (public.is_room_member(id) or created_by = auth.uid());
create policy "rooms_insert_auth" on public.family_rooms for insert with check (auth.uid() = created_by);
create policy "members_select_same_room" on public.room_members for select using (public.is_room_member(room_id));
create policy "members_insert_self" on public.room_members for insert with check (auth.uid() = user_id);
create policy "media_select_member" on public.media_items for select using (public.is_room_member(room_id));
create policy "media_insert_member" on public.media_items for insert with check (public.is_room_member(room_id) and auth.uid() = added_by);
create policy "media_delete_owner_or_adder" on public.media_items for delete using (public.is_room_member(room_id) and auth.uid() = added_by);
create policy "progress_all_self" on public.watch_progress for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "channels_select_member" on public.saved_channels for select using (public.is_room_member(room_id));
create policy "channels_insert_member" on public.saved_channels for insert with check (public.is_room_member(room_id));
create policy "yt_cache_read_auth" on public.youtube_search_cache for select using (auth.role() = 'authenticated');
create policy "yt_cache_write_auth" on public.youtube_search_cache for insert with check (auth.role() = 'authenticated');
create policy "yt_cache_update_auth" on public.youtube_search_cache for update using (auth.role() = 'authenticated');

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on function public.is_room_member(uuid) to authenticated;
grant execute on function public.join_room_by_code(text, text) to authenticated;
