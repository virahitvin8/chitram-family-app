import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Virtual } from 'swiper/modules';
import type { Swiper as SwiperInstance } from 'swiper';
import Hls from 'hls.js';
import 'swiper/css';
import { Tv, Volume2, VolumeX, LayoutGrid, X, Share2, SkipForward, RefreshCw, Maximize2, Minimize2, Gauge, RotateCw, Search, Sun } from 'lucide-react';
import { loadIptvChannels } from '../../services/tvService';
import { filterChannelsForBracket, matchesTvCategory } from '../../services/m3uParser';
import {
  buildResilientHlsConfig,
  getSavedNetworkProfile,
  recoverAudioVideoSync,
  saveNetworkProfile,
  type NetworkPlaybackProfile,
} from '../../services/adaptiveMediaConfig';
import { useProfileStore } from '../../store/useProfileStore';
import { useAppStore } from '../../store/useAppStore';
import type { IptvChannel, TvCategory } from '../../types/tv';
import { openExternalHttpUrl } from '../../services/nativeBridge';
import JumpingLogoLoader from '../../components/layout/JumpingLogoLoader';

const CATEGORIES: TvCategory[] = [
  'All',
  'Telugu',
  'English',
  'Hindi',
  'Indian',
  'Science',
  'Historical',
  'Kids',
  'Devotional',
  'News',
  'Movies',
  'Music',
  'Serials',
];

function ActiveChannelVideo({
  channel,
  isActive,
  muted,
  volume,
  brightness,
  networkProfile,
  syncNonce,
  onSkipNext,
  onHealthChange,
}: {
  channel: IptvChannel;
  isActive: boolean;
  muted: boolean;
  volume: number;
  brightness: number;
  networkProfile: NetworkPlaybackProfile;
  syncNonce: number;
  onSkipNext: () => void;
  onHealthChange: (id: string, status: 'live' | 'offline') => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stalled, setStalled] = useState(false);
  const [buffering, setBuffering] = useState(true);
  const [retryTick, setRetryTick] = useState(0);
  const [netLabel, setNetLabel] = useState('');

  useEffect(() => {
    if (videoRef.current && syncNonce > 0) {
      recoverAudioVideoSync(videoRef.current);
    }
  }, [syncNonce]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !isActive) return;

    setStalled(false);
    setBuffering(true);
    let hls: Hls | null = null;
    let alive = true;
    let skipTimer: number | undefined;
    let nudgeTimer: number | undefined;
    const { hlsConfig, stallTimeoutMs, diagnostics } = buildResilientHlsConfig(networkProfile);
    setNetLabel(diagnostics.constrainedMode ? 'Slow-Net Saver (Sync Lock)' : 'Adaptive Smooth');

    const timer = window.setTimeout(() => {
      if (alive && video.readyState < 2) {
        setStalled(true);
        setBuffering(false);
        onHealthChange(channel.id, 'offline');
        skipTimer = window.setTimeout(() => {
          if (alive) onSkipNext();
        }, 1600);
      }
    }, stallTimeoutMs);

    const onPlaying = () => {
      if (!alive) return;
      setStalled(false);
      setBuffering(false);
      onHealthChange(channel.id, 'live');
      window.clearTimeout(timer);
    };

    const onWaiting = () => {
      if (!alive) return;
      setBuffering(true);
      nudgeTimer = window.setTimeout(() => {
        if (alive && videoRef.current && videoRef.current.readyState < 3 && !videoRef.current.paused) {
          recoverAudioVideoSync(videoRef.current);
        }
      }, 2200);
    };

    video.addEventListener('playing', onPlaying);
    video.addEventListener('waiting', onWaiting);

    // Slight debounce prevents decoder hangs when rapidly swiping or switching playlists
    const startTimer = window.setTimeout(() => {
      if (!alive) return;
      if (Hls.isSupported() && channel.url.includes('.m3u8')) {
        hls = new Hls(hlsConfig);
        hls.loadSource(channel.url);
        hls.attachMedia(video);
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          if (alive) video.play().catch(() => {});
        });
        hls.on(Hls.Events.ERROR, (_evt, data) => {
          if (!alive || !data.fatal) return;
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
            hls?.startLoad();
          } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            hls?.recoverMediaError();
          } else {
            setStalled(true);
            setBuffering(false);
            onHealthChange(channel.id, 'offline');
          }
        });
      } else {
        video.src = channel.url;
        video.play().catch(() => {});
      }
    }, 120);

    return () => {
      alive = false;
      window.clearTimeout(timer);
      if (skipTimer) window.clearTimeout(skipTimer);
      if (nudgeTimer) window.clearTimeout(nudgeTimer);
      window.clearTimeout(startTimer);
      video.removeEventListener('playing', onPlaying);
      video.removeEventListener('waiting', onWaiting);
      if (hls) {
        hls.destroy();
        hls = null;
      }
      video.pause();
      video.removeAttribute('src');
    };
  }, [channel.url, isActive, retryTick, networkProfile]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = muted;
      videoRef.current.volume = Math.max(0, Math.min(1, volume));
    }
  }, [muted, volume]);

  return (
    <div className="relative w-full h-full bg-[#0B0B0F] flex items-center justify-center" style={{ filter: `brightness(${brightness})` }}>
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
          <p className="text-xs text-[#86efac] mt-1">{channel.category} • {netLabel || 'Loading stream...'}</p>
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
              Skipping to next live channel or tap Retry below. (Paid channels like Star Maa/Zee require personal JioTV/TataPlay bridge.)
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
  const [volume, setVolume] = useState(1);
  const [brightness, setBrightness] = useState(1);
  const [gestureHud, setGestureHud] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [channelSearch, setChannelSearch] = useState('');
  const [channelStatusMap, setChannelStatusMap] = useState<Record<string, 'live' | 'offline'>>({});
  const [fullScreen, setFullScreen] = useState(false);
  const [landscapeMode, setLandscapeMode] = useState(false);
  const [category, setCategory] = useState<TvCategory>('Telugu');
  const [networkProfile, setNetworkProfile] = useState<NetworkPlaybackProfile>(getSavedNetworkProfile);
  const [syncNonce, setSyncNonce] = useState(0);
  const swiperRef = useRef<SwiperInstance | null>(null);
  const edgeTouchRef = useRef<{ side: 'left' | 'right'; startY: number; startVal: number } | null>(null);
  const hudTimerRef = useRef<number | undefined>(undefined);

  const flashHud = (label: string) => {
    setGestureHud(label);
    if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
    hudTimerRef.current = window.setTimeout(() => setGestureHud(null), 1100);
  };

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

  const q = channelSearch.trim().toLowerCase();
  const filteredChannels = safeChannels.filter((c) => {
    if (!matchesTvCategory(c, category)) return false;
    if (!q) return true;
    return c.name.toLowerCase().includes(q) || c.category.toLowerCase().includes(q);
  });

  // Lightweight background probe so playlist green/red dots update while browsing
  useEffect(() => {
    if (filteredChannels.length === 0) return;
    let cancelled = false;
    const windowSlice = drawerOpen
      ? filteredChannels.slice(0, 24)
      : filteredChannels.slice(Math.max(0, activeIndex - 2), activeIndex + 6);
    const pending = windowSlice.filter((c) => !channelStatusMap[c.id]);
    if (pending.length === 0) return;

    const probe = async () => {
      await Promise.all(
        pending.slice(0, 8).map(async (ch) => {
          const ctrl = new AbortController();
          const tid = window.setTimeout(() => ctrl.abort(), 2500);
          try {
            await fetch(ch.url, { method: 'HEAD', mode: 'no-cors', signal: ctrl.signal });
            if (!cancelled) {
              setChannelStatusMap((prev) => (prev[ch.id] ? prev : { ...prev, [ch.id]: 'live' }));
            }
          } catch {
            if (!cancelled) {
              setChannelStatusMap((prev) => (prev[ch.id] ? prev : { ...prev, [ch.id]: 'offline' }));
            }
          } finally {
            window.clearTimeout(tid);
          }
        })
      );
    };
    probe();
    return () => {
      cancelled = true;
    };
  }, [drawerOpen, activeIndex, category, filteredChannels.length]);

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

  const toggleOrientation = async () => {
    const next = !landscapeMode;
    setLandscapeMode(next);
    if (next) setFullScreen(true);
    try {
      const ori = (window.screen as any)?.orientation;
      if (next && ori?.lock) {
        await ori.lock('landscape').catch(() => {});
      } else if (!next && ori?.unlock) {
        ori.unlock();
      }
    } catch {}
  };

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
        landscapeMode
          ? 'fixed inset-0 z-50 bg-black flex items-center justify-center overflow-hidden'
          : fullScreen
            ? 'fixed inset-0 z-50 w-screen h-dvh bg-black overflow-hidden'
            : 'relative h-[calc(100dvh-132px)] md:h-[calc(100dvh-48px)] w-full rounded-3xl overflow-hidden bg-black border border-[#3f7e52]'
      }
      style={
        fullScreen || landscapeMode
          ? {
              paddingTop: 'env(safe-area-inset-top)',
              paddingBottom: 'env(safe-area-inset-bottom)',
              paddingLeft: 'env(safe-area-inset-left)',
              paddingRight: 'env(safe-area-inset-right)',
            }
          : undefined
      }
    >
      <div
        className={
          landscapeMode
            ? 'relative w-[100dvh] h-[100dvw] rotate-90 origin-center bg-black flex-shrink-0 overflow-hidden'
            : 'relative w-full h-full overflow-hidden'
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
              volume={volume}
              brightness={brightness}
              networkProfile={networkProfile}
              syncNonce={syncNonce}
              onSkipNext={() => swiperRef.current?.slideNext()}
              onHealthChange={(id, st) =>
                setChannelStatusMap((prev) => (prev[id] === st ? prev : { ...prev, [id]: st }))
              }
            />
          </SwiperSlide>
        ))}
      </Swiper>

      {/* Left Edge Gesture Zone: Brightness Up / Down */}
      <div
        className="absolute left-0 top-16 bottom-20 w-10 z-20 touch-none"
        onTouchStart={(e) => {
          const y = e.touches[0]?.clientY;
          if (y != null) edgeTouchRef.current = { side: 'left', startY: y, startVal: brightness };
        }}
        onTouchMove={(e) => {
          const state = edgeTouchRef.current;
          const y = e.touches[0]?.clientY;
          if (!state || state.side !== 'left' || y == null) return;
          const next = Math.max(0.4, Math.min(1.4, state.startVal + (state.startY - y) / 180));
          setBrightness(next);
          flashHud(`☀️ Brightness ${Math.round(next * 100)}%`);
        }}
        onTouchEnd={() => {
          edgeTouchRef.current = null;
        }}
      />

      {/* Right Edge Gesture Zone: Volume Up / Down */}
      <div
        className="absolute right-0 top-16 bottom-20 w-10 z-20 touch-none"
        onTouchStart={(e) => {
          const y = e.touches[0]?.clientY;
          if (y != null) edgeTouchRef.current = { side: 'right', startY: y, startVal: volume };
        }}
        onTouchMove={(e) => {
          const state = edgeTouchRef.current;
          const y = e.touches[0]?.clientY;
          if (!state || state.side !== 'right' || y == null) return;
          const next = Math.max(0, Math.min(1, state.startVal + (state.startY - y) / 180));
          setVolume(next);
          if (next > 0 && muted) setMuted(false);
          flashHud(`🔊 Audio ${Math.round(next * 100)}%`);
        }}
        onTouchEnd={() => {
          edgeTouchRef.current = null;
        }}
      />

      {gestureHud && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-full bg-black/80 border border-[#2dd4bf]/50 text-xs font-extrabold text-white pointer-events-none flex items-center gap-1.5 shadow-lg">
          <Sun className="w-3.5 h-3.5 text-[#fbbf24]" />
          {gestureHud}
        </div>
      )}

      {/* Top Channel Badge with Live Green / Offline Red Status Dot */}
      {currentChannel && (
        <div className="absolute top-4 left-4 right-4 z-20 flex items-center justify-between pointer-events-none">
          <div className="px-3.5 py-2 rounded-2xl bg-black/70 backdrop-blur-md border border-white/10 pointer-events-auto flex items-center gap-2.5">
            <div className="relative w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0">
              {currentChannel.logo ? (
                <img src={currentChannel.logo} alt="" className="w-7 h-7 object-contain rounded" />
              ) : (
                <Tv className="w-4 h-4 text-[#3B82F6]" />
              )}
              <span
                className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-black ${
                  channelStatusMap[currentChannel.id] === 'offline'
                    ? 'bg-[#ef4444]'
                    : channelStatusMap[currentChannel.id] === 'live'
                      ? 'bg-[#22C55E]'
                      : 'bg-[#fbbf24]'
                }`}
                title={
                  channelStatusMap[currentChannel.id] === 'offline'
                    ? 'Channel offline'
                    : channelStatusMap[currentChannel.id] === 'live'
                      ? 'Channel live'
                      : 'Checking stream'
                }
              />
            </div>
            <div>
              <p className="text-sm font-extrabold text-white">{currentChannel.name}</p>
              <p className="text-[11px] text-[#A1A1AA]">
                {currentChannel.category} • Swipe ↑↓ to change
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Clean Controls: In Fullscreen show only Exit, Rotate, Audio, Playlist; normal view includes Share & Net */}
      <div className="absolute bottom-4 right-4 z-20 flex flex-wrap items-center justify-end gap-2">
        {!fullScreen && !landscapeMode && (
          <>
            <button
              onClick={() => {
                const next: NetworkPlaybackProfile =
                  networkProfile === 'auto' ? 'low_data' : networkProfile === 'low_data' ? 'hd' : 'auto';
                saveNetworkProfile(next);
                setNetworkProfile(next);
              }}
              className="h-12 px-3 rounded-2xl bg-[#0c291b]/90 backdrop-blur-md border border-[#4ade80]/50 text-[#86efac] text-xs font-extrabold flex items-center gap-1.5 shadow-lg"
              title="Switch network bandwidth buffer profile"
            >
              <Gauge className="w-4 h-4 text-[#4ade80]" />
              {networkProfile === 'low_data' ? 'Saver' : networkProfile === 'hd' ? 'HD' : 'Auto Net'}
            </button>

            <button
              onClick={() => setSyncNonce((n) => n + 1)}
              className="h-12 px-3 rounded-2xl bg-[#0c291b]/90 backdrop-blur-md border border-[#4ade80]/50 text-[#fbbf24] text-xs font-extrabold flex items-center gap-1.5 shadow-lg"
              title="Re-sync delayed audio/video frames"
            >
              <RefreshCw className="w-4 h-4" />
              <span className="hidden sm:inline">Re-sync A/V</span>
            </button>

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
                className="w-12 h-12 rounded-2xl bg-black/75 backdrop-blur-md border border-white/15 text-[#3B82F6] flex items-center justify-center shadow-lg"
                aria-label="Share Channel to Chat"
              >
                <Share2 className="w-5 h-5" />
              </button>
            )}
          </>
        )}

        <button
          onClick={toggleOrientation}
          className={`w-12 h-12 rounded-2xl backdrop-blur-md border flex items-center justify-center shadow-lg ${
            landscapeMode
              ? 'bg-[#22C55E] text-[#052e16] border-[#4ade80]'
              : 'bg-black/75 border-white/15 text-[#fbbf24]'
          }`}
          aria-label="Toggle Horizontal / Vertical Screen"
          title={landscapeMode ? 'Switch to Vertical' : 'Switch to Horizontal'}
        >
          <RotateCw className="w-5 h-5" />
        </button>

        <button
          onClick={() => {
            if (landscapeMode) setLandscapeMode(false);
            setFullScreen(!fullScreen);
          }}
          className="w-12 h-12 rounded-2xl bg-black/75 backdrop-blur-md border border-white/15 text-[#4ade80] flex items-center justify-center shadow-lg"
          aria-label={fullScreen ? 'Exit Full Screen' : 'Full Screen'}
          title={fullScreen ? 'Exit Full Screen' : 'Full Screen'}
        >
          {fullScreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
        </button>

        <button
          onClick={() => setMuted(!muted)}
          className="w-12 h-12 rounded-2xl bg-black/75 backdrop-blur-md border border-white/15 text-white flex items-center justify-center shadow-lg"
          aria-label={muted ? 'Unmute' : 'Mute'}
        >
          {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>

        <button
          onClick={() => setDrawerOpen(true)}
          className="h-12 px-4 rounded-2xl bg-[#E50914] text-white font-extrabold flex items-center gap-2 shadow-xl"
          aria-label="Open Playlist"
        >
          <LayoutGrid className="w-5 h-5" />
          <span className="text-xs sm:text-sm">Playlist</span>
        </button>
      </div>

      {/* Mode B: Slide-Up Manual Channel Grid Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-lg flex flex-col justify-end">
          <div className="h-[82dvh] rounded-t-3xl bg-[#16161D] border-t border-[#272733] flex flex-col p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xl font-extrabold text-[#F4F4F6]">
                Playlist ({filteredChannels.length})
              </h2>
              <button
                onClick={() => setDrawerOpen(false)}
                className="w-12 h-12 rounded-2xl bg-[#20202A] flex items-center justify-center text-white"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={channelSearch}
                onChange={(e) => {
                  setChannelSearch(e.target.value);
                  setActiveIndex(0);
                  swiperRef.current?.slideTo(0, 0);
                }}
                placeholder="Search TV channels (e.g. Zee Telugu, TV9, Kids...)"
                className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#0B0B0F] border border-[#272733] text-sm text-[#F4F4F6] placeholder-[#A1A1AA] focus:outline-none focus:border-[#4ade80]"
              />
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {[
                { label: 'WAVES OTT (Free)', url: 'https://www.wavespb.com' },
                { label: 'Zee5 (Zee Telugu)', url: 'https://www.zee5.com' },
                { label: 'JioHotstar (Star Maa)', url: 'https://www.hotstar.com' },
              ].map((site) => (
                <button
                  key={site.label}
                  onClick={() => openExternalHttpUrl(site.url)}
                  className="px-3 py-1.5 rounded-full bg-[#071e30] border border-[#1d6f8a] text-[11px] font-extrabold text-[#2dd4bf] whitespace-nowrap"
                >
                  📺 {site.label}
                </button>
              ))}
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => {
                    setCategory(cat);
                    setActiveIndex(0);
                    swiperRef.current?.slideTo(0, 0);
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
                  <div className="relative">
                    {ch.logo ? (
                      <img
                        src={ch.logo}
                        alt={ch.name}
                        loading="lazy"
                        className="w-12 h-12 object-contain rounded-lg"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-[#16161D] flex items-center justify-center">
                        <Tv className="w-8 h-8 text-[#3B82F6]" />
                      </div>
                    )}
                    <span
                      className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-[#0B0B0F] ${
                        channelStatusMap[ch.id] === 'offline'
                          ? 'bg-[#ef4444]'
                          : channelStatusMap[ch.id] === 'live'
                            ? 'bg-[#22C55E]'
                            : 'bg-[#64748b]'
                      }`}
                    />
                  </div>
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
    </div>
  );
}
