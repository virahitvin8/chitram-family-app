import { useState } from 'react';
import { Download, ExternalLink, Share2, Youtube, Tv, AlertCircle } from 'lucide-react';
import type { MediaItem } from '../../types/media';
import { normalizeMediaLink } from '../../services/linkNormalizer';
import { downloadMediaItem } from '../../services/downloadService';
import {
  launchExternalMediaPlayer,
  openExternalHttpUrl,
} from '../../services/nativeBridge';

interface ExternalFallbackBarProps {
  item: MediaItem;
  onShareToChat?: (item: MediaItem) => void;
}

export default function ExternalFallbackBar({ item, onShareToChat }: ExternalFallbackBarProps) {
  const [downloadMsg, setDownloadMsg] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [launchError, setLaunchError] = useState('');

  let normalized;
  try {
    normalized = normalizeMediaLink(item.sourceUrl);
  } catch {
    normalized = null;
  }

  const handleOpenInVlc = async () => {
    setLaunchError('');
    if (!normalized) {
      setLaunchError('Invalid stream URL.');
      return;
    }
    if (normalized.sourceType === 'external_transfer') {
      setLaunchError('P2P web transfer links must be received in a browser first before opening in VLC.');
      return;
    }
    const res = await launchExternalMediaPlayer(normalized.streamUrl || item.sourceUrl, true);
    if (!res.opened) {
      setLaunchError(res.reason || 'VLC is not installed or no compatible player responded.');
    }
  };

  const handleOpenInYouTube = async () => {
    setLaunchError('');
    await openExternalHttpUrl(item.sourceUrl);
  };

  const handleDownload = async () => {
    setDownloadMsg('');
    setDownloading(true);
    try {
      const res = await downloadMediaItem(item);
      setDownloadMsg(res.message);
    } catch (err) {
      setDownloadMsg(err instanceof Error ? err.message : 'Download failed.');
    } finally {
      setDownloading(false);
    }
  };

  const isYouTube = item.sourceType.startsWith('youtube');

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        {!isYouTube && normalized?.downloadable && (
          <button
            onClick={handleDownload}
            disabled={downloading}
            className="min-h-[52px] px-5 py-3 rounded-xl bg-[#22C55E] text-[#052e16] font-extrabold text-sm flex items-center gap-2 disabled:opacity-60"
          >
            <Download className="w-5 h-5" />
            {downloading ? 'Verifying Download...' : 'Download'}
          </button>
        )}

        {!isYouTube && normalized?.sourceType !== 'external_transfer' && (
          <button
            onClick={handleOpenInVlc}
            className="min-h-[52px] px-5 py-3 rounded-xl bg-[#164730] border border-[#3f7e52] text-[#F8FAFC] font-bold text-sm flex items-center gap-2"
          >
            <Tv className="w-5 h-5 text-[#F59E0B]" />
            Open in VLC / External Player
          </button>
        )}

        {isYouTube && (
          <button
            onClick={handleOpenInYouTube}
            className="min-h-[52px] px-5 py-3 rounded-xl bg-[#164730] border border-[#3f7e52] text-[#F8FAFC] font-bold text-sm flex items-center gap-2"
          >
            <Youtube className="w-5 h-5 text-[#fb7185]" />
            Open in YouTube App
          </button>
        )}

        <button
          onClick={() => openExternalHttpUrl(item.sourceUrl)}
          className="min-h-[52px] px-5 py-3 rounded-xl bg-[#164730] border border-[#3f7e52] text-[#F8FAFC] font-bold text-sm flex items-center gap-2"
        >
          <ExternalLink className="w-5 h-5 text-[#38bdf8]" />
          Open in Browser
        </button>

        {onShareToChat && (
          <button
            onClick={() => onShareToChat(item)}
            className="min-h-[52px] px-5 py-3 rounded-xl bg-[#3B82F6] text-white font-bold text-sm flex items-center gap-2"
          >
            <Share2 className="w-5 h-5" />
            Share to Chat
          </button>
        )}
      </div>

      {downloadMsg && (
        <p className="text-xs text-[#4ade80] font-semibold bg-[#0c291b] border border-[#3f7e52] rounded-xl px-3.5 py-2.5">
          {downloadMsg}
        </p>
      )}

      {launchError && (
        <p className="text-xs text-[#fbbf24] font-semibold bg-[#0c291b] border border-[#d97706]/50 rounded-xl px-3.5 py-2.5 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          {launchError}
        </p>
      )}
    </div>
  );
}
