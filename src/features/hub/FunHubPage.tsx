import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Gamepad2,
  BookOpen,
  Sparkles,
  RotateCcw,
  Share2,
  Shuffle,
  ChevronLeft,
  ChevronRight,
  Volume2,
  Square,
  X,
  Play,
  Trophy,
  Eye,
  Users,
  Video,
  VideoOff,
  Dices,
} from 'lucide-react';
import type { RealtimeChannel } from '@supabase/supabase-js';
// @ts-expect-error canvas-confetti has no bundled types
import confetti from 'canvas-confetti';
import { supabase } from '../../lib/supabase';
import { FAMILY_QUOTES } from '../../data/quotes';
import { STORIES_CATALOG, type StoryCategory, type StoryEntry } from '../../data/storiesCatalog';
import { useAppStore } from '../../store/useAppStore';
import {
  advanceLudoToken,
  applySnakesAndLadders,
  broadcastGameEvent,
  COUNTRY_QUESTIONS,
  generateGameRoomCode,
  generateMathQuestion,
  LADDERS_MAP,
  LUDO_FINISH_POS,
  normalizeGameRoomCode,
  resolveRpsWinner,
  rollDice,
  SNAKES_MAP,
  subscribeToGameRoom,
  TRIVIA_QUESTIONS,
  type MultiplayerGameType,
  type MultiplayerPlayer,
} from '../../services/multiplayerGameService';

type HubTab = 'games' | 'multiplayer' | 'stories' | 'quotes';
type ActiveGame =
  | 'bubble'
  | 'fruit'
  | 'monalisa'
  | '2048'
  | 'tictactoe'
  | 'memory'
  | 'chess';

function GameRulesCard({
  title,
  emoji,
  rules,
  onStart,
}: {
  title: string;
  emoji: string;
  rules: string[];
  onStart: () => void;
}) {
  return (
    <div className="rounded-3xl bg-[#16161D] border border-[#272733] p-6 max-w-md mx-auto text-center space-y-5">
      <div className="text-5xl">{emoji}</div>
      <div className="space-y-2">
        <h3 className="text-2xl font-extrabold text-[#F4F4F6]">{title}</h3>
        <p className="text-xs font-bold uppercase tracking-wider text-[#fbbf24]">
          Rules & How to Play
        </p>
      </div>
      <ul className="text-sm text-[#A1A1AA] text-left space-y-2 bg-[#0B0B0F] rounded-2xl p-4 border border-[#272733]">
        {rules.map((r, i) => (
          <li key={i} className="flex items-start gap-2">
            <span className="text-[#22C55E] font-extrabold">{i + 1}.</span>
            <span>{r}</span>
          </li>
        ))}
      </ul>
      <button
        onClick={onStart}
        className="w-full min-h-[54px] rounded-2xl bg-[#22C55E] text-black font-extrabold text-base flex items-center justify-center gap-2"
      >
        <Play className="w-5 h-5 fill-current" />
        Start Game
      </button>
    </div>
  );
}

// --- 1. Bubble Burst ---
interface BubbleItem {
  id: number;
  x: number;
  y: number;
  color: string;
  points: number;
}

const BUBBLE_COLORS = ['#38bdf8', '#fb7185', '#4ade80', '#fbbf24', '#c084fc'];

function BubbleBurstGame() {
  const [started, setStarted] = useState(false);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [bubbles, setBubbles] = useState<BubbleItem[]>([]);
  const idRef = useRef(1);

  const startGame = () => {
    setScore(0);
    setTimeLeft(30);
    setBubbles([]);
    setStarted(true);
  };

  useEffect(() => {
    if (!started || timeLeft <= 0) return;
    const t = window.setInterval(() => setTimeLeft((s) => s - 1), 1000);
    return () => window.clearInterval(t);
  }, [started, timeLeft]);

  useEffect(() => {
    if (!started || timeLeft <= 0) return;
    const spawner = window.setInterval(() => {
      setBubbles((prev) => {
        const next: BubbleItem = {
          id: idRef.current++,
          x: 10 + Math.random() * 80,
          y: 12 + Math.random() * 76,
          color: BUBBLE_COLORS[Math.floor(Math.random() * BUBBLE_COLORS.length)],
          points: Math.random() > 0.8 ? 20 : 10,
        };
        return [...prev.slice(-9), next];
      });
    }, 650);
    return () => window.clearInterval(spawner);
  }, [started, timeLeft]);

  if (!started) {
    return (
      <GameRulesCard
        title="Bubble Burst"
        emoji="🫧"
        rules={[
          'Colorful bubbles pop up across the board for 30 seconds.',
          'Tap any bubble to burst it and earn +10 points (gold/rare +20!).',
          'Beat your family high score before the timer hits zero.',
        ]}
        onStart={startGame}
      />
    );
  }

  return (
    <div className="rounded-3xl bg-[#16161D] border border-[#272733] p-5 max-w-md mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-extrabold text-[#F4F4F6]">Bubble Burst</h3>
          <p className="text-xs text-[#A1A1AA]">
            Score: <strong className="text-[#fbbf24]">{score}</strong> • Time:{' '}
            <strong className={timeLeft <= 5 ? 'text-[#fb7185]' : 'text-[#22C55E]'}>
              {timeLeft}s
            </strong>
          </p>
        </div>
        <button
          onClick={startGame}
          className="min-h-[48px] px-4 rounded-xl bg-[#20202A] text-[#F4F4F6] font-bold text-sm flex items-center gap-2"
        >
          <RotateCcw className="w-4 h-4" /> Restart
        </button>
      </div>

      <div className="relative h-72 rounded-2xl bg-[#0B0B0F] border border-[#272733] overflow-hidden select-none">
        {timeLeft <= 0 ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center">
            <Trophy className="w-12 h-12 text-[#fbbf24]" />
            <p className="text-xl font-extrabold text-[#F4F4F6]">Time’s Up! Score: {score}</p>
            <button
              onClick={startGame}
              className="min-h-[48px] px-6 rounded-xl bg-[#22C55E] text-black font-extrabold"
            >
              Play Again
            </button>
          </div>
        ) : (
          bubbles.map((b) => (
            <button
              key={b.id}
              onClick={() => {
                setScore((s) => s + b.points);
                setBubbles((prev) => prev.filter((item) => item.id !== b.id));
              }}
              style={{
                left: `${b.x}%`,
                top: `${b.y}%`,
                backgroundColor: b.color,
                transform: 'translate(-50%, -50%)',
              }}
              className="absolute w-14 h-14 rounded-full border-2 border-white/60 shadow-lg flex items-center justify-center text-black font-black text-xs active:scale-90"
              aria-label="Pop bubble"
            >
              +{b.points}
            </button>
          ))
        )}
      </div>
    </div>
  );
}

// --- 2. Fruit Slice ---
interface FruitTarget {
  id: number;
  emoji: string;
  isBomb: boolean;
  x: number;
  y: number;
  dx: number;
  dy: number;
}

const FRUITS = ['🍎', '🍉', '🍊', '🍇', '🍓', '🍍'];

function FruitSliceGame() {
  const [started, setStarted] = useState(false);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [targets, setTargets] = useState<FruitTarget[]>([]);
  const idRef = useRef(1);

  const startGame = () => {
    setScore(0);
    setGameOver(false);
    setTargets([]);
    setStarted(true);
  };

  useEffect(() => {
    if (!started || gameOver) return;
    const spawner = window.setInterval(() => {
      const isBomb = Math.random() < 0.2;
      setTargets((prev) => [
        ...prev.slice(-7),
        {
          id: idRef.current++,
          emoji: isBomb ? '💣' : FRUITS[Math.floor(Math.random() * FRUITS.length)],
          isBomb,
          x: 15 + Math.random() * 70,
          y: 92,
          dx: (Math.random() - 0.5) * 2.2,
          dy: -(3.6 + Math.random() * 2.2),
        },
      ]);
    }, 750);

    const ticker = window.setInterval(() => {
      setTargets((prev) =>
        prev
          .map((t) => ({ ...t, x: t.x + t.dx, y: t.y + t.dy, dy: t.dy + 0.14 }))
          .filter((t) => t.y <= 105)
      );
    }, 40);

    return () => {
      window.clearInterval(spawner);
      window.clearInterval(ticker);
    };
  }, [started, gameOver]);

  const sliceTarget = (t: FruitTarget) => {
    if (gameOver) return;
    if (t.isBomb) {
      setGameOver(true);
    } else {
      setScore((s) => s + 10);
      setTargets((prev) => prev.filter((item) => item.id !== t.id));
    }
  };

  if (!started) {
    return (
      <GameRulesCard
        title="Fruit Slice"
        emoji="🍉"
        rules={[
          'Juicy fruits launch upward across the screen.',
          'Tap or swipe over fruits to slice them for +10 points.',
          'Never touch a 💣 bomb—slicing a bomb ends the round!',
        ]}
        onStart={startGame}
      />
    );
  }

  return (
    <div className="rounded-3xl bg-[#16161D] border border-[#272733] p-5 max-w-md mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-extrabold text-[#F4F4F6]">Fruit Slice</h3>
          <p className="text-xs text-[#A1A1AA]">
            Score: <strong className="text-[#fbbf24]">{score}</strong>
          </p>
        </div>
        <button
          onClick={startGame}
          className="min-h-[48px] px-4 rounded-xl bg-[#20202A] text-[#F4F4F6] font-bold text-sm flex items-center gap-2"
        >
          <RotateCcw className="w-4 h-4" /> Restart
        </button>
      </div>

      <div className="relative h-72 rounded-2xl bg-[#0B0B0F] border border-[#272733] overflow-hidden select-none touch-none">
        {gameOver ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center">
            <span className="text-4xl">💥</span>
            <p className="text-xl font-extrabold text-[#F4F4F6]">Boom! Final Score: {score}</p>
            <button
              onClick={startGame}
              className="min-h-[48px] px-6 rounded-xl bg-[#22C55E] text-black font-extrabold"
            >
              Play Again
            </button>
          </div>
        ) : (
          targets.map((t) => (
            <button
              key={t.id}
              onPointerDown={() => sliceTarget(t)}
              onPointerEnter={(e) => {
                if (e.buttons > 0) sliceTarget(t);
              }}
              style={{
                left: `${t.x}%`,
                top: `${t.y}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className="absolute w-14 h-14 rounded-full bg-[#1b4337]/70 border border-white/15 flex items-center justify-center text-3xl active:scale-110"
            >
              {t.emoji}
            </button>
          ))
        )}
      </div>
    </div>
  );
}

// --- 3. Mona Lisa Painting Puzzle (3x3 Sliding Tile + Spot the Difference) ---
function createSolvableMonaTiles(): number[] {
  // Start from solved [0..8] and apply valid random moves so it's always 100% solvable
  const tiles = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  let blank = 8;
  for (let step = 0; step < 35; step++) {
    const r = Math.floor(blank / 3);
    const c = blank % 3;
    const neighbors: number[] = [];
    if (r > 0) neighbors.push(blank - 3);
    if (r < 2) neighbors.push(blank + 3);
    if (c > 0) neighbors.push(blank - 1);
    if (c < 2) neighbors.push(blank + 1);
    const pick = neighbors[Math.floor(Math.random() * neighbors.length)];
    [tiles[blank], tiles[pick]] = [tiles[pick], tiles[blank]];
    blank = pick;
  }
  return tiles;
}

function MonaLisaTileArt({ tileIndex }: { tileIndex: number }) {
  const row = Math.floor(tileIndex / 3);
  const col = tileIndex % 3;
  const vx = col * 100;
  const vy = row * 100;

  return (
    <svg viewBox={`${vx} ${vy} 100 100`} className="w-full h-full block rounded-lg">
      {/* Renaissance Sky & Landscape */}
      <defs>
        <linearGradient id="mona-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#86a789" />
          <stop offset="60%" stopColor="#4f6f52" />
          <stop offset="100%" stopColor="#2c3639" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="300" height="300" fill="url(#mona-bg)" />
      {/* Distant hills */}
      <path d="M0,170 Q70,125 140,160 T300,155 L300,300 L0,300 Z" fill="#3a4d39" />
      {/* Hair & Veil */}
      <path d="M95,85 Q150,35 205,85 L220,220 L80,220 Z" fill="#2b1d14" />
      {/* Face */}
      <ellipse cx="150" cy="115" rx="38" ry="48" fill="#e8c39e" />
      {/* Eyes */}
      <circle cx="135" cy="108" r="4" fill="#2b1d14" />
      <circle cx="165" cy="108" r="4" fill="#2b1d14" />
      {/* Enigmatic Smile */}
      <path d="M138,134 Q150,143 163,133" stroke="#7c3f2c" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      {/* Dress & Folded Hands */}
      <path d="M75,200 Q150,175 225,200 L245,300 L55,300 Z" fill="#1e293b" />
      <ellipse cx="150" cy="252" rx="44" ry="16" fill="#e8c39e" />
    </svg>
  );
}

function MonaLisaPuzzleGame() {
  const [started, setStarted] = useState(false);
  const [mode, setMode] = useState<'puzzle' | 'spot'>('puzzle');
  const [tiles, setTiles] = useState<number[]>(createSolvableMonaTiles);
  const [moves, setMoves] = useState(0);
  const [foundSpots, setFoundSpots] = useState<number[]>([]);

  const resetPuzzle = () => {
    setTiles(createSolvableMonaTiles());
    setMoves(0);
  };

  const handleTileTap = (idx: number) => {
    const blank = tiles.indexOf(8);
    const r1 = Math.floor(idx / 3);
    const c1 = idx % 3;
    const r2 = Math.floor(blank / 3);
    const c2 = blank % 3;
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;
    const next = [...tiles];
    [next[idx], next[blank]] = [next[blank], next[idx]];
    setTiles(next);
    setMoves((m) => m + 1);
  };

  const solved = tiles.every((v, idx) => v === idx);

  if (!started) {
    return (
      <GameRulesCard
        title="Mona Lisa Painting Puzzle"
        emoji="🖼️"
        rules={[
          'Tap any painting tile next to the empty gold slot to slide it into place.',
          'Restore all 8 tiles of the Mona Lisa portrait in order.',
          'Switch to “Spot the Difference” anytime to find 3 hidden changes in the painting!',
        ]}
        onStart={() => {
          resetPuzzle();
          setStarted(true);
        }}
      />
    );
  }

  return (
    <div className="rounded-3xl bg-[#16161D] border border-[#272733] p-5 max-w-md mx-auto space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-xl font-extrabold text-[#F4F4F6]">Mona Lisa Studio</h3>
          <p className="text-xs text-[#A1A1AA]">
            {mode === 'puzzle'
              ? solved
                ? `🎉 Masterpiece Restored in ${moves} moves!`
                : `Moves: ${moves}`
              : `Found ${foundSpots.length} / 3 differences`}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setMode((m) => (m === 'puzzle' ? 'spot' : 'puzzle'))}
            className="min-h-[48px] px-3 rounded-xl bg-[#3B82F6] text-white font-bold text-xs flex items-center gap-1.5"
          >
            <Eye className="w-4 h-4" />
            {mode === 'puzzle' ? 'Spot Diff' : '3×3 Puzzle'}
          </button>
          <button
            onClick={() => {
              resetPuzzle();
              setFoundSpots([]);
            }}
            className="min-h-[48px] px-3 rounded-xl bg-[#20202A] text-[#F4F4F6] font-bold text-xs flex items-center gap-1"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {mode === 'puzzle' ? (
        <div className="grid grid-cols-3 gap-1.5 p-2 rounded-2xl bg-[#78350f] border-4 border-[#fbbf24]">
          {tiles.map((tileVal, idx) =>
            tileVal === 8 ? (
              <div
                key={idx}
                className="aspect-square rounded-lg bg-[#451a03]/60 border border-dashed border-[#fbbf24]/50"
              />
            ) : (
              <button
                key={idx}
                onClick={() => handleTileTap(idx)}
                className="aspect-square rounded-lg overflow-hidden relative border border-[#fbbf24]/40 active:scale-95"
              >
                <MonaLisaTileArt tileIndex={tileVal} />
                <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/70 text-[10px] font-bold text-[#fbbf24]">
                  {tileVal + 1}
                </span>
              </button>
            )
          )}
        </div>
      ) : (
        <div className="relative rounded-2xl overflow-hidden border-4 border-[#fbbf24]">
          <svg viewBox="0 0 300 300" className="w-full h-auto block">
            <rect x="0" y="0" width="300" height="300" fill="#4f6f52" />
            <path d="M0,170 Q70,125 140,160 T300,155 L300,300 L0,300 Z" fill="#3a4d39" />
            <path d="M95,85 Q150,35 205,85 L220,220 L80,220 Z" fill="#2b1d14" />
            <ellipse cx="150" cy="115" rx="38" ry="48" fill="#e8c39e" />
            <circle cx="135" cy="108" r="4" fill="#2b1d14" />
            <circle cx="165" cy="108" r="4" fill="#2b1d14" />
            <path d="M138,134 Q150,143 163,133" stroke="#7c3f2c" strokeWidth="3.5" fill="none" />
            <path d="M75,200 Q150,175 225,200 L245,300 L55,300 Z" fill="#1e293b" />
            <ellipse cx="150" cy="252" rx="44" ry="16" fill="#e8c39e" />
            {/* 3 hidden differences */}
            <circle
              cx="55"
              cy="60"
              r="14"
              fill="#fbbf24"
              stroke={foundSpots.includes(1) ? '#22c55e' : 'none'}
              strokeWidth="4"
              onClick={() => setFoundSpots((p) => (p.includes(1) ? p : [...p, 1]))}
              className="cursor-pointer"
            />
            <polygon
              points="250,120 265,145 235,145"
              fill="#fb7185"
              stroke={foundSpots.includes(2) ? '#22c55e' : 'none'}
              strokeWidth="4"
              onClick={() => setFoundSpots((p) => (p.includes(2) ? p : [...p, 2]))}
              className="cursor-pointer"
            />
            <circle
              cx="150"
              cy="195"
              r="10"
              fill="#38bdf8"
              stroke={foundSpots.includes(3) ? '#22c55e' : 'none'}
              strokeWidth="4"
              onClick={() => setFoundSpots((p) => (p.includes(3) ? p : [...p, 3]))}
              className="cursor-pointer"
            />
          </svg>
        </div>
      )}
    </div>
  );
}

// --- 4. 2048 (Touch/Swipe Only — NO Arrow Buttons) ---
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
  const [started, setStarted] = useState(false);
  const [grid, setGrid] = useState<number[][]>(() =>
    addRandomTile(addRandomTile(createEmpty2048()))
  );
  const [score, setScore] = useState(0);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);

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

      if (JSON.stringify(prev) === JSON.stringify(restored)) return prev;
      if (totalGained > 0) setScore((s) => s + totalGained);
      return addRandomTile(restored);
    });
  }, []);

  useEffect(() => {
    if (!started) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); move('left'); }
      if (e.key === 'ArrowRight') { e.preventDefault(); move('right'); }
      if (e.key === 'ArrowUp') { e.preventDefault(); move('up'); }
      if (e.key === 'ArrowDown') { e.preventDefault(); move('down'); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [started, move]);

  if (!started) {
    return (
      <GameRulesCard
        title="2048 Swipe"
        emoji="🔢"
        rules={[
          'Swipe directly on the board (up, down, left, or right) to slide all tiles.',
          'Matching numbers merge into their sum (2+2=4, 4+4=8...).',
          'Reach 2048 without running out of empty spaces!',
        ]}
        onStart={() => {
          reset();
          setStarted(true);
        }}
      />
    );
  }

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
          <p className="text-xs text-[#A1A1AA]">
            Score: <strong className="text-[#fbbf24]">{score}</strong> • Swipe board to play
          </p>
        </div>
        <button
          onClick={reset}
          className="min-h-[48px] px-4 rounded-xl bg-[#20202A] text-[#F4F4F6] font-bold text-sm flex items-center gap-2"
        >
          <RotateCcw className="w-4 h-4" /> New Game
        </button>
      </div>

      <div
        onPointerDown={(e) => {
          swipeStart.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e) => {
          if (!swipeStart.current) return;
          const dx = e.clientX - swipeStart.current.x;
          const dy = e.clientY - swipeStart.current.y;
          swipeStart.current = null;
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
          if (Math.abs(dx) > Math.abs(dy)) {
            move(dx > 0 ? 'right' : 'left');
          } else {
            move(dy > 0 ? 'down' : 'up');
          }
        }}
        className="grid grid-cols-4 gap-2.5 p-2.5 rounded-2xl bg-[#0B0B0F] border border-[#272733] touch-none select-none"
      >
        {grid.flat().map((val, idx) => (
          <div
            key={idx}
            className={`aspect-square rounded-xl flex items-center justify-center text-xl font-black ${tileColor(val)}`}
          >
            {val || ''}
          </div>
        ))}
      </div>
    </div>
  );
}

// --- 5. Tic-Tac-Toe ---
const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

function TicTacToeGame() {
  const [started, setStarted] = useState(false);
  const [board, setBoard] = useState<(string | null)[]>(Array(9).fill(null));
  const [xTurn, setXTurn] = useState(true);

  const winner = (() => {
    for (const [a, b, c] of WIN_LINES) {
      if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
    }
    return null;
  })();
  const isDraw = !winner && board.every(Boolean);

  if (!started) {
    return (
      <GameRulesCard
        title="Tic-Tac-Toe"
        emoji="❌"
        rules={[
          'Two players take turns tapping squares (X and O).',
          'Get 3 in a row horizontally, vertically, or diagonally to win!',
        ]}
        onStart={() => setStarted(true)}
      />
    );
  }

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
            onClick={() => {
              if (board[idx] || winner) return;
              const next = [...board];
              next[idx] = xTurn ? 'X' : 'O';
              setBoard(next);
              setXTurn(!xTurn);
            }}
            className="aspect-square min-h-[76px] rounded-2xl bg-[#0B0B0F] border border-[#272733] text-3xl font-black flex items-center justify-center"
          >
            <span className={cell === 'X' ? 'text-[#fb7185]' : 'text-[#38bdf8]'}>{cell}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// --- 6. Memory Match ---
const MEMORY_EMOJIS = ['🦁', '🐼', '🦊', '🐸', '🦋', '🍓', '🚀', '🌈'];

function createMemoryDeck() {
  return [...MEMORY_EMOJIS, ...MEMORY_EMOJIS]
    .sort(() => Math.random() - 0.5)
    .map((emoji, idx) => ({ id: idx, emoji, matched: false }));
}

function MemoryMatchGame() {
  const [started, setStarted] = useState(false);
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

  if (!started) {
    return (
      <GameRulesCard
        title="Memory Match"
        emoji="🧠"
        rules={[
          'Tap two cards to flip them over.',
          'Find all 8 matching animal and nature pairs in the fewest moves!',
        ]}
        onStart={() => {
          reset();
          setStarted(true);
        }}
      />
    );
  }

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
              className={`aspect-square min-h-[64px] rounded-2xl border text-2xl flex items-center justify-center ${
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

// --- 7. In-App Mini Chess (8x8 Interactive Board with Legal Move Highlights) ---
type ChessPiece = { color: 'w' | 'b'; type: 'K' | 'Q' | 'R' | 'B' | 'N' | 'P' } | null;

const PIECE_GLYPHS: Record<string, string> = {
  wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
  bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟',
};

function createInitialChessBoard(): ChessPiece[][] {
  const back: ('R' | 'N' | 'B' | 'Q' | 'K' | 'B' | 'N' | 'R')[] = [
    'R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R',
  ];
  return [
    back.map((type) => ({ color: 'b', type })),
    Array.from({ length: 8 }, () => ({ color: 'b', type: 'P' as const })),
    Array(8).fill(null),
    Array(8).fill(null),
    Array(8).fill(null),
    Array(8).fill(null),
    Array.from({ length: 8 }, () => ({ color: 'w', type: 'P' as const })),
    back.map((type) => ({ color: 'w', type })),
  ];
}

function getLegalMoves(board: ChessPiece[][], r: number, c: number): [number, number][] {
  const p = board[r][c];
  if (!p) return [];
  const moves: [number, number][] = [];
  const inBounds = (rr: number, cc: number) => rr >= 0 && rr < 8 && cc >= 0 && cc < 8;

  const slide = (dirs: [number, number][]) => {
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc)) {
        const target = board[nr][nc];
        if (!target) {
          moves.push([nr, nc]);
        } else {
          if (target.color !== p.color) moves.push([nr, nc]);
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  };

  if (p.type === 'P') {
    const dir = p.color === 'w' ? -1 : 1;
    const startRow = p.color === 'w' ? 6 : 1;
    if (inBounds(r + dir, c) && !board[r + dir][c]) {
      moves.push([r + dir, c]);
      if (r === startRow && !board[r + 2 * dir][c]) moves.push([r + 2 * dir, c]);
    }
    for (const dc of [-1, 1]) {
      if (inBounds(r + dir, c + dc) && board[r + dir][c + dc]?.color === (p.color === 'w' ? 'b' : 'w')) {
        moves.push([r + dir, c + dc]);
      }
    }
  } else if (p.type === 'R') {
    slide([[1, 0], [-1, 0], [0, 1], [0, -1]]);
  } else if (p.type === 'B') {
    slide([[1, 1], [1, -1], [-1, 1], [-1, -1]]);
  } else if (p.type === 'Q') {
    slide([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]);
  } else if (p.type === 'N') {
    for (const [dr, dc] of [[2, 1], [2, -1], [-2, 1], [-2, -1], [1, 2], [1, -2], [-1, 2], [-1, -2]]) {
      const nr = r + dr;
      const nc = c + dc;
      if (inBounds(nr, nc) && board[nr][nc]?.color !== p.color) moves.push([nr, nc]);
    }
  } else if (p.type === 'K') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (inBounds(nr, nc) && board[nr][nc]?.color !== p.color) moves.push([nr, nc]);
      }
    }
  }
  return moves;
}

function MiniChessGame() {
  const [started, setStarted] = useState(false);
  const [board, setBoard] = useState<ChessPiece[][]>(createInitialChessBoard);
  const [turn, setTurn] = useState<'w' | 'b'>('w');
  const [selected, setSelected] = useState<[number, number] | null>(null);

  const legalTargets = selected ? getLegalMoves(board, selected[0], selected[1]) : [];

  const reset = () => {
    setBoard(createInitialChessBoard());
    setTurn('w');
    setSelected(null);
  };

  if (!started) {
    return (
      <GameRulesCard
        title="In-App Family Chess"
        emoji="♟️"
        rules={[
          'Pass-and-play right on one screen (White vs Black).',
          'Tap any piece on your turn to highlight all legal squares in green.',
          'Tap a highlighted square to move or capture!',
        ]}
        onStart={() => {
          reset();
          setStarted(true);
        }}
      />
    );
  }

  return (
    <div className="rounded-3xl bg-[#16161D] border border-[#272733] p-4 max-w-md mx-auto space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-extrabold text-[#F4F4F6]">Family Chess</h3>
          <p className="text-xs text-[#A1A1AA]">
            Turn: <strong className="text-[#fbbf24]">{turn === 'w' ? 'White ♔' : 'Black ♚'}</strong>
          </p>
        </div>
        <button
          onClick={reset}
          className="min-h-[48px] px-4 rounded-xl bg-[#20202A] text-[#F4F4F6] font-bold text-sm flex items-center gap-2"
        >
          <RotateCcw className="w-4 h-4" /> Reset
        </button>
      </div>

      <div className="grid grid-cols-8 border-2 border-[#fbbf24] rounded-xl overflow-hidden">
        {board.map((row, r) =>
          row.map((piece, c) => {
            const isDark = (r + c) % 2 === 1;
            const isSelected = selected?.[0] === r && selected?.[1] === c;
            const isLegal = legalTargets.some(([lr, lc]) => lr === r && lc === c);
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => {
                  if (selected && isLegal) {
                    const next = board.map((rw) => [...rw]);
                    const moving = next[selected[0]][selected[1]];
                    // Auto-promote pawn to Queen on last rank
                    if (moving?.type === 'P' && (r === 0 || r === 7)) {
                      next[r][c] = { color: moving.color, type: 'Q' };
                    } else {
                      next[r][c] = moving;
                    }
                    next[selected[0]][selected[1]] = null;
                    setBoard(next);
                    setSelected(null);
                    setTurn(turn === 'w' ? 'b' : 'w');
                  } else if (piece && piece.color === turn) {
                    setSelected([r, c]);
                  } else {
                    setSelected(null);
                  }
                }}
                className={`aspect-square flex items-center justify-center text-2xl sm:text-3xl relative ${
                  isSelected
                    ? 'bg-[#fbbf24]'
                    : isDark
                    ? 'bg-[#1b4337]'
                    : 'bg-[#d8f3dc]'
                }`}
              >
                {isLegal && (
                  <span className="absolute w-3.5 h-3.5 rounded-full bg-[#22c55e]/80 pointer-events-none" />
                )}
                {piece && (
                  <span className={piece.color === 'w' ? 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]' : 'text-[#0b0b0f]'}>
                    {PIECE_GLYPHS[`${piece.color}${piece.type}`]}
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

const MULTIPLAYER_GAMES: { id: MultiplayerGameType; label: string; title: string }[] = [
  { id: 'rps', label: '✊ Rock-Paper-Scissors', title: 'Rock-Paper-Scissors' },
  { id: 'country', label: '🌍 Guess the Country', title: 'Guess the Country' },
  { id: 'math', label: '⚡ Speed Math Duel', title: 'Speed Math Duel' },
  { id: 'trivia', label: '🧠 Quick Brain Trivia', title: 'Quick Brain Trivia' },
  { id: 'snakes', label: '🐍 Snakes & Ladders', title: 'Snakes & Ladders' },
  { id: 'ludo', label: '🎲 Ludo', title: 'Ludo' },
];

function MultiplayerArena() {
  const { userName, shareToChat } = useAppStore();
  const [roomCode, setRoomCode] = useState(generateGameRoomCode);
  const [gameType, setGameType] = useState<MultiplayerGameType>('rps');
  const [round, setRound] = useState(1);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [players, setPlayers] = useState<Record<string, MultiplayerPlayer>>(() => ({
    [userName]: { name: userName, score: 0, position: 0, updatedAt: Date.now() },
  }));
  const [statusMsg, setStatusMsg] = useState('');
  const [winnerName, setWinnerName] = useState('');
  const [myRpsChoice, setMyRpsChoice] = useState<'rock' | 'paper' | 'scissors' | null>(null);
  const [peerRpsChoice, setPeerRpsChoice] = useState<{ player: string; choice: 'rock' | 'paper' | 'scissors' } | null>(null);
  const [answeredRound, setAnsweredRound] = useState(false);
  const [lastDice, setLastDice] = useState<number | null>(null);

  // Optional Live Video / Mic self-view while playing
  const [camActive, setCamActive] = useState(false);
  const [camError, setCamError] = useState('');
  const selfVideoRef = useRef<HTMLVideoElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const channelRef = useRef<RealtimeChannel | null>(null);

  const celebrateWin = useCallback((winner: string) => {
    setWinnerName(winner);
    try {
      confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
    } catch {}
  }, []);

  const stopMedia = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    setCamActive(false);
  }, []);

  useEffect(() => {
    return () => stopMedia();
  }, [stopMedia]);

  const toggleLiveMedia = async () => {
    if (camActive) {
      stopMedia();
      return;
    }
    setCamError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      mediaStreamRef.current = stream;
      setCamActive(true);
      requestAnimationFrame(() => {
        if (selfVideoRef.current) {
          selfVideoRef.current.srcObject = stream;
          selfVideoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setCamError('Camera/Mic permission denied or unavailable.');
    }
  };

  useEffect(() => {
    const ch = subscribeToGameRoom(roomCode, (evt) => {
      if (evt.type === 'join') {
        setPlayers((prev) => ({
          ...prev,
          [evt.player]: prev[evt.player] || {
            name: evt.player,
            score: 0,
            position: 0,
            updatedAt: Date.now(),
          },
        }));
        setStatusMsg(`${evt.player} joined Room ${roomCode}`);
      } else if (evt.type === 'state_sync') {
        setPlayers((prev) => ({ ...prev, ...evt.state.players }));
      } else if (evt.type === 'score_update') {
        setPlayers((prev) => ({
          ...prev,
          [evt.player]: {
            name: evt.player,
            score: evt.score,
            position: evt.position ?? prev[evt.player]?.position ?? 0,
            updatedAt: Date.now(),
          },
        }));
        if (
          (gameType === 'snakes' && evt.position === 100) ||
          (gameType === 'ludo' && evt.position === LUDO_FINISH_POS) ||
          (evt.score >= 50 && gameType !== 'snakes' && gameType !== 'ludo')
        ) {
          celebrateWin(evt.player);
        }
      } else if (evt.type === 'move') {
        if (evt.gameType === 'rps' && typeof evt.value === 'string') {
          setPeerRpsChoice({
            player: evt.player,
            choice: evt.value as 'rock' | 'paper' | 'scissors',
          });
        }
      } else if (evt.type === 'round_reset') {
        setGameType(evt.gameType);
        setRound(evt.round);
        setQuestionIndex(evt.questionIndex);
        setMyRpsChoice(null);
        setPeerRpsChoice(null);
        setAnsweredRound(false);
        setWinnerName('');
      }
    });
    channelRef.current = ch;
    broadcastGameEvent(ch, { type: 'join', player: userName, gameType });

    return () => {
      supabase.removeChannel(ch);
      channelRef.current = null;
    };
  }, [roomCode, userName]);

  const currentMeta = MULTIPLAYER_GAMES.find((g) => g.id === gameType)!;
  const myPlayer = players[userName] || { name: userName, score: 0, position: 0, updatedAt: Date.now() };
  const sortedPlayers = Object.values(players).sort(
    (a, b) => (b.position || b.score) - (a.position || a.score) || b.score - a.score
  );

  const updateMyScore = (delta: number, nextPos?: number) => {
    const nextScore = myPlayer.score + delta;
    const pos = nextPos !== undefined ? nextPos : myPlayer.position || 0;
    setPlayers((prev) => ({
      ...prev,
      [userName]: { name: userName, score: nextScore, position: pos, updatedAt: Date.now() },
    }));
    broadcastGameEvent(channelRef.current, {
      type: 'score_update',
      player: userName,
      score: nextScore,
      position: pos,
    });
    if (
      (gameType === 'snakes' && pos === 100) ||
      (gameType === 'ludo' && pos === LUDO_FINISH_POS) ||
      (nextScore >= 50 && gameType !== 'snakes' && gameType !== 'ludo')
    ) {
      celebrateWin(userName);
    }
  };

  const handleNextRound = (nextType: MultiplayerGameType = gameType) => {
    const nextRound = round + 1;
    const nextQ = questionIndex + 1;
    setGameType(nextType);
    setRound(nextRound);
    setQuestionIndex(nextQ);
    setMyRpsChoice(null);
    setPeerRpsChoice(null);
    setAnsweredRound(false);
    setWinnerName('');
    setStatusMsg('');
    broadcastGameEvent(channelRef.current, {
      type: 'round_reset',
      gameType: nextType,
      round: nextRound,
      questionIndex: nextQ,
      from: userName,
    });
  };

  const handleRpsPick = (choice: 'rock' | 'paper' | 'scissors') => {
    setMyRpsChoice(choice);
    broadcastGameEvent(channelRef.current, {
      type: 'move',
      player: userName,
      gameType: 'rps',
      value: choice,
      round,
    });
    const opponent = peerRpsChoice?.choice || (['rock', 'paper', 'scissors'] as const)[Math.floor(Math.random() * 3)];
    const res = resolveRpsWinner(choice, opponent);
    if (res === 'a') {
      setStatusMsg(`You chose ${choice}, opponent chose ${opponent} — You win +10!`);
      updateMyScore(10);
    } else if (res === 'b') {
      setStatusMsg(`You chose ${choice}, opponent chose ${opponent} — Opponent wins!`);
    } else {
      setStatusMsg(`Both chose ${choice} — Draw!`);
    }
  };

  const handleAnswerOption = (selected: string | number, correct: string | number) => {
    if (answeredRound) return;
    setAnsweredRound(true);
    if (selected === correct) {
      setStatusMsg('Correct! +10 points');
      updateMyScore(10);
    } else {
      setStatusMsg(`Oops! Answer was ${correct}`);
    }
  };

  const handleDiceRoll = () => {
    const roll = rollDice();
    setLastDice(roll);
    const curPos = myPlayer.position || 0;
    if (gameType === 'snakes') {
      const res = applySnakesAndLadders(curPos, roll);
      const label =
        res.event === 'ladder'
          ? `Rolled ${roll}! Ladder up to ${res.nextPos}!`
          : res.event === 'snake'
          ? `Rolled ${roll}! Snake down to ${res.nextPos}!`
          : res.event === 'win'
          ? `Rolled ${roll}! Reached 100 — YOU WIN!`
          : res.event === 'bounce'
          ? `Rolled ${roll}! Need exact roll to hit 100.`
          : `Rolled ${roll}! Moved to ${res.nextPos}.`;
      setStatusMsg(label);
      updateMyScore(res.event === 'win' ? 50 : roll, res.nextPos);
    } else if (gameType === 'ludo') {
      const res = advanceLudoToken(curPos, roll);
      const label =
        res.event === 'locked'
          ? `Rolled ${roll}. Roll a 6 to unlock token!`
          : res.event === 'unlocked'
          ? `Rolled 6! Token unlocked at square 1!`
          : res.event === 'win'
          ? `Rolled ${roll}! Home reached (${LUDO_FINISH_POS}) — YOU WIN!`
          : res.event === 'overshoot'
          ? `Rolled ${roll}. Need exact roll for ${LUDO_FINISH_POS}.`
          : `Rolled ${roll}! Token at ${res.nextPos}/${LUDO_FINISH_POS}.`;
      setStatusMsg(label);
      updateMyScore(res.event === 'win' ? 50 : roll, res.nextPos);
    }
  };

  const countryQ = COUNTRY_QUESTIONS[questionIndex % COUNTRY_QUESTIONS.length];
  const triviaQ = TRIVIA_QUESTIONS[questionIndex % TRIVIA_QUESTIONS.length];
  const mathQ = generateMathQuestion(round + questionIndex);

  return (
    <div className="space-y-5">
      {/* Room Code + Share Invite + Live Video/Mic Toggle */}
      <div className="rounded-2xl bg-[#16161D] border border-[#272733] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-bold uppercase text-[#A1A1AA]">Room:</span>
          <input
            type="text"
            value={roomCode}
            onChange={(e) => setRoomCode(normalizeGameRoomCode(e.target.value))}
            maxLength={6}
            className="w-28 min-h-[44px] px-3 rounded-xl bg-[#0B0B0F] border border-[#272733] text-[#F4F4F6] font-extrabold text-center tracking-widest uppercase"
            aria-label="Room Code"
          />
          <button
            onClick={() => setRoomCode(generateGameRoomCode())}
            className="min-h-[44px] px-3 rounded-xl bg-[#20202A] text-[#F4F4F6] text-xs font-bold"
          >
            New Room
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={toggleLiveMedia}
            className={`min-h-[44px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
              camActive ? 'bg-[#E50914] text-white' : 'bg-[#20202A] text-[#F4F4F6]'
            }`}
          >
            {camActive ? <VideoOff className="w-4 h-4" /> : <Video className="w-4 h-4 text-[#22C55E]" />}
            {camActive ? 'Stop Video/Mic' : 'Live Video / Mic'}
          </button>
          <button
            onClick={() =>
              shareToChat({
                kind: 'hub',
                id: 'multiplayer-' + roomCode,
                title: 'Join Multiplayer Game: ' + currentMeta.title,
                subtitle: 'Room ' + roomCode,
                url: 'funhub',
              })
            }
            className="min-h-[44px] px-3.5 rounded-xl bg-[#22C55E] text-[#052e16] text-xs font-extrabold flex items-center gap-1.5"
          >
            <Share2 className="w-4 h-4" />
            Share Invite to Family Chat
          </button>
        </div>
      </div>

      {camError && <p className="text-xs font-bold text-[#fb7185]">{camError}</p>}

      {camActive && (
        <div className="rounded-2xl bg-black/70 border border-[#272733] p-3 flex items-center gap-3">
          <video
            ref={selfVideoRef}
            muted
            playsInline
            className="w-28 h-20 rounded-xl object-cover bg-black"
          />
          <p className="text-xs text-[#A1A1AA]">
            Live camera &amp; mic active for Room <strong className="text-[#F4F4F6]">{roomCode}</strong>
          </p>
        </div>
      )}

      {/* Game Selector */}
      <div className="flex flex-wrap gap-2">
        {MULTIPLAYER_GAMES.map((g) => (
          <button
            key={g.id}
            onClick={() => handleNextRound(g.id)}
            className={`min-h-[48px] px-3.5 rounded-xl text-xs sm:text-sm font-bold ${
              gameType === g.id
                ? 'bg-[#3B82F6] text-white'
                : 'bg-[#16161D] text-[#F4F4F6] border border-[#272733]'
            }`}
          >
            {g.label}
          </button>
        ))}
      </div>

      {winnerName && (
        <div className="rounded-2xl bg-[#22C55E]/20 border border-[#22C55E] p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[#22C55E] font-extrabold">
            <Trophy className="w-6 h-6" />
            <span>{winnerName} wins!</span>
          </div>
          <button
            onClick={() => {
              setPlayers({ [userName]: { name: userName, score: 0, position: 0, updatedAt: Date.now() } });
              handleNextRound(gameType);
            }}
            className="min-h-[44px] px-4 rounded-xl bg-[#22C55E] text-[#052e16] font-extrabold text-xs"
          >
            Play Again
          </button>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-5">
        {/* Active Game Board */}
        <div className="lg:col-span-2 rounded-3xl bg-[#16161D] border border-[#272733] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-extrabold text-[#F4F4F6]">{currentMeta.title}</h3>
            <span className="text-xs font-bold text-[#A1A1AA]">Round {round}</span>
          </div>

          {statusMsg && (
            <div className="rounded-xl bg-[#0B0B0F] border border-[#272733] px-4 py-2.5 text-sm font-bold text-[#fbbf24]">
              {statusMsg}
            </div>
          )}

          {gameType === 'rps' && (
            <div className="grid grid-cols-3 gap-3">
              {(
                [
                  { id: 'rock', label: '🪨 Rock' },
                  { id: 'paper', label: '📄 Paper' },
                  { id: 'scissors', label: '✂️ Scissors' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => handleRpsPick(opt.id)}
                  className={`min-h-[84px] rounded-2xl font-extrabold text-base border ${
                    myRpsChoice === opt.id
                      ? 'bg-[#3B82F6] text-white border-[#3B82F6]'
                      : 'bg-[#0B0B0F] text-[#F4F4F6] border-[#272733]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {gameType === 'country' && (
            <div className="space-y-4">
              <div className="text-center space-y-1">
                <div className="text-6xl">{countryQ.flag}</div>
                <p className="text-sm text-[#A1A1AA]">{countryQ.hint}</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {countryQ.options.map((opt) => (
                  <button
                    key={opt}
                    onClick={() => handleAnswerOption(opt, countryQ.answer)}
                    className="min-h-[52px] rounded-xl bg-[#0B0B0F] border border-[#272733] hover:border-[#22C55E] text-[#F4F4F6] font-bold text-sm"
                  >
                    {opt}
                  </button>
                ))}
              </div>
              <button
                onClick={() => handleNextRound('country')}
                className="min-h-[44px] px-4 rounded-xl bg-[#20202A] text-[#F4F4F6] text-xs font-bold"
              >
                Next Country →
              </button>
            </div>
          )}

          {gameType === 'math' && (
            <div className="space-y-4">
              <div className="text-center py-4 rounded-2xl bg-[#0B0B0F] border border-[#272733]">
                <p className="text-3xl font-extrabold text-[#F4F4F6]">{mathQ.prompt}</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {mathQ.options.map((opt) => (
                  <button
                    key={opt}
                    onClick={() => handleAnswerOption(opt, mathQ.answer)}
                    className="min-h-[52px] rounded-xl bg-[#0B0B0F] border border-[#272733] hover:border-[#22C55E] text-[#F4F4F6] font-extrabold text-lg"
                  >
                    {opt}
                  </button>
                ))}
              </div>
              <button
                onClick={() => handleNextRound('math')}
                className="min-h-[44px] px-4 rounded-xl bg-[#20202A] text-[#F4F4F6] text-xs font-bold"
              >
                Next Duel →
              </button>
            </div>
          )}

          {gameType === 'trivia' && (
            <div className="space-y-4">
              <p className="text-base font-bold text-[#F4F4F6]">{triviaQ.question}</p>
              <div className="grid sm:grid-cols-2 gap-3">
                {triviaQ.options.map((opt) => (
                  <button
                    key={opt}
                    onClick={() => handleAnswerOption(opt, triviaQ.answer)}
                    className="min-h-[52px] px-3 rounded-xl bg-[#0B0B0F] border border-[#272733] hover:border-[#22C55E] text-[#F4F4F6] font-bold text-sm"
                  >
                    {opt}
                  </button>
                ))}
              </div>
              <button
                onClick={() => handleNextRound('trivia')}
                className="min-h-[44px] px-4 rounded-xl bg-[#20202A] text-[#F4F4F6] text-xs font-bold"
              >
                Next Question →
              </button>
            </div>
          )}

          {(gameType === 'snakes' || gameType === 'ludo') && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-[#0B0B0F] rounded-2xl p-4 border border-[#272733]">
                <div>
                  <p className="text-xs text-[#A1A1AA]">Your Position</p>
                  <p className="text-2xl font-extrabold text-[#F4F4F6]">
                    {myPlayer.position || 0} / {gameType === 'snakes' ? 100 : LUDO_FINISH_POS}
                  </p>
                  {lastDice !== null && (
                    <p className="text-xs text-[#fbbf24] font-bold">Last roll: 🎲 {lastDice}</p>
                  )}
                </div>
                <button
                  onClick={handleDiceRoll}
                  className="min-h-[54px] px-5 rounded-2xl bg-[#22C55E] text-[#052e16] font-extrabold text-sm flex items-center gap-2"
                >
                  <Dices className="w-5 h-5" />
                  Roll Dice
                </button>
              </div>
              {gameType === 'snakes' && (
                <p className="text-xs text-[#A1A1AA]">
                  Ladders: {Object.entries(LADDERS_MAP).slice(0, 4).map(([k, v]) => `${k}→${v}`).join(', ')} • Snakes:{' '}
                  {Object.entries(SNAKES_MAP).slice(0, 4).map(([k, v]) => `${k}→${v}`).join(', ')}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Live Scoreboard */}
        <div className="rounded-3xl bg-[#16161D] border border-[#272733] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-[#fbbf24]" />
            <h3 className="font-extrabold text-[#F4F4F6]">Live Scoreboard</h3>
          </div>
          <div className="space-y-2">
            {sortedPlayers.map((p, idx) => (
              <div
                key={p.name}
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#0B0B0F] border border-[#272733]"
              >
                <span className="text-sm font-bold text-[#F4F4F6] truncate">
                  {idx + 1}. {p.name}
                </span>
                <span className="text-xs font-extrabold text-[#22C55E]">
                  {gameType === 'snakes' || gameType === 'ludo'
                    ? `Pos ${p.position || 0}`
                    : `${p.score} pts`}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const STORY_FILTERS: ('All' | StoryCategory)[] = [
  'All',
  'Ramayanam',
  'Mahabharatam',
  'Bhagavad Gita',
  'Moral Stories',
];

export default function FunHubPage() {
  const { lang, shareToChat } = useAppStore();
  const [tab, setTab] = useState<HubTab>('games');
  const [activeGame, setActiveGame] = useState<ActiveGame>('bubble');
  const [storyFilter, setStoryFilter] = useState<'All' | StoryCategory>('All');
  const [activeStory, setActiveStory] = useState<StoryEntry | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [quoteIdx, setQuoteIdx] = useState(0);

  const currentQuote = FAMILY_QUOTES[quoteIdx % FAMILY_QUOTES.length];

  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  }, []);

  useEffect(() => {
    return () => stopSpeech();
  }, [stopSpeech]);

  const handleListenStory = (story: StoryEntry) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    stopSpeech();
    const fullText = [
      story.title,
      story.sloka ? story.sloka : '',
      ...story.content,
      `Moral: ${story.moral}`,
    ]
      .filter(Boolean)
      .join('. ');
    const utter = new SpeechSynthesisUtterance(fullText);
    utter.rate = 0.95;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  const filteredStories =
    storyFilter === 'All'
      ? STORIES_CATALOG
      : STORIES_CATALOG.filter((s) => s.category === storyFilter);

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-2xl font-extrabold text-[#F4F4F6]">Fun Hub</h1>
        <p className="text-sm text-[#A1A1AA] mt-0.5">
          In-app touch games, Ramayanam & Mahabharatam stories with audio narration, and inspiring quotes.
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
          onClick={() => setTab('multiplayer')}
          className={`min-h-[48px] px-5 rounded-xl text-sm font-bold flex items-center gap-2 whitespace-nowrap ${
            tab === 'multiplayer' ? 'bg-[#E50914] text-white' : 'bg-[#16161D] text-[#A1A1AA] border border-[#272733]'
          }`}
        >
          <Users className="w-5 h-5" />
          Multiplayer
        </button>
        <button
          onClick={() => setTab('stories')}
          className={`min-h-[48px] px-5 rounded-xl text-sm font-bold flex items-center gap-2 whitespace-nowrap ${
            tab === 'stories' ? 'bg-[#E50914] text-white' : 'bg-[#16161D] text-[#A1A1AA] border border-[#272733]'
          }`}
        >
          <BookOpen className="w-5 h-5" />
          Stories & Epics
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
                { id: 'bubble', label: '🫧 Bubble Burst' },
                { id: 'fruit', label: '🍉 Fruit Slice' },
                { id: 'monalisa', label: '🖼️ Mona Lisa Puzzle' },
                { id: '2048', label: '🔢 2048 Swipe' },
                { id: 'tictactoe', label: '❌ Tic-Tac-Toe' },
                { id: 'memory', label: '🧠 Memory Match' },
                { id: 'chess', label: '♟️ Family Chess' },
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
          </div>

          {activeGame === 'bubble' && <BubbleBurstGame />}
          {activeGame === 'fruit' && <FruitSliceGame />}
          {activeGame === 'monalisa' && <MonaLisaPuzzleGame />}
          {activeGame === '2048' && <Game2048 />}
          {activeGame === 'tictactoe' && <TicTacToeGame />}
          {activeGame === 'memory' && <MemoryMatchGame />}
          {activeGame === 'chess' && <MiniChessGame />}
        </div>
      )}

      {/* Tab 1.5: Multiplayer */}
      {tab === 'multiplayer' && <MultiplayerArena />}

      {/* Tab 2: Stories & Epics */}
      {tab === 'stories' && (
        <div className="space-y-4">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {STORY_FILTERS.map((cat) => (
              <button
                key={cat}
                onClick={() => setStoryFilter(cat)}
                className={`min-h-[48px] px-4 rounded-xl text-sm font-bold whitespace-nowrap ${
                  storyFilter === cat
                    ? 'bg-[#22C55E] text-black'
                    : 'bg-[#16161D] text-[#A1A1AA] border border-[#272733]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredStories.map((story) => (
              <button
                key={story.id}
                onClick={() => setActiveStory(story)}
                className="rounded-2xl bg-[#16161D] border border-[#272733] hover:border-[#fbbf24] p-5 text-left flex flex-col justify-between gap-3 transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-[#fbbf24]/15 text-[#fbbf24] text-[11px] font-bold">
                      {story.category}
                    </span>
                    <span className="text-[11px] text-[#A1A1AA]">{story.readingTime}</span>
                  </div>
                  <h3 className="text-lg font-extrabold text-[#F4F4F6]">{story.title}</h3>
                  <p className="text-xs text-[#A1A1AA] leading-relaxed">{story.subtitle}</p>
                </div>
                <span className="text-xs font-bold text-[#22C55E] flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4" />
                  Read & Listen in App →
                </span>
              </button>
            ))}
          </div>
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

      {/* In-App Story Reader + Audio Narration Modal */}
      {activeStory && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[90dvh] rounded-3xl bg-[#16161D] border border-[#272733] flex flex-col overflow-hidden">
            <div className="p-5 border-b border-[#272733] flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase text-[#fbbf24]">
                  {activeStory.category} • {activeStory.readingTime}
                </span>
                <h2 className="text-xl font-extrabold text-[#F4F4F6] mt-0.5">
                  {activeStory.title}
                </h2>
              </div>
              <button
                onClick={() => {
                  stopSpeech();
                  setActiveStory(null);
                }}
                className="min-w-[48px] min-h-[48px] rounded-xl bg-[#20202A] text-white flex items-center justify-center"
                aria-label="Close Story"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-sm sm:text-base text-[#F4F4F6] leading-relaxed">
              {activeStory.sloka && (
                <div className="rounded-2xl bg-[#0B0B0F] border border-[#fbbf24]/40 p-4 text-center font-bold text-[#fbbf24] whitespace-pre-line">
                  {activeStory.sloka}
                </div>
              )}

              {activeStory.content.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}

              <div className="rounded-2xl bg-[#22C55E]/15 border border-[#22C55E]/30 p-4 text-sm font-bold text-[#22C55E]">
                ✨ Moral: {activeStory.moral}
              </div>
            </div>

            <div className="p-4 border-t border-[#272733] flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                {speaking ? (
                  <button
                    onClick={stopSpeech}
                    className="min-h-[48px] px-5 rounded-xl bg-[#E50914] text-white font-bold flex items-center gap-2"
                  >
                    <Square className="w-4 h-4 fill-current" />
                    Stop Reading
                  </button>
                ) : (
                  <button
                    onClick={() => handleListenStory(activeStory)}
                    className="min-h-[48px] px-5 rounded-xl bg-[#22C55E] text-black font-extrabold flex items-center gap-2"
                  >
                    <Volume2 className="w-5 h-5" />
                    Listen (Read Aloud)
                  </button>
                )}
              </div>

              <button
                onClick={() => {
                  stopSpeech();
                  const title = activeStory.title;
                  const moral = activeStory.moral;
                  setActiveStory(null);
                  shareToChat({
                    kind: 'hub',
                    id: activeStory.id,
                    title,
                    subtitle: `${activeStory.category} — ${moral}`,
                    url: 'https://familyplayer.app',
                    category: 'stories',
                  });
                }}
                className="min-h-[48px] px-4 rounded-xl bg-[#20202A] text-[#3B82F6] font-bold flex items-center gap-2"
              >
                <Share2 className="w-4 h-4" />
                Share to Chat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
