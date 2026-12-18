import { ExternalLink, Info, PlayCircle } from 'lucide-react';
import type { MediaItem } from '../../types/media';
import { normalizeMediaLink } from '../../services/linkNormalizer';

interface ExternalFallbackBarProps {
  item: MediaItem;
}

export default function ExternalFallbackBar({ item }: ExternalFallbackBarProps) {
  let note = item.notes;
  let needsHint = false;
  let streamUrl = item.sourceUrl;

  try {
    const n = normalizeMediaLink(item.sourceUrl);
    note = n.note || note;
    needsHint = Boolean(n.needsExternalPlayerHint);
    streamUrl = n.streamUrl;
  } catch {}

  const handleOpenInVlc = () => {
    const isAndroid = /android/i.test(navigator.userAgent);
    if (isAndroid) {
      window.location.href = `intent:${item.sourceUrl}#Intent;package=org.videolan.vlc;type=video/*;end`;
    } else {
      window.open(item.sourceUrl, '_blank', 'noopener,noreferrer');
    }
  };

  if (!needsHint && !note && item.sourceType !== 'google_drive' && item.sourceType !== 'direct_video') {
    return null;
  }

  return (
    <div className="rounded-2xl bg-[#16161D] border border-[#272733] p-4 space-y-3">
      {note && (
        <div className="flex items-start gap-2.5 text-sm text-[#A1A1AA]">
          <Info className="w-5 h-5 text-[#F59E0B] flex-shrink-0 mt-0.5" />
          <p>{note}</p>
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        {(item.sourceType === 'direct_video' || item.sourceType === 'hls') && (
          <button
            onClick={handleOpenInVlc}
            className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#20202A] hover:bg-[#2a2a36] border border-[#272733] text-[#F4F4F6] text-sm font-semibold flex items-center gap-2 transition-colors"
          >
            <PlayCircle className="w-5 h-5 text-[#F59E0B]" />
            Open in VLC
          </button>
        )}
        {item.sourceType === 'google_drive' && (
          <a
            href={streamUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#20202A] hover:bg-[#2a2a36] border border-[#272733] text-[#F4F4F6] text-sm font-semibold flex items-center gap-2 transition-colors"
          >
            <ExternalLink className="w-5 h-5 text-[#3B82F6]" />
            Open in Google Drive
          </a>
        )}
      </div>
    </div>
  );
}
