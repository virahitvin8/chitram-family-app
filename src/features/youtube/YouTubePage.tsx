import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Link2, Youtube, Film, PlaySquare, Sparkles } from 'lucide-react';
import { searchYouTube } from '../../services/youtubeService';
import { normalizeMediaLink } from '../../services/linkNormalizer';
import { useAppStore } from '../../store/useAppStore';
import VideoCard from '../../components/cards/VideoCard';

const QUICK_TOPICS = [
  'Telugu Family Comedy',
  'Nature 4K Relaxing',
  'Kids Bedtime Stories',
  'Home Cooking Recipes',
  'Classical Instrumental Music',
];

export default function YouTubePage() {
  const { openWatchItem, shareToChat } = useAppStore();
  const [kind, setKind] = useState<'video' | 'short'>('video');
  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [pasteUrl, setPasteUrl] = useState('');
  const [pasteError, setPasteError] = useState('');

  const { data: ytResponse, isFetching } = useQuery({
    queryKey: ['yt-page-search', submittedQuery, kind],
    queryFn: () => searchYouTube(submittedQuery, kind),
    enabled: submittedQuery.length > 0,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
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
        setPasteError('Please paste a valid YouTube video, Shorts, or playlist URL / 11-char ID.');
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
      setPasteError(err instanceof Error ? err.message : 'Please enter a valid YouTube URL or ID.');
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#F4F4F6] flex items-center gap-2.5">
            <Youtube className="w-7 h-7 text-[#E50914]" />
            YouTube Family Cinema
          </h1>
          <p className="text-sm text-[#A1A1AA] mt-0.5">
            Privacy-enhanced official playback (youtube-nocookie.com) for Long Videos & Shorts.
          </p>
        </div>

        {/* Toggle: Long Videos vs Shorts */}
        <div className="flex gap-2 bg-[#16161D] border border-[#272733] p-1.5 rounded-2xl">
          <button
            type="button"
            onClick={() => setKind('video')}
            className={`min-h-[48px] px-4 rounded-xl text-sm font-bold flex items-center gap-2 transition-colors ${
              kind === 'video' ? 'bg-[#E50914] text-white' : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            <Film className="w-4 h-4" />
            Long Videos
          </button>
          <button
            type="button"
            onClick={() => setKind('short')}
            className={`min-h-[48px] px-4 rounded-xl text-sm font-bold flex items-center gap-2 transition-colors ${
              kind === 'short' ? 'bg-[#E50914] text-white' : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            <PlaySquare className="w-4 h-4" />
            Shorts
          </button>
        </div>
      </div>

      {/* Direct YouTube URL / ID Paste (Zero Search Quota) */}
      <form
        onSubmit={handlePasteOpen}
        className="rounded-2xl bg-[#16161D] border border-[#272733] p-4 space-y-2.5"
      >
        <label className="text-xs font-bold text-[#A1A1AA] uppercase flex items-center gap-1.5">
          <Link2 className="w-4 h-4 text-[#22C55E]" />
          Paste Any YouTube URL or Video ID (Zero Quota)
        </label>
        <div className="flex flex-wrap sm:flex-nowrap gap-2">
          <input
            type="text"
            value={pasteUrl}
            onChange={(e) => {
              setPasteUrl(e.target.value);
              setPasteError('');
            }}
            placeholder="https://youtube.com/watch?v=... or youtu.be/... or 11-char ID"
            className="flex-1 min-w-[220px] min-h-[48px] px-4 rounded-xl bg-[#0B0B0F] border border-[#272733] text-[#F4F4F6] text-sm focus:outline-none focus:border-[#22C55E]"
          />
          <button
            type="submit"
            className="min-h-[48px] px-6 rounded-xl bg-[#22C55E] text-black font-extrabold"
          >
            Watch Now
          </button>
        </div>
        {pasteError && <p className="text-xs font-semibold text-[#fb7185]">{pasteError}</p>}
      </form>

      {/* Search Bar */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-5 h-5 text-[#A1A1AA] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              kind === 'short'
                ? 'Search family-safe YouTube Shorts...'
                : 'Search YouTube movies, music, stories...'
            }
            className="w-full min-h-[52px] pl-12 pr-4 rounded-2xl bg-[#16161D] border border-[#272733] text-[#F4F4F6] focus:outline-none focus:border-[#E50914]"
          />
        </div>
        <button
          type="submit"
          className="min-h-[52px] px-6 rounded-2xl bg-[#E50914] text-white font-bold"
        >
          Search
        </button>
      </form>

      {/* Quick Family Topic Chips */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {QUICK_TOPICS.map((topic) => (
          <button
            key={topic}
            type="button"
            onClick={() => {
              setQuery(topic);
              setSubmittedQuery(topic);
            }}
            className="min-h-[48px] px-4 rounded-xl bg-[#16161D] border border-[#272733] text-xs font-bold text-[#F4F4F6] hover:border-[#E50914] whitespace-nowrap flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#F59E0B]" />
            {topic}
          </button>
        ))}
      </div>

      {/* Results */}
      {submittedQuery ? (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold text-[#F4F4F6]">
              {kind === 'short' ? 'YouTube Shorts' : 'YouTube Videos'} for “{submittedQuery}”
            </h2>
            {ytResponse?.fromCache && (
              <span className="text-xs px-2.5 py-1 rounded-lg bg-[#22C55E]/20 text-[#22C55E] font-bold">
                Cached (0 quota)
              </span>
            )}
          </div>

          {isFetching ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-56 rounded-2xl bg-[#16161D] animate-pulse" />
              ))}
            </div>
          ) : ytResponse?.errorNote ? (
            <div className="rounded-2xl bg-[#16161D] border border-[#272733] p-5 text-sm text-[#A1A1AA]">
              {ytResponse.errorNote}
            </div>
          ) : (ytResponse?.items || []).length === 0 ? (
            <div className="rounded-2xl bg-[#16161D] border border-[#272733] p-6 text-center text-sm text-[#A1A1AA]">
              No videos found. Try another search or paste a direct YouTube link above.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {(ytResponse?.items || []).map((item) => (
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
        </section>
      ) : (
        <div className="rounded-3xl bg-[#16161D] border border-[#272733] p-8 text-center space-y-2">
          <Youtube className="w-12 h-12 text-[#E50914] mx-auto" />
          <h2 className="text-lg font-extrabold text-[#F4F4F6]">Search or Paste a YouTube Link</h2>
          <p className="text-sm text-[#A1A1AA] max-w-md mx-auto">
            Switch between Long Videos and Shorts above, tap a quick topic, or paste any YouTube URL to watch distraction-free.
          </p>
        </div>
      )}
    </div>
  );
}
