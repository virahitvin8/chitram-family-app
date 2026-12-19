import type { NormalizedMediaLink } from '../types/media';

const YT_ID_RE = /^[a-zA-Z0-9_-]{11}$/;

export function assertHttpUrl(raw: string): URL {
  const parsed = new URL(raw.trim());
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Only http:// and https:// links are supported.');
  }
  return parsed;
}

export function isSafeHttpUrl(raw: string): boolean {
  try {
    assertHttpUrl(raw);
    return true;
  } catch {
    return false;
  }
}

export function normalizeMediaLink(raw: string): NormalizedMediaLink {
  const trimmed = raw.trim();

  if (YT_ID_RE.test(trimmed)) {
    return {
      sourceType: 'youtube_video',
      originalUrl: `https://www.youtube.com/watch?v=${trimmed}`,
      streamUrl: `youtube/${trimmed}`,
      externalId: trimmed,
      downloadable: false,
      note: 'Streamed via official YouTube privacy-enhanced embed.',
    };
  }

  const url = assertHttpUrl(trimmed);
  const host = url.hostname.replace(/^www\./, '').toLowerCase();
  const path = url.pathname;

  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtu.be' || host === 'youtube-nocookie.com') {
    const shortMatch = path.match(/^\/shorts\/([a-zA-Z0-9_-]{11})/);
    if (shortMatch) {
      return {
        sourceType: 'youtube_short',
        originalUrl: url.toString(),
        streamUrl: `youtube/${shortMatch[1]}`,
        externalId: shortMatch[1],
        downloadable: false,
        note: 'YouTube Shorts play via official embed. Downloads are disabled for YouTube.',
      };
    }

    const playlistId = url.searchParams.get('list');
    const videoId =
      host === 'youtu.be'
        ? path.slice(1).split('/')[0]
        : url.searchParams.get('v') || path.match(/^\/embed\/([a-zA-Z0-9_-]{11})/)?.[1];

    if (videoId && YT_ID_RE.test(videoId)) {
      return {
        sourceType: 'youtube_video',
        originalUrl: url.toString(),
        streamUrl: `youtube/${videoId}`,
        externalId: videoId,
        downloadable: false,
        note: 'YouTube videos play via official embed. Downloads are disabled for YouTube.',
      };
    }

    if (playlistId) {
      return {
        sourceType: 'youtube_playlist',
        originalUrl: url.toString(),
        streamUrl: url.toString(),
        externalId: playlistId,
        downloadable: false,
      };
    }
  }

  if (host === 'drive.google.com') {
    const fileMatch = path.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    const id = fileMatch?.[1] || url.searchParams.get('id');
    if (id) {
      return {
        sourceType: 'google_drive',
        originalUrl: url.toString(),
        streamUrl: `https://drive.google.com/file/d/${id}/preview`,
        downloadUrl: `https://drive.google.com/uc?export=download&id=${id}`,
        externalId: id,
        downloadable: true,
        needsExternalPlayerHint: true,
        note: 'Large Google Drive files (>100 MB) may show a scan prompt on download or temporarily hit playback quotas if many people watch at once.',
      };
    }
  }

  if (path.toLowerCase().endsWith('.m3u8')) {
    return {
      sourceType: 'hls',
      originalUrl: url.toString(),
      streamUrl: url.toString(),
      downloadable: false,
    };
  }

  // Web-based P2P / file-transfer pages (cannot be decoded directly by <video> or VLC)
  if (
    host === 'toffeeshare.com' ||
    host.endsWith('.toffeeshare.com') ||
    host === 'wetransfer.com' ||
    host === 'we.tl' ||
    host === 'send.vis.ee'
  ) {
    return {
      sourceType: 'external_transfer',
      originalUrl: url.toString(),
      streamUrl: url.toString(),
      downloadUrl: url.toString(),
      downloadable: true,
      needsExternalPlayerHint: false,
      note: 'This is a peer-to-peer / web file transfer link (not a direct MP4/M3U8 stream). Open it in the browser while the sender keeps their share session online to receive the video file, then play locally.',
    };
  }

  const lowerPath = path.toLowerCase();
  const isMkvOrAvi = lowerPath.endsWith('.mkv') || lowerPath.endsWith('.avi');
  return {
    sourceType: 'direct_video',
    originalUrl: url.toString(),
    streamUrl: url.toString(),
    downloadUrl: url.toString(),
    downloadable: true,
    needsExternalPlayerHint: isMkvOrAvi,
    note: isMkvOrAvi
      ? 'MKV/AVI codecs may not play audio or video in some mobile browsers. Use Download or Open in VLC.'
      : undefined,
  };
}
