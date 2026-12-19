import { useEffect, useMemo, useRef, useState } from 'react';
import Hls from 'hls.js';
import { ExternalLink, Maximize2, Minimize2, PlayCircle, RectangleHorizontal, Gauge, RefreshCw, Headphones } from 'lucide-react';
import type { MediaItem } from '../../types/media';
import { normalizeMediaLink } from '../../services/linkNormalizer';
import { saveWatchProgress } from '../../services/vaultService';
import {
  buildResilientHlsConfig,
  getSavedNetworkProfile,
  recoverAudioVideoSync,
  saveNetworkProfile,
  type NetworkPlaybackProfile,
} from '../../services/adaptiveMediaConfig';
import {
  isAndroidNative,
  launchNativeMedia3Player,
  openExternalHttpUrl,
} from '../../services/nativeBridge';
import { useAppStore } from '../../store/useAppStore';

interface UniversalPlayerProps {
  item: MediaItem;
  startTime?: number;
  autoPlay?: boolean;
  onProgress?: (seconds: number, duration?: number) => void;
  onTimeUpdate?: (seconds: number, duration?: number) => void;
}

type PlayerSizeMode = 'compact' | 'cinema' | 'full';

type PlaybackDiagnosticStage =
  | 'resolve'
  | 'manifest'
  | 'decode'
  | 'network'
  | 'transfer-page'
  | 'native-handoff';

function buildDiagnostic(stage: PlaybackDiagnosticStage, detail: string) {
  return { stage, detail };
}

export default function UniversalPlayer({
  item,
  startTime = 0,
  autoPlay = true,
  onProgress,
  onTimeUpdate,
}: UniversalPlayerProps) {
  const progressCb = onProgress || onTimeUpdate;
  const { userName, setBgAudio } = useAppStore();
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastSavedRef = useRef<number>(0);

  const [diagnostic, setDiagnostic] = useState<{
    stage: PlaybackDiagnosticStage;
    detail: string;
  } | null>(null);
  const [buffering, setBuffering] = useState(false);
  const [sizeMode, setSizeMode] = useState<PlayerSizeMode>('cinema');
  const [nativeResumeMsg, setNativeResumeMsg] = useState('');
  const [networkProfile, setNetworkProfile] = useState<NetworkPlaybackProfile>(getSavedNetworkProfile);
  const [netInfoText, setNetInfoText] = useState('');
  const [syncNotice, setSyncNotice] = useState('');
  const hlsRef = useRef<Hls | null>(null);
  const [qualityLevels, setQualityLevels] = useState<{ index: number; height: number }[]>([]);
  const [selectedLevel, setSelectedLevel] = useState<number>(-1);
  const [audioOnly, setAudioOnly] = useState(false);
  const [brightness, setBrightness] = useState(1);
  const [volume, setVolume] = useState(1);
  const [gestureHud, setGestureHud] = useState<string | null>(null);
  const edgeTouchRef = useRef<{ side: 'left' | 'right'; startY: number; startVal: number } | null>(null);
  const hudTimerRef = useRef<number | undefined>(undefined);
  const ytIframeRef = useRef<HTMLIFrameElement | null>(null);

  const flashGestureHud = (text: string) => {
    setGestureHud(text);
    if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
    hudTimerRef.current = window.setTimeout(() => setGestureHud(null), 1100);
  };

  const renderEdgeGestures = (isYt: boolean) => (
    <>
      <div
        className="absolute left-0 top-8 bottom-12 w-8 z-20 touch-none"
        onTouchStart={(e) => {
          const y = e.touches[0]?.clientY;
          if (y != null) edgeTouchRef.current = { side: 'left', startY: y, startVal: brightness };
        }}
        onTouchMove={(e) => {
          const st = edgeTouchRef.current;
          const y = e.touches[0]?.clientY;
          if (!st || st.side !== 'left' || y == null) return;
          const next = Math.max(0.4, Math.min(1.4, st.startVal + (st.startY - y) / 180));
          setBrightness(next);
          flashGestureHud(`☀️ Brightness ${Math.round(next * 100)}%`);
        }}
        onTouchEnd={() => {
          edgeTouchRef.current = null;
        }}
      />
      <div
        className="absolute right-0 top-8 bottom-12 w-8 z-20 touch-none"
        onTouchStart={(e) => {
          const y = e.touches[0]?.clientY;
          if (y != null) edgeTouchRef.current = { side: 'right', startY: y, startVal: volume };
        }}
        onTouchMove={(e) => {
          const st = edgeTouchRef.current;
          const y = e.touches[0]?.clientY;
          if (!st || st.side !== 'right' || y == null) return;
          const next = Math.max(0, Math.min(1, st.startVal + (st.startY - y) / 180));
          setVolume(next);
          if (isYt && ytIframeRef.current?.contentWindow) {
            ytIframeRef.current.contentWindow.postMessage(
              JSON.stringify({ event: 'command', func: 'setVolume', args: [Math.round(next * 100)] }),
              '*'
            );
          } else if (videoRef.current) {
            videoRef.current.volume = next;
          }
          flashGestureHud(`🔊 Audio ${Math.round(next * 100)}%`);
        }}
        onTouchEnd={() => {
          edgeTouchRef.current = null;
        }}
      />
      {gestureHud && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 px-3.5 py-1 rounded-full bg-black/80 border border-[#2dd4bf]/50 text-xs font-extrabold text-white pointer-events-none">
          {gestureHud}
        </div>
      )}
    </>
  );

  const normalized = useMemo(() => {
    try {
      return normalizeMediaLink(item.sourceUrl);
    } catch (err) {
      return {
        sourceType: item.sourceType,
        originalUrl: item.sourceUrl,
        streamUrl: item.sourceUrl,
        externalId: item.externalId,
        downloadable: item.downloadable,
        note: err instanceof Error ? err.message : 'Unable to parse media URL.',
      };
    }
  }, [item.sourceUrl, item.sourceType, item.externalId, item.downloadable]);

  const containerSizeClass =
    sizeMode === 'full'
      ? 'w-full min-h-[70vh] sm:min-h-[78vh]'
      : sizeMode === 'compact'
        ? 'max-w-md mx-auto aspect-video'
        : 'w-full aspect-video min-h-[240px]';

  // 1. P2P / Browser file-transfer links (e.g., ToffeeShare) cannot decode as raw <video>
  if (normalized.sourceType === 'external_transfer') {
    return (
      <div className="w-full rounded-2xl fp-glass-green p-6 sm:p-8 text-center space-y-4">
        <div className="inline-flex items-center px-3 py-1 rounded-full bg-[#fbbf24]/20 text-[#fbbf24] text-xs font-extrabold">
          Stage: transfer-page • Web P2P Link
        </div>
        <h3 className="text-lg font-extrabold text-[#F8FAFC]">{item.title}</h3>
        <p className="text-sm text-[#cbead5] max-w-xl mx-auto">
          {normalized.note ||
            'ToffeeShare links transfer files over a live peer browser session instead of a direct MP4/HLS video stream.'}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            onClick={() => openExternalHttpUrl(normalized.originalUrl)}
            className="min-h-[52px] px-5 rounded-2xl bg-[#22C55E] text-[#052e16] font-extrabold text-sm flex items-center gap-2"
          >
            <ExternalLink className="w-5 h-5" />
            Open Transfer Link to Receive File
          </button>
        </div>
      </div>
    );
  }

  // 2. Official Privacy-Enhanced YouTube Embed (Long, Shorts, or Playlist)
  if (
    normalized.sourceType === 'youtube_video' ||
    normalized.sourceType === 'youtube_short' ||
    normalized.sourceType === 'youtube_playlist'
  ) {
    const startSec = Math.max(0, Math.floor(startTime || 0));
    const embedSrc =
      normalized.sourceType === 'youtube_playlist' && normalized.externalId
        ? `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(normalized.externalId)}&rel=0`
        : normalized.externalId
          ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(normalized.externalId)}?rel=0&modestbranding=1&playsinline=1&enablejsapi=1${
              startSec > 0 ? `&start=${startSec}` : ''
            }`
          : '';

    const isShort = normalized.sourceType === 'youtube_short';

    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#86efac]">
            Official YouTube Embed (youtube-nocookie.com)
          </span>
          <div className="flex items-center gap-1.5">
            {(['compact', 'cinema', 'full'] as PlayerSizeMode[]).map((m) => (
              <button
                key={m}
                onClick={() => setSizeMode(m)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold capitalize border ${
                  sizeMode === m
                    ? 'bg-[#22C55E] text-[#052e16] border-[#4ade80]'
                    : 'bg-[#0c291b] text-[#cbead5] border-[#3f7e52]'
                }`}
              >
                {m === 'compact' ? 'Half' : m === 'cinema' ? 'Cinema' : 'Tall'}
              </button>
            ))}
          </div>
        </div>

        <div
          className={`relative w-full mx-auto overflow-hidden rounded-2xl bg-black border border-[#3f7e52] ${
            isShort && sizeMode === 'compact'
              ? 'max-w-[340px] aspect-[9/16] min-h-[380px]'
              : sizeMode === 'full'
                ? 'w-full min-h-[65vh] sm:min-h-[75vh]'
                : isShort
                  ? 'max-w-[420px] aspect-[9/16] min-h-[460px]'
                  : 'aspect-video min-h-[240px]'
          }`}
          style={{ filter: `brightness(${brightness})` }}
        >
          {embedSrc ? (
            <iframe
              ref={ytIframeRef}
              key={embedSrc}
              src={embedSrc}
              title={item.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
              className="w-full h-full border-0"
            />
          ) : (
            <div className="flex items-center justify-center h-full text-sm text-[#cbead5] p-6">
              Could not resolve valid YouTube video or playlist ID (stage: resolve).
            </div>
          )}
          {renderEdgeGestures(true)}
        </div>
      </div>
    );
  }

  // 3. Google Drive Preview Iframe
  if (normalized.sourceType === 'google_drive') {
    return (
      <div className="space-y-3">
        <div className="relative w-full aspect-video min-h-[240px] rounded-2xl overflow-hidden bg-black border border-[#3f7e52]">
          <iframe
            key={normalized.streamUrl}
            src={normalized.streamUrl}
            title={item.title}
            allow="autoplay; fullscreen"
            allowFullScreen
            className="w-full h-full border-0"
          />
        </div>
        {normalized.note && <p className="text-xs text-[#cbead5]">{normalized.note}</p>}
      </div>
    );
  }

  // 4. Direct Video (MP4 / WebM / MKV) or HLS (.m3u8) with stage diagnostics + Media3 bridge
  // eslint-disable-next-line react-hooks/rules-of-hooks
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let alive = true;
    let hls: Hls | null = null;
    setDiagnostic(null);
    setBuffering(true);

    const applyStartTime = () => {
      if (startTime > 5 && Number.isFinite(video.duration) && startTime < video.duration - 2) {
        try {
          video.currentTime = startTime;
        } catch {}
      } else if (startTime > 5) {
        try {
          video.currentTime = startTime;
        } catch {}
      }
    };

    const onWaiting = () => {
      if (!alive) return;
      setBuffering(true);
      window.setTimeout(() => {
        if (alive && videoRef.current && videoRef.current.readyState < 3 && !videoRef.current.paused) {
          const res = recoverAudioVideoSync(videoRef.current);
          if (res.nudged) setSyncNotice('Auto-adjusted A/V buffer gap on slow connection.');
        }
      }, 2200);
    };
    const onPlaying = () => alive && setBuffering(false);
    const onCanPlay = () => alive && setBuffering(false);
    const onLoadedMetadata = () => {
      if (!alive) return;
      applyStartTime();
      setBuffering(false);
    };

    const onTime = () => {
      if (!alive) return;
      const now = Date.now();
      const ct = video.currentTime || 0;
      const dur = Number.isFinite(video.duration) ? video.duration : undefined;
      progressCb?.(ct, dur);
      if (now - lastSavedRef.current >= 5000 && ct > 5) {
        lastSavedRef.current = now;
        saveWatchProgress(userName, item, ct, dur);
      }
    };

    const onVideoError = () => {
      if (!alive) return;
      setBuffering(false);
      const code = video.error?.code;
      const lowerUrl = normalized.streamUrl.toLowerCase();
      if (code === MediaError.MEDIA_ERR_DECODE || lowerUrl.endsWith('.mkv') || lowerUrl.endsWith('.avi')) {
        setDiagnostic(
          buildDiagnostic(
            'decode',
            'WebView decoder cannot play this video/audio codec (e.g. MKV/HEVC/AC3). Tap "Play in Android Media3" or "Open in VLC".'
          )
        );
      } else if (code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED) {
        setDiagnostic(
          buildDiagnostic(
            'resolve',
            'Stream format unsupported, expired, or returned an HTML page instead of video bytes (403/404/CORS).'
          )
        );
      } else if (code === MediaError.MEDIA_ERR_NETWORK) {
        setDiagnostic(
          buildDiagnostic(
            'network',
            'Network interruption while fetching video stream segments. Retry on stronger Wi-Fi or use Android Media3.'
          )
        );
      } else {
        setDiagnostic(
          buildDiagnostic(
            'decode',
            'Playback stopped in browser player. Use "Play in Android Media3" or Open in External Player below.'
          )
        );
      }
    };

    video.addEventListener('waiting', onWaiting);
    video.addEventListener('playing', onPlaying);
    video.addEventListener('canplay', onCanPlay);
    video.addEventListener('loadedmetadata', onLoadedMetadata);
    video.addEventListener('timeupdate', onTime);
    video.addEventListener('error', onVideoError);

    const { hlsConfig, diagnostics } = buildResilientHlsConfig(networkProfile);
    setNetInfoText(diagnostics.label);
    setQualityLevels([]);
    setSelectedLevel(-1);

    if (normalized.sourceType === 'hls' && Hls.isSupported()) {
      hls = new Hls(hlsConfig);
      hlsRef.current = hls;
      hls.loadSource(normalized.streamUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, (_e, data) => {
        if (!alive) return;
        const lvls = (data?.levels || []).map((l: any, idx: number) => ({
          index: idx,
          height: Number(l?.height || 0),
        }));
        setQualityLevels(lvls);
        applyStartTime();
        if (autoPlay) video.play().catch(() => {});
      });
      hls.on(Hls.Events.ERROR, (_evt, data) => {
        if (!alive || !data.fatal) return;
        if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
          setDiagnostic(buildDiagnostic('manifest', 'Slow/interrupted HLS segment request. Auto-retrying lower bitrate...'));
          hls?.startLoad();
        } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
          setDiagnostic(buildDiagnostic('decode', 'HLS A/V frame drift; recovering decoder...'));
          hls?.recoverMediaError();
        } else {
          setBuffering(false);
          setDiagnostic(buildDiagnostic('manifest', `HLS playback failed: ${data.details || 'unsupported stream'}.`));
        }
      });
    } else {
      video.src = normalized.streamUrl;
      if (autoPlay) video.play().catch(() => {});
    }

    return () => {
      alive = false;
      hlsRef.current = null;
      video.removeEventListener('waiting', onWaiting);
      video.removeEventListener('playing', onPlaying);
      video.removeEventListener('canplay', onCanPlay);
      video.removeEventListener('loadedmetadata', onLoadedMetadata);
      video.removeEventListener('timeupdate', onTime);
      video.removeEventListener('error', onVideoError);
      if (hls) {
        hls.destroy();
        hls = null;
      }
      video.removeAttribute('src');
      video.load();
    };
  }, [item.id, normalized.streamUrl, normalized.sourceType, autoPlay, networkProfile]);

  // eslint-disable-next-line react-hooks/rules-of-hooks
  useEffect(() => {
    const video = videoRef.current;
    if (video && startTime > 5 && Math.abs(video.currentTime - startTime) > 2) {
      try {
        video.currentTime = startTime;
      } catch {}
    }
  }, [startTime]);

  // eslint-disable-next-line react-hooks/rules-of-hooks
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || !videoRef.current) return;
    const video = videoRef.current;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: item.title,
        artist: item.channelTitle || 'FamilyPlayer',
        artwork: item.thumbnailUrl ? [{ src: item.thumbnailUrl, sizes: '512x512', type: 'image/jpeg' }] : [],
      });
      navigator.mediaSession.setActionHandler('play', () => video.play().catch(() => {}));
      navigator.mediaSession.setActionHandler('pause', () => video.pause());
      navigator.mediaSession.setActionHandler('seekbackward', () => {
        video.currentTime = Math.max(0, video.currentTime - 10);
      });
      navigator.mediaSession.setActionHandler('seekforward', () => {
        video.currentTime = Math.min(video.duration || video.currentTime + 10, video.currentTime + 10);
      });
    } catch {}
  }, [item.id, item.title, item.channelTitle, item.thumbnailUrl]);

  const handleOpenMedia3 = async () => {
    setNativeResumeMsg('');
    try {
      videoRef.current?.pause();
      const startMs = Math.max(0, Math.round((videoRef.current?.currentTime || startTime || 0) * 1000));
      const res = await launchNativeMedia3Player({
        url: normalized.streamUrl,
        title: item.title,
        startPositionMs: startMs,
      });
      if (res?.error) {
        setDiagnostic(buildDiagnostic('native-handoff', `Media3 error: ${res.error}`));
      } else if (res && res.positionMs > 4000) {
        const sec = res.positionMs / 1000;
        const dur = res.durationMs > 0 ? res.durationMs / 1000 : undefined;
        await saveWatchProgress(userName, item, sec, dur);
        progressCb?.(sec, dur);
        setNativeResumeMsg(`Saved Media3 playback progress at ${Math.floor(sec)}s`);
      }
    } catch (err) {
      setDiagnostic(
        buildDiagnostic(
          'native-handoff',
          err instanceof Error ? err.message : 'Unable to start native Media3 player.'
        )
      );
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setSizeMode('compact')}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1 border ${
              sizeMode === 'compact'
                ? 'bg-[#22C55E] text-[#052e16] border-[#4ade80]'
                : 'bg-[#0c291b] text-[#cbead5] border-[#3f7e52]'
            }`}
          >
            <Minimize2 className="w-3.5 h-3.5" />
            Half
          </button>
          <button
            onClick={() => setSizeMode('cinema')}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1 border ${
              sizeMode === 'cinema'
                ? 'bg-[#22C55E] text-[#052e16] border-[#4ade80]'
                : 'bg-[#0c291b] text-[#cbead5] border-[#3f7e52]'
            }`}
          >
            <RectangleHorizontal className="w-3.5 h-3.5" />
            Cinema
          </button>
          <button
            onClick={() => setSizeMode('full')}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1 border ${
              sizeMode === 'full'
                ? 'bg-[#22C55E] text-[#052e16] border-[#4ade80]'
                : 'bg-[#0c291b] text-[#cbead5] border-[#3f7e52]'
            }`}
          >
            <Maximize2 className="w-3.5 h-3.5" />
            Large
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => {
              const next: NetworkPlaybackProfile =
                networkProfile === 'auto' ? 'low_data' : networkProfile === 'low_data' ? 'hd' : 'auto';
              saveNetworkProfile(next);
              setNetworkProfile(next);
            }}
            className="px-3 py-1.5 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-[#86efac] text-xs font-extrabold flex items-center gap-1"
            title={netInfoText}
          >
            <Gauge className="w-3.5 h-3.5 text-[#4ade80]" />
            {networkProfile === 'low_data' ? 'Poor-Net Saver' : networkProfile === 'hd' ? 'HD Buffer' : 'Auto Net'}
          </button>

          {qualityLevels.length > 1 && (
            <select
              value={selectedLevel}
              onChange={(e) => {
                const lvl = Number(e.target.value);
                setSelectedLevel(lvl);
                if (hlsRef.current) hlsRef.current.nextLevel = lvl;
              }}
              className="px-2.5 py-1.5 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-xs font-bold text-white"
              aria-label="Select stream quality"
            >
              <option value={-1}>Quality: Auto</option>
              {qualityLevels.map((q) => (
                <option key={q.index} value={q.index}>
                  {q.height ? `${q.height}p` : `Level ${q.index + 1}`}
                </option>
              ))}
            </select>
          )}

          <button
            onClick={() => {
              const next = !audioOnly;
              setAudioOnly(next);
              if (next && (normalized.sourceType === 'direct_video' || normalized.sourceType === 'hls')) {
                setBgAudio({
                  title: item.title,
                  url: normalized.streamUrl,
                  artwork: item.thumbnailUrl,
                });
              }
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1 border ${
              audioOnly
                ? 'bg-[#22C55E] text-white border-[#38bdf8]'
                : 'bg-[#0c291b] border-[#3f7e52] text-[#bae6fd]'
            }`}
            title="Convert to Earphone Audio-Only & keep playing across apps/tabs"
          >
            <Headphones className="w-3.5 h-3.5" />
            {audioOnly ? 'Earphone BG ON' : 'Earphone Audio'}
          </button>

          <button
            onClick={() => {
              if (videoRef.current) {
                recoverAudioVideoSync(videoRef.current);
                if (hlsRef.current) hlsRef.current.startLoad();
                setSyncNotice('Re-synced audio & video buffer frames.');
              }
            }}
            className="px-3 py-1.5 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-[#fbbf24] text-xs font-extrabold flex items-center gap-1"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sync A/V
          </button>

          {isAndroidNative() && (
            <button
              onClick={handleOpenMedia3}
              className="min-h-[44px] px-4 rounded-xl bg-[#F59E0B] text-[#052e16] text-xs font-extrabold flex items-center gap-1.5"
            >
              <PlayCircle className="w-4 h-4" />
              Android Media3 (HW)
            </button>
          )}
        </div>
      </div>

      {netInfoText && (
        <p className="text-[11px] text-[#86efac]">
          {netInfoText}
          {syncNotice ? ` • ${syncNotice}` : ''}
        </p>
      )}

      <div
        className={`relative ${audioOnly ? 'h-44 rounded-2xl' : `${containerSizeClass} rounded-2xl`} bg-black overflow-hidden border border-[#1d6f8a]`}
        style={{ filter: `brightness(${brightness})` }}
      >
        <video
          key={item.id + item.sourceUrl}
          ref={videoRef}
          controls
          playsInline
          preload="metadata"
          autoPlay={autoPlay}
          poster={item.thumbnailUrl}
          className={audioOnly ? 'w-full h-14 absolute bottom-2 left-0 right-0 z-20 px-2 bg-transparent' : 'w-full h-full object-contain bg-black'}
        />
        {renderEdgeGestures(false)}

        {audioOnly && (
          <div className="absolute inset-0 bg-gradient-to-br from-[#061826] via-[#0c4a6e] to-[#0f766e] flex flex-col items-center justify-center pb-12 px-4 text-center">
            <Headphones className="w-9 h-9 text-[#fbbf24] mb-1.5 animate-pulse" />
            <p className="text-sm font-extrabold text-white line-clamp-1">{item.title}</p>
            <p className="text-[11px] font-mono text-[#bae6fd]">
              Audio-Only Music Mode • Lockscreen controls active
            </p>
          </div>
        )}

        {buffering && !diagnostic && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="px-4 py-2 rounded-full bg-[#0c291b]/90 border border-[#4ade80]/50 text-xs font-semibold text-[#F8FAFC] flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-full border-2 border-[#4ade80]/30 border-t-[#4ade80] animate-spin" />
              Buffering...
            </div>
          </div>
        )}

        {diagnostic && (
          <div className="absolute inset-x-4 bottom-16 rounded-xl bg-[#0c291b]/95 border border-[#e11d48]/70 px-4 py-3 text-xs text-[#F8FAFC] space-y-1">
            <p className="font-extrabold text-[#fb7185] uppercase">Playback Stage: {diagnostic.stage}</p>
            <p className="text-[#cbead5]">{diagnostic.detail}</p>
          </div>
        )}
      </div>

      {nativeResumeMsg && <p className="text-xs font-bold text-[#4ade80]">{nativeResumeMsg}</p>}
    </div>
  );
}
