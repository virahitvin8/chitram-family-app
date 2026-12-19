import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Virtual } from 'swiper/modules';
import type { Swiper as SwiperInstance } from 'swiper';
import Hls from 'hls.js';
import 'swiper/css';
import { Tv, Volume2, VolumeX, LayoutGrid, X, Share2, SkipForward, RefreshCw, Maximize2, Minimize2 } from 'lucide-react';
import { loadIptvChannels } from '../../services/tvService';
import { filterChannelsForBracket } from '../../services/m3uParser';
import { useProfileStore } from '../../store/useProfileStore';
import { useAppStore } from '../../store/useAppStore';
import type { IptvChannel, TvCategory } from '../../types/tv';
import JumpingLogoLoader from '../../components/layout/JumpingLogoLoader';

const CATEGORIES: TvCategory[] = [
  'All',
  'Telugu',
  'Kids',
  'News',
  'Movies',
  'Science',
  'Music',
  'Devotional',
];

function ActiveChannelVideo({
  channel,
  isActive,
  muted,
  onSkipNext,
}: {
  channel: IptvChannel;
  isActive: boolean;
  muted: boolean;
  onSkipNext: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stalled, setStalled] = useState(false);
  const [buffering, setBuffering] = useState(true);
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !isActive) return;

    setStalled(false);
    setBuffering(true);
    let hls: Hls | null = null;
    let alive = true;

    const timer = window.setTimeout(() => {
      if (alive && video.readyState < 2) {
        setStalled(true);
        setBuffering(false);
      }
    }, 5500);

    const onPlaying = () => {
      if (!alive) return;
      setStalled(false);
      setBuffering(false);
      window.clearTimeout(timer);
    };

    video.addEventListener('playing', onPlaying);

    if (Hls.isSupported() && channel.url.includes('.m3u8')) {
      hls = new Hls({
        enableWorker: true,
        startLevel: -1,
        maxBufferLength: 12,
        lowLatencyMode: false,
      });
      hls.loadSource(channel.url);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch(() => {});
      });
      hls.on(Hls.Events.ERROR, (_evt, data) => {
        if (data.fatal && alive) {
          setStalled(true);
          setBuffering(false);
        }
      });
    } else {
      video.src = channel.url;
      video.play().catch(() => {});
    }

    return () => {
      alive = false;
      window.clearTimeout(timer);
      video.removeEventListener('playing', onPlaying);
      if (hls) {
        hls.destroy();
        hls = null;
      }
      video.removeAttribute('src');
      video.load();
    };
  }, [channel.url, isActive, retryTick]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = muted;
    }
  }, [muted]);

  return (
    <div className="relative w-full h-full bg-[#0B0B0F] flex items-center justify-center">
      {isActive ? (
        <video
          ref={videoRef}
          muted={muted}
          playsInline
          autoPlay
          className="w-full h-full object-contain bg-black"
        />
      ) : null}

      {/* Channel Logo Placeholder while buffering */}
      {(buffering || !isActive) && !stalled && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0B0B0F]/85 pointer-events-none p-6 text-center">
          {channel.logo ? (
            <img
              src={channel.logo}
              alt={channel.name}
              className="w-24 h-24 object-contain rounded-2xl bg-white/10 p-3 mb-4"
            />
          ) : (
            <div className="w-24 h-24 rounded-2xl bg-[#16161D] border border-[#272733] flex items-center justify-center mb-4">
              <Tv className="w-12 h-12 text-[#3B82F6]" />
            </div>
          )}
          <p className="text-xl font-extrabold text-[#F4F4F6]">{channel.name}</p>
          <p className="text-xs text-[#A1A1AA] mt-1">{channel.category} • Loading stream...</p>
        </div>
      )}

      {/* 5-Second Stream Health Fallback */}
      {stalled && isActive && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#0B0B0F]/95 p-6 text-center space-y-5">
          <div className="w-20 h-20 rounded-3xl bg-[#F59E0B]/15 text-[#F59E0B] flex items-center justify-center">
            <Tv className="w-10 h-10" />
          </div>
          <div>
            <h3 className="text-xl font-extrabold text-[#F4F4F6]">{channel.name} is offline</h3>
            <p className="text-sm text-[#A1A1AA] mt-1">
              Free live TV streams occasionally go offline.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 justify-center">
            <button
              onClick={() => setRetryTick((t) => t + 1)}
              className="min-h-[56px] px-6 rounded-2xl bg-[#20202A] border border-[#272733] text-[#F4F4F6] font-bold flex items-center gap-2"
            >
              <RefreshCw className="w-5 h-5" />
              Retry
            </button>
            <button
              onClick={onSkipNext}
              className="min-h-[56px] px-6 rounded-2xl bg-[#E50914] text-white font-bold flex items-center gap-2 shadow-lg"
            >
              Skip to Next Channel
              <SkipForward className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function LiveTvPage() {
  const { activeBracket } = useProfileStore();
  const { activeTvChannel, shareToChat } = useAppStore();
  const [activeIndex, setActiveIndex] = useState(0);
  const [muted, setMuted] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [fullScreen, setFullScreen] = useState(false);
  const [category, setCategory] = useState<TvCategory>('Telugu');
  const swiperRef = useRef<SwiperInstance | null>(null);

  const { data: allChannels = [], isLoading } = useQuery({
    queryKey: ['iptv-channels'],
    queryFn: () => loadIptvChannels(false),
    staleTime: 1000 * 60 * 30,
  });

  const safeChannels = filterChannelsForBracket(allChannels, activeBracket);
  const hasTeluguChannels = safeChannels.some((c) => c.category === 'Telugu');

  useEffect(() => {
    if (safeChannels.length > 0 && category === 'Telugu' && !hasTeluguChannels) {
      setCategory('All');
    }
  }, [safeChannels.length, category, hasTeluguChannels]);

  const filteredChannels =
    category === 'All'
      ? safeChannels
      : safeChannels.filter((c) => c.category === category);

  useEffect(() => {
    setActiveIndex(0);
    swiperRef.current?.slideTo(0, 0);
  }, [activeBracket]);

  useEffect(() => {
    const onRemote = (e: Event) => {
      const action = (e as CustomEvent<string>).detail;
      if (action === 'next') swiperRef.current?.slideNext();
      if (action === 'prev') swiperRef.current?.slidePrev();
    };
    window.addEventListener('fp-remote-action', onRemote);
    return () => window.removeEventListener('fp-remote-action', onRemote);
  }, []);

  useEffect(() => {
    if (activeTvChannel && filteredChannels.length > 0) {
      const idx = filteredChannels.findIndex((c) => c.url === activeTvChannel.url);
      if (idx >= 0) {
        setActiveIndex(idx);
        swiperRef.current?.slideTo(idx, 0);
      }
    }
  }, [activeTvChannel, filteredChannels.length]);

  const currentChannel = filteredChannels[activeIndex];

  if (isLoading) {
    return (
      <div className="h-[calc(100dvh-140px)] rounded-3xl bg-[#16161D] border border-[#272733] flex items-center justify-center">
        <JumpingLogoLoader label="Loading Live TV Channels..." />
      </div>
    );
  }

  if (filteredChannels.length === 0) {
    return (
      <div className="h-[calc(100dvh-140px)] rounded-3xl bg-[#16161D] border border-[#272733] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-[#20202A] flex items-center justify-center text-[#3B82F6]">
          <Tv className="w-8 h-8" />
        </div>
        <div className="space-y-1">
          <h2 className="text-xl font-extrabold text-[#F4F4F6]">No channels in this category</h2>
          <p className="text-sm text-[#A1A1AA]">
            No age-appropriate Live TV channels match the current filter.
          </p>
        </div>
        {category !== 'All' && (
          <button
            onClick={() => {
              setCategory('All');
              setActiveIndex(0);
            }}
            className="min-h-[48px] px-5 rounded-xl bg-[#E50914] text-white font-bold text-sm"
          >
            Show All Channels
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className={
        fullScreen
          ? 'fixed inset-0 z-50 w-screen h-dvh bg-black'
          : 'relative h-[calc(100dvh-132px)] md:h-[calc(100dvh-48px)] w-full rounded-3xl overflow-hidden bg-black border border-[#3f7e52]'
      }
    >
      <Swiper
        direction="vertical"
        modules={[Virtual]}
        virtual={{ addSlidesAfter: 1, addSlidesBefore: 1 }}
        className="w-full h-full"
        onSwiper={(sw) => {
          swiperRef.current = sw;
        }}
        onSlideChange={(sw) => setActiveIndex(sw.activeIndex)}
      >
        {filteredChannels.map((ch, idx) => (
          <SwiperSlide key={ch.id} virtualIndex={idx} className="w-full h-full">
            <ActiveChannelVideo
              channel={ch}
              isActive={idx === activeIndex}
              muted={muted}
              onSkipNext={() => swiperRef.current?.slideNext()}
            />
          </SwiperSlide>
        ))}
      </Swiper>

      {/* Top Channel Badge */}
      {currentChannel && (
        <div className="absolute top-4 left-4 right-4 z-20 flex items-center justify-between pointer-events-none">
          <div className="px-4 py-2 rounded-2xl bg-black/70 backdrop-blur-md border border-white/10 pointer-events-auto">
            <p className="text-sm font-extrabold text-white">{currentChannel.name}</p>
            <p className="text-[11px] text-[#A1A1AA]">
              {currentChannel.category} • Swipe ↑↓ to change
            </p>
          </div>
        </div>
      )}

      {/* Bottom Controls: Mute, Share, and Giant 56x56 Channels Grid Button */}
      <div className="absolute bottom-5 right-5 z-20 flex items-center gap-3">
        {currentChannel && (
          <button
            onClick={() =>
              shareToChat({
                kind: 'tv',
                id: currentChannel.id,
                title: currentChannel.name,
                subtitle: `Live TV • ${currentChannel.category}`,
                url: currentChannel.url,
                channelName: currentChannel.name,
                category: currentChannel.category,
                thumbnailUrl: currentChannel.logo,
              })
            }
            className="w-14 h-14 rounded-2xl bg-black/75 backdrop-blur-md border border-white/15 text-[#3B82F6] flex items-center justify-center shadow-lg"
            aria-label="Share Channel to Chat"
          >
            <Share2 className="w-6 h-6" />
          </button>
        )}

        <button
          onClick={() => setFullScreen(!fullScreen)}
          className="w-14 h-14 rounded-2xl bg-black/75 backdrop-blur-md border border-white/15 text-[#4ade80] flex items-center justify-center shadow-lg"
          aria-label={fullScreen ? 'Compact Screen' : 'Full Screen'}
          title={fullScreen ? 'Short Screen' : 'Full Screen'}
        >
          {fullScreen ? <Minimize2 className="w-6 h-6" /> : <Maximize2 className="w-6 h-6" />}
        </button>

        <button
          onClick={() => setMuted(!muted)}
          className="w-14 h-14 rounded-2xl bg-black/75 backdrop-blur-md border border-white/15 text-white flex items-center justify-center shadow-lg"
          aria-label={muted ? 'Unmute' : 'Mute'}
        >
          {muted ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
        </button>

        <button
          onClick={() => setDrawerOpen(true)}
          className="min-w-[56px] h-14 px-4 rounded-2xl bg-[#E50914] text-white font-extrabold flex items-center gap-2 shadow-xl"
          aria-label="Open Channels Grid"
        >
          <LayoutGrid className="w-6 h-6" />
          <span className="hidden sm:inline">Channels</span>
        </button>
      </div>

      {/* Mode B: Slide-Up Manual Channel Grid Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-lg flex flex-col justify-end">
          <div className="h-[82dvh] rounded-t-3xl bg-[#16161D] border-t border-[#272733] flex flex-col p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-extrabold text-[#F4F4F6]">
                Live Channels ({filteredChannels.length})
              </h2>
              <button
                onClick={() => setDrawerOpen(false)}
                className="w-12 h-12 rounded-2xl bg-[#20202A] flex items-center justify-center text-white"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => {
                    setCategory(cat);
                    setActiveIndex(0);
                  }}
                  className={`min-h-[48px] px-4 rounded-xl text-sm font-bold whitespace-nowrap ${
                    category === cat
                      ? 'bg-[#E50914] text-white'
                      : 'bg-[#20202A] text-[#A1A1AA]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pb-6">
              {filteredChannels.map((ch, idx) => (
                <button
                  key={ch.id}
                  onClick={() => {
                    setActiveIndex(idx);
                    swiperRef.current?.slideTo(idx, 0);
                    setDrawerOpen(false);
                  }}
                  className={`min-h-[104px] p-3 rounded-2xl border text-left flex flex-col items-center justify-center gap-2 transition-colors ${
                    idx === activeIndex
                      ? 'bg-[#20202A] border-[#E50914]'
                      : 'bg-[#0B0B0F] border-[#272733] hover:border-[#3f3f52]'
                  }`}
                >
                  {ch.logo ? (
                    <img
                      src={ch.logo}
                      alt={ch.name}
                      loading="lazy"
                      className="w-12 h-12 object-contain rounded-lg"
                    />
                  ) : (
                    <Tv className="w-8 h-8 text-[#3B82F6]" />
                  )}
                  <span className="text-xs font-bold text-[#F4F4F6] text-center line-clamp-2">
                    {ch.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
