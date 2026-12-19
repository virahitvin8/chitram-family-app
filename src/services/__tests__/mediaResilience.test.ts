import { describe, it, expect, afterEach } from 'vitest';
import {
  inferTvCategory,
  parseM3uPlaylist,
  filterChannelsForBracket,
  matchesTvCategory,
} from '../m3uParser';
import {
  buildResilientHlsConfig,
  recoverAudioVideoSync,
} from '../adaptiveMediaConfig';
import { STORIES_CATALOG } from '../../data/storiesCatalog';
import { NEWS_PUBLISHERS } from '../newsService';
import { isTrustedOtaUrl } from '../otaService';

describe('Multilingual, Science, Historical, Kids & Devotional Classification', () => {
  it('classifies IPTV channels accurately into all requested categories', () => {
    expect(inferTvCategory('Entertainment', 'ETV Telugu HD', 'Telugu')).toBe('Telugu');
    expect(inferTvCategory('Hindi', 'DD National', 'Hindi')).toBe('Hindi');
    expect(inferTvCategory('News', 'DD India Live', 'Indian')).toBe('Indian');
    expect(inferTvCategory('Documentary', 'NASA TV Public', 'English')).toBe('Science');
    expect(inferTvCategory('Heritage', 'Epic TV Historical', 'Indian')).toBe('Historical');
    expect(inferTvCategory('Cartoon', 'Chutti Kids', 'Telugu')).toBe('Kids');
    expect(inferTvCategory('Spiritual', 'SVBC Bhakti', 'Telugu')).toBe('Devotional');
    expect(inferTvCategory('Global', 'DW English', 'English')).toBe('English');
    const [newsEn] = parseM3uPlaylist(
      '#EXTM3U\n#EXTINF:-1 group-title="News" tvg-language="English",PBS NewsHour\nhttps://example.org/pbs.m3u8'
    );
    expect(newsEn.category).toBe('News');
    expect(matchesTvCategory(newsEn, 'English')).toBe(true);
    expect(matchesTvCategory(newsEn, 'News')).toBe(true);
  });

  it('parses safe M3U playlists and preserves family bracket filters', () => {
    const sample = `#EXTM3U
#EXTINF:-1 group-title="Science" tvg-language="English",ISRO Space
https://example.org/isro.m3u8
#EXTINF:-1 group-title="Devotional" tvg-language="Telugu",SVBC TTD
https://example.org/svbc.m3u8
#EXTINF:-1 group-title="Adult" tvg-language="English",Unsafe Stream
https://example.org/adult.m3u8
#EXTINF:-1 group-title="Kids" tvg-language="English",Bad Scheme
javascript:alert(1)
`;
    const parsed = parseM3uPlaylist(sample);
    expect(parsed).toHaveLength(2);
    expect(parsed[0].category).toBe('Science');
    expect(parsed[1].category).toBe('Devotional');

    const littleKids = filterChannelsForBracket(parsed, 'little');
    expect(littleKids.map((c) => c.name)).toEqual(['ISRO Space']);

    const explorers = filterChannelsForBracket(parsed, 'explorer');
    expect(explorers).toHaveLength(2);
  });

  it('provides offline stories across Telugu, English, Hindi, Indian, Science, Historical, Kids & Devotional', () => {
    const categories = new Set(STORIES_CATALOG.map((s) => s.category));
    for (const required of [
      'Telugu',
      'English',
      'Hindi',
      'Indian',
      'Science',
      'Historical',
      'Kids',
      'Devotional',
    ] as const) {
      expect(categories.has(required)).toBe(true);
    }
  });

  it('includes Telugu, Hindi, English and themed Indian/Science/Historical/Kids/Devotional RSS feeds', () => {
    const langs = new Set(NEWS_PUBLISHERS.map((p) => p.lang));
    expect(langs.has('te')).toBe(true);
    expect(langs.has('hi')).toBe(true);
    expect(langs.has('en')).toBe(true);

    const categories = new Set(NEWS_PUBLISHERS.map((p) => p.category));
    expect(categories.has('Science')).toBe(true);
    expect(categories.has('Historical')).toBe(true);
    expect(categories.has('Kids')).toBe(true);
    expect(categories.has('Devotional')).toBe(true);
  });
});

describe('Low-Latency & Poor-Network Adaptive Media Configuration', () => {
  const originalNavigator = globalThis.navigator;

  afterEach(() => {
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: originalNavigator,
    });
  });

  it('starts at lowest bitrate with larger buffer reservoir and longer timeouts in low_data profile', () => {
    const cfg = buildResilientHlsConfig('low_data');
    expect(cfg.diagnostics.constrainedMode).toBe(true);
    expect(cfg.hlsConfig.startLevel).toBe(0);
    expect(cfg.hlsConfig.maxBufferLength).toBeGreaterThanOrEqual(40);
    expect(cfg.hlsConfig.fragLoadingTimeOut).toBe(24000);
    expect(cfg.stallTimeoutMs).toBe(14000);
  });

  it('switches automatically to Slow-Net ABR when navigator.connection reports high RTT or 2g/3g', () => {
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: {
        connection: {
          effectiveType: '3g',
          downlink: 0.8,
          rtt: 420,
          saveData: false,
        },
      },
    });

    const autoCfg = buildResilientHlsConfig('auto');
    expect(autoCfg.diagnostics.constrainedMode).toBe(true);
    expect(autoCfg.hlsConfig.startLevel).toBe(0);

    const hdOverride = buildResilientHlsConfig('hd');
    expect(hdOverride.diagnostics.constrainedMode).toBe(false);
    expect(hdOverride.hlsConfig.startLevel).toBe(-1);
  });

  it('leaps forward over unbuffered stalls or nudges frozen A/V timelines cleanly', () => {
    const gappedVideo = {
      currentTime: 10.0,
      buffered: {
        length: 1,
        start: () => 12.0,
        end: () => 25.0,
      },
    } as unknown as HTMLVideoElement;

    const gapResult = recoverAudioVideoSync(gappedVideo);
    expect(gapResult.nudged).toBe(true);
    expect(gapResult.targetSec).toBeCloseTo(12.08, 2);

    const desyncedVideo = {
      currentTime: 10.0,
      buffered: {
        length: 1,
        start: () => 0.0,
        end: () => 25.0,
      },
    } as unknown as HTMLVideoElement;

    const alignResult = recoverAudioVideoSync(desyncedVideo);
    expect(alignResult.nudged).toBe(true);
    expect(alignResult.targetSec).toBeCloseTo(9.95, 2);
  });

  it('trusts HTTPS Netlify OTA hosts in addition to GitHub and Supabase', () => {
    expect(isTrustedOtaUrl('https://familyplayer.netlify.app/ota-manifest.json')).toBe(true);
    expect(isTrustedOtaUrl('http://familyplayer.netlify.app/ota-manifest.json')).toBe(false);
  });
});
