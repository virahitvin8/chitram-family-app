import { supabase } from '../lib/supabase';
import type { MediaItem, WatchProgressItem } from '../types/media';
import { normalizeMediaLink } from './linkNormalizer';

const LOCAL_VAULT_KEY = 'fp_local_vault_items';
const LOCAL_PROGRESS_KEY = 'fp_local_watch_progress';
const LOCAL_ROOM_KEY = 'fp_family_room_code';

export function getActiveRoomCode(): string {
  return localStorage.getItem(LOCAL_ROOM_KEY) || 'NGRK-FAMILY';
}

export function setActiveRoomCode(code: string): void {
  localStorage.setItem(LOCAL_ROOM_KEY, code.trim().toUpperCase() || 'NGRK-FAMILY');
}

export async function fetchVaultItems(): Promise<MediaItem[]> {
  const items: MediaItem[] = [];
  const seen = new Set<string>();

  // 1. Fetch from existing Chitram `movies` table for seamless backwards compatibility
  try {
    const { data } = await supabase
      .from('movies')
      .select('*')
      .order('uploadedAt', { ascending: false })
      .limit(100);

    if (data) {
      for (const m of data as any[]) {
        if (!m.videoUrl) continue;
        let normalized;
        try {
          normalized = normalizeMediaLink(m.videoUrl);
        } catch {
          continue;
        }
        const item: MediaItem = {
          id: String(m.id),
          title: m.title || 'Family Movie',
          teluguTitle: m.teluguTitle || undefined,
          sourceType: normalized.sourceType,
          sourceUrl: normalized.originalUrl,
          externalId: normalized.externalId,
          thumbnailUrl: m.poster || undefined,
          collection: m.category || m.genre || 'Movies',
          downloadable: Boolean(m.downloadable ?? normalized.downloadable),
          notes: m.actor ? `Cast: ${m.actor}` : undefined,
          createdAt: m.uploadedAt ? new Date(Number(m.uploadedAt)).toISOString() : undefined,
        };
        items.push(item);
        seen.add(item.id);
      }
    }
  } catch {}

  // 2. Merge local demo / custom vault items
  try {
    const raw = localStorage.getItem(LOCAL_VAULT_KEY);
    if (raw) {
      const localItems = JSON.parse(raw) as MediaItem[];
      for (const it of localItems) {
        if (!seen.has(it.id)) {
          items.unshift(it);
          seen.add(it.id);
        }
      }
    }
  } catch {}

  return items;
}

export async function addVaultItem(input: {
  title: string;
  teluguTitle?: string;
  url: string;
  collection?: string;
  thumbnailUrl?: string;
  notes?: string;
  addedBy?: string;
}): Promise<MediaItem> {
  const normalized = normalizeMediaLink(input.url);
  const id = `fp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const item: MediaItem = {
    id,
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

  // Save locally immediately
  try {
    const raw = localStorage.getItem(LOCAL_VAULT_KEY);
    const prev = raw ? (JSON.parse(raw) as MediaItem[]) : [];
    localStorage.setItem(LOCAL_VAULT_KEY, JSON.stringify([item, ...prev]));
  } catch {}

  // Sync to Supabase `movies` table so all family devices see it immediately
  try {
    await supabase.from('movies').insert({
      id: item.id,
      title: item.title,
      teluguTitle: item.teluguTitle || null,
      category: item.collection || 'Family',
      genre: item.collection || 'Family',
      poster: item.thumbnailUrl || null,
      videoUrl: item.sourceUrl,
      downloadable: item.downloadable,
      uploadedAt: Date.now(),
      quality: 'HD',
      year: new Date().getFullYear(),
    });
  } catch {}

  return item;
}

export async function deleteVaultItem(id: string): Promise<void> {
  try {
    const raw = localStorage.getItem(LOCAL_VAULT_KEY);
    if (raw) {
      const prev = JSON.parse(raw) as MediaItem[];
      localStorage.setItem(
        LOCAL_VAULT_KEY,
        JSON.stringify(prev.filter((it) => it.id !== id))
      );
    }
  } catch {}

  try {
    await supabase.from('movies').delete().eq('id', id);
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

  if (userName) {
    try {
      await supabase.from('playback_progress').upsert(
        {
          id: `${userName}_${item.id}`,
          user_name: userName,
          movie_id: item.id,
          progress_seconds: positionSeconds,
          duration_seconds: durationSeconds ?? null,
          last_watched: Date.now(),
        },
        { onConflict: 'id' }
      );
    } catch {}
  }
}
