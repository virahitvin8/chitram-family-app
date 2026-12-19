import { supabase, ensureAnonymousAuth } from '../lib/supabase';
import { getStoredActiveRoom, logFamilyActivity } from './familyRoomService';

export interface FamilyStory {
  id: string;
  room_id: string;
  owner_id: string;
  author_name: string;
  media_type: 'image' | 'video' | 'audio';
  storage_path: string;
  signedUrl?: string;
  caption?: string | null;
  duration_seconds?: number | null;
  created_at: string;
  expires_at: string;
}

const LOCAL_STORIES_KEY = 'fp_local_stories_7d_v1';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function readLocalStories(roomId: string): FamilyStory[] {
  try {
    const raw = localStorage.getItem(`${LOCAL_STORIES_KEY}_${roomId}`);
    const all = raw ? (JSON.parse(raw) as FamilyStory[]) : [];
    const now = Date.now();
    const fresh = all.filter((s) => new Date(s.expires_at).getTime() > now);
    if (fresh.length !== all.length) {
      localStorage.setItem(`${LOCAL_STORIES_KEY}_${roomId}`, JSON.stringify(fresh));
    }
    return fresh;
  } catch {
    return [];
  }
}

export async function fetchFamilyStories(roomIdInput?: string): Promise<FamilyStory[]> {
  const roomId = roomIdInput || getStoredActiveRoom()?.id || '';
  if (!roomId) return [];

  if (roomId.startsWith('local_')) {
    return readLocalStories(roomId);
  }

  try {
    const uid = await ensureAnonymousAuth();
    if (!uid) return readLocalStories(roomId);

    const nowIso = new Date().toISOString();
    const { data, error } = await supabase
      .from('family_stories')
      .select('*')
      .eq('room_id', roomId)
      .gt('expires_at', nowIso)
      .order('created_at', { ascending: false })
      .limit(40);

    if (error || !Array.isArray(data)) {
      return readLocalStories(roomId);
    }

    const withUrls = await Promise.all(
      data.map(async (row: any): Promise<FamilyStory> => {
        let signedUrl: string | undefined;
        try {
          const { data: sData } = await supabase.storage
            .from('stories')
            .createSignedUrl(row.storage_path, 3600);
          signedUrl = sData?.signedUrl;
        } catch {}

        return {
          id: String(row.id),
          room_id: String(row.room_id),
          owner_id: String(row.owner_id),
          author_name: String(row.author_name || 'Family Member'),
          media_type: row.media_type,
          storage_path: String(row.storage_path),
          signedUrl,
          caption: row.caption || null,
          duration_seconds: row.duration_seconds || null,
          created_at: String(row.created_at),
          expires_at: String(row.expires_at),
        };
      })
    );

    return withUrls;
  } catch {
    return readLocalStories(roomId);
  }
}

export async function uploadFamilyStory(input: {
  file: Blob;
  fileName: string;
  mediaType: 'image' | 'video' | 'audio';
  caption?: string;
  durationSeconds?: number;
  authorName: string;
  onProgress?: (pct: number) => void;
}): Promise<FamilyStory> {
  const activeRoom = getStoredActiveRoom();
  const roomId = activeRoom?.id || '';
  if (!roomId) {
    throw new Error('Join or create a Family Room first before posting a story.');
  }

  if (input.mediaType === 'video' && input.durationSeconds && input.durationSeconds > 62) {
    throw new Error('Family Story clips must be 60 seconds or shorter.');
  }
  if (input.file.size > 45 * 1024 * 1024) {
    throw new Error('File must be under 45 MB for fast mobile playback.');
  }

  const uid = (await ensureAnonymousAuth()) || 'local-user';
  const storyId =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `st_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

  const ext = input.fileName.split('.').pop()?.replace(/[^a-z0-9]/gi, '') || (
    input.mediaType === 'video' ? 'mp4' : input.mediaType === 'audio' ? 'webm' : 'jpg'
  );
  const storagePath = `${roomId}/${uid}/${storyId}.${ext}`;
  const createdAt = new Date().toISOString();
  const expiresAt = new Date(Date.now() + SEVEN_DAYS_MS).toISOString();

  input.onProgress?.(20);

  if (roomId.startsWith('local_') || uid === 'local-user') {
    const reader = new FileReader();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed reading story file'));
      reader.readAsDataURL(input.file);
    });
    const localStory: FamilyStory = {
      id: storyId,
      room_id: roomId,
      owner_id: uid,
      author_name: input.authorName,
      media_type: input.mediaType,
      storage_path: storagePath,
      signedUrl: dataUrl,
      caption: input.caption || null,
      duration_seconds: input.durationSeconds || null,
      created_at: createdAt,
      expires_at: expiresAt,
    };
    const prev = readLocalStories(roomId);
    localStorage.setItem(`${LOCAL_STORIES_KEY}_${roomId}`, JSON.stringify([localStory, ...prev].slice(0, 20)));
    input.onProgress?.(100);
    return localStory;
  }

  const { error: upErr } = await supabase.storage.from('stories').upload(storagePath, input.file, {
    upsert: false,
    cacheControl: '3600',
  });
  if (upErr) {
    throw new Error(`Storage upload failed: ${upErr.message}`);
  }

  input.onProgress?.(75);

  const { data: inserted, error: dbErr } = await supabase
    .from('family_stories')
    .insert({
      id: storyId,
      room_id: roomId,
      owner_id: uid,
      author_name: input.authorName,
      media_type: input.mediaType,
      storage_path: storagePath,
      caption: input.caption?.trim() || null,
      duration_seconds: input.durationSeconds ? Math.round(input.durationSeconds) : null,
      expires_at: expiresAt,
    })
    .select('*')
    .single();

  if (dbErr) {
    // Cleanup orphaned upload immediately
    await supabase.storage.from('stories').remove([storagePath]).catch(() => {});
    throw new Error(dbErr.message);
  }

  const { data: sData } = await supabase.storage.from('stories').createSignedUrl(storagePath, 3600);
  await logFamilyActivity({
    roomId,
    actorName: input.authorName,
    eventType: 'story',
    title: `${input.authorName} posted a ${input.mediaType} story (7d)`,
    targetTab: 'stories',
  });

  input.onProgress?.(100);
  return {
    ...(inserted as FamilyStory),
    signedUrl: sData?.signedUrl,
  };
}

export async function deleteFamilyStory(story: FamilyStory): Promise<void> {
  if (story.room_id.startsWith('local_')) {
    const prev = readLocalStories(story.room_id).filter((s) => s.id !== story.id);
    localStorage.setItem(`${LOCAL_STORIES_KEY}_${story.room_id}`, JSON.stringify(prev));
    return;
  }
  await supabase.from('family_stories').delete().eq('id', story.id);
  await supabase.storage.from('stories').remove([story.storage_path]).catch(() => {});
}

export function formatRemainingDays(expiresAt: string): string {
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return 'Expired';
  const hours = Math.floor(diff / 3600_000);
  if (hours < 24) return `${hours}h left`;
  return `${Math.ceil(hours / 24)}d left`;
}
