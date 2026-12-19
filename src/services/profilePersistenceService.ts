import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { ensureAnonymousAuth, supabase } from '../lib/supabase';
import type { FamilyMemberDirectory } from '../types/chat';

export interface PersistedUserProfile {
  userId?: string;
  name: string;
  avatarEmoji: string;
  avatarUrl?: string;
  deviceId: string;
  updatedAt?: number;
}

export const PRESET_AVATARS = {
  men: ['👑', '🦁', '🦅', '🧭', '🛡️'],
  women: ['🌸', '🌹', '🌺', '🪷', '🦋'],
  universal: ['🌿', '✨'],
} as const;

export const ALL_PRESET_AVATARS: string[] = [
  ...PRESET_AVATARS.men,
  ...PRESET_AVATARS.women,
  ...PRESET_AVATARS.universal,
];

const PROFILE_LS_KEY = 'fp_user_profile_v1';
const DEVICE_ID_KEY = 'fp_device_id';
const AVATAR_EMOJI_KEY = 'fp_avatar_emoji';
const AVATAR_URL_KEY = 'fp_avatar_url';
const NATIVE_PROFILE_PATH = 'FamilyPlayer/user-profile.json';

export function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_KEY);
    if (existing) return existing;
    const created = `dev_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(DEVICE_ID_KEY, created);
    return created;
  } catch {
    return `dev_${Date.now()}`;
  }
}

export function getLocalProfile(): PersistedUserProfile | null {
  try {
    const raw = localStorage.getItem(PROFILE_LS_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PersistedUserProfile;
  } catch {
    return null;
  }
}

export async function syncUserToSupabase(
  profile: Partial<PersistedUserProfile> & { name: string }
): Promise<void> {
  const cleanName = profile.name.trim();
  if (!cleanName) return;
  const uid = await ensureAnonymousAuth();
  if (!uid) return;

  try {
    await supabase.from('member_profiles').upsert(
      {
        user_id: uid,
        display_name: cleanName,
        avatar_emoji: profile.avatarEmoji || '🌿',
        avatar_url: profile.avatarUrl || null,
        last_seen: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );
  } catch {}
}

export async function saveAndPersistProfile(input: {
  name: string;
  avatarEmoji?: string;
  avatarUrl?: string;
}): Promise<PersistedUserProfile> {
  const existing = getLocalProfile();
  const uid = (await ensureAnonymousAuth()) || existing?.userId;
  const profile: PersistedUserProfile = {
    userId: uid,
    name: input.name.trim(),
    avatarEmoji: input.avatarEmoji || existing?.avatarEmoji || '🌿',
    avatarUrl: input.avatarUrl !== undefined ? input.avatarUrl : existing?.avatarUrl,
    deviceId: existing?.deviceId || getOrCreateDeviceId(),
    updatedAt: Date.now(),
  };

  try {
    localStorage.setItem(PROFILE_LS_KEY, JSON.stringify(profile));
    localStorage.setItem(AVATAR_EMOJI_KEY, profile.avatarEmoji);
    localStorage.setItem(AVATAR_URL_KEY, profile.avatarUrl || '');
  } catch {}

  if (Capacitor.isNativePlatform()) {
    try {
      await Filesystem.writeFile({
        path: NATIVE_PROFILE_PATH,
        data: JSON.stringify(profile),
        directory: Directory.Documents,
        encoding: Encoding.UTF8,
        recursive: true,
      });
    } catch {}
  }

  await syncUserToSupabase(profile);
  return profile;
}

export async function restoreProfileOnBoot(): Promise<PersistedUserProfile | null> {
  const local = getLocalProfile();
  if (local?.name) {
    syncUserToSupabase(local);
    return local;
  }

  if (Capacitor.isNativePlatform()) {
    try {
      const res = await Filesystem.readFile({
        path: NATIVE_PROFILE_PATH,
        directory: Directory.Documents,
        encoding: Encoding.UTF8,
      });
      if (typeof res.data === 'string' && res.data.trim()) {
        const parsed = JSON.parse(res.data) as PersistedUserProfile;
        if (parsed?.name) {
          try {
            localStorage.setItem(PROFILE_LS_KEY, JSON.stringify(parsed));
            localStorage.setItem(AVATAR_EMOJI_KEY, parsed.avatarEmoji || '🌿');
            localStorage.setItem(AVATAR_URL_KEY, parsed.avatarUrl || '');
            if (parsed.deviceId) localStorage.setItem(DEVICE_ID_KEY, parsed.deviceId);
          } catch {}
          syncUserToSupabase(parsed);
          return parsed;
        }
      }
    } catch {}
  }

  return null;
}

/**
 * Queries ONLY authenticated same-family members for the active roomId.
 * Returns empty if no active remote roomId is selected (no global directory leak).
 */
export async function fetchRegisteredFamilyUsers(roomId?: string): Promise<FamilyMemberDirectory[]> {
  if (!roomId || roomId.startsWith('local_')) {
    return [];
  }

  try {
    const uid = await ensureAnonymousAuth();
    if (!uid) return [];

    const { data: members, error: mErr } = await supabase
      .from('room_members')
      .select('user_id, display_name, joined_at')
      .eq('room_id', roomId);

    if (mErr || !Array.isArray(members) || members.length === 0) {
      return [];
    }

    const userIds = members.map((m: any) => m.user_id).filter(Boolean);
    const { data: profiles } = await supabase
      .from('member_profiles')
      .select('user_id, display_name, avatar_emoji, avatar_url, last_seen, show_presence')
      .in('user_id', userIds);

    const profileMap = new Map<string, any>();
    for (const p of profiles || []) {
      profileMap.set(String(p.user_id), p);
    }

    const now = Date.now();
    return members.map((m: any) => {
      const p = profileMap.get(String(m.user_id));
      const name = String(p?.display_name || m.display_name || 'Family Member').trim();
      const lastSeenMs = p?.last_seen ? new Date(p.last_seen).getTime() : Date.parse(m.joined_at || '') || 0;
      const showPresence = p?.show_presence !== false;
      return {
        userId: String(m.user_id),
        roomId,
        name,
        avatarEmoji: p?.avatar_emoji || '🌿',
        avatarUrl: p?.avatar_url || undefined,
        lastSeen: lastSeenMs,
        isOnline: showPresence && now - lastSeenMs < 120_000,
      };
    });
  } catch {
    return [];
  }
}
