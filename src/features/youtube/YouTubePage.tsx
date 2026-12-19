import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Swiper, SwiperSlide } from 'swiper/react';
import type { Swiper as SwiperInstance } from 'swiper';
import 'swiper/css';
import {
  Search,
  Link2,
  Youtube,
  Film,
  PlaySquare,
  Sparkles,
  Share2,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  Settings2,
  Heart,
  RefreshCw,
} from 'lucide-react';
import { loadCuratedFamilyFeeds, searchYouTube } from '../../services/youtubeService';
import { DEFAULT_FOLLOWED_CHANNELS, type FollowedChannelCategory } from '../../data/followedChannels';
import { normalizeMediaLink } from '../../services/linkNormalizer';
import MindfulAppleMeter from '../../components/layout/MindfulAppleMeter';
import { useAppStore } from '../../store/useAppStore';
import { useProfileStore } from '../../store/useProfileStore';
import VideoCard from '../../components/cards/VideoCard';
import JumpingLogoLoader from '../../components/layout/JumpingLogoLoader';
import WavePanel from '../../components/layout/WavePanel';

const QUICK_TOPICS = [
  'Telugu Family Comedy',
  'Telugu Bhakthi Songs',
  'Indian History & Kings',
  'ISRO Science & Space',
  'Hindi Family Shows',
  'English Science Visuals',
  'Kids Animated Stories',
  'Bhagavad Gita Devotional',
];

const YT_SECTIONS: ('All' | FollowedChannelCategory)[] = [
  'All',
  'Telugu',
  'English',
  'Hindi',
  'Indian',
  'Science',
  'Historical',
  'Kids',
  'Devotional',
];

export default function YouTubePage() {
  const { activeBracket } = useProfileStore();
  const { openWatchItem, shareToChat } = useAppStore();
  const [kind, setKind] = useState<'video' | 'short'>(() => {
    try {
      return localStorage.getItem('fp_yt_kind_v1') === 'short' ? 'short' : 'video';
    } catch {
      return 'video';
    }
  });
  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [showPasteUtility, setShowPasteUtility] = useState(false);
  const [pasteUrl, setPasteUrl] = useState('');
  const [pasteError, setPasteError] = useState('');
  const [selectedSection, setSelectedSection] = useState<'All' | FollowedChannelCategory>(() => {
    try {
      return (localStorage.getItem('fp_yt_section_v1') as 'All' | FollowedChannelCategory) || 'All';
    } catch {
      return 'All';
    }
  });
  const [selectedChannel, setSelectedChannel] = useState<string>('ALL');
  const [shortSlideIndex, setShortSlideIndex] = useState(() => {
    try {
      const saved = Number(localStorage.getItem('fp_yt_short_idx_v1') || '0');
      return Number.isFinite(saved) && saved >= 0 ? saved : 0;
    } catch {
      return 0;
    }
  });
  const [shortsGearOpen, setShortsGearOpen] = useState(false);
  const [shortsScrollCount, setShortsScrollCount] = useState(0);
  const shortsSwiperRef = useRef<SwiperInstance | null>(null);
  const swipeTouchStartY = useRef<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('fp_yt_kind_v1', kind);
      localStorage.setItem('fp_yt_section_v1', selectedSection);
      localStorage.setItem('fp_yt_short_idx_v1', String(shortSlideIndex));
    } catch {
      // ignore storage errors
    }
  }, [kind, selectedSection, shortSlideIndex]);
  const [likedIds, setLikedIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('fp_yt_liked_ids_v1') || '[]');
    } catch {
      return [];
    }
  });
  const [likedChannels, setLikedChannels] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('fp_yt_liked_channels_v1') || '[]');
    } catch {
      return [];
    }
  });

  const toggleLikeVideo = (id: string, channelTitle?: string) => {
    setLikedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try { localStorage.setItem('fp_yt_liked_ids_v1', JSON.stringify(next)); } catch {}
      return next;
    });
    if (channelTitle) {
      setLikedChannels((prev) => {
        const key = channelTitle.toLowerCase();
        const next = prev.includes(key) ? prev : [...prev, key];
        try { localStorage.setItem('fp_yt_liked_channels_v1', JSON.stringify(next)); } catch {}
        return next;
      });
    }
  };

  const visibleChannels = useMemo(
    () =>
      DEFAULT_FOLLOWED_CHANNELS.filter(
        (c) =>
          c.brackets.includes(activeBracket) &&
          (selectedSection === 'All' || c.category === selectedSection)
      ),
    [activeBracket, selectedSection]
  );

  // Automatic discovery feed from followed YouTube Channel RSS (auto-refreshes every 8 min)
  const { data: curatedItems = [], isFetching: loadingCurated, refetch: refetchCurated } = useQuery({
    queryKey: ['yt-curated-rss', activeBracket, selectedSection],
    queryFn: () => loadCuratedFamilyFeeds(visibleChannels),
    staleTime: 4 * 60 * 1000,
    refetchInterval: 8 * 60 * 1000,
  });

  // Search query (uses 6h youtube_search_cache first before Data API v3)
  const { data: ytResponse, isFetching: loadingSearch } = useQuery({
    queryKey: ['yt-page-search', submittedQuery, kind],
    queryFn: () => searchYouTube(submittedQuery, kind),
    enabled: submittedQuery.length > 0,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) {
      setSubmittedQuery('');
      return;
    }
    setSubmittedQuery(query.trim());
  };

  const handlePasteOpen = (e: React.FormEvent) => {
    e.preventDefault();
    setPasteError('');
    try {
      const normalized = normalizeMediaLink(pasteUrl.trim());
      if (
        normalized.sourceType !== 'youtube_video' &&
        normalized.sourceType !== 'youtube_short' &&
        normalized.sourceType !== 'youtube_playlist'
      ) {
        setPasteError('Paste a valid YouTube video, Shorts, or playlist URL / 11-char ID.');
        return;
      }
      openWatchItem({
        id: `yt_${normalized.externalId || Date.now()}`,
        title: normalized.externalId ? `YouTube (${normalized.externalId})` : 'YouTube Video',
        sourceType: normalized.sourceType,
        sourceUrl: normalized.originalUrl,
        externalId: normalized.externalId,
        thumbnailUrl: normalized.externalId
          ? `https://i.ytimg.com/vi/${normalized.externalId}/hqdefault.jpg`
          : undefined,
        downloadable: false,
        notes: normalized.note,
      });
    } catch (err) {
      setPasteError(err instanceof Error ? err.message : 'Enter a valid YouTube URL or ID.');
    }
  };

  const baseItems = useMemo(() => {
    if (submittedQuery && ytResponse?.items) return ytResponse.items;
    const byChannel =
      selectedChannel === 'ALL'
        ? curatedItems
        : curatedItems.filter((it) =>
            (it.channelTitle || '').toLowerCase().includes(selectedChannel.toLowerCase())
          );
    const prioritized = [...byChannel].sort((a, b) => {
      const aLiked = likedChannels.some((ch) => (a.channelTitle || '').toLowerCase().includes(ch)) ? 1 : 0;
      const bLiked = likedChannels.some((ch) => (b.channelTitle || '').toLowerCase().includes(ch)) ? 1 : 0;
      return bLiked - aLiked;
    });
    if (kind === 'short') {
      const shortsOnly = prioritized.filter(
        (it) => it.sourceType === 'youtube_short' || /#?shorts?\b/i.test(it.title || '')
      );
      if (shortsOnly.length > 0) return shortsOnly;
      // Keep Shorts feed distinct from Long Videos by taking the tail pool in reverse order
      return [...prioritized].reverse().slice(0, 20);
    }
    return prioritized;
  }, [submittedQuery, ytResponse, curatedItems, selectedChannel, kind, likedChannels]);

  return (
    <div className="space-y-5 pb-8">
      <WavePanel compact>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold flex items-center gap-2.5">
              <Youtube className="w-7 h-7 text-[#fb7185]" />
              YouTube Family Browser
            </h1>
            <p className="text-xs text-[#dcfce7] mt-0.5">
              Clean FamilyPlayer UI • Long Videos &amp; Vertical Shorts Discovery • Official privacy-enhanced player
            </p>
          </div>

          <div className="flex gap-2 bg-[#0c291b]/80 border border-[#4ade80]/30 p-1 rounded-2xl">
            <button
              type="button"
              onClick={() => setKind('video')}
              className={`min-h-[46px] px-4 rounded-xl text-xs font-extrabold flex items-center gap-1.5 ${
                kind === 'video' ? 'bg-[#22C55E] text-[#052e16]' : 'text-[#cbead5]'
              }`}
            >
              <Film className="w-4 h-4" />
              Long Videos
            </button>
            <button
              type="button"
              onClick={() => setKind('short')}
              className={`min-h-[46px] px-4 rounded-xl text-xs font-extrabold flex items-center gap-1.5 ${
                kind === 'short' ? 'bg-[#22C55E] text-[#052e16]' : 'text-[#cbead5]'
              }`}
            >
              <PlaySquare className="w-4 h-4" />
              Shorts Swipe
            </button>
          </div>
        </div>
      </WavePanel>

      {/* Search Bar (Primary Discovery) */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-5 h-5 text-[#86efac] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (!e.target.value.trim()) setSubmittedQuery('');
            }}
            placeholder={
              kind === 'short'
                ? 'Search Telugu & family Shorts...'
                : 'Search YouTube Telugu shows, music, rhymes...'
            }
            className="w-full min-h-[52px] pl-12 pr-4 rounded-2xl bg-[#103624] border border-[#3f7e52] text-[#F8FAFC] placeholder:text-[#86efac]/60 focus:outline-none focus:border-[#4ade80]"
          />
        </div>
        <button
          type="submit"
          className="min-h-[52px] px-5 rounded-2xl bg-[#22C55E] text-[#052e16] font-extrabold text-sm"
        >
          Search
        </button>
      </form>

      {/* Category Sections + Followed Channels & Quick Topics */}
      <div className="space-y-2">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {YT_SECTIONS.map((sec) => (
            <button
              key={sec}
              onClick={() => {
                setSubmittedQuery('');
                setSelectedSection(sec);
                setSelectedChannel('ALL');
              }}
              className={`min-h-[44px] px-4 rounded-xl text-xs font-extrabold whitespace-nowrap border ${
                !submittedQuery && selectedSection === sec
                  ? 'bg-[#F59E0B] text-[#052e16] border-[#fbbf24]'
                  : 'bg-[#0c291b] text-[#cbead5] border-[#3f7e52]'
              }`}
            >
              {sec}
            </button>
          ))}
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => {
              setSubmittedQuery('');
              setSelectedChannel('ALL');
            }}
            className={`min-h-[44px] px-4 rounded-xl text-xs font-extrabold whitespace-nowrap border ${
              !submittedQuery && selectedChannel === 'ALL'
                ? 'bg-[#22C55E] text-[#052e16] border-[#4ade80]'
                : 'bg-[#0c291b] text-[#cbead5] border-[#3f7e52]'
            }`}
          >
            All Followed Channels
          </button>
          {visibleChannels.map((ch) => (
            <button
              key={ch.channelId}
              onClick={() => {
                setSubmittedQuery('');
                setSelectedChannel(ch.name.split('(')[0].trim());
              }}
              className={`min-h-[44px] px-4 rounded-xl text-xs font-bold whitespace-nowrap border ${
                !submittedQuery &&
                selectedChannel.toLowerCase() === ch.name.split('(')[0].trim().toLowerCase()
                  ? 'bg-[#22C55E] text-[#052e16] border-[#4ade80]'
                  : 'bg-[#0c291b] text-[#cbead5] border-[#3f7e52]'
              }`}
            >
              {ch.name.split('(')[0].trim()}
            </button>
          ))}
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {QUICK_TOPICS.map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => {
                setQuery(topic);
                setSubmittedQuery(topic);
              }}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#103624] border border-[#3f7e52] text-xs font-bold text-[#F8FAFC] hover:border-[#4ade80] whitespace-nowrap flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#fbbf24]" />
              {topic}
            </button>
          ))}
        </div>
      </div>

      {/* Collapsible Secondary Paste Link Utility */}
      <div className="rounded-2xl fp-glass-green overflow-hidden">
        <button
          type="button"
          onClick={() => setShowPasteUtility(!showPasteUtility)}
          className="w-full min-h-[48px] px-4 flex items-center justify-between text-xs font-extrabold text-[#cbead5]"
        >
          <span className="flex items-center gap-2">
            <Link2 className="w-4 h-4 text-[#4ade80]" />
            Optional: Add specific YouTube link or 11-character ID
          </span>
          {showPasteUtility ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showPasteUtility && (
          <form onSubmit={handlePasteOpen} className="p-4 pt-0 space-y-2">
            <div className="flex flex-wrap sm:flex-nowrap gap-2">
              <input
                type="text"
                value={pasteUrl}
                onChange={(e) => {
                  setPasteUrl(e.target.value);
                  setPasteError('');
                }}
                placeholder="https://youtube.com/watch?v=... or youtu.be/... or video ID"
                className="flex-1 min-w-[200px] min-h-[48px] px-4 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-[#F8FAFC] text-sm"
              />
              <button
                type="submit"
                className="min-h-[48px] px-5 rounded-xl bg-[#22C55E] text-[#052e16] font-extrabold text-sm"
              >
                Watch
              </button>
            </div>
            {pasteError && <p className="text-xs font-bold text-[#fb7185]">{pasteError}</p>}
          </form>
        )}
      </div>

      {/* API Note when key absent and search requested */}
      {submittedQuery && ytResponse?.errorNote && (
        <div className="rounded-2xl fp-glass-green p-4 text-xs text-[#fbbf24]">
          {ytResponse.errorNote} Browse followed channel RSS videos below anytime without an API key.
        </div>
      )}

      {/* Results View: Vertical Shorts Swipe OR Responsive Long Grid */}
      {loadingCurated || loadingSearch ? (
        <JumpingLogoLoader label="Loading YouTube Feeds..." />
      ) : baseItems.length === 0 ? (
        <div className="rounded-3xl fp-glass-green p-8 text-center text-sm text-[#cbead5]">
          No videos matched right now. Switch back to “All Followed Channels” or clear your search.
        </div>
      ) : kind === 'short' ? (
        <div className="fixed inset-0 z-50 bg-black flex flex-col">
          {/* Top Full-Screen Shorts Controls: Back & Gear Content Picker */}
          <div className="absolute top-3 left-3 right-3 z-30 flex items-center justify-between gap-2 pointer-events-none">
            <button
              type="button"
              onClick={() => {
                setShortsGearOpen(false);
                setKind('video');
              }}
              className="pointer-events-auto min-h-[44px] px-3.5 rounded-2xl bg-[#071e30]/90 backdrop-blur-md border border-[#1d6f8a] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-lg"
            >
              <ArrowLeft className="w-4 h-4 text-[#2dd4bf]" />
              Back
            </button>

            <div className="flex items-center gap-2 pointer-events-auto">
              <div className="px-3 py-1.5 rounded-full bg-[#071e30]/85 border border-[#1d6f8a] text-[11px] font-extrabold text-[#bae6fd]">
                Shorts • {selectedSection}
              </div>
              <MindfulAppleMeter scrollCount={shortsScrollCount} />
            </div>

            <button
              type="button"
              onClick={() => refetchCurated()}
              className="pointer-events-auto w-11 h-11 rounded-2xl bg-[#071e30]/90 backdrop-blur-md border border-[#1d6f8a] text-[#2dd4bf] flex items-center justify-center shadow-lg"
              aria-label="Refresh Shorts Feed"
              title="Refresh live Shorts"
            >
              <RefreshCw className={`w-4 h-4 ${loadingCurated ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => setShortsGearOpen((v) => !v)}
              className="pointer-events-auto w-11 h-11 rounded-2xl bg-[#071e30]/90 backdrop-blur-md border border-[#1d6f8a] text-[#fbbf24] flex items-center justify-center shadow-lg"
              aria-label="Change Shorts Content Category"
            >
              <Settings2 className="w-5 h-5" />
            </button>
          </div>

          {/* Gear Category Sheet */}
          {shortsGearOpen && (
            <div className="absolute top-16 right-3 left-3 sm:left-auto sm:w-80 z-30 rounded-3xl fp-glass-green p-4 space-y-3 shadow-2xl">
              <p className="text-xs font-extrabold text-[#fbbf24] uppercase tracking-wider">
                Choose Shorts Category
              </p>
              <div className="flex flex-wrap gap-1.5">
                {YT_SECTIONS.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => {
                      setSelectedSection(sec);
                      setSelectedChannel('ALL');
                      setSubmittedQuery('');
                      setShortSlideIndex(0);
                      setShortsGearOpen(false);
                    }}
                    className={`min-h-[36px] px-3 rounded-full text-xs font-extrabold ${
                      selectedSection === sec && !submittedQuery
                        ? 'bg-[#22C55E] text-white'
                        : 'bg-[#071e30] border border-[#1d6f8a] text-[#bae6fd]'
                    }`}
                  >
                    {sec === 'Devotional' ? 'Telugu God Songs / Bhakti' : sec}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-[#bae6fd]">
                Swipe up or down along the screen edges to jump between Shorts automatically.
              </p>
            </div>
          )}

          {/* Vertical touch-capture rails so swipes work reliably over YouTube iframes */}
          <div
            className="absolute left-0 top-16 bottom-16 w-9 z-20 touch-pan-y"
            onTouchStart={(e) => {
              swipeTouchStartY.current = e.touches[0]?.clientY ?? null;
            }}
            onTouchEnd={(e) => {
              const startY = swipeTouchStartY.current;
              const endY = e.changedTouches[0]?.clientY;
              swipeTouchStartY.current = null;
              if (startY == null || endY == null) return;
              const deltaY = endY - startY;
              if (deltaY < -36) shortsSwiperRef.current?.slideNext();
              else if (deltaY > 36) shortsSwiperRef.current?.slidePrev();
            }}
          />
          <div
            className="absolute right-0 top-16 bottom-28 w-10 z-20 touch-pan-y flex items-center justify-center"
            onTouchStart={(e) => {
              swipeTouchStartY.current = e.touches[0]?.clientY ?? null;
            }}
            onTouchEnd={(e) => {
              const startY = swipeTouchStartY.current;
              const endY = e.changedTouches[0]?.clientY;
              swipeTouchStartY.current = null;
              if (startY == null || endY == null) return;
              const deltaY = endY - startY;
              if (deltaY < -36) shortsSwiperRef.current?.slideNext();
              else if (deltaY > 36) shortsSwiperRef.current?.slidePrev();
            }}
          >
            <span className="px-1.5 py-2 rounded-full bg-[#071e30]/75 border border-[#1d6f8a]/60 text-[10px] font-bold text-[#2dd4bf] animate-bounce select-none [writing-mode:vertical-rl]">
              Swipe ↑↓
            </span>
          </div>

          <Swiper
            direction="vertical"
            touchStartPreventDefault={false}
            initialSlide={Math.min(shortSlideIndex, Math.max(0, baseItems.length - 1))}
            onSwiper={(sw) => {
              shortsSwiperRef.current = sw;
            }}
            className="w-full h-full flex-1 touch-pan-y"
            onSlideChange={(sw) => {
              setShortSlideIndex(sw.activeIndex);
              setShortsScrollCount((c) => c + 1);
            }}
          >
            {baseItems.map((item, idx) => (
              <SwiperSlide key={item.id} className="w-full h-full relative flex flex-col justify-between">
                <div className="w-full h-full flex items-center justify-center bg-black relative">
                  {idx === shortSlideIndex && item.externalId ? (
                    <iframe
                      src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(item.externalId)}?autoplay=1&rel=0&playsinline=1&modestbranding=1`}
                      title={item.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full max-w-[460px] h-[78dvh] border-0 rounded-2xl"
                    />
                  ) : (
                    <img
                      src={item.thumbnailUrl}
                      alt={item.title}
                      className="w-full max-w-[460px] h-[78dvh] object-cover opacity-85 rounded-2xl"
                    />
                  )}
                </div>

                <div className="absolute bottom-4 left-4 right-4 z-10 flex items-end justify-between gap-3 pointer-events-none">
                  <div className="px-4 py-2.5 rounded-2xl bg-[#071e30]/90 border border-[#1d6f8a] pointer-events-auto max-w-md">
                    <p className="text-xs font-extrabold text-[#2dd4bf]">{item.channelTitle || 'YouTube'}</p>
                    <p className="text-sm font-bold text-white line-clamp-2">{item.title}</p>
                  </div>
                  <div className="flex flex-col gap-2 pointer-events-auto">
                    <button
                      onClick={() => toggleLikeVideo(item.id, item.channelTitle)}
                      className={`min-h-[44px] px-3.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1 border ${
                        likedIds.includes(item.id)
                          ? 'bg-[#e11d48] text-white border-[#fb7185]'
                          : 'bg-[#071e30]/90 border-[#1d6f8a] text-white'
                      }`}
                    >
                      <Heart className="w-4 h-4" />
                      {likedIds.includes(item.id) ? 'Liked' : 'Like'}
                    </button>
                    <button
                      onClick={() =>
                        shareToChat({
                          kind: 'media',
                          id: item.id,
                          title: item.title,
                          subtitle: item.channelTitle || 'YouTube',
                          url: item.sourceUrl,
                          sourceType: item.sourceType,
                          thumbnailUrl: item.thumbnailUrl,
                        })
                      }
                      className="w-11 h-11 self-end rounded-xl bg-[#3B82F6] text-white flex items-center justify-center"
                      aria-label="Share to Chat"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {baseItems.map((item) => (
            <VideoCard
              key={item.id}
              item={item}
              onPlay={openWatchItem}
              onShare={(it) =>
                shareToChat({
                  kind: 'media',
                  id: it.id,
                  title: it.title,
                  subtitle: it.channelTitle || 'YouTube',
                  url: it.sourceUrl,
                  sourceType: it.sourceType,
                  thumbnailUrl: it.thumbnailUrl,
                })
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
