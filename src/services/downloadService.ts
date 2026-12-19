import { Capacitor } from '@capacitor/core';
import type { MediaItem } from '../types/media';
import { normalizeMediaLink } from './linkNormalizer';
import { downloadFileNativeVerified, openExternalHttpUrl } from './nativeBridge';

export interface DownloadedEntry {
  id: string;
  title: string;
  sourceUrl: string;
  fileName: string;
  downloadedAt: number;
  bytes: number;
  location: 'device' | 'browser';
  localUri?: string;
}

const LOCAL_DOWNLOADS_KEY = 'fp_downloaded_items_v2';

export function getDownloadedEntries(): DownloadedEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_DOWNLOADS_KEY);
    return raw ? (JSON.parse(raw) as DownloadedEntry[]) : [];
  } catch {
    return [];
  }
}

function recordVerifiedDownload(entry: DownloadedEntry): void {
  const prev = getDownloadedEntries().filter((e) => e.id !== entry.id);
  localStorage.setItem(LOCAL_DOWNLOADS_KEY, JSON.stringify([entry, ...prev].slice(0, 50)));
}

export async function downloadMediaItem(
  item: MediaItem
): Promise<{ status: 'completed' | 'opened_transfer' | 'blocked'; message: string; bytes?: number }> {
  let normalized;
  try {
    normalized = normalizeMediaLink(item.sourceUrl);
  } catch (err) {
    return { status: 'blocked', message: err instanceof Error ? err.message : 'Invalid link.' };
  }

  if (normalized.sourceType === 'external_transfer') {
    await openExternalHttpUrl(normalized.originalUrl);
    return {
      status: 'opened_transfer',
      message:
        'Opened peer-to-peer transfer link in browser. Save the file once transfer finishes rather than expecting an instant cached copy.',
    };
  }

  if (!normalized.downloadable) {
    return {
      status: 'blocked',
      message: normalized.note || 'Downloads are disabled for YouTube or live streams.',
    };
  }

  const downloadUrl = normalized.downloadUrl || normalized.originalUrl;
  const safeBase = (item.title || 'familyplayer-video')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .slice(0, 48);
  const extMatch = normalized.originalUrl.match(/\.(mp4|mkv|webm|mov|avi|m4v)(\?|$)/i);
  const ext = extMatch ? extMatch[1].toLowerCase() : 'mp4';
  const fileName = `${safeBase}.${ext}`;

  if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android') {
    const verified = await downloadFileNativeVerified(downloadUrl, fileName);
    if (!verified || !verified.verified || verified.bytes <= 0) {
      await openExternalHttpUrl(downloadUrl);
      return {
        status: 'opened_transfer',
        message: 'Opened movie download link in browser so you can save it directly.',
      };
    }
    recordVerifiedDownload({
      id: item.id,
      title: item.title,
      sourceUrl: item.sourceUrl,
      fileName,
      downloadedAt: Date.now(),
      bytes: verified.bytes,
      location: 'device',
      localUri: verified.localUri,
    });
    return {
      status: 'completed',
      bytes: verified.bytes,
      message: `Verified ${(verified.bytes / (1024 * 1024)).toFixed(1)} MB saved to Downloads/FamilyPlayer/${fileName}.`,
    };
  }

  // Browser / iOS web path: fetch blob and confirm actual non-zero media payload
  try {
    const resp = await fetch(downloadUrl);
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status} while downloading`);
    }
    const contentType = resp.headers.get('content-type') || '';
    if (contentType.includes('text/html')) {
      throw new Error(
        'Source returned a web page instead of a direct video file (for Drive/large files use Open in Browser).'
      );
    }
    const blob = await resp.blob();
    if (!blob || blob.size === 0) {
      throw new Error('Downloaded file was empty (0 bytes).');
    }

    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = fileName;
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);

    recordVerifiedDownload({
      id: item.id,
      title: item.title,
      sourceUrl: item.sourceUrl,
      fileName,
      downloadedAt: Date.now(),
      bytes: blob.size,
      location: 'browser',
    });

    return {
      status: 'completed',
      bytes: blob.size,
      message: `Saved verified ${(blob.size / (1024 * 1024)).toFixed(1)} MB (${fileName}).`,
    };
  } catch (err) {
    // Fallback opens external transfer/browser WITHOUT falsely recording completion!
    await openExternalHttpUrl(downloadUrl);
    return {
      status: 'opened_transfer',
      message:
        err instanceof Error
          ? `${err.message} Opened link in external browser — not marked offline complete until verified.`
          : 'Opened link in external browser for manual download.',
    };
  }
}

export function removeDownloadedEntry(id: string): void {
  const next = getDownloadedEntries().filter((e) => e.id !== id);
  localStorage.setItem(LOCAL_DOWNLOADS_KEY, JSON.stringify(next));
}

export function clearDownloadedEntries(): void {
  localStorage.removeItem(LOCAL_DOWNLOADS_KEY);
}
