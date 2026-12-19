import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Download, Share2, BookmarkPlus, Play, Pause, Info, RotateCcw } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import {
  fetchVaultItems,
  addVaultItem,
  saveWatchProgress,
  getLocalWatchProgress,
} from '../../services/vaultService';
import { downloadMediaItem } from '../../services/downloadService';
import UniversalPlayer from '../../components/player/UniversalPlayer';
import ExternalFallbackBar from '../../components/player/ExternalFallbackBar';
import VideoCard from '../../components/cards/VideoCard';
import { loadCuratedFamilyFeeds, searchYouTube } from '../../services/youtubeService';
import { DEFAULT_FOLLOWED_CHANNELS } from '../../data/followedChannels';

function formatTimestamp(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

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
  const [resumeDismissed, setResumeDismissed] = useState(false);
  const [chosenStartTime, setChosenStartTime] = useState(0);
  const [isWatching, setIsWatching] = useState(false);

  useEffect(() => {
    const attach = () => {
      const video = document.querySelector('video');
      if (!video) return undefined;
      setIsWatching(!video.paused && !video.ended);
      const onPlay = () => setIsWatching(true);
      const onPause = () => setIsWatching(false);
      video.addEventListener('play', onPlay);
      video.addEventListener('pause', onPause);
      video.addEventListener('ended', onPause);
      return () => {
        video.removeEventListener('play', onPlay);
        video.removeEventListener('pause', onPause);
        video.removeEventListener('ended', onPause);
      };
    };
    let cleanup = attach();
    const timer = cleanup ? undefined : window.setTimeout(() => {
      cleanup = attach();
    }, 350);
    return () => {
      if (timer) window.clearTimeout(timer);
      cleanup?.();
    };
  }, [activeWatchItem?.id]);

  const savedSec = useMemo(() => {
    if (!activeWatchItem) return 0;
    const localMatch = getLocalWatchProgress().find(
      (p) => p.mediaKey === activeWatchItem.id || p.sourceUrl === activeWatchItem.sourceUrl
    );
    return Math.max(activeWatchItem.positionSeconds || 0, localMatch?.positionSeconds || 0);
  }, [activeWatchItem?.id, activeWatchItem?.sourceUrl, activeWatchItem?.positionSeconds]);

  useEffect(() => {
    if (!activeWatchItem?.id) return;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setResumeDismissed(false);
    setChosenStartTime(0);
    setStatusMsg('');
  }, [activeWatchItem?.id]);

  const isYouTubeItem =
    activeWatchItem?.sourceType === 'youtube_video' ||
    activeWatchItem?.sourceType === 'youtube_short' ||
    activeWatchItem?.sourceType === 'youtube_playlist';

  const { data: vaultItems = [] } = useQuery({
    queryKey: ['vault-items'],
    queryFn: fetchVaultItems,
    enabled: !isYouTubeItem,
  });

  const { data: relatedYt = [] } = useQuery({
    queryKey: ['yt-related', activeWatchItem?.id, activeWatchItem?.channelTitle],
    enabled: Boolean(isYouTubeItem && activeWatchItem?.id),
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      if (!activeWatchItem) return [];
      const topic = activeWatchItem.channelTitle || activeWatchItem.title.split(/\s+/).slice(0, 3).join(' ');
      try {
        const res = await searchYouTube(topic, 'video');
        if (res.items.length > 1) {
          return res.items.filter((it) => it.id !== activeWatchItem.id).slice(0, 6);
        }
      } catch {}
      const curated = await loadCuratedFamilyFeeds(DEFAULT_FOLLOWED_CHANNELS.slice(0, 6));
      const sameCh = curated.filter(
        (it) => it.id !== activeWatchItem.id && it.channelTitle === activeWatchItem.channelTitle
      );
      const rest = curated.filter((it) => it.id !== activeWatchItem.id && it.channelTitle !== activeWatchItem.channelTitle);
      return [...sameCh, ...rest].slice(0, 6);
    },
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
    if (isYouTubeItem) {
      const iframe = document.querySelector<HTMLIFrameElement>('iframe[src*="youtube-nocookie.com"]');
      if (iframe?.contentWindow) {
        const nextWatching = !isWatching;
        iframe.contentWindow.postMessage(
          JSON.stringify({
            event: 'command',
            func: nextWatching ? 'playVideo' : 'pauseVideo',
            args: [],
          }),
          '*'
        );
        setIsWatching(nextWatching);
      }
      if (!isWatching) window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const video = document.querySelector('video');
    if (video && !video.paused && !video.ended) {
      video.pause();
      setIsWatching(false);
      return;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    video?.play().then(() => setIsWatching(true)).catch(() => {});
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

  const upNext = isYouTubeItem
    ? relatedYt
    : vaultItems.filter((it) => it.id !== activeWatchItem.id).slice(0, 6);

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
        key={activeWatchItem.id}
        item={activeWatchItem}
        startTime={chosenStartTime}
        onTimeUpdate={(sec, dur) => saveWatchProgress(userName, activeWatchItem, sec, dur)}
      />

      {savedSec > 10 && !resumeDismissed && (
        <div className="rounded-2xl bg-[#16161D] border border-[#3B82F6]/40 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold text-[#F4F4F6]">
            Continue where you left off ({formatTimestamp(savedSec)})?
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setChosenStartTime(savedSec);
                setResumeDismissed(true);
                const video = document.querySelector('video');
                if (video) {
                  try {
                    video.currentTime = savedSec;
                  } catch {}
                  video.play().catch(() => {});
                }
              }}
              className="min-h-[44px] px-4 rounded-xl bg-[#E50914] text-white text-sm font-bold flex items-center gap-1.5"
            >
              <Play className="w-4 h-4 fill-current" />
              Resume from {formatTimestamp(savedSec)}
            </button>
            <button
              onClick={() => {
                setChosenStartTime(0);
                setResumeDismissed(true);
                const video = document.querySelector('video');
                if (video) {
                  try {
                    video.currentTime = 0;
                  } catch {}
                  video.play().catch(() => {});
                }
              }}
              className="min-h-[44px] px-4 rounded-xl bg-[#20202A] border border-[#272733] text-[#F4F4F6] text-sm font-bold flex items-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" />
              Start Over
            </button>
          </div>
        </div>
      )}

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
            {isWatching ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current" />}
            {isWatching ? 'Pause' : 'Watch'}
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
          <h2 className="text-lg font-extrabold text-[#F4F4F6]">
            {isYouTubeItem ? 'Related YouTube Videos' : 'Up Next from Family Vault'}
          </h2>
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
