import { supabase, ensureAnonymousAuth } from '../lib/supabase';

export interface UserFamilyRoom {
  id: string;
  name: string;
  inviteCode: string;
  role: 'owner' | 'member';
  joinedAt: string;
  localOnly?: boolean;
}

const ACTIVE_ROOM_LS = 'fp_active_room_v2';
const MY_ROOMS_LS = 'fp_my_family_rooms_v2';

function readLocalRooms(): UserFamilyRoom[] {
  try {
    const raw = localStorage.getItem(MY_ROOMS_LS);
    return raw ? (JSON.parse(raw) as UserFamilyRoom[]) : [];
  } catch {
    return [];
  }
}

function writeLocalRooms(rooms: UserFamilyRoom[]): void {
  try {
    localStorage.setItem(MY_ROOMS_LS, JSON.stringify(rooms));
  } catch {}
}

export function getStoredActiveRoom(): UserFamilyRoom | null {
  try {
    const raw = localStorage.getItem(ACTIVE_ROOM_LS);
    return raw ? (JSON.parse(raw) as UserFamilyRoom) : null;
  } catch {
    return null;
  }
}

export function setStoredActiveRoom(room: UserFamilyRoom | null): void {
  try {
    if (!room) {
      localStorage.removeItem(ACTIVE_ROOM_LS);
    } else {
      localStorage.setItem(ACTIVE_ROOM_LS, JSON.stringify(room));
      const existing = readLocalRooms().filter((r) => r.id !== room.id);
      writeLocalRooms([room, ...existing]);
    }
  } catch {}
}

export async function listMyFamilyRooms(): Promise<UserFamilyRoom[]> {
  const uid = await ensureAnonymousAuth();
  const localRooms = readLocalRooms();
  if (!uid) return localRooms;

  try {
    const { data, error } = await supabase
      .from('room_members')
      .select('room_id, role, joined_at, family_rooms(id, name, invite_code)')
      .eq('user_id', uid)
      .order('joined_at', { ascending: false });

    if (!error && Array.isArray(data) && data.length > 0) {
      const mapped: UserFamilyRoom[] = data
        .filter((row: any) => row.family_rooms)
        .map((row: any) => ({
          id: String(row.family_rooms.id),
          name: String(row.family_rooms.name || 'Family Room'),
          inviteCode: String(row.family_rooms.invite_code || ''),
          role: row.role === 'owner' ? 'owner' : 'member',
          joinedAt: String(row.joined_at || new Date().toISOString()),
          localOnly: false,
        }));
      writeLocalRooms(mapped);
      return mapped;
    }
  } catch {}

  return localRooms;
}

export async function createFamilyRoom(input: {
  roomName: string;
  displayName: string;
  customCode?: string;
}): Promise<UserFamilyRoom> {
  const uid = await ensureAnonymousAuth();
  const cleanRoomName = input.roomName.trim() || 'My Family';
  const cleanDisplayName = input.displayName.trim() || 'Family Owner';

  if (uid) {
    // Primary hardened RPC (003 migration)
    const { data, error } = await supabase.rpc('create_family_room_secure', {
      p_room_name: cleanRoomName,
      p_display_name: cleanDisplayName,
      p_invite_code: input.customCode?.trim() || null,
    });

    if (!error && Array.isArray(data) && data.length > 0) {
      const row = data[0] as any;
      const room: UserFamilyRoom = {
        id: String(row.room_id),
        name: String(row.room_name || cleanRoomName),
        inviteCode: String(row.invite_code || ''),
        role: 'owner',
        joinedAt: new Date().toISOString(),
        localOnly: false,
      };
      setStoredActiveRoom(room);
      return room;
    }

    // Fallback for environments that only applied 001_init.sql
    const fallbackCode = (
      input.customCode?.trim() ||
      `FAM-${Math.random().toString(36).slice(2, 7)}`
    ).toUpperCase();
    const { data: roomRow, error: insErr } = await supabase
      .from('family_rooms')
      .insert({
        name: cleanRoomName,
        invite_code: fallbackCode,
        created_by: uid,
      })
      .select('id, name, invite_code, created_at')
      .single();

    if (!insErr && roomRow) {
      await supabase.from('room_members').upsert({
        room_id: roomRow.id,
        user_id: uid,
        display_name: cleanDisplayName,
        role: 'owner',
      });
      const room: UserFamilyRoom = {
        id: String(roomRow.id),
        name: String(roomRow.name),
        inviteCode: String(roomRow.invite_code),
        role: 'owner',
        joinedAt: String(roomRow.created_at),
        localOnly: false,
      };
      setStoredActiveRoom(room);
      return room;
    }
  }

  // Offline / explicit local-demo fallback (clearly marked localOnly)
  const localRoom: UserFamilyRoom = {
    id: `local_${Date.now()}`,
    name: cleanRoomName,
    inviteCode: (input.customCode?.trim() || `LOC-${Math.random().toString(36).slice(2, 6)}`).toUpperCase(),
    role: 'owner',
    joinedAt: new Date().toISOString(),
    localOnly: true,
  };
  setStoredActiveRoom(localRoom);
  return localRoom;
}

export async function joinFamilyRoomByInvite(input: {
  inviteCode: string;
  displayName: string;
}): Promise<UserFamilyRoom> {
  const uid = await ensureAnonymousAuth();
  const cleanCode = input.inviteCode.trim().toUpperCase();
  const cleanName = input.displayName.trim() || 'Family Member';
  if (cleanCode.length < 4) {
    throw new Error('Enter a valid family invite code (at least 4 characters).');
  }
  if (!uid) {
    throw new Error('Cannot join remote family room offline. Check your connection.');
  }

  const { data: roomId, error } = await supabase.rpc('join_room_by_code', {
    p_code: cleanCode,
    p_display_name: cleanName,
  });

  if (error || !roomId) {
    throw new Error(error?.message || 'Invite code not found or expired.');
  }

  const { data: roomRow } = await supabase
    .from('family_rooms')
    .select('id, name, invite_code, created_at')
    .eq('id', roomId)
    .maybeSingle();

  const { count: memberCount } = await supabase
    .from('room_members')
    .select('user_id', { count: 'exact', head: true })
    .eq('room_id', roomId);

  if (typeof memberCount === 'number' && memberCount > 20) {
    throw new Error('This family room already reached the maximum of 20 members.');
  }

  const joined: UserFamilyRoom = {
    id: String(roomId),
    name: String(roomRow?.name || 'Family Room'),
    inviteCode: String(roomRow?.invite_code || cleanCode),
    role: 'member',
    joinedAt: new Date().toISOString(),
    localOnly: false,
  };
  setStoredActiveRoom(joined);
  return joined;
}

export async function renameFamilyRoom(roomId: string, newName: string): Promise<UserFamilyRoom | null> {
  const clean = newName.trim();
  if (!clean) return null;
  if (!roomId.startsWith('local_')) {
    const { error } = await supabase
      .from('family_rooms')
      .update({ name: clean })
      .eq('id', roomId);
    if (error) throw new Error(error.message);
  }
  const cur = getStoredActiveRoom();
  if (cur && cur.id === roomId) {
    const updated = { ...cur, name: clean };
    setStoredActiveRoom(updated);
    return updated;
  }
  return null;
}

export async function generateScopedInviteCode(roomId: string, maxUses = 15, daysValid = 14): Promise<string> {
  const uid = await ensureAnonymousAuth();
  if (!uid) throw new Error('Sign in required to create an invite.');

  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const rawCode = `FP-${Array.from(bytes, (b) => b.toString(36).toUpperCase().padStart(2, '0'))
    .join('')
    .slice(0, 6)}`;

  const digestBuf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(rawCode));
  const codeHash = Array.from(new Uint8Array(digestBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  const expiresAt = new Date(Date.now() + daysValid * 86400_000).toISOString();
  const { error } = await supabase.from('family_invites').insert({
    room_id: roomId,
    code_hash: codeHash,
    code_hint: `${rawCode.slice(0, 5)}***`,
    expires_at: expiresAt,
    max_uses: maxUses,
    created_by: uid,
  });

  if (error) {
    throw new Error(error.message || 'Only the family room owner can create invite codes.');
  }
  return rawCode;
}

export async function logFamilyActivity(input: {
  roomId?: string | null;
  actorName: string;
  eventType: 'message' | 'story' | 'call' | 'media' | 'member' | 'game';
  title: string;
  targetTab?: string;
}): Promise<void> {
  if (!input.roomId || input.roomId.startsWith('local_')) return;
  try {
    const uid = await ensureAnonymousAuth();
    await supabase.from('family_activity_events').insert({
      room_id: input.roomId,
      actor_id: uid,
      actor_name: input.actorName,
      event_type: input.eventType,
      title: input.title.slice(0, 140),
      target_tab: input.targetTab || null,
    });
  } catch {}
}

export async function signOutFromFamilyPlayer(): Promise<void> {
  try {
    await supabase.auth.signOut();
  } catch {}
  const keysToClear = [
    'fp_user_onboarded_v1',
    'fp_user_profile_v1',
    'fp_active_room_v2',
    'fp_my_family_rooms_v2',
    'fp_local_chat_messages_v1',
    'fp_chat_last_read_v1',
    'fp_family_map_pins_v1',
    'fp_avatar_emoji',
    'fp_avatar_url',
    'chitram_user',
    'chitram_watchlater',
    'chitram_favorites',
  ];
  for (const k of keysToClear) {
    try {
      localStorage.removeItem(k);
    } catch {}
  }
}
