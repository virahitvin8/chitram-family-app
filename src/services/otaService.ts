import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import { supabase } from '../lib/supabase';
import { APP_VERSION, NATIVE_VERSION_CODE } from '../app/constants';
import { getNativeAppInfo } from './nativeBridge';

export interface OtaManifest {
  version: string;
  bundleUrl: string;
  minNativeVersionCode?: number;
  sha256?: string;
  apkUrl?: string;
  notes?: string;
  publishedAt?: string;
}

export interface OtaCheckResult {
  currentVersion: string;
  latestVersion: string;
  updateAvailable: boolean;
  requiresApkInstall?: boolean;
  bundleUrl?: string;
  sha256?: string;
  apkUrl?: string;
  notes?: string;
  appliedOta?: boolean;
  diagnosticNote?: string;
}

async function computeSha256HexFromUrl(url: string): Promise<string | undefined> {
  try {
    if (typeof crypto === 'undefined' || !crypto.subtle) return undefined;
    const res = await fetch(`${url}?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return undefined;
    const buf = await res.arrayBuffer();
    const hashBuf = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    return undefined;
  }
}

const DEFAULT_MANIFEST_URL =
  (import.meta.env.VITE_OTA_MANIFEST_URL as string | undefined)?.trim() ||
  'https://chitrama.netlify.app/ota-manifest.json';

const DEFAULT_APK_URL =
  (import.meta.env.VITE_APK_DOWNLOAD_URL as string | undefined)?.trim() ||
  'https://github.com/virahitvin8/chitram-family-app/releases/latest/download/FamilyPlayer.apk';

const APPLIED_OTA_VERSION_KEY = 'fp_applied_ota_version';

const ALLOWED_OTA_EXACT_HOSTS = new Set([
  'virahitvin8.github.io',
  'github.com',
  'objects.githubusercontent.com',
  'release-assets.githubusercontent.com',
  'aorljuausaulfewubqze.supabase.co',
]);

export function isTrustedOtaUrl(rawUrl: string | undefined): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (ALLOWED_OTA_EXACT_HOSTS.has(host)) return true;
    if (host.endsWith('.netlify.app')) return true;
    if (typeof window !== 'undefined' && window.location.protocol === 'https:' && window.location.hostname.toLowerCase() === host) {
      return true;
    }
    if (DEFAULT_MANIFEST_URL) {
      try {
        if (new URL(DEFAULT_MANIFEST_URL).hostname.toLowerCase() === host) return true;
      } catch {}
    }
    return false;
  } catch {
    return false;
  }
}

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

export async function getEffectiveNativeAndOtaVersion(): Promise<string> {
  const jsVer = getCurrentAppVersion();
  if (!Capacitor.isNativePlatform()) return jsVer;
  try {
    const cur = await CapacitorUpdater.current();
    const capVer = cur?.bundle?.version;
    if (capVer && capVer !== 'builtin' && isNewerVersion(capVer, jsVer)) {
      return capVer;
    }
  } catch {}
  return jsVer;
}

export async function notifyAppReady(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await CapacitorUpdater.notifyAppReady();
  } catch {}
}

export async function checkForOtaUpdate(autoApply = true): Promise<OtaCheckResult> {
  const currentVersion = await getEffectiveNativeAndOtaVersion();
  let sbManifest: OtaManifest | null = null;
  let webManifest: OtaManifest | null = null;
  const diagnostics: string[] = [];

  // 1. Check Supabase app_config
  try {
    const { data, error } = await supabase
      .from('app_config')
      .select('key, value')
      .in('key', [
        'latest_version',
        'ota_version',
        'min_native_version_code',
        'ota_sha256',
        'ota_bundle_url',
        'apk_download_url',
      ]);

    if (error) {
      diagnostics.push(`Supabase app_config error: ${error.message}`);
    } else if (data && data.length > 0) {
      const map = Object.fromEntries(data.map((r: any) => [r.key, String(r.value)]));
      const sbVersion = map.ota_version || map.latest_version;
      if (sbVersion && isTrustedOtaUrl(map.ota_bundle_url)) {
        sbManifest = {
          version: sbVersion,
          bundleUrl: map.ota_bundle_url,
          minNativeVersionCode: Number(map.min_native_version_code) || undefined,
          sha256: map.ota_sha256 || undefined,
          apkUrl: isTrustedOtaUrl(map.apk_download_url) ? map.apk_download_url : DEFAULT_APK_URL,
        };
      }
    }
  } catch {
    diagnostics.push('Supabase app_config unreachable');
  }

  // 2. Check configured manifest URL + same-origin Netlify/PWA manifest when HTTPS
  const candidateUrls: string[] = [];
  if (isTrustedOtaUrl(DEFAULT_MANIFEST_URL)) candidateUrls.push(DEFAULT_MANIFEST_URL);
  if (typeof window !== 'undefined' && window.location.protocol === 'https:') {
    const sameOriginUrl = `${window.location.origin}/ota-manifest.json`;
    if (!candidateUrls.includes(sameOriginUrl)) candidateUrls.push(sameOriginUrl);
  }

  for (const manifestUrl of candidateUrls) {
    try {
      const res = await fetch(`${manifestUrl}?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const parsed = (await res.json()) as OtaManifest;
        if (parsed && isTrustedOtaUrl(parsed.bundleUrl)) {
          if (!webManifest || isNewerVersion(parsed.version, webManifest.version)) {
            webManifest = parsed;
          }
        }
      } else {
        diagnostics.push(`${new URL(manifestUrl).hostname} returned HTTP ${res.status}`);
      }
    } catch {
      diagnostics.push(`Unable to reach ${new URL(manifestUrl).hostname}`);
    }
  }

  let manifest: OtaManifest | null = null;
  if (sbManifest && webManifest?.version) {
    manifest =
      compareVersions(webManifest.version, sbManifest.version) > 0
        ? webManifest
        : { ...sbManifest, notes: webManifest.notes };
  } else {
    manifest = sbManifest || webManifest;
  }

  if (!manifest || !manifest.version) {
    return {
      currentVersion,
      latestVersion: currentVersion,
      updateAvailable: false,
      apkUrl: DEFAULT_APK_URL,
      diagnosticNote: diagnostics.join(' • ') || 'No reachable OTA manifest found.',
    };
  }

  const updateAvailable = isNewerVersion(manifest.version, currentVersion);
  if (!updateAvailable) {
    return {
      currentVersion,
      latestVersion: manifest.version,
      updateAvailable: false,
      bundleUrl: manifest.bundleUrl,
      sha256: manifest.sha256,
      apkUrl: manifest.apkUrl || DEFAULT_APK_URL,
      notes: manifest.notes,
      diagnosticNote:
        diagnostics.length > 0
          ? `Server reported v${manifest.version} (${diagnostics.join(' • ')})`
          : undefined,
    };
  }

  let requiresApkInstall = false;
  if (Capacitor.isNativePlatform() && manifest.minNativeVersionCode) {
    const nativeInfo = await getNativeAppInfo();
    const installedCode = nativeInfo?.versionCode ?? NATIVE_VERSION_CODE;
    if (installedCode < manifest.minNativeVersionCode) {
      requiresApkInstall = true;
    }
  }

  if (!requiresApkInstall && autoApply && Capacitor.isNativePlatform() && isTrustedOtaUrl(manifest.bundleUrl)) {
    try {
      const checksum = manifest.sha256 || (await computeSha256HexFromUrl(manifest.bundleUrl));
      const downloaded = await CapacitorUpdater.download({
        url: manifest.bundleUrl,
        version: manifest.version,
        ...(checksum ? { checksum } : {}),
      });
      if (downloaded?.id) {
        await CapacitorUpdater.set({ id: downloaded.id });
        localStorage.setItem(APPLIED_OTA_VERSION_KEY, manifest.version);
        return {
          currentVersion,
          latestVersion: manifest.version,
          updateAvailable: true,
          bundleUrl: manifest.bundleUrl,
          sha256: checksum,
          apkUrl: manifest.apkUrl || DEFAULT_APK_URL,
          notes: manifest.notes,
          appliedOta: true,
        };
      }
    } catch (e) {
      diagnostics.push(
        e instanceof Error ? `Bundle download failed: ${e.message}` : 'OTA zip download failed (check Supabase ota-bundles bucket)'
      );
    }
  }

  return {
    currentVersion,
    latestVersion: manifest.version,
    updateAvailable: true,
    requiresApkInstall,
    bundleUrl: manifest.bundleUrl,
    sha256: manifest.sha256,
    apkUrl: manifest.apkUrl || DEFAULT_APK_URL,
    notes: manifest.notes,
    appliedOta: false,
    diagnosticNote: diagnostics.join(' • ') || undefined,
  };
}

export async function applyInAppOtaAndReload(
  bundleUrl: string | undefined,
  version: string,
  sha256?: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    if (Capacitor.isNativePlatform()) {
      const candidateUrls = [
        bundleUrl,
        'https://chitrama.netlify.app/familyplayer-ota-bundle.zip',
      ].filter((u): u is string => Boolean(u && isTrustedOtaUrl(u)));

      if (candidateUrls.length === 0) {
        return { ok: false, error: 'Untrusted or missing OTA bundle URL.' };
      }

      let lastErr: any;
      for (const candidateUrl of candidateUrls) {
        try {
          const checksum = sha256 || (await computeSha256HexFromUrl(candidateUrl));
          const downloaded = await CapacitorUpdater.download({
            url: candidateUrl,
            version,
            ...(checksum ? { checksum } : {}),
          });
          if (downloaded?.id) {
            await CapacitorUpdater.set({ id: downloaded.id });
            localStorage.setItem(APPLIED_OTA_VERSION_KEY, version);
            try {
              await CapacitorUpdater.reload();
            } catch {
              window.location.reload();
            }
            return { ok: true };
          }
        } catch (err) {
          lastErr = err;
        }
      }
      return {
        ok: false,
        error: lastErr?.message || 'Failed to download OTA bundle.',
      };
    }

    if (typeof window !== 'undefined') {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
    }
    localStorage.setItem(APPLIED_OTA_VERSION_KEY, version);
    window.location.reload();
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'OTA update failed.' };
  }
}
