import { supabase, ensureAnonymousAuth } from '../lib/supabase';
import type { MediaItem, WatchProgressItem } from '../types/media';
import { normalizeMediaLink } from './linkNormalizer';
import { getStoredActiveRoom, logFamilyActivity } from './familyRoomService';

const LOCAL_VAULT_KEY = 'fp_vault_items_v2';
const LOCAL_PROGRESS_KEY = 'fp_watch_progress_v1';

// Catalogue rule: retain only authorized ENE REPEAT fallback; remove legacy sample items
const APPROVED_LEGACY_MOVIE_TITLES = new Set(['ene repeat', 'e and e repeat']);

export function getActiveRoomCode(): string {
  return getStoredActiveRoom()?.inviteCode || localStorage.getItem('fp_family_room_code') || '';
}

export function setActiveRoomCode(code: string): void {
  localStorage.setItem('fp_family_room_code', code.trim().toUpperCase());
}

export async function fetchVaultItems(): Promise<MediaItem[]> {
  const activeRoom = getStoredActiveRoom();
  const roomId = activeRoom?.id;
  const uid = await ensureAnonymousAuth();

  // 1. Primary path: room-scoped media_items with private vs family visibility enforced by RLS
  if (roomId && !roomId.startsWith('local_') && uid) {
    try {
      const { data, error } = await supabase
        .from('media_items')
        .select('*')
        .eq('room_id', roomId)
        .order('created_at', { ascending: false })
        .limit(100);

      if (!error && Array.isArray(data)) {
        const scopedItems: MediaItem[] = data
          .filter((r: any) => typeof r.source_url === 'string' && r.source_url.startsWith('http'))
          .map((r: any) => ({
            id: String(r.id),
            roomId: String(r.room_id),
            visibility: r.visibility === 'private' ? 'private' : 'family',
            title: String(r.title || 'Untitled'),
            sourceType: r.source_type,
            sourceUrl: r.source_url,
            externalId: r.external_id || undefined,
            thumbnailUrl: r.thumbnail_url || undefined,
            collection: r.collection || 'Movies',
            minAgeProfile: r.min_age_profile || '0-8',
            downloadable: Boolean(r.downloadable),
            notes: r.notes || undefined,
            createdAt: r.created_at,
            addedBy: r.added_by || undefined,
          }));

        // Also fetch approved remaining legacy title (ENE REPEAT) so owner's movie remains accessible during transition
        const { data: legacyMovies } = await supabase
          .from('movies')
          .select('*')
          .order('uploadedAt', { ascending: false })
          .limit(20);

        const approvedLegacy = (legacyMovies || [])
          .filter(
            (m: any) =>
              typeof m.videoUrl === 'string' &&
              m.videoUrl.startsWith('http') &&
              APPROVED_LEGACY_MOVIE_TITLES.has(String(m.title || '').trim().toLowerCase())
          )
          .map((row: any): MediaItem => {
            let normalized;
            try {
              normalized = normalizeMediaLink(row.videoUrl);
            } catch {
              normalized = { sourceType: 'direct_video' as const, downloadable: true };
            }
            return {
              id: String(row.id),
              roomId,
              visibility: 'family',
              title: row.title || 'ENE REPEAT',
              teluguTitle: row.teluguTitle || undefined,
              sourceType: normalized.sourceType,
              sourceUrl: row.videoUrl,
              externalId: normalized.externalId,
              thumbnailUrl: row.poster || undefined,
              collection: row.category || row.genre || 'Movies',
              downloadable: normalized.downloadable,
              notes: normalized.note,
              createdAt: row.uploadedAt ? new Date(Number(row.uploadedAt)).toISOString() : undefined,
            };
          });

        const merged = [...scopedItems, ...approvedLegacy.filter((a) => !scopedItems.some((s) => s.id === a.id))];
        try {
          localStorage.setItem(`${LOCAL_VAULT_KEY}_${roomId}`, JSON.stringify(merged));
        } catch {}
        return merged;
      }
    } catch {}
  }

  // 2. Fallback: local room store or approved ENE REPEAT row
  try {
    const raw = localStorage.getItem(roomId ? `${LOCAL_VAULT_KEY}_${roomId}` : LOCAL_VAULT_KEY);
    if (raw) return JSON.parse(raw) as MediaItem[];
  } catch {}

  try {
    const { data } = await supabase.from('movies').select('*').limit(10);
    if (Array.isArray(data)) {
      return data
        .filter((m: any) => APPROVED_LEGACY_MOVIE_TITLES.has(String(m.title || '').trim().toLowerCase()))
        .map((row: any) => {
          const normalized = normalizeMediaLink(row.videoUrl);
          return {
            id: String(row.id),
            visibility: 'family' as const,
            title: row.title || 'ENE REPEAT',
            teluguTitle: row.teluguTitle || undefined,
            sourceType: normalized.sourceType,
            sourceUrl: row.videoUrl,
            externalId: normalized.externalId,
            thumbnailUrl: row.poster || undefined,
            collection: row.category || 'Movies',
            downloadable: normalized.downloadable,
            notes: normalized.note,
          };
        });
    }
  } catch {}

  return [];
}

export async function addVaultItem(input: {
  title: string;
  teluguTitle?: string;
  url: string;
  collection?: string;
  thumbnailUrl?: string;
  notes?: string;
  addedBy?: string;
  visibility?: 'family' | 'private';
}): Promise<MediaItem> {
  const normalized = normalizeMediaLink(input.url);
  const activeRoom = getStoredActiveRoom();
  const roomId = activeRoom?.id;
  const uid = await ensureAnonymousAuth();
  const visibility = input.visibility === 'private' ? 'private' : 'family';

  const id =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `fp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const item: MediaItem = {
    id,
    roomId,
    visibility,
    title: input.title.trim() || 'Untitled Media',
    teluguTitle: input.teluguTitle?.trim() || undefined,
    sourceType: normalized.sourceType,
    sourceUrl: normalized.originalUrl,
    externalId: normalized.externalId,
    thumbnailUrl:
      input.thumbnailUrl?.trim() ||
      (normalized.externalId && normalized.sourceType.startsWith('youtube')
        ? `https://i.ytimg.com/vi/${normalized.externalId}/hqdefault.jpg`
        : undefined),
    collection: input.collection || 'Movies',
    downloadable: normalized.downloadable,
    notes: input.notes?.trim() || normalized.note,
    createdAt: new Date().toISOString(),
    addedBy: input.addedBy,
  };

  try {
    const key = roomId ? `${LOCAL_VAULT_KEY}_${roomId}` : LOCAL_VAULT_KEY;
    const raw = localStorage.getItem(key);
    const prev = raw ? (JSON.parse(raw) as MediaItem[]) : [];
    localStorage.setItem(key, JSON.stringify([item, ...prev]));
  } catch {}

  if (roomId && !roomId.startsWith('local_') && uid) {
    const dbSourceType =
      normalized.sourceType === 'external_transfer' ? 'direct_video' : normalized.sourceType;
    const { error: insErr } = await supabase.from('media_items').insert({
      id: item.id,
      room_id: roomId,
      added_by: uid,
      title: item.title,
      source_type: dbSourceType,
      source_url: item.sourceUrl,
      external_id: item.externalId || null,
      thumbnail_url: item.thumbnailUrl || null,
      collection: item.collection || 'Movies',
      visibility,
      downloadable: item.downloadable,
      notes: item.notes || null,
    });
    if (insErr && /visibility/i.test(insErr.message || '')) {
      await supabase.from('media_items').insert({
        id: item.id,
        room_id: roomId,
        added_by: uid,
        title: item.title,
        source_type: dbSourceType,
        source_url: item.sourceUrl,
        external_id: item.externalId || null,
        thumbnail_url: item.thumbnailUrl || null,
        collection: item.collection || 'Movies',
        downloadable: item.downloadable,
        notes: item.notes || null,
      });
    }

    if (visibility === 'family') {
      await logFamilyActivity({
        roomId,
        actorName: input.addedBy || 'Family Member',
        eventType: 'media',
        title: `${input.addedBy || 'Member'} added "${item.title}" to Family Vault`,
        targetTab: 'vault',
      });
    }
  }

  return item;
}

export async function uploadVaultVideoFile(file: File, roomId?: string): Promise<string> {
  await ensureAnonymousAuth();
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, '_').slice(-64);
  const folder = roomId && !roomId.startsWith('local_') ? roomId : 'shared';
  const objectPath = `${folder}/${Date.now()}-${safeName}`;
  const { error } = await supabase.storage
    .from('vault-media')
    .upload(objectPath, file, {
      contentType: file.type || 'video/mp4',
      upsert: false,
    });
  if (error) {
    throw new Error(error.message || 'Failed to upload video file to Family Vault.');
  }
  const { data } = supabase.storage.from('vault-media').getPublicUrl(objectPath);
  return data.publicUrl;
}

export async function deleteVaultItem(id: string): Promise<void> {
  const roomId = getStoredActiveRoom()?.id;
  try {
    const key = roomId ? `${LOCAL_VAULT_KEY}_${roomId}` : LOCAL_VAULT_KEY;
    const raw = localStorage.getItem(key);
    if (raw) {
      const prev = JSON.parse(raw) as MediaItem[];
      localStorage.setItem(key, JSON.stringify(prev.filter((it) => it.id !== id)));
    }
  } catch {}

  try {
    await supabase.from('media_items').delete().eq('id', id);
  } catch {}
}

export function getLocalWatchProgress(): WatchProgressItem[] {
  try {
    const raw = localStorage.getItem(LOCAL_PROGRESS_KEY);
    return raw ? (JSON.parse(raw) as WatchProgressItem[]) : [];
  } catch {
    return [];
  }
}

export async function saveWatchProgress(
  userName: string,
  item: MediaItem,
  positionSeconds: number,
  durationSeconds?: number
): Promise<void> {
  if (positionSeconds < 5) return;
  const mediaKey = item.externalId ? `yt:${item.externalId}` : item.id;
  const entry: WatchProgressItem = {
    mediaKey,
    title: item.title,
    thumbnailUrl: item.thumbnailUrl,
    sourceType: item.sourceType,
    sourceUrl: item.sourceUrl,
    positionSeconds,
    durationSeconds,
    updatedAt: new Date().toISOString(),
  };

  try {
    const prev = getLocalWatchProgress().filter((p) => p.mediaKey !== mediaKey);
    localStorage.setItem(LOCAL_PROGRESS_KEY, JSON.stringify([entry, ...prev].slice(0, 30)));
  } catch {}

  const uid = await ensureAnonymousAuth();
  if (uid) {
    try {
      await supabase.from('watch_progress').upsert(
        {
          user_id: uid,
          media_key: mediaKey,
          title: item.title,
          thumbnail_url: item.thumbnailUrl || null,
          source_type: item.sourceType,
          source_url: item.sourceUrl,
          position_seconds: positionSeconds,
          duration_seconds: durationSeconds ?? null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,media_key' }
      );
    } catch {}
  }
}
