import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { supabase } from '../lib/supabase';
import type { FamilyMemberDirectory } from '../types/chat';

export interface PersistedUserProfile {
  name: string;
  avatarEmoji: string;
  avatarUrl?: string;
  contactInfo?: string;
  deviceId: string;
  lat?: number;
  lng?: number;
  updatedAt?: number;
}

export const PRESET_AVATARS = {
  men: ['👑', '🦁', '🦅', '🧭', '🛡️'],
  women: ['🌸', '🌹', '🌺', '🪷', '🦋'],
  universal: ['✨', '🌟'],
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
  const now = Date.now();
  const basePayload = {
    name: cleanName,
    avatar_emoji: profile.avatarEmoji || '✨',
    last_seen: now,
  };

  try {
    const extendedPayload: Record<string, unknown> = { ...basePayload };
    if (profile.avatarUrl !== undefined) extendedPayload.avatar_url = profile.avatarUrl;
    if (profile.contactInfo !== undefined) extendedPayload.contact_info = profile.contactInfo;
    if (profile.lat !== undefined) extendedPayload.lat = profile.lat;
    if (profile.lng !== undefined) extendedPayload.lng = profile.lng;

    const { error } = await supabase
      .from('family_users')
      .upsert(extendedPayload, { onConflict: 'name' });

    if (error) {
      // Fallback for DBs that only have the base family_users columns
      await supabase.from('family_users').upsert(basePayload, { onConflict: 'name' });
    }
  } catch {}
}

export async function saveAndPersistProfile(input: {
  name: string;
  avatarEmoji?: string;
  avatarUrl?: string;
  contactInfo?: string;
  lat?: number;
  lng?: number;
}): Promise<PersistedUserProfile> {
  const existing = getLocalProfile();
  const profile: PersistedUserProfile = {
    name: input.name.trim(),
    avatarEmoji: input.avatarEmoji || existing?.avatarEmoji || '✨',
    avatarUrl: input.avatarUrl !== undefined ? input.avatarUrl : existing?.avatarUrl,
    contactInfo: input.contactInfo !== undefined ? input.contactInfo : existing?.contactInfo,
    deviceId: existing?.deviceId || getOrCreateDeviceId(),
    lat: input.lat !== undefined ? input.lat : existing?.lat,
    lng: input.lng !== undefined ? input.lng : existing?.lng,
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
            localStorage.setItem(AVATAR_EMOJI_KEY, parsed.avatarEmoji || '✨');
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

export async function fetchRegisteredFamilyUsers(): Promise<FamilyMemberDirectory[]> {
  try {
    const { data, error } = await supabase
      .from('family_users')
      .select('*')
      .order('last_seen', { ascending: false });

    if (!error && data) {
      const now = Date.now();
      return data
        .filter((row: any) => typeof row.name === 'string' && row.name.trim().length > 0)
        .map((row: any) => {
          const lastSeen = Number(row.last_seen) || 0;
          return {
            name: String(row.name).trim(),
            surname: row.family_surname || undefined,
            avatarEmoji: row.avatar_emoji || String(row.name).trim()[0]?.toUpperCase() || '👤',
            avatarUrl: row.avatar_url || undefined,
            lastSeen,
            isOnline: now - lastSeen < 120000,
            lat: typeof row.lat === 'number' ? row.lat : undefined,
            lng: typeof row.lng === 'number' ? row.lng : undefined,
          };
        });
    }
  } catch {}
  return [];
}
