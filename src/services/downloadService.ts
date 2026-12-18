import { Capacitor } from '@capacitor/core';
import type { MediaItem } from '../types/media';
import { normalizeMediaLink } from './linkNormalizer';

export interface DownloadedEntry {
  id: string;
  title: string;
  sourceUrl: string;
  fileName: string;
  savedAt: number;
  sizeBytes?: number;
  location: 'device' | 'browser';
}

const DOWNLOADS_LS_KEY = 'fp_downloaded_entries';

export function getDownloadedEntries(): DownloadedEntry[] {
  try {
    const raw = localStorage.getItem(DOWNLOADS_LS_KEY);
    return raw ? (JSON.parse(raw) as DownloadedEntry[]) : [];
  } catch {
    return [];
  }
}

export function removeDownloadedEntry(id: string): void {
  const next = getDownloadedEntries().filter((d) => d.id !== id);
  localStorage.setItem(DOWNLOADS_LS_KEY, JSON.stringify(next));
}

export async function downloadMediaItem(
  item: MediaItem,
  onProgress?: (pct: number) => void
): Promise<{ ok: boolean; message: string }> {
  let normalized;
  try {
    normalized = normalizeMediaLink(item.sourceUrl);
  } catch {}

  const isDownloadable =
    item.downloadable ||
    item.sourceType === 'direct_video' ||
    item.sourceType === 'google_drive' ||
    Boolean(normalized?.downloadable);

  if (!isDownloadable) {
    return {
      ok: false,
      message: 'Downloads are only available for direct Family Vault files and Google Drive items.',
    };
  }

  const downloadUrl = normalized?.downloadUrl || item.sourceUrl;
  const safeName = `${item.title.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 40)}.mp4`;

  // Google Drive files >100MB need browser/Drive virus scan confirmation
  if (item.sourceType === 'google_drive' || normalized?.sourceType === 'google_drive') {
    window.open(downloadUrl, '_blank', 'noopener,noreferrer');
    const entry: DownloadedEntry = {
      id: item.id,
      title: item.title,
      sourceUrl: downloadUrl,
      fileName: safeName,
      savedAt: Date.now(),
      location: 'browser',
    };
    const prev = getDownloadedEntries().filter((d) => d.id !== item.id);
    localStorage.setItem(DOWNLOADS_LS_KEY, JSON.stringify([entry, ...prev]));
    return { ok: true, message: 'Opened Google Drive download in browser.' };
  }

  if (Capacitor.isNativePlatform()) {
    onProgress?.(100);
    const opened = window.open(downloadUrl, '_system');
    if (!opened) {
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      a.remove();
    }

    const entry: DownloadedEntry = {
      id: item.id,
      title: item.title,
      sourceUrl: downloadUrl,
      fileName: safeName,
      savedAt: Date.now(),
      location: 'device',
    };
    const prev = getDownloadedEntries().filter((d) => d.id !== item.id);
    localStorage.setItem(DOWNLOADS_LS_KEY, JSON.stringify([entry, ...prev]));
    return { ok: true, message: 'Started download in system browser / Download Manager.' };
  }

  // Web / PWA direct anchor download
  const a = document.createElement('a');
  a.href = downloadUrl;
  a.download = safeName;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  a.remove();

  const entry: DownloadedEntry = {
    id: item.id,
    title: item.title,
    sourceUrl: downloadUrl,
    fileName: safeName,
    savedAt: Date.now(),
    location: 'browser',
  };
  const prev = getDownloadedEntries().filter((d) => d.id !== item.id);
  localStorage.setItem(DOWNLOADS_LS_KEY, JSON.stringify([entry, ...prev]));
  return { ok: true, message: 'Download started in browser.' };
}
