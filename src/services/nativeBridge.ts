import { Capacitor, registerPlugin } from '@capacitor/core';
import { AppLauncher } from '@capacitor/app-launcher';
import { Browser } from '@capacitor/browser';

export interface NativeAppInfo {
  versionName: string;
  versionCode: number;
  applicationId: string;
  cameraGranted: boolean;
  microphoneGranted: boolean;
  locationGranted: boolean;
  notificationsGranted: boolean;
}

export interface NativePermissionResult {
  granted: boolean;
  cameraGranted?: boolean;
  microphoneGranted?: boolean;
}

export interface ExternalOpenResult {
  opened: boolean;
  reason?: string;
}

export interface NativePlayerResult {
  positionMs: number;
  durationMs: number;
  error?: string;
}

export interface VerifiedDownloadResult {
  verified: boolean;
  bytes: number;
  totalBytes: number;
  localUri: string;
}

export interface ResilienceCapabilities {
  androidApiLevel: number;
  bleSupported: boolean;
  wifiDirectSupported: boolean;
  wifiAwareSupported: boolean;
  gnssSupported: boolean;
}

interface FamilyPlayerNativePluginInterface {
  getNativeInfo(): Promise<NativeAppInfo>;
  getResilienceCapabilities(): Promise<ResilienceCapabilities>;
  requestMediaPermissions(): Promise<NativePermissionResult>;
  requestLocationPermissions(): Promise<{ granted: boolean }>;
  openExternalPlayer(opts: { url: string; packageName?: string }): Promise<ExternalOpenResult>;
  playNativeVideo(opts: { url: string; title?: string; startPositionMs?: number }): Promise<NativePlayerResult>;
  downloadVerifiedFile(opts: { url: string; fileName: string }): Promise<VerifiedDownloadResult>;
}

const FamilyPlayerNative = registerPlugin<FamilyPlayerNativePluginInterface>('FamilyPlayerNative');

export function isAndroidNative(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export function isIosNative(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'ios';
}

export async function getNativeAppInfo(): Promise<NativeAppInfo | null> {
  if (!isAndroidNative()) return null;
  try {
    return await FamilyPlayerNative.getNativeInfo();
  } catch {
    return null;
  }
}

export async function ensureMediaCallPermissions(video: boolean): Promise<{ ok: boolean; message?: string }> {
  if (isAndroidNative()) {
    try {
      const perm = await FamilyPlayerNative.requestMediaPermissions();
      if (!perm.microphoneGranted) {
        return {
          ok: false,
          message: 'Microphone permission was denied. Enable Microphone in Android Settings > Apps > FamilyPlayer > Permissions.',
        };
      }
      if (video && !perm.cameraGranted) {
        return {
          ok: false,
          message: 'Camera permission was denied. Enable Camera in Android Settings > Apps > FamilyPlayer > Permissions (or place an Audio Call).',
        };
      }
    } catch {
      // Fall back to getUserMedia probe below
    }
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    return {
      ok: false,
      message: 'WebRTC media devices unavailable in this browser/WebView.',
    };
  }
  return { ok: true };
}

export async function requestOptInLocationPermission(): Promise<boolean> {
  if (isAndroidNative()) {
    try {
      const res = await FamilyPlayerNative.requestLocationPermissions();
      return Boolean(res.granted);
    } catch {
      return false;
    }
  }
  return true;
}

export async function launchExternalMediaPlayer(url: string, preferVlc = true): Promise<ExternalOpenResult> {
  if (isAndroidNative()) {
    try {
      const res = await FamilyPlayerNative.openExternalPlayer({
        url,
        packageName: preferVlc ? 'org.videolan.vlc' : undefined,
      });
      if (!res.opened && preferVlc) {
        // Retry generic video player chooser before giving up
        const generic = await FamilyPlayerNative.openExternalPlayer({ url });
        if (generic.opened) return generic;
        return {
          opened: false,
          reason:
            res.reason === 'target_app_not_installed'
              ? 'VLC Media Player is not installed on this phone. Install VLC from Play Store or choose another installed video player.'
              : generic.reason || 'No external video player app found on this device.',
        };
      }
      return res;
    } catch (err) {
      return {
        opened: false,
        reason: err instanceof Error ? err.message : 'External launch failed.',
      };
    }
  }

  if (isIosNative()) {
    try {
      if (preferVlc) {
        const vlcDeepLink = `vlc-x-callback://x-callback-url/stream?url=${encodeURIComponent(url)}`;
        const can = await AppLauncher.canOpenUrl({ url: vlcDeepLink });
        if (can.value) {
          await AppLauncher.openUrl({ url: vlcDeepLink });
          return { opened: true };
        }
      }
      await Browser.open({ url });
      return { opened: true };
    } catch (err) {
      return {
        opened: false,
        reason: err instanceof Error ? err.message : 'Unable to open link externally on iOS.',
      };
    }
  }

  const win = window.open(url, '_blank', 'noopener,noreferrer');
  return win
    ? { opened: true }
    : { opened: false, reason: 'Popup blocked by browser. Copy the direct link instead.' };
}

export async function launchNativeMedia3Player(opts: {
  url: string;
  title?: string;
  startPositionMs?: number;
}): Promise<NativePlayerResult | null> {
  if (!isAndroidNative()) return null;
  return FamilyPlayerNative.playNativeVideo(opts);
}

export async function downloadFileNativeVerified(url: string, fileName: string): Promise<VerifiedDownloadResult | null> {
  if (!isAndroidNative()) return null;
  return FamilyPlayerNative.downloadVerifiedFile({ url, fileName });
}

export async function openExternalHttpUrl(url: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await Browser.open({ url });
  } else {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

export async function getResilienceCapabilities(): Promise<ResilienceCapabilities> {
  if (isAndroidNative()) {
    try {
      return await FamilyPlayerNative.getResilienceCapabilities();
    } catch {}
  }
  return {
    androidApiLevel: 0,
    bleSupported: typeof navigator !== 'undefined' && 'bluetooth' in navigator,
    wifiDirectSupported: false,
    wifiAwareSupported: false,
    gnssSupported: typeof navigator !== 'undefined' && 'geolocation' in navigator,
  };
}
