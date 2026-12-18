import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Link2, ExternalLink } from 'lucide-react';
import { searchYouTube } from '../../services/youtubeService';
import { fetchVaultItems } from '../../services/vaultService';
import { normalizeMediaLink } from '../../services/linkNormalizer';
import { CONTENT_REGISTRY } from '../../data/contentRegistry';
import { useAppStore } from '../../store/useAppStore';
import { useProfileStore } from '../../store/useProfileStore';
import VideoCard from '../../components/cards/VideoCard';

type SearchTab = 'all' | 'videos' | 'shorts' | 'vault' | 'hub';

export default function SearchPage() {
  const { openWatchItem, shareToChat } = useAppStore();
  const { activeBracket } = useProfileStore();
  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [tab, setTab] = useState<SearchTab>('all');
  const [pasteUrl, setPasteUrl] = useState('');
  const [pasteError, setPasteError] = useState('');

  const { data: vaultItems = [] } = useQuery({
    queryKey: ['vault-items'],
    queryFn: fetchVaultItems,
  });

  const { data: ytResponse, isFetching } = useQuery({
    queryKey: ['yt-search', submittedQuery, tab === 'shorts' ? 'short' : 'video'],
    queryFn: () => searchYouTube(submittedQuery, tab === 'shorts' ? 'short' : 'video'),
    enabled: submittedQuery.length > 0 && (tab === 'all' || tab === 'videos' || tab === 'shorts'),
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
      const n = normalizeMediaLink(pasteUrl.trim());
      openWatchItem({
        id: `direct_${Date.now()}`,
        title: n.externalId ? `Video (${n.externalId})` : 'Direct Link',
        sourceType: n.sourceType,
        sourceUrl: n.originalUrl,
        externalId: n.externalId,
        downloadable: n.downloadable,
        notes: n.note,
      });
    } catch (err) {
      setPasteError(err instanceof Error ? err.message : 'Please enter a valid http/https URL.');
    }
  };

  const qLower = (submittedQuery || query).trim().toLowerCase();
  const matchingVault = qLower
    ? vaultItems.filter(
        (v) =>
          v.title.toLowerCase().includes(qLower) ||
          (v.collection || '').toLowerCase().includes(qLower)
      )
    : vaultItems.slice(0, 6);

  const matchingHub = CONTENT_REGISTRY.filter(
    (entry) =>
      entry.brackets.includes(activeBracket) &&
      (!qLower ||
        entry.title.toLowerCase().includes(qLower) ||
        entry.description.toLowerCase().includes(qLower))
  );

  return (
    <div className="space-y-6 pb-8">
      <h1 className="text-2xl font-extrabold text-[#F4F4F6]">Search & Direct Link</h1>

      {/* Direct Link Paste (Zero API Quota) */}
      <form
        onSubmit={handlePasteOpen}
        className="rounded-2xl bg-[#16161D] border border-[#272733] p-4 space-y-2"
      >
        <label className="text-xs font-bold text-[#A1A1AA] uppercase flex items-center gap-1.5">
          <Link2 className="w-4 h-4 text-[#22C55E]" />
          Paste Any YouTube, Google Drive, MP4, or M3U8 Link (Zero Quota)
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={pasteUrl}
            onChange={(e) => setPasteUrl(e.target.value)}
            placeholder="https://youtube.com/... or Google Drive / .mp4 / .m3u8"
            className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#0B0B0F] border border-[#272733] text-[#F4F4F6] text-sm focus:outline-none focus:border-[#22C55E]"
          />
          <button
            type="submit"
            className="min-h-[48px] px-5 rounded-xl bg-[#22C55E] text-black font-bold"
          >
            Play
          </button>
        </div>
        {pasteError && <p className="text-xs text-[#E50914]">{pasteError}</p>}
      </form>

      {/* Search Bar */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-5 h-5 text-[#A1A1AA] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search YouTube, Family Vault, or Learning Hub..."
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

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {(['all', 'videos', 'shorts', 'vault', 'hub'] as SearchTab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`min-h-[48px] px-4 rounded-xl text-sm font-bold capitalize ${
              tab === t
                ? 'bg-[#E50914] text-white'
                : 'bg-[#16161D] text-[#A1A1AA] border border-[#272733]'
            }`}
          >
            {t === 'hub' ? 'Learning Hub' : t === 'vault' ? 'Family Vault' : t}
          </button>
        ))}
      </div>

      {/* YouTube Results */}
      {(tab === 'all' || tab === 'videos' || tab === 'shorts') && submittedQuery && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#F4F4F6]">YouTube Results</h2>
            {ytResponse?.fromCache && (
              <span className="text-xs px-2.5 py-1 rounded-lg bg-[#22C55E]/15 text-[#22C55E] font-semibold">
                Cached (0 quota)
              </span>
            )}
          </div>

          {isFetching ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-52 rounded-2xl bg-[#16161D] animate-pulse" />
              ))}
            </div>
          ) : ytResponse?.errorNote ? (
            <div className="rounded-2xl bg-[#16161D] border border-[#272733] p-4 text-sm text-[#A1A1AA]">
              {ytResponse.errorNote}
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
      )}

      {/* Family Vault Matches */}
      {(tab === 'all' || tab === 'vault') && matchingVault.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-[#F4F4F6]">Family Vault</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {matchingVault.map((item) => (
              <VideoCard key={item.id} item={item} onPlay={openWatchItem} />
            ))}
          </div>
        </section>
      )}

      {/* Hub Matches */}
      {(tab === 'all' || tab === 'hub') && matchingHub.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-[#F4F4F6]">Learning & Games Hub</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {matchingHub.slice(0, 6).map((entry) => (
              <a
                key={entry.id}
                href={entry.url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-2xl bg-[#16161D] border border-[#272733] p-4 flex items-center justify-between gap-3 hover:border-[#3f3f52]"
              >
                <div>
                  <h3 className="font-bold text-[#F4F4F6]">{entry.title}</h3>
                  <p className="text-xs text-[#A1A1AA] mt-0.5 line-clamp-1">{entry.description}</p>
                </div>
                <ExternalLink className="w-5 h-5 text-[#A1A1AA] flex-shrink-0" />
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
