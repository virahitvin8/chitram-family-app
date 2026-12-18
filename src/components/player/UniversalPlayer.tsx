import { useEffect, useRef } from 'react';
import { MediaPlayer, MediaProvider, Poster } from '@vidstack/react';
import { DefaultVideoLayout, defaultLayoutIcons } from '@vidstack/react/player/layouts/default';
import '@vidstack/react/player/styles/default/theme.css';
import '@vidstack/react/player/styles/default/layouts/video.css';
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
  const lastSavedRef = useRef(0);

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

  useEffect(() => {
    lastSavedRef.current = 0;
  }, [item.id]);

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

  // Vidstack src: 'youtube/<id>' for YouTube, or direct/HLS URL
  const vidstackSrc =
    (normalized.sourceType === 'youtube_video' || normalized.sourceType === 'youtube_short') &&
    normalized.externalId
      ? (`youtube/${normalized.externalId}` as const)
      : normalized.streamUrl;

  return (
    <div className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden border border-[#272733]">
      <MediaPlayer
        title={item.title}
        src={vidstackSrc}
        autoPlay={autoPlay}
        currentTime={startTime > 5 ? startTime : undefined}
        playsInline
        crossOrigin
        className="w-full h-full"
        onTimeUpdate={(detail) => {
          const sec = detail.currentTime;
          if (onTimeUpdate && sec - lastSavedRef.current >= 10) {
            lastSavedRef.current = sec;
            onTimeUpdate(sec);
          }
        }}
      >
        <MediaProvider>
          {item.thumbnailUrl && (
            <Poster
              className="vds-poster object-cover"
              src={item.thumbnailUrl}
              alt={item.title}
            />
          )}
        </MediaProvider>
        <DefaultVideoLayout icons={defaultLayoutIcons} />
      </MediaPlayer>
    </div>
  );
}
