import { useState, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Volume2, VolumeX, Share2, BookmarkPlus, Heart, Play } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAppStore } from '../../store/useAppStore';
import { addVaultItem } from '../../services/vaultService';
import { normalizeMediaLink } from '../../services/linkNormalizer';

interface ShortFeedItem {
  id: string;
  title: string;
  creator: string;
  videoUrl: string;
  isYouTube?: boolean;
  youtubeId?: string;
  likes: number;
}

const BUILTIN_SHORTS: ShortFeedItem[] = [
  {
    id: 'short-3b1b-neural',
    title: 'How Neural Networks Learn (Visual Explainer)',
    creator: '3Blue1Brown',
    videoUrl: 'https://www.youtube.com/shorts/aircAruvnKk',
    isYouTube: true,
    youtubeId: 'aircAruvnKk',
    likes: 120,
  },
  {
    id: 'short-sample-1',
    title: 'Family Cinema Nature Clip',
    creator: 'FamilyPlayer',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    likes: 42,
  },
  {
    id: 'short-sample-2',
    title: 'Science & Animation Showcase',
    creator: 'FamilyPlayer',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    likes: 35,
  },
];

export default function ShortsPage() {
  const { userName, shareToChat } = useAppStore();
  const [activeIndex, setActiveIndex] = useState(0);
  const [muted, setMuted] = useState(true);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [savedMsg, setSavedMsg] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  const { data: items = BUILTIN_SHORTS } = useQuery({
    queryKey: ['shorts-feed'],
    queryFn: async (): Promise<ShortFeedItem[]> => {
      try {
        const { data } = await supabase
          .from('reels')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(30);
        if (data && data.length > 0) {
          const mapped: ShortFeedItem[] = data.map((r: any) => {
            let isYouTube = false;
            let youtubeId: string | undefined;
            try {
              const norm = normalizeMediaLink(r.video_url || '');
              if (norm.sourceType === 'youtube_short' || norm.sourceType === 'youtube_video') {
                isYouTube = true;
                youtubeId = norm.externalId;
              }
            } catch {}
            return {
              id: String(r.id),
              title: r.caption || 'Family Reel',
              creator: r.creator_name || 'Family Member',
              videoUrl: r.video_url,
              isYouTube,
              youtubeId,
              likes: Array.isArray(r.likes) ? r.likes.length : 0,
            };
          });
          return [...mapped, ...BUILTIN_SHORTS];
        }
      } catch {}
      return BUILTIN_SHORTS;
    },
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onScroll = () => {
      const idx = Math.round(el.scrollTop / el.clientHeight);
      if (idx !== activeIndex && idx >= 0 && idx < items.length) {
        setActiveIndex(idx);
      }
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [activeIndex, items.length]);

  useEffect(() => {
    const onRemote = (e: Event) => {
      const action = (e as CustomEvent<string>).detail;
      const el = containerRef.current;
      if (!el) return;
      if (action === 'next' && activeIndex < items.length - 1) {
        el.scrollTo({ top: (activeIndex + 1) * el.clientHeight, behavior: 'smooth' });
      } else if (action === 'prev' && activeIndex > 0) {
        el.scrollTo({ top: (activeIndex - 1) * el.clientHeight, behavior: 'smooth' });
      }
    };
    window.addEventListener('fp-remote-action', onRemote);
    return () => window.removeEventListener('fp-remote-action', onRemote);
  }, [activeIndex, items.length]);

  const handleSave = async (item: ShortFeedItem) => {
    await addVaultItem({
      title: item.title,
      url: item.videoUrl,
      collection: 'Family',
      addedBy: userName,
    });
    setSavedMsg(`Saved "${item.title}" to Vault!`);
    setTimeout(() => setSavedMsg(''), 2500);
  };

  return (
    <div className="relative h-[calc(100dvh-132px)] md:h-[calc(100dvh-48px)] w-full max-w-md mx-auto rounded-3xl overflow-hidden bg-black border border-[#272733]">
      {savedMsg && (
        <div className="absolute top-4 left-4 right-4 z-30 rounded-xl bg-[#22C55E] text-black font-bold text-xs px-4 py-2.5 text-center shadow-lg">
          {savedMsg}
        </div>
      )}

      <div
        ref={containerRef}
        className="h-full w-full overflow-y-scroll snap-y snap-mandatory no-scrollbar"
      >
        {items.map((item, idx) => {
          // Keep only active ± 1 mounted in DOM for low-RAM Android devices
          const isMounted = Math.abs(idx - activeIndex) <= 1;
          const isActive = idx === activeIndex;

          return (
            <div
              key={item.id}
              className="relative h-full w-full snap-start snap-always flex items-center justify-center bg-black"
            >
              {isMounted ? (
                item.isYouTube && item.youtubeId ? (
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${item.youtubeId}?autoplay=${
                      isActive ? 1 : 0
                    }&mute=${muted ? 1 : 0}&playsinline=1&loop=1`}
                    title={item.title}
                    className="w-full h-full border-0"
                    allow="autoplay; encrypted-media"
                  />
                ) : (
                  <video
                    src={item.videoUrl}
                    autoPlay={isActive}
                    loop
                    muted={muted}
                    playsInline
                    className="w-full h-full object-cover"
                    onClick={(e) => {
                      const v = e.currentTarget;
                      if (v.paused) v.play().catch(() => {});
                      else v.pause();
                    }}
                  />
                )
              ) : (
                <div className="flex flex-col items-center justify-center text-[#A1A1AA]">
                  <Play className="w-10 h-10 mb-2" />
                  <span className="text-xs">{item.title}</span>
                </div>
              )}

              {/* Overlay info & actions */}
              <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-black/90 via-black/40 to-transparent pointer-events-none">
                <p className="text-xs font-bold text-[#F59E0B]">@{item.creator}</p>
                <p className="text-base font-bold text-white mt-0.5 line-clamp-2 pr-14">
                  {item.title}
                </p>
              </div>

              <div className="absolute right-3 bottom-6 flex flex-col gap-3 z-20">
                <button
                  onClick={() => setMuted(!muted)}
                  className="w-14 h-14 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-white flex items-center justify-center"
                  aria-label={muted ? 'Unmute' : 'Mute'}
                >
                  {muted ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
                </button>

                <button
                  onClick={() =>
                    setLikedIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                  }
                  className="w-14 h-14 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-white flex flex-col items-center justify-center"
                  aria-label="Like"
                >
                  <Heart
                    className={`w-6 h-6 ${likedIds[item.id] ? 'fill-[#E50914] text-[#E50914]' : ''}`}
                  />
                </button>

                <button
                  onClick={() =>
                    shareToChat({
                      kind: 'media',
                      id: item.id,
                      title: item.title,
                      subtitle: `Short • @${item.creator}`,
                      url: item.videoUrl,
                      sourceType: item.isYouTube ? 'youtube_short' : 'direct_video',
                    })
                  }
                  className="w-14 h-14 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-white flex items-center justify-center"
                  aria-label="Share to Family Chat"
                >
                  <Share2 className="w-6 h-6 text-[#3B82F6]" />
                </button>

                <button
                  onClick={() => handleSave(item)}
                  className="w-14 h-14 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-white flex items-center justify-center"
                  aria-label="Save to Vault"
                >
                  <BookmarkPlus className="w-6 h-6 text-[#22C55E]" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
