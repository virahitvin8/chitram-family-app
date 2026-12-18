import { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import type { MediaItem } from '../../types/media';
import { normalizeMediaLink } from '../../services/linkNormalizer';

interface UniversalPlayerProps {
  item: MediaItem;
  autoPlay?: boolean;
  startTime?: number;
  onTimeUpdate?: (seconds: number, duration?: number) => void;
}

export default function UniversalPlayer({
  item,
  autoPlay = true,
  startTime = 0,
  onTimeUpdate,
}: UniversalPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastSavedRef = useRef(0);
  const onTimeUpdateRef = useRef(onTimeUpdate);
  onTimeUpdateRef.current = onTimeUpdate;

  const [buffering, setBuffering] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  let normalized;
  try {
    normalized = normalizeMediaLink(item.sourceUrl);
  } catch {
    normalized = {
      sourceType: item.sourceType,
      originalUrl: item.sourceUrl,
      streamUrl: item.sourceUrl,
      downloadable: item.downloadable,
    };
  }

  // Google Drive uses official /preview iframe
  if (normalized.sourceType === 'google_drive') {
    return (
      <div className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden border border-[#272733]">
        <iframe
          src={normalized.streamUrl}
          title={item.title}
          className="w-full h-full border-0"
          allow="autoplay; fullscreen; picture-in-picture"
          allowFullScreen
          referrerPolicy="no-referrer"
        />
      </div>
    );
  }

  // YouTube video or Short via privacy-enhanced iframe
  if (
    (normalized.sourceType === 'youtube_video' || normalized.sourceType === 'youtube_short') &&
    normalized.externalId
  ) {
    const startParam = startTime > 5 ? `&start=${Math.floor(startTime)}` : '';
    return (
      <div className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden border border-[#272733]">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(normalized.externalId)}?autoplay=${autoPlay ? 1 : 0}&rel=0${startParam}`}
          title={item.title}
          className="w-full h-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  // YouTube playlist embed
  if (normalized.sourceType === 'youtube_playlist' && normalized.externalId) {
    return (
      <div className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden border border-[#272733]">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(normalized.externalId)}`}
          title={item.title}
          className="w-full h-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    lastSavedRef.current = 0;
    setErrorMsg(null);
    setBuffering(true);

    let hls: Hls | null = null;
    let alive = true;
    let appliedStart = false;

    const applyStartTime = () => {
      if (!appliedStart && startTime > 5 && Number.isFinite(video.duration || Infinity)) {
        appliedStart = true;
        try {
          video.currentTime = startTime;
        } catch {}
      }
    };

    const onWaiting = () => {
      if (alive) setBuffering(true);
    };
    const onPlaying = () => {
      if (alive) {
        setBuffering(false);
        setErrorMsg(null);
      }
    };
    const onCanPlay = () => {
      if (alive) setBuffering(false);
      applyStartTime();
    };
    const onLoadedMetadata = () => {
      applyStartTime();
    };
    const onTime = () => {
      const sec = video.currentTime;
      const dur = Number.isFinite(video.duration) ? video.duration : undefined;
      if (onTimeUpdateRef.current && sec - lastSavedRef.current >= 10) {
        lastSavedRef.current = sec;
        onTimeUpdateRef.current(sec, dur);
      }
    };
    const onVideoError = () => {
      if (alive) {
        setBuffering(false);
        setErrorMsg('Unable to play this video in the built-in player. Try Download or Open in External Player below.');
      }
    };

    video.addEventListener('waiting', onWaiting);
    video.addEventListener('playing', onPlaying);
    video.addEventListener('canplay', onCanPlay);
    video.addEventListener('loadedmetadata', onLoadedMetadata);
    video.addEventListener('timeupdate', onTime);
    video.addEventListener('error', onVideoError);

    const isHls =
      normalized.sourceType === 'hls' || normalized.streamUrl.toLowerCase().includes('.m3u8');

    if (isHls && Hls.isSupported()) {
      hls = new Hls({
        enableWorker: true,
        startLevel: -1,
        maxBufferLength: 15,
        maxMaxBufferLength: 30,
        lowLatencyMode: false,
      });
      hls.loadSource(normalized.streamUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (!alive) return;
        applyStartTime();
        if (autoPlay) {
          video.play().catch(() => {});
        }
      });
      hls.on(Hls.Events.ERROR, (_evt, data) => {
        if (!alive || !data.fatal) return;
        if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
          hls?.startLoad();
        } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
          hls?.recoverMediaError();
        } else {
          setBuffering(false);
          setErrorMsg('Stream unavailable or unsupported format.');
        }
      });
    } else {
      video.src = normalized.streamUrl;
      if (autoPlay) {
        video.play().catch(() => {});
      }
    }

    return () => {
      alive = false;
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
  }, [item.id, normalized.streamUrl, normalized.sourceType, autoPlay]);

  useEffect(() => {
    const video = videoRef.current;
    if (video && startTime > 5 && Math.abs(video.currentTime - startTime) > 2) {
      try {
        video.currentTime = startTime;
      } catch {}
    }
  }, [startTime]);

  return (
    <div className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden border border-[#272733]">
      <video
        key={item.id + item.sourceUrl}
        ref={videoRef}
        controls
        playsInline
        preload="metadata"
        autoPlay={autoPlay}
        poster={item.thumbnailUrl}
        className="w-full h-full object-contain bg-black"
      />

      {buffering && !errorMsg && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="px-4 py-2 rounded-full bg-black/75 border border-white/15 text-xs font-semibold text-[#F4F4F6] flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
            Buffering...
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="absolute inset-x-4 bottom-16 rounded-xl bg-black/85 border border-[#E50914]/40 px-4 py-3 text-xs text-[#F4F4F6] text-center">
          {errorMsg}
        </div>
      )}
    </div>
  );
}
