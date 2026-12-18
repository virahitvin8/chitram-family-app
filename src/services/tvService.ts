import type { IptvChannel, IptvSource } from '../types/tv';
import { parseM3uPlaylist } from './m3uParser';

export const DEFAULT_IPTV_SOURCES: IptvSource[] = [
  {
    id: 'telugu-iptv-org',
    name: 'Telugu Live TV (iptv-org)',
    url: 'https://iptv-org.github.io/iptv/languages/tel.m3u',
    language: 'Telugu',
    enabled: true,
  },
  {
    id: 'free-tv-global',
    name: 'Family-Safe Global HD (Free-TV)',
    url: 'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlist.m3u8',
    language: 'Global',
    enabled: true,
  },
];

// Reliable fallback channels if offline or remote M3U fetch is blocked
export const FALLBACK_CHANNELS: IptvChannel[] = [
  {
    id: 'fallback-nasa',
    name: 'NASA TV Public',
    url: 'https://ntv1.akamaized.net/hls/live/2014075/NASA-NTV1-HLS/master.m3u8',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/e/e5/NASA_logo.svg',
    group: 'Science',
    category: 'Science',
    language: 'English',
    kidSafe: true,
  },
  {
    id: 'fallback-pbs-kids',
    name: 'Kids Learning Stream (Mux Demo)',
    url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    group: 'Kids',
    category: 'Kids',
    language: 'English',
    kidSafe: true,
  },
  {
    id: 'fallback-tears',
    name: 'Family Cinema Test Stream',
    url: 'https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8',
    group: 'Movies',
    category: 'Movies',
    language: 'English',
    kidSafe: false,
  },
];

const TV_CACHE_KEY = 'fp_iptv_channels_cache_v1';
const CUSTOM_SOURCES_KEY = 'fp_custom_iptv_sources';
const CACHE_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

interface CachedTvPayload {
  updatedAt: number;
  channels: IptvChannel[];
}

export function getCustomIptvSources(): IptvSource[] {
  try {
    const raw = localStorage.getItem(CUSTOM_SOURCES_KEY);
    return raw ? (JSON.parse(raw) as IptvSource[]) : [];
  } catch {
    return [];
  }
}

export function saveCustomIptvSources(sources: IptvSource[]): void {
  localStorage.setItem(CUSTOM_SOURCES_KEY, JSON.stringify(sources));
}

export async function loadIptvChannels(forceRefresh = false): Promise<IptvChannel[]> {
  if (!forceRefresh) {
    try {
      const raw = localStorage.getItem(TV_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CachedTvPayload;
        if (Date.now() - parsed.updatedAt < CACHE_TTL_MS && parsed.channels.length > 0) {
          return parsed.channels;
        }
      }
    } catch {}
  }

  const sources = [...DEFAULT_IPTV_SOURCES, ...getCustomIptvSources()].filter((s) => s.enabled);
  const results = await Promise.allSettled(
    sources.map(async (src) => {
      const res = await fetch(src.url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      return parseM3uPlaylist(text, src.language || 'Global');
    })
  );

  const merged: IptvChannel[] = [];
  const seenUrls = new Set<string>();
  for (const r of results) {
    if (r.status === 'fulfilled') {
      for (const ch of r.value) {
        if (!seenUrls.has(ch.url)) {
          seenUrls.add(ch.url);
          merged.push(ch);
        }
      }
    }
  }

  const finalChannels = merged.length > 0 ? merged : FALLBACK_CHANNELS;
  try {
    localStorage.setItem(
      TV_CACHE_KEY,
      JSON.stringify({ updatedAt: Date.now(), channels: finalChannels.slice(0, 600) })
    );
  } catch {}

  return finalChannels;
}
