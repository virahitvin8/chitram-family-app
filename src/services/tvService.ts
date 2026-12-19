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
    id: 'hindi-iptv-org',
    name: 'Hindi Live TV (iptv-org)',
    url: 'https://iptv-org.github.io/iptv/languages/hin.m3u',
    language: 'Hindi',
    enabled: true,
  },
  {
    id: 'indian-iptv-org',
    name: 'Indian Channels (iptv-org India)',
    url: 'https://iptv-org.github.io/iptv/countries/in.m3u',
    language: 'Indian',
    enabled: true,
  },
  {
    id: 'english-iptv-org',
    name: 'English Live TV (iptv-org)',
    url: 'https://iptv-org.github.io/iptv/languages/eng.m3u',
    language: 'English',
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

// Reliable fallback channels tagged across categories when remote M3U sources fail or filter
export const FALLBACK_CHANNELS: IptvChannel[] = [
  {
    id: 'fallback-nasa',
    name: 'NASA TV Science Public',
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
    name: 'Family Sci-Fi Cinema Test Stream',
    url: 'https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8',
    group: 'Movies',
    category: 'Movies',
    language: 'English',
    kidSafe: false,
  },
];

const TV_CACHE_KEY = 'fp_iptv_channels_cache_v2';
const CUSTOM_SOURCES_KEY = 'fp_custom_iptv_sources';
const CACHE_TTL_MS = 12 * 60 * 60 * 1000;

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
      const res = await fetch(src.url, {
        signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(7000) : undefined,
      });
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

  for (const fb of FALLBACK_CHANNELS) {
    if (!seenUrls.has(fb.url)) {
      seenUrls.add(fb.url);
      merged.push(fb);
    }
  }

  if (merged.length > 0) {
    try {
      const payload: CachedTvPayload = { updatedAt: Date.now(), channels: merged.slice(0, 1200) };
      localStorage.setItem(TV_CACHE_KEY, JSON.stringify(payload));
    } catch {}
  }

  return merged;
}
