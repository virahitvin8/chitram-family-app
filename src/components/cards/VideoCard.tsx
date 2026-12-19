import { Play, Share2, Download } from 'lucide-react';
import type { MediaItem } from '../../types/media';

interface VideoCardProps {
  item: MediaItem;
  progressPct?: number;
  onPlay: (item: MediaItem) => void;
  onShare?: (item: MediaItem) => void;
}

const SOURCE_BADGE: Record<string, string> = {
  direct_video: 'MP4/Direct',
  hls: 'HLS',
  google_drive: 'Drive',
  youtube_video: 'YouTube',
  youtube_short: 'Short',
  youtube_playlist: 'Playlist',
};

export default function VideoCard({ item, progressPct, onPlay, onShare }: VideoCardProps) {
  return (
    <div className="group rounded-2xl bg-[#16161D] border border-[#272733] overflow-hidden flex flex-col hover:border-[#3f3f52] transition-colors">
      <button
        onClick={() => onPlay(item)}
        className="relative w-full aspect-video bg-[#0c291b] overflow-hidden text-left focus-visible:outline focus-visible:outline-3 focus-visible:outline-[#4ade80]"
      >
        {item.thumbnailUrl ? (
          <img
            src={item.thumbnailUrl}
            alt={item.title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#164730] to-[#052e16]">
            <Play className="w-12 h-12 text-[#4ade80]" />
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

        <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-black/75 text-[11px] font-semibold text-[#F4F4F6] border border-white/10">
          {SOURCE_BADGE[item.sourceType] || 'Media'}
        </span>

        {item.downloadable && (
          <span className="absolute top-2.5 right-2.5 px-2 py-1 rounded-lg bg-[#22C55E]/20 text-[#22C55E] text-[11px] font-semibold flex items-center gap-1 border border-[#22C55E]/30">
            <Download className="w-3 h-3" />
            Save
          </span>
        )}

        <div className="absolute bottom-2.5 right-2.5 w-11 h-11 rounded-full bg-[#22C55E] text-[#052e16] flex items-center justify-center shadow-lg">
          <Play className="w-5 h-5 fill-current ml-0.5" />
        </div>

        {typeof progressPct === 'number' && progressPct > 0 && (
          <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-white/20">
            <div
              className="h-full bg-[#4ade80]"
              style={{ width: `${Math.min(100, Math.max(4, progressPct))}%` }}
            />
          </div>
        )}
      </button>

      <div className="p-3.5 flex items-start justify-between gap-2 flex-1">
        <button onClick={() => onPlay(item)} className="text-left flex-1 min-w-0">
          <h3 className="text-base font-bold text-[#F4F4F6] line-clamp-2 leading-snug">
            {item.title}
          </h3>
          {(item.teluguTitle || item.channelTitle || item.collection) && (
            <p className="text-[13px] text-[#A1A1AA] mt-1 truncate">
              {item.teluguTitle || item.channelTitle || item.collection}
            </p>
          )}
        </button>

        {onShare && (
          <button
            onClick={() => onShare(item)}
            className="min-w-[48px] min-h-[48px] rounded-xl bg-[#20202A] hover:bg-[#2a2a36] flex items-center justify-center text-[#A1A1AA] hover:text-white flex-shrink-0"
            title="Share to Family Chat"
            aria-label="Share to Family Chat"
          >
            <Share2 className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
  );
}
