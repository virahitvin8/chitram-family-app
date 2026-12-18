import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Download, Share2, BookmarkPlus, Play, Info } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { fetchVaultItems, addVaultItem, saveWatchProgress } from '../../services/vaultService';
import { downloadMediaItem } from '../../services/downloadService';
import UniversalPlayer from '../../components/player/UniversalPlayer';
import ExternalFallbackBar from '../../components/player/ExternalFallbackBar';
import VideoCard from '../../components/cards/VideoCard';

export default function WatchPage() {
  const {
    activeWatchItem,
    previousTab,
    userName,
    setActiveTab,
    openWatchItem,
    shareToChat,
  } = useAppStore();
  const [statusMsg, setStatusMsg] = useState('');
  const [downloading, setDownloading] = useState(false);

  const { data: vaultItems = [] } = useQuery({
    queryKey: ['vault-items'],
    queryFn: fetchVaultItems,
  });

  if (!activeWatchItem) {
    return (
      <div className="rounded-3xl bg-[#16161D] border border-[#272733] p-10 text-center space-y-4">
        <p className="text-lg font-bold text-[#F4F4F6]">No video selected</p>
        <button
          onClick={() => setActiveTab('home')}
          className="min-h-[52px] px-6 rounded-xl bg-[#E50914] text-white font-bold"
        >
          Back to Home
        </button>
      </div>
    );
  }

  const isDownloadable =
    activeWatchItem.downloadable ||
    activeWatchItem.sourceType === 'direct_video' ||
    activeWatchItem.sourceType === 'google_drive';

  const handleDownload = async () => {
    setDownloading(true);
    setStatusMsg('');
    try {
      const res = await downloadMediaItem(activeWatchItem);
      setStatusMsg(res.message);
    } finally {
      setDownloading(false);
    }
  };

  const handleWatch = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    document.querySelector('video')?.play().catch(() => {});
  };

  const handleSaveToVault = async () => {
    await addVaultItem({
      title: activeWatchItem.title,
      url: activeWatchItem.sourceUrl,
      collection: activeWatchItem.collection || 'Family',
      thumbnailUrl: activeWatchItem.thumbnailUrl,
      addedBy: userName,
    });
    setStatusMsg('Saved to Family Movie Vault!');
  };

  const upNext = vaultItems.filter((it) => it.id !== activeWatchItem.id).slice(0, 6);

  return (
    <div className="space-y-6 pb-8">
      <button
        onClick={() => setActiveTab(previousTab === 'watch' ? 'home' : previousTab)}
        className="min-h-[48px] px-4 rounded-xl bg-[#16161D] border border-[#272733] text-[#F4F4F6] text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#20202A]"
      >
        <ArrowLeft className="w-5 h-5" />
        Back
      </button>

      <UniversalPlayer
        item={activeWatchItem}
        startTime={activeWatchItem.positionSeconds || 0}
        onTimeUpdate={(sec, dur) => saveWatchProgress(userName, activeWatchItem, sec, dur)}
      />

      <div className="space-y-3">
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#F4F4F6]">
          {activeWatchItem.title}
        </h1>
        {activeWatchItem.channelTitle && (
          <p className="text-sm text-[#A1A1AA]">{activeWatchItem.channelTitle}</p>
        )}

        {/* Primary Action Buttons (>= 56px height) */}
        <div className="flex flex-wrap gap-3 pt-1">
          <button
            onClick={handleWatch}
            className="min-h-[56px] px-5 rounded-2xl bg-[#E50914] text-white font-bold flex items-center gap-2"
          >
            <Play className="w-5 h-5 fill-current" />
            Watch
          </button>

          <button
            onClick={handleDownload}
            disabled={!isDownloadable || downloading}
            className={`min-h-[56px] px-5 rounded-2xl font-bold flex items-center gap-2 transition-colors ${
              isDownloadable
                ? 'bg-[#22C55E] text-black hover:bg-[#1eb053]'
                : 'bg-[#20202A] text-[#A1A1AA] opacity-70 cursor-not-allowed'
            }`}
            title={
              isDownloadable
                ? 'Download file to device'
                : 'Downloads disabled for YouTube/HLS streams'
            }
          >
            <Download className="w-5 h-5" />
            {downloading ? 'Downloading...' : 'Download'}
          </button>

          <button
            onClick={() =>
              shareToChat({
                kind: 'media',
                id: activeWatchItem.id,
                title: activeWatchItem.title,
                subtitle: activeWatchItem.collection || activeWatchItem.sourceType,
                url: activeWatchItem.sourceUrl,
                sourceType: activeWatchItem.sourceType,
                thumbnailUrl: activeWatchItem.thumbnailUrl,
              })
            }
            className="min-h-[56px] px-5 rounded-2xl bg-[#20202A] hover:bg-[#2a2a36] border border-[#272733] text-[#F4F4F6] font-bold flex items-center gap-2"
          >
            <Share2 className="w-5 h-5 text-[#3B82F6]" />
            Share to Chat
          </button>

          <button
            onClick={handleSaveToVault}
            className="min-h-[56px] px-5 rounded-2xl bg-[#20202A] hover:bg-[#2a2a36] border border-[#272733] text-[#F4F4F6] font-bold flex items-center gap-2"
          >
            <BookmarkPlus className="w-5 h-5 text-[#F59E0B]" />
            Save to Vault
          </button>

          {(activeWatchItem.sourceType === 'youtube_video' ||
            activeWatchItem.sourceType === 'youtube_short' ||
            activeWatchItem.sourceType === 'youtube_playlist') && (
            <a
              href={activeWatchItem.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[56px] px-5 rounded-2xl bg-[#20202A] hover:bg-[#2a2a36] border border-[#272733] text-[#F4F4F6] font-bold flex items-center gap-2"
            >
              Open in YouTube App
            </a>
          )}
        </div>

        {!isDownloadable && (
          <div className="flex items-center gap-2 text-xs text-[#A1A1AA] pt-1">
            <Info className="w-4 h-4 text-[#A1A1AA]" />
            <span>
              YouTube & live HLS streams play directly via official embed. Download is enabled for direct Family Vault files & Google Drive links.
            </span>
          </div>
        )}

        {statusMsg && (
          <div className="rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/30 px-4 py-3 text-sm text-[#22C55E] font-medium">
            {statusMsg}
          </div>
        )}
      </div>

      <ExternalFallbackBar item={activeWatchItem} />

      {upNext.length > 0 && (
        <section className="space-y-3 pt-4">
          <h2 className="text-lg font-extrabold text-[#F4F4F6]">Up Next from Family Vault</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {upNext.map((item) => (
              <VideoCard key={item.id} item={item} onPlay={openWatchItem} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
