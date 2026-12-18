import { useState, useEffect, useCallback } from 'react';
import {
  Gamepad2,
  BookOpen,
  Sparkles,
  RotateCcw,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Share2,
  Shuffle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { FAMILY_QUOTES } from '../../data/quotes';
import { useAppStore } from '../../store/useAppStore';

type HubTab = 'games' | 'stories' | 'quotes';
type ActiveGame = '2048' | 'tictactoe' | 'memory';

const STORY_RESOURCES = [
  {
    id: 'storyweaver',
    title: 'StoryWeaver',
    subtitle: 'Free multilingual illustrated children’s stories (Telugu & English)',
    url: 'https://storyweaver.org.in',
    color: '#F59E0B',
  },
  {
    id: 'bloom-books',
    title: 'Bloom Talking Storybooks',
    subtitle: 'Read-along talking storybooks for kids & families',
    url: 'https://bloomlibrary.org',
    color: '#22C55E',
  },
  {
    id: 'open-library',
    title: 'Open Library',
    subtitle: 'Millions of free digital books to borrow & read',
    url: 'https://openlibrary.org',
    color: '#3B82F6',
  },
  {
    id: 'librivox',
    title: 'LibriVox Audiobooks',
    subtitle: 'Free public-domain audiobooks read by volunteers',
    url: 'https://librivox.org',
    color: '#A855F7',
  },
];

// --- Built-in Game 1: 2048 ---
function createEmpty2048(): number[][] {
  return Array.from({ length: 4 }, () => [0, 0, 0, 0]);
}

function addRandomTile(grid: number[][]): number[][] {
  const empty: [number, number][] = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (grid[r][c] === 0) empty.push([r, c]);
    }
  }
  if (empty.length === 0) return grid;
  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  const next = grid.map((row) => [...row]);
  next[r][c] = Math.random() < 0.9 ? 2 : 4;
  return next;
}

function slideRowLeft(row: number[]): { row: number[]; gained: number } {
  const nonZero = row.filter((v) => v !== 0);
  const merged: number[] = [];
  let gained = 0;
  for (let i = 0; i < nonZero.length; i++) {
    if (i + 1 < nonZero.length && nonZero[i] === nonZero[i + 1]) {
      const val = nonZero[i] * 2;
      merged.push(val);
      gained += val;
      i++;
    } else {
      merged.push(nonZero[i]);
    }
  }
  while (merged.length < 4) merged.push(0);
  return { row: merged, gained };
}

function rotateCW(grid: number[][]): number[][] {
  const res = createEmpty2048();
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      res[c][3 - r] = grid[r][c];
    }
  }
  return res;
}

function Game2048() {
  const [grid, setGrid] = useState<number[][]>(() => addRandomTile(addRandomTile(createEmpty2048())));
  const [score, setScore] = useState(0);

  const reset = () => {
    setGrid(addRandomTile(addRandomTile(createEmpty2048())));
    setScore(0);
  };

  const move = useCallback((dir: 'left' | 'right' | 'up' | 'down') => {
    setGrid((prev) => {
      let working = prev.map((r) => [...r]);
      const rotations = dir === 'left' ? 0 : dir === 'down' ? 1 : dir === 'right' ? 2 : 3;
      for (let i = 0; i < rotations; i++) working = rotateCW(working);

      let totalGained = 0;
      const slid = working.map((row) => {
        const { row: nextRow, gained } = slideRowLeft(row);
        totalGained += gained;
        return nextRow;
      });

      let restored = slid;
      for (let i = 0; i < (4 - rotations) % 4; i++) restored = rotateCW(restored);

      const changed = JSON.stringify(prev) !== JSON.stringify(restored);
      if (!changed) return prev;
      if (totalGained > 0) setScore((s) => s + totalGained);
      return addRandomTile(restored);
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); move('left'); }
      if (e.key === 'ArrowRight') { e.preventDefault(); move('right'); }
      if (e.key === 'ArrowUp') { e.preventDefault(); move('up'); }
      if (e.key === 'ArrowDown') { e.preventDefault(); move('down'); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move]);

  const tileColor = (v: number) => {
    if (v === 0) return 'bg-[#0B0B0F] text-transparent';
    if (v === 2) return 'bg-[#fef3c7] text-[#451a03]';
    if (v === 4) return 'bg-[#fde68a] text-[#451a03]';
    if (v === 8) return 'bg-[#f59e0b] text-black';
    if (v === 16) return 'bg-[#fb7185] text-white';
    if (v === 32) return 'bg-[#e11d48] text-white';
    if (v === 64) return 'bg-[#a855f7] text-white';
    return 'bg-[#22c55e] text-black';
  };

  return (
    <div className="rounded-3xl bg-[#16161D] border border-[#272733] p-5 max-w-md mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-extrabold text-[#F4F4F6]">2048</h3>
          <p className="text-xs text-[#A1A1AA]">Score: <strong className="text-[#fbbf24]">{score}</strong></p>
        </div>
        <button
          onClick={reset}
          className="min-h-[48px] px-4 rounded-xl bg-[#20202A] text-[#F4F4F6] font-bold text-sm flex items-center gap-2"
        >
          <RotateCcw className="w-4 h-4" /> New Game
        </button>
      </div>

      <div className="grid grid-cols-4 gap-2.5 p-2.5 rounded-2xl bg-[#0B0B0F] border border-[#272733]">
        {grid.flat().map((val, idx) => (
          <div
            key={idx}
            className={`aspect-square rounded-xl flex items-center justify-center text-xl font-black ${tileColor(val)}`}
          >
            {val || ''}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2 max-w-[220px] mx-auto pt-1">
        <div />
        <button
          onClick={() => move('up')}
          className="min-h-[52px] rounded-xl bg-[#20202A] text-white flex items-center justify-center"
          aria-label="Move Up"
        >
          <ArrowUp className="w-6 h-6" />
        </button>
        <div />
        <button
          onClick={() => move('left')}
          className="min-h-[52px] rounded-xl bg-[#20202A] text-white flex items-center justify-center"
          aria-label="Move Left"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <button
          onClick={() => move('down')}
          className="min-h-[52px] rounded-xl bg-[#20202A] text-white flex items-center justify-center"
          aria-label="Move Down"
        >
          <ArrowDown className="w-6 h-6" />
        </button>
        <button
          onClick={() => move('right')}
          className="min-h-[52px] rounded-xl bg-[#20202A] text-white flex items-center justify-center"
          aria-label="Move Right"
        >
          <ArrowRight className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
}

// --- Built-in Game 2: Tic-Tac-Toe ---
const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

function checkWinner(board: (string | null)[]): string | null {
  for (const [a, b, c] of WIN_LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
  }
  return null;
}

function TicTacToeGame() {
  const [board, setBoard] = useState<(string | null)[]>(Array(9).fill(null));
  const [xTurn, setXTurn] = useState(true);
  const winner = checkWinner(board);
  const isDraw = !winner && board.every(Boolean);

  const handleTap = (idx: number) => {
    if (board[idx] || winner) return;
    const next = [...board];
    next[idx] = xTurn ? 'X' : 'O';
    setBoard(next);
    setXTurn(!xTurn);
  };

  return (
    <div className="rounded-3xl bg-[#16161D] border border-[#272733] p-5 max-w-sm mx-auto space-y-4 text-center">
      <div className="flex items-center justify-between">
        <div className="text-left">
          <h3 className="text-xl font-extrabold text-[#F4F4F6]">Tic-Tac-Toe</h3>
          <p className="text-xs text-[#A1A1AA]">
            {winner ? `🎉 ${winner} Wins!` : isDraw ? '🤝 Draw!' : `Turn: ${xTurn ? '❌ X' : '⭕ O'}`}
          </p>
        </div>
        <button
          onClick={() => { setBoard(Array(9).fill(null)); setXTurn(true); }}
          className="min-h-[48px] px-4 rounded-xl bg-[#20202A] text-[#F4F4F6] font-bold text-sm flex items-center gap-2"
        >
          <RotateCcw className="w-4 h-4" /> Reset
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {board.map((cell, idx) => (
          <button
            key={idx}
            onClick={() => handleTap(idx)}
            className="aspect-square min-h-[76px] rounded-2xl bg-[#0B0B0F] border border-[#272733] text-3xl font-black flex items-center justify-center hover:border-[#3B82F6]"
          >
            <span className={cell === 'X' ? 'text-[#fb7185]' : 'text-[#38bdf8]'}>{cell}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// --- Built-in Game 3: Memory Match ---
const MEMORY_EMOJIS = ['🦁', '🐼', '🦊', '🐸', '🦋', '🍓', '🚀', '🌈'];

function createMemoryDeck() {
  return [...MEMORY_EMOJIS, ...MEMORY_EMOJIS]
    .sort(() => Math.random() - 0.5)
    .map((emoji, idx) => ({ id: idx, emoji, matched: false }));
}

function MemoryMatchGame() {
  const [cards, setCards] = useState(createMemoryDeck);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);

  const reset = () => {
    setCards(createMemoryDeck());
    setFlipped([]);
    setMoves(0);
  };

  const handleFlip = (idx: number) => {
    if (flipped.length >= 2 || flipped.includes(idx) || cards[idx].matched) return;
    const nextFlipped = [...flipped, idx];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = nextFlipped;
      if (cards[a].emoji === cards[b].emoji) {
        setCards((prev) =>
          prev.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c))
        );
        setFlipped([]);
      } else {
        window.setTimeout(() => setFlipped([]), 650);
      }
    }
  };

  const allMatched = cards.every((c) => c.matched);

  return (
    <div className="rounded-3xl bg-[#16161D] border border-[#272733] p-5 max-w-md mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-extrabold text-[#F4F4F6]">Memory Match</h3>
          <p className="text-xs text-[#A1A1AA]">
            {allMatched ? `🎉 Won in ${moves} moves!` : `Moves: ${moves}`}
          </p>
        </div>
        <button
          onClick={reset}
          className="min-h-[48px] px-4 rounded-xl bg-[#20202A] text-[#F4F4F6] font-bold text-sm flex items-center gap-2"
        >
          <RotateCcw className="w-4 h-4" /> Shuffle
        </button>
      </div>

      <div className="grid grid-cols-4 gap-2.5">
        {cards.map((card, idx) => {
          const isOpen = card.matched || flipped.includes(idx);
          return (
            <button
              key={card.id}
              onClick={() => handleFlip(idx)}
              className={`aspect-square min-h-[64px] rounded-2xl border text-2xl flex items-center justify-center transition-colors ${
                card.matched
                  ? 'bg-[#22C55E]/20 border-[#22C55E]'
                  : isOpen
                  ? 'bg-[#20202A] border-[#fbbf24]'
                  : 'bg-[#0B0B0F] border-[#272733]'
              }`}
            >
              {isOpen ? card.emoji : '❓'}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function FunHubPage() {
  const { lang, shareToChat } = useAppStore();
  const [tab, setTab] = useState<HubTab>('games');
  const [activeGame, setActiveGame] = useState<ActiveGame>('2048');
  const [quoteIdx, setQuoteIdx] = useState(0);

  const currentQuote = FAMILY_QUOTES[quoteIdx % FAMILY_QUOTES.length];

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-2xl font-extrabold text-[#F4F4F6]">Fun Hub</h1>
        <p className="text-sm text-[#A1A1AA] mt-0.5">
          Play built-in family games, read talking storybooks, and explore inspiring quotes.
        </p>
      </div>

      {/* Main Hub Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setTab('games')}
          className={`min-h-[48px] px-5 rounded-xl text-sm font-bold flex items-center gap-2 whitespace-nowrap ${
            tab === 'games' ? 'bg-[#E50914] text-white' : 'bg-[#16161D] text-[#A1A1AA] border border-[#272733]'
          }`}
        >
          <Gamepad2 className="w-5 h-5" />
          Play Games
        </button>
        <button
          onClick={() => setTab('stories')}
          className={`min-h-[48px] px-5 rounded-xl text-sm font-bold flex items-center gap-2 whitespace-nowrap ${
            tab === 'stories' ? 'bg-[#E50914] text-white' : 'bg-[#16161D] text-[#A1A1AA] border border-[#272733]'
          }`}
        >
          <BookOpen className="w-5 h-5" />
          Stories & Books
        </button>
        <button
          onClick={() => setTab('quotes')}
          className={`min-h-[48px] px-5 rounded-xl text-sm font-bold flex items-center gap-2 whitespace-nowrap ${
            tab === 'quotes' ? 'bg-[#E50914] text-white' : 'bg-[#16161D] text-[#A1A1AA] border border-[#272733]'
          }`}
        >
          <Sparkles className="w-5 h-5" />
          Fun Facts & Quotes
        </button>
      </div>

      {/* Tab 1: Play Games */}
      {tab === 'games' && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: '2048', label: '2048 Puzzle' },
                { id: 'tictactoe', label: 'Tic-Tac-Toe' },
                { id: 'memory', label: 'Memory Match' },
              ] as { id: ActiveGame; label: string }[]
            ).map((g) => (
              <button
                key={g.id}
                onClick={() => setActiveGame(g.id)}
                className={`min-h-[48px] px-4 rounded-xl text-sm font-bold ${
                  activeGame === g.id
                    ? 'bg-[#3B82F6] text-white'
                    : 'bg-[#16161D] text-[#F4F4F6] border border-[#272733]'
                }`}
              >
                {g.label}
              </button>
            ))}

            <a
              href="https://lichess.org"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] px-4 rounded-xl bg-[#20202A] border border-[#272733] text-[#F4F4F6] text-sm font-bold flex items-center gap-2"
            >
              ♟️ Lichess Chess
              <ExternalLink className="w-4 h-4 text-[#22C55E]" />
            </a>
          </div>

          {activeGame === '2048' && <Game2048 />}
          {activeGame === 'tictactoe' && <TicTacToeGame />}
          {activeGame === 'memory' && <MemoryMatchGame />}
        </div>
      )}

      {/* Tab 2: Stories & Books */}
      {tab === 'stories' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {STORY_RESOURCES.map((res) => (
            <div
              key={res.id}
              className="rounded-2xl bg-[#16161D] border border-[#272733] p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <h3 className="text-lg font-extrabold text-[#F4F4F6]">{res.title}</h3>
                <p className="text-sm text-[#A1A1AA] mt-1">{res.subtitle}</p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={res.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#20202A] text-[#F4F4F6] font-bold text-sm flex items-center justify-center gap-2"
                >
                  <ExternalLink className="w-4 h-4 text-[#22C55E]" />
                  Open Books
                </a>
                <button
                  onClick={() =>
                    shareToChat({
                      kind: 'hub',
                      id: res.id,
                      title: res.title,
                      subtitle: res.subtitle,
                      url: res.url,
                      category: 'stories',
                    })
                  }
                  className="min-w-[48px] min-h-[48px] rounded-xl bg-[#20202A] text-[#3B82F6] flex items-center justify-center"
                  aria-label="Share to Family Chat"
                >
                  <Share2 className="w-5 h-5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 3: Fun Facts & Quotes */}
      {tab === 'quotes' && (
        <div className="max-w-xl mx-auto rounded-3xl bg-[#16161D] border border-[#272733] p-6 sm:p-8 space-y-6 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F59E0B]/20 text-[#fbbf24] text-xs font-bold">
            <Sparkles className="w-4 h-4" />
            Card {(quoteIdx % FAMILY_QUOTES.length) + 1} of {FAMILY_QUOTES.length}
          </div>

          <blockquote className="text-xl sm:text-2xl font-bold text-[#F4F4F6] leading-relaxed">
            “{lang === 'te' && currentQuote.textTe ? currentQuote.textTe : currentQuote.text}”
          </blockquote>
          <p className="text-sm font-semibold text-[#A1A1AA]">— {currentQuote.author}</p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              onClick={() =>
                setQuoteIdx((i) => (i - 1 + FAMILY_QUOTES.length) % FAMILY_QUOTES.length)
              }
              className="min-h-[48px] px-4 rounded-xl bg-[#20202A] text-[#F4F4F6] font-bold flex items-center gap-1.5"
            >
              <ChevronLeft className="w-5 h-5" /> Prev
            </button>
            <button
              onClick={() => setQuoteIdx(Math.floor(Math.random() * FAMILY_QUOTES.length))}
              className="min-h-[48px] px-4 rounded-xl bg-[#3B82F6] text-white font-bold flex items-center gap-1.5"
            >
              <Shuffle className="w-4 h-4" /> Random
            </button>
            <button
              onClick={() => setQuoteIdx((i) => (i + 1) % FAMILY_QUOTES.length)}
              className="min-h-[48px] px-4 rounded-xl bg-[#20202A] text-[#F4F4F6] font-bold flex items-center gap-1.5"
            >
              Next <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
