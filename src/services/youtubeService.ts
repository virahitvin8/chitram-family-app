import { supabase } from '../lib/supabase';
import type { MediaItem } from '../types/media';
import { normalizeMediaLink } from './linkNormalizer';

const CUSTOM_YT_KEY_LS = 'fp_custom_youtube_api_key';
const LOCAL_YT_CACHE_LS = 'fp_yt_search_cache';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

export function getYouTubeApiKey(): string {
  const local = localStorage.getItem(CUSTOM_YT_KEY_LS)?.trim();
  if (local) return local;
  return (import.meta.env.VITE_YOUTUBE_API_KEY as string | undefined)?.trim() || '';
}

export function setCustomYouTubeApiKey(key: string): void {
  if (key.trim()) {
    localStorage.setItem(CUSTOM_YT_KEY_LS, key.trim());
  } else {
    localStorage.removeItem(CUSTOM_YT_KEY_LS);
  }
}

export interface YouTubeSearchResponse {
  items: MediaItem[];
  fromCache: boolean;
  quotaExceeded?: boolean;
  errorNote?: string;
}

function readLocalCache(cacheKey: string): MediaItem[] | null {
  try {
    const raw = localStorage.getItem(LOCAL_YT_CACHE_LS);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, { expiresAt: number; items: MediaItem[] }>;
    const hit = map[cacheKey];
    if (hit && hit.expiresAt > Date.now()) return hit.items;
  } catch {}
  return null;
}

function writeLocalCache(cacheKey: string, items: MediaItem[]): void {
  try {
    const raw = localStorage.getItem(LOCAL_YT_CACHE_LS);
    const map = raw ? (JSON.parse(raw) as Record<string, { expiresAt: number; items: MediaItem[] }>) : {};
    map[cacheKey] = { expiresAt: Date.now() + CACHE_TTL_MS, items };
    localStorage.setItem(LOCAL_YT_CACHE_LS, JSON.stringify(map));
  } catch {}
}

export async function searchYouTube(
  query: string,
  kind: 'video' | 'short' = 'video'
): Promise<YouTubeSearchResponse> {
  const trimmed = query.trim();
  if (!trimmed) return { items: [], fromCache: false };

  // 1. Direct URL/ID paste check (zero search.list quota!)
  try {
    if (
      trimmed.includes('youtube.com') ||
      trimmed.includes('youtu.be') ||
      /^[a-zA-Z0-9_-]{11}$/.test(trimmed)
    ) {
      const normalized = normalizeMediaLink(trimmed);
      if (normalized.externalId) {
        return {
          items: [
            {
              id: `yt_${normalized.externalId}`,
              title: `YouTube Video (${normalized.externalId})`,
              sourceType: normalized.sourceType,
              sourceUrl: normalized.originalUrl,
              externalId: normalized.externalId,
              thumbnailUrl: `https://i.ytimg.com/vi/${normalized.externalId}/hqdefault.jpg`,
              downloadable: false,
            },
          ],
          fromCache: false,
        };
      }
    }
  } catch {}

  const cacheKey = `${trimmed.toLowerCase()}|${kind}|embed|IN`;

  // 2. Check local cache
  const localHit = readLocalCache(cacheKey);
  if (localHit) {
    return { items: localHit, fromCache: true };
  }

  // 3. Check Supabase youtube_search_cache (6h TTL)
  try {
    const { data } = await supabase
      .from('youtube_search_cache')
      .select('results_json, expires_at')
      .eq('cache_key', cacheKey)
      .maybeSingle();

    if (data && new Date(data.expires_at).getTime() > Date.now()) {
      const items = (data.results_json as MediaItem[]) || [];
      writeLocalCache(cacheKey, items);
      return { items, fromCache: true };
    }
  } catch {}

  // 4. Call YouTube Data API v3 search.list only if key is configured
  const apiKey = getYouTubeApiKey();
  if (!apiKey) {
    return {
      items: [],
      fromCache: false,
      errorNote:
        'No YouTube API key configured. You can paste any YouTube URL/ID directly above, or add your own API key in Settings.',
    };
  }

  try {
    const q = kind === 'short' ? `${trimmed} #shorts` : trimmed;
    const params = new URLSearchParams({
      part: 'snippet',
      type: 'video',
      videoEmbeddable: 'true',
      maxResults: '18',
      safeSearch: 'strict',
      q,
      key: apiKey,
    });
    if (kind === 'short') {
      params.set('videoDuration', 'short');
    }

    const res = await fetch(`https://www.googleapis.com/youtube/v3/search?${params.toString()}`);
    if (res.status === 403) {
      return {
        items: [],
        fromCache: false,
        quotaExceeded: true,
        errorNote:
          'Daily YouTube search quota reached. Paste any YouTube link directly or browse followed RSS channels.',
      };
    }
    if (!res.ok) {
      throw new Error(`YouTube API error ${res.status}`);
    }

    const json = await res.json();
    const items: MediaItem[] = (json.items || [])
      .filter((it: any) => it?.id?.videoId)
      .map((it: any) => ({
        id: `yt_${it.id.videoId}`,
        title: it.snippet?.title || 'YouTube Video',
        sourceType: kind === 'short' ? 'youtube_short' : 'youtube_video',
        sourceUrl: `https://www.youtube.com/watch?v=${it.id.videoId}`,
        externalId: it.id.videoId,
        thumbnailUrl:
          it.snippet?.thumbnails?.high?.url ||
          it.snippet?.thumbnails?.medium?.url ||
          `https://i.ytimg.com/vi/${it.id.videoId}/hqdefault.jpg`,
        channelTitle: it.snippet?.channelTitle,
        downloadable: false,
        createdAt: it.snippet?.publishedAt,
      }));

    writeLocalCache(cacheKey, items);
    try {
      await supabase.from('youtube_search_cache').upsert({
        cache_key: cacheKey,
        results_json: items,
        expires_at: new Date(Date.now() + CACHE_TTL_MS).toISOString(),
      });
    } catch {}

    return { items, fromCache: false };
  } catch (err) {
    return {
      items: [],
      fromCache: false,
      errorNote: err instanceof Error ? err.message : 'YouTube search failed.',
    };
  }
}

export async function fetchChannelRssFeed(channelId: string, channelName?: string): Promise<MediaItem[]> {
  // 1. Primary: Supabase Edge Function YouTube Atom feed parser (0 YouTube quota, reliable CORS)
  try {
    const { data, error } = await supabase.functions.invoke('news-rss-proxy', {
      body: { mode: 'youtube', channelId, channelName },
    });
    if (!error && Array.isArray(data?.items) && data.items.length > 0) {
      return data.items as MediaItem[];
    }
  } catch {}

  // 2. Secondary fallback via rss2json when Edge Function is not deployed yet
  const rssUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;
  try {
    const res = await fetch(
      `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(rssUrl)}`
    );
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data.items)) return [];
    return data.items.slice(0, 12).map((entry: any) => {
      const link = String(entry.link || '');
      const match = link.match(/[?&]v=([a-zA-Z0-9_-]{11})/) || link.match(/\/shorts\/([a-zA-Z0-9_-]{11})/);
      const vid = match?.[1] || '';
      return {
        id: `yt_${vid || entry.guid}`,
        title: entry.title || 'Channel Video',
        sourceType: link.includes('/shorts/') ? 'youtube_short' : 'youtube_video',
        sourceUrl: link,
        externalId: vid,
        thumbnailUrl: vid ? `https://i.ytimg.com/vi/${vid}/hqdefault.jpg` : entry.thumbnail,
        channelTitle: channelName || data.feed?.title || 'YouTube Channel',
        downloadable: false,
        createdAt: entry.pubDate,
      } satisfies MediaItem;
    });
  } catch {
    return [];
  }
}

export async function loadCuratedFamilyFeeds(channelIds: { channelId: string; name: string }[]): Promise<MediaItem[]> {
  const settled = await Promise.allSettled(
    channelIds.map((ch) => fetchChannelRssFeed(ch.channelId, ch.name))
  );
  const all = settled.flatMap((s) => (s.status === 'fulfilled' ? s.value : []));
  // Deduplicate by externalId / id and sort newest first
  const seen = new Set<string>();
  return all
    .filter((item) => {
      const key = item.externalId || item.id;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => Date.parse(b.createdAt || '') - Date.parse(a.createdAt || ''));
}
