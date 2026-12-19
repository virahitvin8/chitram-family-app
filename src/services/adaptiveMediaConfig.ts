import type { HlsConfig } from 'hls.js';

export type NetworkPlaybackProfile = 'auto' | 'low_data' | 'hd';

export interface NetworkPlaybackDiagnostics {
  profile: NetworkPlaybackProfile;
  effectiveType: string;
  downlinkMbps?: number;
  rttMs?: number;
  constrainedMode: boolean;
  label: string;
}

const NET_PROFILE_KEY = 'fp_network_playback_profile';

export function getSavedNetworkProfile(): NetworkPlaybackProfile {
  try {
    const val = localStorage.getItem(NET_PROFILE_KEY);
    if (val === 'low_data' || val === 'hd' || val === 'auto') return val;
  } catch {}
  return 'auto';
}

export function saveNetworkProfile(profile: NetworkPlaybackProfile): void {
  try {
    localStorage.setItem(NET_PROFILE_KEY, profile);
  } catch {}
}

export function inspectNetworkPlaybackTier(profile: NetworkPlaybackProfile): NetworkPlaybackDiagnostics {
  const conn = typeof navigator !== 'undefined' ? (navigator as any).connection : undefined;
  const effectiveType = String(conn?.effectiveType || '4g');
  const downlinkMbps = typeof conn?.downlink === 'number' ? conn.downlink : undefined;
  const rttMs = typeof conn?.rtt === 'number' ? conn.rtt : undefined;
  const saveData = Boolean(conn?.saveData);

  let constrainedMode = false;
  if (profile === 'low_data') {
    constrainedMode = true;
  } else if (profile === 'auto') {
    constrainedMode =
      saveData ||
      effectiveType === 'slow-2g' ||
      effectiveType === '2g' ||
      effectiveType === '3g' ||
      (downlinkMbps !== undefined && downlinkMbps < 2.0) ||
      (rttMs !== undefined && rttMs > 280);
  }

  const label =
    profile === 'low_data'
      ? 'Low-Data Saver (Starts Lowest Quality, Sync-Lock ON)'
      : profile === 'hd'
        ? 'High Definition (Fast Buffer)'
        : constrainedMode
          ? `Auto Slow-Net (${effectiveType}${rttMs ? ` • ${rttMs}ms` : ''}) — Low Bitrate + A/V Sync Guard`
          : `Auto Smooth (${effectiveType}${downlinkMbps ? ` • ${downlinkMbps} Mbps` : ''})`;

  return {
    profile,
    effectiveType,
    downlinkMbps,
    rttMs,
    constrainedMode,
    label,
  };
}

export function buildResilientHlsConfig(profile: NetworkPlaybackProfile): {
  hlsConfig: Partial<HlsConfig>;
  stallTimeoutMs: number;
  diagnostics: NetworkPlaybackDiagnostics;
} {
  const diagnostics = inspectNetworkPlaybackTier(profile);
  const constrained = diagnostics.constrainedMode;

  const hlsConfig: Partial<HlsConfig> = {
    enableWorker: true,
    lowLatencyMode: false,
    capLevelToPlayerSize: true,
    // Start at lowest rendition when constrained so video/audio starts immediately instead of stalling on 1080p
    startLevel: constrained ? 0 : -1,
    abrEwmaDefaultEstimate: constrained ? 280_000 : 1_800_000,
    abrBandWidthFactor: constrained ? 0.7 : 0.9,
    abrBandWidthUpFactor: constrained ? 0.5 : 0.7,
    // Larger buffer reservoir + automatic A/V hole jumping stops audio/video desync on poor links
    maxBufferLength: constrained ? 45 : 24,
    maxMaxBufferLength: constrained ? 90 : 48,
    backBufferLength: 15,
    maxBufferHole: 2.5,
    nudgeOffset: 0.25,
    nudgeMaxRetry: 8,
    maxFragLookUpTolerance: 0.4,
    // High-latency retry budgets
    manifestLoadingTimeOut: constrained ? 16000 : 10000,
    manifestLoadingMaxRetry: 4,
    fragLoadingTimeOut: constrained ? 24000 : 14000,
    fragLoadingMaxRetry: 6,
    fragLoadingRetryDelay: 1200,
    levelLoadingTimeOut: constrained ? 15000 : 10000,
    levelLoadingMaxRetry: 4,
  };

  return {
    hlsConfig,
    stallTimeoutMs: constrained ? 14000 : 8500,
    diagnostics,
  };
}

// If delayed audio or frozen video leaves a small unbuffered gap ahead, leap to buffered head cleanly
export function recoverAudioVideoSync(video: HTMLVideoElement): { nudged: boolean; targetSec?: number } {
  try {
    const ct = video.currentTime || 0;
    const buf = video.buffered;
    for (let i = 0; i < buf.length; i++) {
      const start = buf.start(i);
      const end = buf.end(i);
      if (start > ct && start - ct <= 4.0 && end > start + 0.3) {
        const jumpTo = start + 0.08;
        video.currentTime = jumpTo;
        return { nudged: true, targetSec: jumpTo };
      }
    }
    if (buf.length > 0 && ct > 0) {
      // Tiny nudge on current timestamp forces browser MediaSource A/V pipeline to re-align audio & video frames
      video.currentTime = Math.max(0, ct - 0.05);
      return { nudged: true, targetSec: video.currentTime };
    }
  } catch {}
  return { nudged: false };
}
