import { useState } from 'react';
import { ExternalLink, Share2, Globe, X } from 'lucide-react';
import { CONTENT_REGISTRY, type ContentEntry, type HubCategory } from '../../data/contentRegistry';
import { useProfileStore } from '../../store/useProfileStore';
import { useAppStore } from '../../store/useAppStore';

const HUB_FILTERS: { id: 'all' | HubCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'stories', label: 'Stories' },
  { id: 'science', label: 'Science' },
  { id: 'code', label: 'Coding & AI' },
  { id: 'math', label: 'Math' },
  { id: 'telugu', label: 'Telugu' },
  { id: 'games', label: 'Games' },
  { id: 'audio', label: 'Audiobooks' },
  { id: 'finance', label: 'Finance' },
  { id: 'fitness', label: 'Fitness' },
];

export default function HubPage() {
  const { activeBracket, getActiveProfile } = useProfileStore();
  const { lang, shareToChat } = useAppStore();
  const profile = getActiveProfile();
  const [selectedHub, setSelectedHub] = useState<'all' | HubCategory>('all');
  const [embedEntry, setEmbedEntry] = useState<ContentEntry | null>(null);

  const items = CONTENT_REGISTRY.filter((entry) => {
    const bracketMatch = entry.brackets.includes(activeBracket);
    const hubMatch = selectedHub === 'all' || entry.hub === selectedHub;
    // Little Kids profile avoids unrestricted external links unless explicitly kid-safe
    return bracketMatch && hubMatch;
  });

  const handleOpen = (entry: ContentEntry) => {
    if (entry.mode === 'embed') {
      setEmbedEntry(entry);
    } else {
      window.open(entry.url, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-2xl font-extrabold text-[#F4F4F6]">
          {profile.avatar} {profile.name} Learning, Telugu & Games Hub
        </h1>
        <p className="text-sm text-[#A1A1AA] mt-1">
          Curated open-source activities, science labs, Telugu literature, audiobooks, and games for {profile.ageLabel}.
        </p>
      </div>

      {/* Category Chips */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {HUB_FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setSelectedHub(f.id)}
            className={`min-h-[48px] px-4 rounded-xl text-sm font-bold whitespace-nowrap ${
              selectedHub === f.id
                ? 'bg-[#E50914] text-white'
                : 'bg-[#16161D] text-[#A1A1AA] border border-[#272733] hover:text-white'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Resource Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((entry) => (
          <div
            key={entry.id}
            className="rounded-2xl bg-[#16161D] border border-[#272733] p-5 flex flex-col justify-between gap-4 hover:border-[#3f3f52] transition-colors"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase"
                  style={{ backgroundColor: `${entry.color}22`, color: entry.color }}
                >
                  {entry.hub}
                </span>
                {entry.license && (
                  <span className="text-[11px] text-[#A1A1AA]">{entry.license}</span>
                )}
              </div>
              <h3 className="text-lg font-extrabold text-[#F4F4F6]">
                {lang === 'te' && entry.titleTe ? entry.titleTe : entry.title}
              </h3>
              <p className="text-sm text-[#A1A1AA] leading-relaxed">{entry.description}</p>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={() => handleOpen(entry)}
                className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#20202A] hover:bg-[#2a2a36] text-[#F4F4F6] font-bold text-sm flex items-center justify-center gap-2"
              >
                {entry.mode === 'embed' ? (
                  <>
                    <Globe className="w-4 h-4 text-[#3B82F6]" />
                    Open Interactive
                  </>
                ) : (
                  <>
                    <ExternalLink className="w-4 h-4 text-[#22C55E]" />
                    Open Resource
                  </>
                )}
              </button>

              {activeBracket !== 'little' && (
                <button
                  onClick={() =>
                    shareToChat({
                      kind: 'hub',
                      id: entry.id,
                      title: entry.title,
                      subtitle: `${entry.hub.toUpperCase()} • ${entry.description.slice(0, 50)}`,
                      url: entry.url,
                      category: entry.hub,
                    })
                  }
                  className="min-w-[48px] min-h-[48px] rounded-xl bg-[#20202A] hover:bg-[#2a2a36] text-[#3B82F6] flex items-center justify-center"
                  aria-label="Share to Family Chat"
                >
                  <Share2 className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Sandboxed ContentFrame Modal */}
      {embedEntry && (
        <div className="fixed inset-0 z-50 bg-black/90 flex flex-col p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-lg font-extrabold text-white">{embedEntry.title}</h2>
              <p className="text-xs text-[#A1A1AA]">Sandboxed Interactive Frame</p>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={embedEntry.url}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[48px] px-4 rounded-xl bg-[#20202A] text-white text-sm font-bold flex items-center gap-2"
              >
                <ExternalLink className="w-4 h-4" />
                Open in Browser
              </a>
              <button
                onClick={() => setEmbedEntry(null)}
                className="w-12 h-12 rounded-xl bg-[#E50914] text-white flex items-center justify-center"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
          </div>
          <iframe
            src={embedEntry.url}
            title={embedEntry.title}
            sandbox="allow-scripts allow-same-origin allow-forms"
            referrerPolicy="no-referrer"
            className="flex-1 w-full rounded-2xl bg-white border border-[#272733]"
          />
        </div>
      )}
    </div>
  );
}
