import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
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
  if (!item.downloadable) {
    return {
      ok: false,
      message: 'Downloads are only available for direct Family Vault files and Google Drive items.',
    };
  }

  let downloadUrl = item.sourceUrl;
  try {
    const normalized = normalizeMediaLink(item.sourceUrl);
    if (normalized.downloadUrl) {
      downloadUrl = normalized.downloadUrl;
    }
  } catch {}

  const safeName = `${item.title.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 40)}.mp4`;

  // Google Drive files >100MB need browser/Drive virus scan confirmation
  if (item.sourceType === 'google_drive') {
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
    try {
      onProgress?.(10);
      const res = await fetch(downloadUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      onProgress?.(70);
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = String(reader.result || '');
          resolve(result.split(',')[1] || '');
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      await Filesystem.writeFile({
        path: `FamilyPlayer/${safeName}`,
        data: base64,
        directory: Directory.Documents,
        recursive: true,
      });
      onProgress?.(100);

      const entry: DownloadedEntry = {
        id: item.id,
        title: item.title,
        sourceUrl: downloadUrl,
        fileName: safeName,
        savedAt: Date.now(),
        sizeBytes: blob.size,
        location: 'device',
      };
      const prev = getDownloadedEntries().filter((d) => d.id !== item.id);
      localStorage.setItem(DOWNLOADS_LS_KEY, JSON.stringify([entry, ...prev]));
      return { ok: true, message: `Saved to Documents/FamilyPlayer/${safeName}` };
    } catch {
      // Fallback to external browser download for huge files
      window.open(downloadUrl, '_blank', 'noopener,noreferrer');
      return { ok: true, message: 'Started download via system browser.' };
    }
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
