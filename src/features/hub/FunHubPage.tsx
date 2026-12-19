import { useEffect, useState } from 'react';
import { BookOpen, Dices, Gamepad2, Image, Crown, Sparkles, Volume2, VolumeX, X, Brain } from 'lucide-react';
import { isGameSoundEnabled, setGameSoundEnabled } from '../../services/gameSoundService';
import ChessGame from './games/ChessGame';
import PhotoJigsawGame from './games/PhotoJigsawGame';
import BoardGamesRoom from './games/BoardGamesRoom';
import BrainGamesHub from './games/BrainGames';
import KnowledgeLibrary from './KnowledgeLibrary';
import {
  BubbleBurstCanvas,
  FruitSliceCanvas,
  MemoryMathPanel,
  TicTacToePanel,
} from './games/ArcadeGames';
import {
  STORIES_CATALOG,
  STORY_CATEGORY_SECTIONS,
  type StoryCategory,
  type StoryEntry,
} from '../../data/storiesCatalog';
import { FAMILY_QUOTES } from '../../data/quotes';
import WavePanel from '../../components/layout/WavePanel';

type HubSection = 'library' | 'chess' | 'jigsaw' | 'board' | 'arcade' | 'brain' | 'stories' | 'facts';

export default function FunHubPage() {
  const [section, setSection] = useState<HubSection>('library');
  const [soundOn, setSoundOn] = useState<boolean>(() => isGameSoundEnabled());
  const [hubLang, setHubLang] = useState<'en' | 'te'>('en');
  const [arcadeChoice, setArcadeChoice] = useState<'ttt' | 'bubble' | 'fruit' | 'memory'>('ttt');
  const [storyFilter, setStoryFilter] = useState<'All' | StoryCategory>('All');
  const [readingStory, setReadingStory] = useState<StoryEntry | null>(null);

  useEffect(() => {
    const onTvGameControl = (e: Event) => {
      const detail = (e as CustomEvent<{ game?: HubSection; action?: string }>).detail;
      if (detail?.game) {
        setSection(detail.game);
      }
    };
    window.addEventListener('fp-tv-game-control', onTvGameControl);
    return () => window.removeEventListener('fp-tv-game-control', onTvGameControl);
  }, []);

  const speakStory = (story: StoryEntry) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(
      `${story.title}. ${story.content.join(' ')} ${story.language === 'te' ? 'నీతి' : story.language === 'hi' ? 'सीख' : 'Moral'}: ${story.moral}`
    );
    utter.lang = story.language === 'te' ? 'te-IN' : story.language === 'hi' ? 'hi-IN' : 'en-IN';
    window.speechSynthesis.speak(utter);
  };

  const tabs: { id: HubSection; label: string; icon: typeof Crown }[] = [
    { id: 'library', label: hubLang === 'te' ? '0–100 విజ్ఞానం, గీత & పంచాంగం' : '0–100 Mindset, Epics & Panchangam', icon: BookOpen },
    { id: 'chess', label: hubLang === 'te' ? 'చెస్ (Bot & 1v1)' : 'Chess (Bot & 1v1)', icon: Crown },
    { id: 'jigsaw', label: hubLang === 'te' ? 'ఫోటో జిగ్సా' : 'Photo / Selfie Jigsaw', icon: Image },
    { id: 'board', label: hubLang === 'te' ? 'లూడో & పాములు' : 'Ludo & Snakes', icon: Dices },
    { id: 'arcade', label: hubLang === 'te' ? 'పజిల్స్ & ఆర్కేడ్' : 'Puzzles & Arcade', icon: Gamepad2 },
    { id: 'brain', label: hubLang === 'te' ? 'సుడోకు, గణితం & GK' : 'Sudoku, Math & GK', icon: Brain },
    { id: 'stories', label: hubLang === 'te' ? 'కథలు & ఇతిహాసాలు' : 'Stories & Epics', icon: BookOpen },
    { id: 'facts', label: hubLang === 'te' ? 'సూక్తులు' : 'Wisdom & Quotes', icon: Sparkles },
  ];

  return (
    <div className="space-y-6 pb-8">
      <WavePanel compact>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold flex items-center gap-2.5">
              <Gamepad2 className="w-7 h-7 text-[#fbbf24]" />
              Fun Hub — Real Family Games &amp; Classics
            </h1>
            <p className="text-xs text-[#dcfce7] mt-0.5">
              chess.js legal chess + Bot • Custom Selfie Jigsaw • Ludo &amp; Snakes Rooms • Ramayanam, Mahabharatam &amp; Gita
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setHubLang((l) => (l === 'en' ? 'te' : 'en'))}
              className="min-h-[42px] px-3.5 rounded-xl text-xs font-extrabold border bg-[#071e30]/90 text-[#2dd4bf] border-[#1d6f8a]"
            >
              {hubLang === 'te' ? 'తెలుగు • EN' : 'EN • తెలుగు'}
            </button>
            <button
              onClick={() => {
                const next = !soundOn;
                setSoundOn(next);
                setGameSoundEnabled(next);
              }}
              className={`min-h-[42px] px-3.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 border ${
                soundOn
                  ? 'bg-[#22C55E] text-[#052e16] border-[#4ade80]'
                  : 'bg-[#071e30]/80 text-[#bae6fd] border-[#1d6f8a]'
              }`}
            >
              {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              {soundOn ? 'Sound ON' : 'Sound OFF'}
            </button>
          </div>
        </div>
      </WavePanel>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSection(tab.id)}
              className={`min-h-[48px] px-4 rounded-xl text-xs font-extrabold whitespace-nowrap flex items-center gap-1.5 border ${
                active
                  ? 'bg-[#22C55E] text-[#052e16] border-[#4ade80]'
                  : 'bg-[#103624] text-[#cbead5] border-[#3f7e52]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      <section className="rounded-3xl fp-glass-green p-4 sm:p-6">
        {section === 'library' && <KnowledgeLibrary />}
        {section === 'chess' && <ChessGame />}
        {section === 'jigsaw' && <PhotoJigsawGame />}
        {section === 'board' && <BoardGamesRoom />}

        {section === 'arcade' && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'ttt', label: '⭕❌ Tic-Tac-Toe (Bot & 1v1)' },
                { id: 'bubble', label: '🫧 Bubble Burst' },
                { id: 'fruit', label: '🍉 Fruit Slice' },
                { id: 'memory', label: '🧠 Memory Match' },
              ].map((g) => (
                <button
                  key={g.id}
                  onClick={() => setArcadeChoice(g.id as typeof arcadeChoice)}
                  className={`min-h-[44px] px-4 rounded-xl text-xs font-extrabold border ${
                    arcadeChoice === g.id
                      ? 'bg-[#F59E0B] text-[#052e16] border-[#fbbf24]'
                      : 'bg-[#0c291b] text-[#cbead5] border-[#3f7e52]'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
            {arcadeChoice === 'ttt' && <TicTacToePanel />}
            {arcadeChoice === 'bubble' && <BubbleBurstCanvas />}
            {arcadeChoice === 'fruit' && <FruitSliceCanvas />}
            {arcadeChoice === 'memory' && <MemoryMathPanel />}
          </div>
        )}

        {section === 'brain' && <BrainGamesHub lang={hubLang} />}

        {section === 'stories' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {STORY_CATEGORY_SECTIONS.map((cat) => {
                const count =
                  cat === 'All'
                    ? STORIES_CATALOG.length
                    : STORIES_CATALOG.filter((s) => s.category === cat).length;
                if (cat !== 'All' && count === 0) return null;
                return (
                  <button
                    key={cat}
                    onClick={() => setStoryFilter(cat)}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-full text-xs font-extrabold transition ${
                      storyFilter === cat
                        ? 'bg-[#22C55E] text-[#052e16] shadow-sm'
                        : 'bg-[#0c291b] text-[#cbead5] border border-[#3f7e52] hover:bg-[#143f29]'
                    }`}
                  >
                    {cat} ({count})
                  </button>
                );
              })}
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {STORIES_CATALOG.filter(
                (st) => storyFilter === 'All' || st.category === storyFilter
              ).map((st) => (
              <div
                key={st.id}
                className="rounded-2xl bg-[#0c291b] border border-[#3f7e52] p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <span className="text-[11px] font-extrabold text-[#fbbf24] uppercase">
                    {st.category} • {st.readingTime}
                  </span>
                  <h3 className="text-base font-extrabold text-white">{st.title}</h3>
                  <p className="text-xs text-[#cbead5] line-clamp-2">{st.subtitle}</p>
                </div>
                <button
                  onClick={() => setReadingStory(st)}
                  className="min-h-[44px] px-4 rounded-xl bg-[#22C55E] text-[#052e16] text-xs font-extrabold"
                >
                  Read &amp; Listen Inside App
                </button>
              </div>
            ))}
            </div>
          </div>
        )}

        {section === 'facts' && (
          <div className="grid sm:grid-cols-2 gap-3">
            {FAMILY_QUOTES.map((q, idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-[#0c291b] border border-[#3f7e52] p-4 space-y-1.5"
              >
                <p className="text-sm font-bold text-white">“{q.text}”</p>
                {q.textTe && <p className="text-xs text-[#86efac]">{q.textTe}</p>}
                <p className="text-[11px] font-bold text-[#fbbf24]">— {q.author}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* In-App Story & Sloka Reader Modal (no external link needed) */}
      {readingStory && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[88dvh] overflow-y-auto rounded-3xl fp-glass-green p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold uppercase text-[#fbbf24]">
                  {readingStory.category} • {readingStory.readingTime}
                </p>
                <h2 className="text-2xl font-extrabold text-white mt-0.5">{readingStory.title}</h2>
                <p className="text-xs text-[#86efac]">{readingStory.subtitle}</p>
              </div>
              <button
                onClick={() => {
                  window.speechSynthesis?.cancel();
                  setReadingStory(null);
                }}
                className="w-11 h-11 rounded-xl bg-[#0c291b] text-white flex items-center justify-center"
                aria-label="Close Story"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {readingStory.sloka && (
              <div className="rounded-2xl bg-[#0c291b] border border-[#fbbf24]/50 p-4 text-sm font-bold text-[#fef08a] whitespace-pre-line">
                {readingStory.sloka}
              </div>
            )}

            <div className="space-y-3 text-sm sm:text-base text-[#F8FAFC] leading-relaxed">
              {readingStory.content.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>

            <div className="rounded-2xl bg-[#164730] border border-[#4ade80]/50 p-4">
              <p className="text-xs font-extrabold uppercase text-[#4ade80]">Moral</p>
              <p className="text-sm font-bold text-white mt-1">{readingStory.moral}</p>
            </div>

            <button
              onClick={() => speakStory(readingStory)}
              className="w-full min-h-[48px] rounded-xl bg-[#22C55E] text-[#052e16] font-extrabold text-sm flex items-center justify-center gap-2"
            >
              <Volume2 className="w-5 h-5" /> Listen Aloud
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
