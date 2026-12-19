import { useState, useEffect } from 'react';
import { Brain, Trophy, RotateCcw, Sparkles, Grid3X3 } from 'lucide-react';

// ── 1. 2048 Sliding Puzzle ───────────────────────────────────────────────────
type Board4 = number[][];
function spawnTile(b: Board4): Board4 {
  const empty: [number, number][] = [];
  b.forEach((row, r) => row.forEach((v, c) => { if (v === 0) empty.push([r, c]); }));
  if (empty.length === 0) return b;
  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  const copy = b.map((row) => [...row]);
  copy[r][c] = Math.random() < 0.9 ? 2 : 4;
  return copy;
}
function fresh2048(): Board4 {
  return spawnTile(spawnTile([[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]));
}
function slideRow(row: number[]): { next: number[]; gained: number } {
  const nz = row.filter((v) => v !== 0);
  const out: number[] = [];
  let gained = 0;
  for (let i = 0; i < nz.length; i++) {
    if (i + 1 < nz.length && nz[i] === nz[i + 1]) {
      const merged = nz[i] * 2;
      out.push(merged);
      gained += merged;
      i++;
    } else {
      out.push(nz[i]);
    }
  }
  while (out.length < 4) out.push(0);
  return { next: out, gained };
}

export function Game2048() {
  const [board, setBoard] = useState<Board4>(fresh2048);
  const [score, setScore] = useState(0);

  const move = (dir: 'left' | 'right' | 'up' | 'down') => {
    let totalGain = 0;
    let moved = false;
    const next: Board4 = Array.from({ length: 4 }, () => [0, 0, 0, 0]);

    for (let i = 0; i < 4; i++) {
      let line =
        dir === 'left' || dir === 'right'
          ? [...board[i]]
          : [board[0][i], board[1][i], board[2][i], board[3][i]];
      if (dir === 'right' || dir === 'down') line = line.reverse();
      const { next: slid, gained } = slideRow(line);
      totalGain += gained;
      const finalLine = dir === 'right' || dir === 'down' ? slid.reverse() : slid;
      for (let j = 0; j < 4; j++) {
        if (dir === 'left' || dir === 'right') {
          if (board[i][j] !== finalLine[j]) moved = true;
          next[i][j] = finalLine[j];
        } else {
          if (board[j][i] !== finalLine[j]) moved = true;
          next[j][i] = finalLine[j];
        }
      }
    }
    if (moved) {
      setBoard(spawnTile(next));
      setScore((s) => s + totalGain);
    }
  };

  return (
    <div className="space-y-4 max-w-sm mx-auto">
      <div className="flex items-center justify-between">
        <span className="text-sm font-extrabold text-[#fbbf24] font-mono">SCORE: {score}</span>
        <button
          onClick={() => { setBoard(fresh2048()); setScore(0); }}
          className="min-h-[40px] px-3 rounded-xl bg-[#071e30] border border-[#1d6f8a] text-xs font-bold text-white flex items-center gap-1"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset
        </button>
      </div>
      <div className="grid grid-cols-4 gap-2 p-3 rounded-2xl bg-[#071e30] border border-[#1d6f8a]">
        {board.flat().map((val, idx) => (
          <div
            key={idx}
            className={`aspect-square rounded-xl flex items-center justify-center font-extrabold text-lg font-mono ${
              val === 0
                ? 'bg-[#0b2f44] text-transparent'
                : val >= 64
                  ? 'bg-[#fbbf24] text-[#061826]'
                  : val >= 16
                    ? 'bg-[#0ea5e9] text-white'
                    : 'bg-[#0d9488] text-white'
            }`}
          >
            {val}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-4 gap-2">
        {(['left', 'up', 'down', 'right'] as const).map((d) => (
          <button
            key={d}
            onClick={() => move(d)}
            className="min-h-[48px] rounded-xl bg-[#0f3f58] border border-[#1d6f8a] text-xs font-extrabold uppercase text-white"
          >
            {d}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── 2. Stroop Psychological Color-Brain Challenge ──────────────────────────
const STROOP_COLORS = [
  { name: 'BLUE', hex: '#38bdf8' },
  { name: 'GOLD', hex: '#fbbf24' },
  { name: 'TEAL', hex: '#2dd4bf' },
  { name: 'ROSE', hex: '#fb7185' },
];

export function StroopChallenge() {
  const [wordIdx, setWordIdx] = useState(0);
  const [inkIdx, setInkIdx] = useState(1);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);

  const roll = () => {
    setWordIdx(Math.floor(Math.random() * STROOP_COLORS.length));
    setInkIdx(Math.floor(Math.random() * STROOP_COLORS.length));
  };

  const pick = (idx: number) => {
    if (idx === inkIdx) {
      setScore((s) => s + 10);
      setStreak((st) => st + 1);
    } else {
      setStreak(0);
    }
    roll();
  };

  return (
    <div className="space-y-4 max-w-md mx-auto text-center">
      <div className="flex justify-between text-xs font-extrabold font-mono text-[#bae6fd]">
        <span>SCORE: {score}</span>
        <span className="text-[#fbbf24]">STREAK: {streak}</span>
      </div>
      <div className="rounded-2xl bg-[#071e30] border border-[#1d6f8a] p-6 space-y-2">
        <p className="text-xs text-[#bae6fd]">Tap the <strong>INK COLOR</strong>, ignore the word!</p>
        <p className="text-4xl font-black tracking-wider" style={{ color: STROOP_COLORS[inkIdx].hex }}>
          {STROOP_COLORS[wordIdx].name}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {STROOP_COLORS.map((c, idx) => (
          <button
            key={c.name}
            onClick={() => pick(idx)}
            className="min-h-[52px] rounded-xl bg-[#0f3f58] border border-[#1d6f8a] text-sm font-extrabold text-white"
          >
            {c.name}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── 3. Pattern Memory Matrix ─────────────────────────────────────────────────
export function PatternMatrixGame() {
  const [level, setLevel] = useState(3);
  const [targets, setTargets] = useState<number[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [picked, setPicked] = useState<number[]>([]);
  const [msg, setMsg] = useState('Tap Start to flash the tiles!');

  const startRound = (count = level) => {
    const set = new Set<number>();
    while (set.size < count) set.add(Math.floor(Math.random() * 16));
    setTargets([...set]);
    setPicked([]);
    setRevealed(true);
    setMsg('Memorize the glowing tiles...');
  };

  useEffect(() => {
    if (!revealed) return;
    const t = setTimeout(() => {
      setRevealed(false);
      setMsg('Now tap the exact tiles!');
    }, 1600);
    return () => clearTimeout(t);
  }, [revealed]);

  const handleTile = (idx: number) => {
    if (revealed || targets.length === 0 || picked.includes(idx)) return;
    if (!targets.includes(idx)) {
      setMsg('Oops! Try again.');
      setTargets([]);
      return;
    }
    const next = [...picked, idx];
    setPicked(next);
    if (next.length === targets.length) {
      const nextLvl = Math.min(8, level + 1);
      setLevel(nextLvl);
      setMsg(`Sharp memory! Ready for ${nextLvl} tiles.`);
      setTargets([]);
    }
  };

  return (
    <div className="space-y-4 max-w-sm mx-auto text-center">
      <div className="flex items-center justify-between">
        <span className="text-xs font-extrabold text-[#fbbf24] font-mono">LEVEL: {level} TILES</span>
        <button
          onClick={() => startRound(level)}
          className="min-h-[42px] px-4 rounded-xl bg-[#22C55E] text-white text-xs font-extrabold flex items-center gap-1.5"
        >
          <Grid3X3 className="w-4 h-4" /> Start Round
        </button>
      </div>
      <p className="text-xs text-[#bae6fd]">{msg}</p>
      <div className="grid grid-cols-4 gap-2 p-3 rounded-2xl bg-[#071e30] border border-[#1d6f8a]">
        {Array.from({ length: 16 }).map((_, idx) => {
          const lit = (revealed && targets.includes(idx)) || picked.includes(idx);
          return (
            <button
              key={idx}
              onClick={() => handleTile(idx)}
              className={`aspect-square rounded-xl border transition ${
                lit ? 'bg-[#0ea5e9] border-[#fbbf24] scale-95' : 'bg-[#0b2f44] border-[#1d6f8a]'
              }`}
              aria-label={`Tile ${idx + 1}`}
            />
          );
        })}
      </div>
    </div>
  );
}

// ── 4. Family & India Trivia Quiz ────────────────────────────────────────────
const TRIVIA_BANK = [
  { q: 'Which river flows beside Amaravati and Vijayawada?', opts: ['Godavari', 'Krishna', 'Kaveri', 'Tungabhadra'], a: 1 },
  { q: 'Which ISRO mission landed near the Moon’s south pole in 2023?', opts: ['Mangalyaan', 'Chandrayaan-3', 'Aditya-L1', 'Gaganyaan'], a: 1 },
  { q: 'Who composed the Telugu Maha Bhagavatam?', opts: ['Nannaya', 'Tikkana', 'Bammera Potana', 'Vemana'], a: 2 },
  { q: 'Which temple in Telangana is famous for floating bricks?', opts: ['Ramappa Temple', 'Yadadri', 'Bhadrachalam', 'Alampur'], a: 0 },
  { q: 'Who discovered why seawater scatters blue light (Raman Effect)?', opts: ['Homi Bhabha', 'C.V. Raman', 'S. Chandrasekhar', 'Vikram Sarabhai'], a: 1 },
  { q: 'How many verses (shlokas) are in the Bhagavad Gita?', opts: ['108', '500', '700', '1008'], a: 2 },
];

export function FamilyTriviaQuiz() {
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState('');

  const item = TRIVIA_BANK[idx % TRIVIA_BANK.length];
  const answer = (choice: number) => {
    const right = choice === item.a;
    if (right) setScore((s) => s + 1);
    setFeedback(right ? 'Correct!' : `Answer: ${item.opts[item.a]}`);
    setTimeout(() => {
      setFeedback('');
      setIdx((i) => i + 1);
    }, 900);
  };

  return (
    <div className="space-y-4 max-w-lg mx-auto">
      <div className="flex items-center justify-between text-xs font-mono font-extrabold text-[#fbbf24]">
        <span>Q{(idx % TRIVIA_BANK.length) + 1} / {TRIVIA_BANK.length}</span>
        <span>SCORE: {score}</span>
      </div>
      <div className="rounded-2xl bg-[#071e30] border border-[#1d6f8a] p-4 space-y-3">
        <p className="text-base font-extrabold text-white">{item.q}</p>
        <div className="grid sm:grid-cols-2 gap-2">
          {item.opts.map((opt, i) => (
            <button
              key={opt}
              onClick={() => answer(i)}
              className="min-h-[48px] px-3 rounded-xl bg-[#0f3f58] border border-[#1d6f8a] text-left text-xs font-bold text-white hover:border-[#2dd4bf]"
            >
              {opt}
            </button>
          ))}
        </div>
        {feedback && <p className="text-xs font-extrabold text-[#2dd4bf]">{feedback}</p>}
      </div>
    </div>
  );
}

export default function BrainGamesHub() {
  const [mode, setMode] = useState<'2048' | 'stroop' | 'matrix' | 'trivia'>('2048');
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[
          { id: '2048' as const, label: '2048 Puzzle', icon: Grid3X3 },
          { id: 'stroop' as const, label: 'Stroop Color-Brain', icon: Brain },
          { id: 'matrix' as const, label: 'Memory Matrix', icon: Sparkles },
          { id: 'trivia' as const, label: 'Family & India Trivia', icon: Trophy },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setMode(t.id)}
              className={`min-h-[44px] px-3.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 ${
                mode === t.id ? 'bg-[#22C55E] text-white' : 'bg-[#071e30] border border-[#1d6f8a] text-[#bae6fd]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {mode === '2048' && <Game2048 />}
      {mode === 'stroop' && <StroopChallenge />}
      {mode === 'matrix' && <PatternMatrixGame />}
      {mode === 'trivia' && <FamilyTriviaQuiz />}
    </div>
  );
}
