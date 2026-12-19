import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  BookOpen,
  Calendar,
  HeartPulse,
  History,
  Sparkles,
  Search,
  Play,
  Pin,
  HardDrive,
  Trophy,
  CheckCircle2,
  Loader2,
  X,
} from 'lucide-react';
import {
  fetchBookExcerpt,
  fetchGitaChapters,
  fetchGitaSlok,
  fetchIndianHistoryTimeline,
  fetchLichessDailyPuzzle,
  fetchRamayanaKanda,
  fetchTedTalksViaProxy,
  fetchTeluguPanchangam,
  fetchWgerExercises,
  fetchWikimediaDaily,
  getTodayHabits,
  inspectZimHeader,
  LEGACY_WISDOM_PROMPTS,
  PANCHANG_CITIES,
  pinWisdomToFamilyBoard,
  RAMAYANA_KANDAS,
  resolveArchiveStreamUrl,
  searchArchiveOrgMedia,
  searchGutendexBooks,
  toggleTodayHabit,
  type GutenbergBook,
  type LifeStage,
  type PanchangMethod,
} from '../../services/knowledgeService';
import { useAppStore } from '../../store/useAppStore';

type LibSection = 'today' | 'epics' | 'panchang' | 'books' | 'wellness' | 'offline';

const LIFE_STAGES: { id: LifeStage; label: string }[] = [
  { id: 'all', label: 'All Ages (0–100)' },
  { id: '0-12', label: '0–12 Curiosity' },
  { id: '13-25', label: '13–25 Skills & STEM' },
  { id: '26-60', label: '26–60 Health & Focus' },
  { id: '61-100', label: '61–100 Wisdom & Legacy' },
];

export default function KnowledgeLibrary() {
  const { userName, openWatchItem } = useAppStore();
  const [section, setSection] = useState<LibSection>('today');
  const [stage, setStage] = useState<LifeStage>('all');

  // Gita & Ramayana state
  const [gitaChapter, setGitaChapter] = useState(1);
  const [gitaVerse, setGitaVerse] = useState(1);
  const [selectedKanda, setSelectedKanda] = useState(RAMAYANA_KANDAS[0].id);
  const [kandaPage, setKandaPage] = useState(0);

  // Panchang state
  const [city, setCity] = useState(PANCHANG_CITIES[0].name);
  const [method, setMethod] = useState<PanchangMethod>('Amanta (Telugu Standard)');

  // Books & Archive search
  const [bookQuery, setBookQuery] = useState('vivekananda');
  const [submittedBookQ, setSubmittedBookQ] = useState('vivekananda');
  const [readingBook, setReadingBook] = useState<{ title: string; text: string } | null>(null);
  const [loadingBook, setLoadingBook] = useState(false);

  const [archiveQ, setArchiveQ] = useState('indian history OR ramayana');
  const [submittedArchiveQ, setSubmittedArchiveQ] = useState('indian history OR ramayana');
  const [archiveMsg, setArchiveMsg] = useState('');

  // Habits & Curation
  const [habits, setHabits] = useState(getTodayHabits);
  const [pinNote, setPinNote] = useState('');
  const [pinSavedMsg, setPinSavedMsg] = useState('');

  // ZIM offline pack
  const [zimInfo, setZimInfo] = useState<{ fileName: string; sizeMb: string; validZimMagic: boolean; articleCount?: number } | null>(null);

  // Queries
  const { data: wikiDaily, isFetching: loadingWiki } = useQuery({
    queryKey: ['wiki-daily'],
    queryFn: fetchWikimediaDaily,
    staleTime: 60 * 60 * 1000,
    enabled: section === 'today',
  });

  const { data: historyTimeline = [] } = useQuery({
    queryKey: ['indian-history-timeline'],
    queryFn: fetchIndianHistoryTimeline,
    staleTime: 24 * 60 * 60 * 1000,
    enabled: section === 'today',
  });

  const { data: tedTalks = [] } = useQuery({
    queryKey: ['ted-rss-talks'],
    queryFn: fetchTedTalksViaProxy,
    staleTime: 30 * 60 * 1000,
    enabled: section === 'today',
  });

  const { data: gitaChapters = [] } = useQuery({
    queryKey: ['gita-chapters'],
    queryFn: fetchGitaChapters,
    staleTime: 24 * 60 * 60 * 1000,
    enabled: section === 'epics',
  });

  const { data: gitaSlok, isFetching: loadingGita } = useQuery({
    queryKey: ['gita-slok', gitaChapter, gitaVerse],
    queryFn: () => fetchGitaSlok(gitaChapter, gitaVerse),
    enabled: section === 'epics',
  });

  const { data: kandaVerses = [], isFetching: loadingKanda } = useQuery({
    queryKey: ['ramayana-kanda', selectedKanda],
    queryFn: () => fetchRamayanaKanda(selectedKanda),
    staleTime: 24 * 60 * 60 * 1000,
    enabled: section === 'epics',
  });

  const { data: archiveItems = [], isFetching: loadingArchive } = useQuery({
    queryKey: ['archive-org', submittedArchiveQ],
    queryFn: () => searchArchiveOrgMedia(submittedArchiveQ),
    enabled: section === 'epics',
  });

  const { data: panchang, isFetching: loadingPanchang } = useQuery({
    queryKey: ['panchang', city, method],
    queryFn: () => fetchTeluguPanchangam(city, method),
    staleTime: 30 * 60 * 1000,
    enabled: section === 'panchang',
  });

  const { data: books = [], isFetching: loadingBooks, error: bookErr } = useQuery({
    queryKey: ['gutendex-books', submittedBookQ],
    queryFn: () => searchGutendexBooks(submittedBookQ),
    enabled: section === 'books',
  });

  const { data: wellnessList = [] } = useQuery({
    queryKey: ['wger-wellness'],
    queryFn: fetchWgerExercises,
    staleTime: 60 * 60 * 1000,
    enabled: section === 'wellness',
  });

  const { data: lichessPuzzle } = useQuery({
    queryKey: ['lichess-daily'],
    queryFn: fetchLichessDailyPuzzle,
    staleTime: 6 * 60 * 60 * 1000,
    enabled: section === 'wellness' || section === 'today',
  });

  const handleOpenBookInApp = async (b: GutenbergBook) => {
    if (!b.textUrl) return;
    setLoadingBook(true);
    try {
      const txt = await fetchBookExcerpt(b.textUrl);
      setReadingBook({ title: b.title, text: txt });
    } catch {
      setReadingBook({ title: b.title, text: 'Unable to fetch full text right now. Check connection or try another book.' });
    } finally {
      setLoadingBook(false);
    }
  };

  const handlePlayArchiveItem = async (id: string, title: string) => {
    setArchiveMsg('');
    const resolved = await resolveArchiveStreamUrl(id);
    if (!resolved) {
      setArchiveMsg(`No direct MP4/MP3 stream found inside "${title}".`);
      return;
    }
    openWatchItem({
      id: `archive-${id}`,
      visibility: 'family',
      title,
      sourceType: resolved.sourceType,
      sourceUrl: resolved.streamUrl,
      downloadable: true,
    });
  };

  const visibleWellness = wellnessList.filter((w) => stage === 'all' || w.stage === stage);

  return (
    <div className="space-y-5 font-serif">
      {/* Classic 1960s Readable Header & Optional Life-Stage Filter (All Open by Default) */}
      <div className="rounded-2xl bg-[#071e30] border-2 border-[#fbbf24]/45 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#fef08a] tracking-wide">
              0–100 Mindset, Epics, Almanac &amp; Library
            </h2>
            <p className="text-xs text-[#bae6fd] font-sans">
              All ages open by default • Everything reads &amp; plays cleanly inside FamilyPlayer
            </p>
          </div>
          {lichessPuzzle && (
            <span className="px-3 py-1 rounded-full bg-[#0f3f58] border border-[#2dd4bf]/50 text-[11px] font-sans font-bold text-[#4ade80] flex items-center gap-1">
              <Trophy className="w-3.5 h-3.5 text-[#fbbf24]" />
              Lichess Daily #{lichessPuzzle.id} (Rating {lichessPuzzle.rating})
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5 font-sans">
          {LIFE_STAGES.map((st) => (
            <button
              key={st.id}
              onClick={() => setStage(st.id)}
              className={`min-h-[36px] px-3 rounded-full text-xs font-extrabold border ${
                stage === st.id
                  ? 'bg-[#22C55E] text-[#052e16] border-[#4ade80]'
                  : 'bg-[#0b2f44] text-[#bae6fd] border-[#1d6f8a]'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 font-sans pt-1">
          {[
            { id: 'today' as const, label: 'History & TED', icon: History },
            { id: 'epics' as const, label: 'Gita, Ramayana & Archive', icon: Sparkles },
            { id: 'panchang' as const, label: 'Telugu Panchangam & TTD', icon: Calendar },
            { id: 'books' as const, label: 'Gutenberg Reader', icon: BookOpen },
            { id: 'wellness' as const, label: 'Yoga, Habits & Legacy', icon: HeartPulse },
            { id: 'offline' as const, label: 'Offline .zim Reader', icon: HardDrive },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setSection(tab.id)}
                className={`min-h-[42px] px-3.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 border ${
                  section === tab.id
                    ? 'bg-[#fbbf24] text-[#052e16] border-[#fef08a]'
                    : 'bg-[#0c291b] text-[#cbead5] border-[#3f7e52]'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. TODAY, INDIAN HISTORY TIMELINE & TED TALKS */}
      {section === 'today' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#0b2f44]/90 border border-[#1d6f8a] p-4 space-y-3">
            <h3 className="text-base font-bold text-[#fef08a]">
              Wikipedia Daily Brief &amp; On This Day ({wikiDaily?.dateLabel || 'Today'})
            </h3>
            {loadingWiki && <p className="text-xs text-[#bae6fd] font-sans">Loading daily digest...</p>}
            {wikiDaily && (
              <div className="space-y-3 font-sans">
                <div className="rounded-xl bg-[#061826] border border-[#1d6f8a] p-3 flex flex-col sm:flex-row gap-3">
                  {wikiDaily.featuredImage && (
                    <img src={wikiDaily.featuredImage} alt="" className="w-24 h-24 object-cover rounded-lg flex-shrink-0" />
                  )}
                  <div>
                    <p className="text-sm font-extrabold text-white">{wikiDaily.featuredTitle}</p>
                    <p className="text-xs text-[#cbead5] mt-1 leading-relaxed">{wikiDaily.featuredExtract}</p>
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-2">
                  {wikiDaily.onThisDay.slice(0, 6).map((item, idx) => (
                    <div key={idx} className="rounded-xl bg-[#061826] border border-[#1d6f8a]/60 p-2.5 text-xs text-[#e2e8f0]">
                      <span className="font-extrabold text-[#fbbf24]">{item.year}: </span>
                      {item.text}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {tedTalks.length > 0 && (
            <div className="rounded-2xl bg-[#0b2f44]/90 border border-[#1d6f8a] p-4 space-y-3 font-sans">
              <h3 className="text-base font-serif font-bold text-[#fef08a]">TED Talks Official RSS Feed</h3>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {tedTalks.slice(0, 6).map((t) => (
                  <div key={t.id} className="rounded-xl bg-[#061826] border border-[#1d6f8a] p-3 flex flex-col justify-between gap-2">
                    <div>
                      <p className="text-sm font-extrabold text-white line-clamp-2">{t.title}</p>
                      <p className="text-xs text-[#bae6fd] mt-1 line-clamp-2">{t.summary}</p>
                    </div>
                    {t.mp4Url && (
                      <button
                        onClick={() =>
                          openWatchItem({
                            id: t.id,
                            visibility: 'family',
                            title: t.title,
                            sourceType: 'direct_video',
                            sourceUrl: t.mp4Url!,
                            downloadable: true,
                          })
                        }
                        className="self-start px-3 py-1.5 rounded-lg bg-[#22C55E] text-[#052e16] text-xs font-extrabold flex items-center gap-1"
                      >
                        <Play className="w-3.5 h-3.5" /> Play in App
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-2xl bg-[#0b2f44]/90 border border-[#1d6f8a] p-4 space-y-3">
            <h3 className="text-base font-bold text-[#fef08a]">Timeline of Indian History</h3>
            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1 font-sans">
              {historyTimeline.map((era, idx) => (
                <div key={idx} className="rounded-xl bg-[#061826] border border-[#1d6f8a]/70 p-3 space-y-1">
                  <p className="text-xs font-extrabold text-[#4ade80] uppercase">{era.era}</p>
                  {era.highlights.map((h, hi) => (
                    <p key={hi} className="text-xs text-[#e2e8f0]">• {h}</p>
                  ))}
                </div>
              ))}
            </div>
          </div>

          {lichessPuzzle && (
            <div className="rounded-2xl bg-[#0c291b] border border-[#4ade80]/50 p-4 space-y-2 font-sans">
              <p className="text-sm font-extrabold text-[#4ade80]">
                Lichess Daily Chess Puzzle (Rating {lichessPuzzle.rating})
              </p>
              <p className="text-xs text-[#cbead5]">
                Themes: {lichessPuzzle.themes.join(', ') || 'Tactics'} • Solution moves: <span className="font-mono text-[#fbbf24]">{lichessPuzzle.solution.join(' → ')}</span>
              </p>
            </div>
          )}
        </div>
      )}

      {/* 2. BHAGAVAD GITA, VALMIKI RAMAYANA & INTERNET ARCHIVE */}
      {section === 'epics' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#0b2f44]/90 border border-[#1d6f8a] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#fef08a]">Srimad Bhagavad Gita (In-App Reader)</h3>
              <div className="flex items-center gap-2 font-sans">
                <select
                  value={gitaChapter}
                  onChange={(e) => { setGitaChapter(Number(e.target.value)); setGitaVerse(1); }}
                  className="px-3 py-1.5 rounded-xl bg-[#061826] border border-[#1d6f8a] text-xs font-bold text-white"
                >
                  {gitaChapters.map((c) => (
                    <option key={c.chapter_number} value={c.chapter_number}>
                      Ch {c.chapter_number}: {c.name} ({c.verses_count})
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => setGitaVerse((v) => Math.max(1, v - 1))}
                  className="px-2.5 py-1.5 rounded-lg bg-[#0f3f58] text-xs font-bold text-white"
                >
                  Prev
                </button>
                <span className="text-xs font-mono text-[#fbbf24]">Slok {gitaVerse}</span>
                <button
                  onClick={() => setGitaVerse((v) => v + 1)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#22C55E] text-[#052e16] text-xs font-extrabold"
                >
                  Next
                </button>
              </div>
            </div>
            {loadingGita ? (
              <p className="text-xs text-[#bae6fd] font-sans">Loading verse...</p>
            ) : gitaSlok && (
              <div className="rounded-xl bg-[#061826] border border-[#fbbf24]/40 p-4 space-y-2.5">
                <p className="text-base font-bold text-[#fef08a] leading-relaxed whitespace-pre-line">{gitaSlok.slok}</p>
                {gitaSlok.transliteration && (
                  <p className="text-xs italic text-[#bae6fd] font-sans">{gitaSlok.transliteration}</p>
                )}
                <p className="text-sm text-white font-sans leading-relaxed">{gitaSlok.englishTranslation}</p>
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-[#0b2f44]/90 border border-[#1d6f8a] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#fef08a]">Valmiki Ramayana (7 Kandas)</h3>
              <select
                value={selectedKanda}
                onChange={(e) => { setSelectedKanda(e.target.value); setKandaPage(0); }}
                className="px-3 py-1.5 rounded-xl bg-[#061826] border border-[#1d6f8a] text-xs font-sans font-bold text-white"
              >
                {RAMAYANA_KANDAS.map((k) => (
                  <option key={k.id} value={k.id}>{k.label}</option>
                ))}
              </select>
            </div>
            {loadingKanda ? (
              <p className="text-xs text-[#bae6fd] font-sans">Loading Kanda verses...</p>
            ) : (
              <div className="space-y-2 font-sans">
                {kandaVerses.slice(kandaPage * 4, kandaPage * 4 + 4).map((v, idx) => (
                  <div key={idx} className="rounded-xl bg-[#061826] border border-[#1d6f8a]/60 p-3 space-y-1">
                    <p className="text-[11px] font-bold text-[#2dd4bf]">Sarga {v.sarg} • Shloka {v.shloka}</p>
                    <p className="text-xs font-serif text-[#fef08a]">{v.text}</p>
                    <p className="text-xs text-[#e2e8f0]">{v.translation}</p>
                  </div>
                ))}
                <div className="flex justify-between pt-1">
                  <button
                    onClick={() => setKandaPage((p) => Math.max(0, p - 1))}
                    className="px-3 py-1.5 rounded-lg bg-[#0f3f58] text-xs font-bold text-white"
                  >
                    Previous Verses
                  </button>
                  <button
                    onClick={() => setKandaPage((p) => p + 1)}
                    className="px-3 py-1.5 rounded-lg bg-[#22C55E] text-[#052e16] text-xs font-extrabold"
                  >
                    Next Verses
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-[#0b2f44]/90 border border-[#1d6f8a] p-4 space-y-3 font-sans">
            <h3 className="text-base font-serif font-bold text-[#fef08a]">Internet Archive Public Audio &amp; Documentaries</h3>
            <form
              onSubmit={(e) => { e.preventDefault(); setSubmittedArchiveQ(archiveQ); }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={archiveQ}
                onChange={(e) => setArchiveQ(e.target.value)}
                placeholder="Search public-domain Indian history, epics, Sanskrit audio..."
                className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#061826] border border-[#1d6f8a] text-xs text-white"
              />
              <button type="submit" className="px-4 rounded-xl bg-[#22C55E] text-[#052e16] text-xs font-extrabold">
                <Search className="w-4 h-4" />
              </button>
            </form>
            {archiveMsg && <p className="text-xs text-[#fbbf24]">{archiveMsg}</p>}
            {loadingArchive ? (
              <p className="text-xs text-[#bae6fd]">Searching Internet Archive...</p>
            ) : (
              <div className="grid sm:grid-cols-2 gap-2">
                {archiveItems.slice(0, 6).map((a) => (
                  <div key={a.identifier} className="rounded-xl bg-[#061826] border border-[#1d6f8a]/70 p-3 flex flex-col justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold text-white line-clamp-1">{a.title}</p>
                      <p className="text-[11px] text-[#bae6fd]">{a.mediatype} • {a.creator}</p>
                    </div>
                    <button
                      onClick={() => handlePlayArchiveItem(a.identifier, a.title)}
                      className="self-start px-3 py-1 rounded-lg bg-[#0ea5e9] text-white text-xs font-bold flex items-center gap-1"
                    >
                      <Play className="w-3 h-3" /> Stream in Player
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. TELUGU PANCHANGAM, MUHURTAS & TTD FEED */}
      {section === 'panchang' && (
        <div className="rounded-2xl bg-[#0b2f44]/90 border border-[#1d6f8a] p-4 space-y-4 font-sans">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-serif font-bold text-[#fef08a]">Telugu Panchangam &amp; Daily Timings</h3>
            <div className="flex flex-wrap gap-2">
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-[#061826] border border-[#1d6f8a] text-xs font-bold text-white"
              >
                {PANCHANG_CITIES.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
              </select>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as PanchangMethod)}
                className="px-3 py-1.5 rounded-xl bg-[#061826] border border-[#1d6f8a] text-xs font-bold text-white"
              >
                <option value="Amanta (Telugu Standard)">Amanta (Telugu Standard)</option>
                <option value="Drik Ganita (Modern)">Drik Ganita (NASA/Swiss Ephemeris)</option>
                <option value="Surya Siddhanta">Surya Siddhanta</option>
              </select>
            </div>
          </div>

          {loadingPanchang ? (
            <p className="text-xs text-[#bae6fd]">Calculating Panchangam...</p>
          ) : panchang && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {[
                ['Date / Weekday', `${panchang.date} (${panchang.weekday})`],
                ['Sunrise', panchang.sunrise],
                ['Tithi & Paksha', `${panchang.tithi} (${panchang.paksha})`],
                ['Nakshatra', panchang.nakshatra],
                ['Yoga / Karana', `${panchang.yoga} / ${panchang.karana}`],
                ['Abhijit Muhurta', panchang.abhijitMuhurta],
                ['Rahu Kalam', panchang.rahuKalam],
                ['Yamagandam', panchang.yamagandam],
                ['Gulika Kalam', panchang.gulikaKalam],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-[#061826] border border-[#1d6f8a] p-3">
                  <p className="text-[10px] uppercase font-bold text-[#2dd4bf]">{k}</p>
                  <p className="text-xs sm:text-sm font-extrabold text-white mt-0.5">{v}</p>
                </div>
              ))}
            </div>
          )}

          <div className="rounded-xl bg-[#061826] border border-[#fbbf24]/50 p-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-extrabold text-[#fbbf24]">TTD / SVBC Live Spiritual Feed</p>
              <p className="text-[11px] text-[#cbead5]">Watch Tirumala Suprabhatam &amp; live rituals cleanly in-app.</p>
            </div>
            <button
              onClick={() =>
                openWatchItem({
                  id: 'ttd-svbc-official',
                  visibility: 'family',
                  title: 'SVBC TTD Official Live Channel',
                  sourceType: 'youtube_video',
                  sourceUrl: 'https://www.youtube.com/watch?v=2v0r2X0wG6o',
                  externalId: '2v0r2X0wG6o',
                  downloadable: false,
                })
              }
              className="px-3.5 py-2 rounded-xl bg-[#fbbf24] text-[#052e16] text-xs font-extrabold"
            >
              Open SVBC TTD
            </button>
          </div>
        </div>
      )}

      {/* 4. GUTENDEX IN-APP E-READER */}
      {section === 'books' && (
        <div className="rounded-2xl bg-[#0b2f44]/90 border border-[#1d6f8a] p-4 space-y-4 font-sans">
          <h3 className="text-lg font-serif font-bold text-[#fef08a]">Project Gutenberg In-App Reader (70,000+ Free Books)</h3>
          <form onSubmit={(e) => { e.preventDefault(); setSubmittedBookQ(bookQuery); }} className="flex gap-2">
            <input
              type="text"
              value={bookQuery}
              onChange={(e) => setBookQuery(e.target.value)}
              placeholder="Search Vivekananda, Marcus Aurelius, Tagore, India, Physics..."
              className="flex-1 min-h-[44px] px-3 rounded-xl bg-[#061826] border border-[#1d6f8a] text-sm text-white"
            />
            <button type="submit" className="px-4 rounded-xl bg-[#22C55E] text-[#052e16] font-extrabold text-xs">
              Search
            </button>
          </form>
          {loadingBooks && <p className="text-xs text-[#bae6fd] flex items-center gap-1.5"><Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading Gutendex library...</p>}
          {bookErr && <p className="text-xs text-[#fbbf24]">Gutendex timed out — try again or search another author.</p>}
          <div className="grid sm:grid-cols-2 gap-2.5">
            {books.slice(0, 8).map((b) => (
              <div key={b.id} className="rounded-xl bg-[#061826] border border-[#1d6f8a] p-3 flex justify-between gap-2 items-center">
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-white line-clamp-2">{b.title}</p>
                  <p className="text-[11px] text-[#bae6fd] truncate">{b.authors.join(', ') || 'Classic Public Domain'}</p>
                </div>
                {b.textUrl && (
                  <button
                    disabled={loadingBook}
                    onClick={() => handleOpenBookInApp(b)}
                    className="px-3 py-1.5 rounded-lg bg-[#22C55E] text-[#052e16] text-xs font-extrabold flex-shrink-0"
                  >
                    Read
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. YOGA, WELLNESS, HABITS & FAMILY CURATION PINBOARD */}
      {section === 'wellness' && (
        <div className="space-y-4 font-sans">
          <div className="rounded-2xl bg-[#0c291b] border border-[#4ade80]/50 p-4 space-y-3">
            <h3 className="text-base font-serif font-bold text-[#fef08a]">Daily Family Habits &amp; Reflection Streaks</h3>
            <div className="grid sm:grid-cols-2 gap-2">
              {habits.map((h) => {
                const done = h.doneBy.includes(userName || 'You');
                return (
                  <button
                    key={h.key}
                    onClick={() => setHabits(toggleTodayHabit(h.key, userName || 'You'))}
                    className={`p-3 rounded-xl border text-left flex items-center justify-between gap-2 ${
                      done ? 'bg-[#14532d] border-[#4ade80]' : 'bg-[#061826] border-[#1d6f8a]'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-extrabold text-white">{h.label}</p>
                      <p className="text-[10px] text-[#86efac]">
                        {h.doneBy.length > 0 ? `Done by: ${h.doneBy.join(', ')}` : 'Tap to check off today'}
                      </p>
                    </div>
                    <CheckCircle2 className={`w-5 h-5 flex-shrink-0 ${done ? 'text-[#4ade80]' : 'text-[#64748b]'}`} />
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!pinNote.trim()) return;
                await pinWisdomToFamilyBoard(userName || 'Member', pinNote.trim());
                setPinSavedMsg('Pinned to What’s Happening in your Family Room!');
                setPinNote('');
              }}
              className="flex flex-wrap gap-2 pt-2 border-t border-[#3f7e52]/50"
            >
              <input
                type="text"
                value={pinNote}
                onChange={(e) => setPinNote(e.target.value)}
                placeholder="Share a curated lesson, legacy memory, or talk note with your family..."
                className="flex-1 min-w-[200px] min-h-[42px] px-3 rounded-xl bg-[#061826] border border-[#1d6f8a] text-xs text-white"
              />
              <button type="submit" className="px-4 rounded-xl bg-[#fbbf24] text-[#052e16] text-xs font-extrabold flex items-center gap-1">
                <Pin className="w-3.5 h-3.5" /> Pin to Room
              </button>
            </form>
            {pinSavedMsg && <p className="text-xs font-bold text-[#4ade80]">{pinSavedMsg}</p>}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {LEGACY_WISDOM_PROMPTS.slice(0, 3).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPinNote(p)}
                  className="px-2.5 py-1 rounded-full bg-[#061826] border border-[#1d6f8a] text-[10px] text-[#bae6fd]"
                >
                  💡 {p}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-[#0b2f44]/90 border border-[#1d6f8a] p-4 space-y-2.5">
            <h3 className="text-base font-serif font-bold text-[#fef08a]">Yoga, Pranayama &amp; Mobility (Wger + Curated)</h3>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {visibleWellness.slice(0, 8).map((w) => (
                <div key={w.id} className="rounded-xl bg-[#061826] border border-[#1d6f8a] p-3 space-y-1">
                  <div className="flex justify-between gap-2">
                    <p className="text-xs font-extrabold text-white">{w.name}</p>
                    <span className="text-[10px] text-[#2dd4bf] font-bold">{w.category}</span>
                  </div>
                  <p className="text-xs text-[#cbead5]">{w.instructions}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 6. OFFLINE KIWIX .ZIM PACK LOADER */}
      {section === 'offline' && (
        <div className="rounded-2xl bg-[#0b2f44]/90 border border-[#1d6f8a] p-5 space-y-3 font-sans">
          <h3 className="text-lg font-serif font-bold text-[#fef08a]">Kiwix Offline `.zim` Archive Loader</h3>
          <p className="text-xs text-[#cbead5]">
            Load a locally downloaded `.zim` file (Wikipedia Medical, Vikidia Kids, TED Talks, or Project Gutenberg) directly from your device storage without uploading anywhere.
          </p>
          <label className="inline-flex min-h-[46px] px-4 rounded-xl bg-[#22C55E] text-[#052e16] text-xs font-extrabold items-center gap-2 cursor-pointer">
            <HardDrive className="w-4 h-4" />
            Select Local `.zim` File
            <input
              type="file"
              accept=".zim"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                setZimInfo(await inspectZimHeader(file));
              }}
            />
          </label>
          {zimInfo && (
            <div className="rounded-xl bg-[#061826] border border-[#4ade80]/60 p-3 text-xs space-y-1">
              <p className="font-extrabold text-white">{zimInfo.fileName} ({zimInfo.sizeMb} MB)</p>
              <p className={zimInfo.validZimMagic ? 'text-[#4ade80]' : 'text-[#fb7185]'}>
                {zimInfo.validZimMagic
                  ? `Valid OpenZIM v4 archive verified${zimInfo.articleCount ? ` • ${zimInfo.articleCount.toLocaleString()} indexed entries` : ''}.`
                  : 'File header did not match ZIM magic bytes.'}
              </p>
            </div>
          )}
        </div>
      )}

      {/* IN-APP BOOK E-READER MODAL */}
      {readingBook && (
        <div className="fixed inset-0 z-50 bg-black/85 p-4 flex items-center justify-center">
          <div className="w-full max-w-2xl max-h-[88dvh] rounded-3xl bg-[#fefce8] text-[#1c1917] p-6 flex flex-col gap-3 shadow-2xl">
            <div className="flex items-center justify-between gap-2 border-b border-[#d6d3d1] pb-2">
              <h3 className="font-serif font-extrabold text-lg truncate">{readingBook.title}</h3>
              <button
                onClick={() => setReadingBook(null)}
                className="w-9 h-9 rounded-full bg-[#e7e5e4] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed font-serif pr-2">
              {readingBook.text}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
