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
  'https://github.com/virahitvin8/chitram-family-app/releases/latest/download/app-release.apk';

const APPLIED_OTA_VERSION_KEY = 'fp_applied_ota_version';

export function getCurrentAppVersion(): string {
  return localStorage.getItem(APPLIED_OTA_VERSION_KEY) || APP_VERSION;
}

export async function notifyAppReady(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await CapacitorUpdater.notifyAppReady();
  } catch {}
}

export async function checkForOtaUpdate(autoApply = true): Promise<OtaCheckResult> {
  const currentVersion = getCurrentAppVersion();
  let manifest: OtaManifest | null = null;

  // 1. Check GitHub Pages ota-manifest.json (updated automatically on every git push to main)
  try {
    const res = await fetch(`${DEFAULT_MANIFEST_URL}?t=${Date.now()}`, { cache: 'no-store' });
    if (res.ok) {
      manifest = (await res.json()) as OtaManifest;
    }
  } catch {}

  // 2. Fallback / merge with Supabase app_config
  try {
    const { data } = await supabase
      .from('app_config')
      .select('key, value')
      .in('key', ['latest_version', 'ota_version', 'ota_bundle_url', 'apk_download_url']);

    if (data && data.length > 0) {
      const map = Object.fromEntries(data.map((r: any) => [r.key, String(r.value)]));
      const sbVersion = map.ota_version || map.latest_version;
      if (!manifest && sbVersion) {
        manifest = {
          version: sbVersion,
          bundleUrl: map.ota_bundle_url || '',
          apkUrl: map.apk_download_url || DEFAULT_APK_URL,
        };
      } else if (manifest && !manifest.apkUrl && map.apk_download_url) {
        manifest.apkUrl = map.apk_download_url;
      }
    }
  } catch {}

  if (!manifest || !manifest.version) {
    return {
      currentVersion,
      latestVersion: currentVersion,
      updateAvailable: false,
      apkUrl: DEFAULT_APK_URL,
    };
  }

  const updateAvailable = manifest.version !== currentVersion;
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
        localStorage.setItem(APPLIED_OTA_VERSION_KEY, manifest.version);
        await CapacitorUpdater.set({ id: downloaded.id });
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
