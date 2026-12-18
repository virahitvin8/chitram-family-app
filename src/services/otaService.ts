import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import { supabase } from '../lib/supabase';
import { APP_VERSION } from '../app/constants';

export interface OtaManifest {
  version: string;
  bundleUrl: string;
  apkUrl?: string;
  notes?: string;
  publishedAt?: string;
}

export interface OtaCheckResult {
  currentVersion: string;
  latestVersion: string;
  updateAvailable: boolean;
  bundleUrl?: string;
  apkUrl?: string;
  notes?: string;
  appliedOta?: boolean;
}

const DEFAULT_MANIFEST_URL =
  (import.meta.env.VITE_OTA_MANIFEST_URL as string | undefined)?.trim() ||
  'https://virahitvin8.github.io/chitram-family-app/ota-manifest.json';

const DEFAULT_APK_URL =
  'https://github.com/virahitvin8/chitram-family-app/releases/latest/download/FamilyPlayer.apk';

const APPLIED_OTA_VERSION_KEY = 'fp_applied_ota_version';

function compareVersions(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

export function isNewerVersion(latest: string, current: string): boolean {
  return compareVersions(latest, current) > 0;
}

export function getCurrentAppVersion(): string {
  const storedOta = localStorage.getItem(APPLIED_OTA_VERSION_KEY);
  if (!storedOta || compareVersions(APP_VERSION, storedOta) >= 0) {
    return APP_VERSION;
  }
  return storedOta;
}

export async function notifyAppReady(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await CapacitorUpdater.notifyAppReady();
  } catch {}
}

export async function checkForOtaUpdate(autoApply = true): Promise<OtaCheckResult> {
  const currentVersion = getCurrentAppVersion();
  let sbManifest: OtaManifest | null = null;
  let pagesManifest: OtaManifest | null = null;

  // 1. Check Supabase app_config FIRST (works even when GitHub repo is Private / Pages 404s)
  try {
    const { data } = await supabase
      .from('app_config')
      .select('key, value')
      .in('key', ['latest_version', 'ota_version', 'ota_bundle_url', 'apk_download_url']);

    if (data && data.length > 0) {
      const map = Object.fromEntries(data.map((r: any) => [r.key, String(r.value)]));
      const sbVersion = map.ota_version || map.latest_version;
      if (sbVersion) {
        sbManifest = {
          version: sbVersion,
          bundleUrl: map.ota_bundle_url || '',
          apkUrl: map.apk_download_url || DEFAULT_APK_URL,
        };
      }
    }
  } catch {}

  // 2. Also try GitHub Pages ota-manifest.json as secondary source
  try {
    const res = await fetch(`${DEFAULT_MANIFEST_URL}?t=${Date.now()}`, { cache: 'no-store' });
    if (res.ok) {
      pagesManifest = (await res.json()) as OtaManifest;
    }
  } catch {}

  // Pick whichever manifest has the highest semver version
  let manifest: OtaManifest | null = null;
  if (sbManifest && pagesManifest?.version) {
    manifest =
      compareVersions(pagesManifest.version, sbManifest.version) > 0
        ? {
            ...pagesManifest,
            bundleUrl: pagesManifest.bundleUrl || sbManifest.bundleUrl,
            apkUrl: pagesManifest.apkUrl || sbManifest.apkUrl || DEFAULT_APK_URL,
          }
        : {
            ...sbManifest,
            bundleUrl: sbManifest.bundleUrl || pagesManifest.bundleUrl,
            apkUrl: sbManifest.apkUrl || pagesManifest.apkUrl || DEFAULT_APK_URL,
            notes: pagesManifest.notes,
          };
  } else {
    manifest = sbManifest || pagesManifest;
  }

  if (!manifest || !manifest.version) {
    return {
      currentVersion,
      latestVersion: currentVersion,
      updateAvailable: false,
      apkUrl: DEFAULT_APK_URL,
    };
  }

  const updateAvailable = isNewerVersion(manifest.version, currentVersion);
  if (!updateAvailable) {
    return {
      currentVersion,
      latestVersion: manifest.version,
      updateAvailable: false,
      bundleUrl: manifest.bundleUrl,
      apkUrl: manifest.apkUrl || DEFAULT_APK_URL,
      notes: manifest.notes,
    };
  }

  // 3. On Capacitor Android, download & apply OTA web bundle automatically without reinstalling APK!
  if (autoApply && Capacitor.isNativePlatform() && manifest.bundleUrl) {
    try {
      const downloaded = await CapacitorUpdater.download({
        url: manifest.bundleUrl,
        version: manifest.version,
      });
      if (downloaded?.id) {
        await CapacitorUpdater.set({ id: downloaded.id });
        localStorage.setItem(APPLIED_OTA_VERSION_KEY, manifest.version);
        return {
          currentVersion,
          latestVersion: manifest.version,
          updateAvailable: true,
          bundleUrl: manifest.bundleUrl,
          apkUrl: manifest.apkUrl || DEFAULT_APK_URL,
          notes: manifest.notes,
          appliedOta: true,
        };
      }
    } catch {
      // Fall back to UpdateBanner / APK link if OTA zip failed
    }
  }

  return {
    currentVersion,
    latestVersion: manifest.version,
    updateAvailable: true,
    bundleUrl: manifest.bundleUrl,
    apkUrl: manifest.apkUrl || DEFAULT_APK_URL,
    notes: manifest.notes,
    appliedOta: false,
  };
}

export async function applyInAppOtaAndReload(
  bundleUrl: string | undefined,
  version: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    if (Capacitor.isNativePlatform()) {
      if (!bundleUrl) {
        return { ok: false, error: 'No OTA bundle URL available.' };
      }
      const downloaded = await CapacitorUpdater.download({
        url: bundleUrl,
        version,
      });
      if (!downloaded?.id) {
        return { ok: false, error: 'Failed to download OTA bundle.' };
      }
      await CapacitorUpdater.set({ id: downloaded.id });
      localStorage.setItem(APPLIED_OTA_VERSION_KEY, version);
      try {
        await CapacitorUpdater.reload();
      } catch {
        window.location.reload();
      }
      return { ok: true };
    }

    // PWA / Web: clear service worker caches and reload
    if (typeof window !== 'undefined' && 'caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
    localStorage.setItem(APPLIED_OTA_VERSION_KEY, version);
    window.location.reload();
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'OTA update failed.' };
  }
}
