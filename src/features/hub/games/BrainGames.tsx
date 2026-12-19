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

// ── 4. Bilingual Indian History, Current GK & "What Am I?" Trivia ───────────
type TriviaCategory = 'All' | 'Indian History' | 'Current GK' | 'What Am I?';

interface TriviaQuestion {
  cat: Exclude<TriviaCategory, 'All'>;
  qEn: string;
  qTe: string;
  optsEn: string[];
  optsTe: string[];
  a: number;
  revealEn: string;
  revealTe: string;
}

const TRIVIA_BANK: TriviaQuestion[] = [
  {
    cat: 'Indian History',
    qEn: 'Which Vijayanagara emperor authored the Telugu classic "Amuktamalyada"?',
    qTe: 'తెలుగు ప్రసిద్ధ గ్రంథం "ఆముక్తమాల్యద"ను రచించిన విజయనగర చక్రవర్తి ఎవరు?',
    optsEn: ['Harihara I', 'Sri Krishnadevaraya', 'Devaraya II', 'Achyuta Devaraya'],
    optsTe: ['మొదటి హరిహర రాయలు', 'శ్రీ కృష్ణదేవరాయలు', 'రెండవ దేవరాయలు', 'అచ్యుత దేవరాయలు'],
    a: 1,
    revealEn: 'Sri Krishnadevaraya (1509–1529 CE) promoted Telugu literature and the Ashtadiggajas.',
    revealTe: 'శ్రీ కృష్ణదేవరాయలు (1509–1529) ఆముక్తమాల్యద రచించి అష్టదిగ్గజ కవులను పోషించారు.',
  },
  {
    cat: 'Indian History',
    qEn: 'Which Kakatiya queen ruled from Warangal and built the Ramappa/Warangal legacy?',
    qTe: 'వరంగల్ నుండి పాలించిన ప్రసిద్ధ కాకతీయ రాణి ఎవరు?',
    optsEn: ['Rani Rudrama Devi', 'Rani Lakshmibai', 'Ahilyabai Holkar', 'Rani Durgavati'],
    optsTe: ['రాణి రుద్రమదేవి', 'రాణి లక్ష్మీబాయి', 'అహల్యాబాయి హోల్కర్', 'రాణి దుర్గావతి'],
    a: 0,
    revealEn: 'Rani Rudrama Devi (1263–1289 CE) defended the Kakatiya kingdom and was praised by Marco Polo.',
    revealTe: 'రాణి రుద్రమదేవి కాకతీయ సామ్రాజ్యాన్ని సమర్థవంతంగా పాలించి మార్కో పోలో ప్రశంసలు పొందారు.',
  },
  {
    cat: 'Indian History',
    qEn: 'Which ancient Indian university in Bihar attracted scholars from across Asia?',
    qTe: 'ఆసియా అంతటా పండితులను ఆకర్షించిన బీహార్‌లోని ప్రాచీన భారతీయ విశ్వవిద్యాలయం ఏది?',
    optsEn: ['Takshashila', 'Nalanda', 'Vikramashila', 'Amaravati'],
    optsTe: ['తక్షశిల', 'నలంద', 'విక్రమశిల', 'అమరావతి'],
    a: 1,
    revealEn: 'Nalanda Mahavihara (5th–12th century CE) was a global center for science, medicine, and philosophy.',
    revealTe: 'నలంద విశ్వవిద్యాలయం ప్రాచీన భారతదేశంలో గణితం, వైద్యం, తత్వశాస్త్రాలకు ప్రపంచ కేంద్రం.',
  },
  {
    cat: 'Current GK',
    qEn: 'Which ISRO mission became the first to land near the Moon’s south pole?',
    qTe: 'చంద్రుని దక్షిణ ధ్రువం వద్ద దిగిన మొదటి ఇస్రో మిషన్ ఏది?',
    optsEn: ['Mangalyaan', 'Chandrayaan-3', 'Aditya-L1', 'Gaganyaan'],
    optsTe: ['మంగళయాన్', 'చంద్రయాన్-3', 'ఆదిత్య-L1', 'గగన్‌యాన్'],
    a: 1,
    revealEn: 'Chandrayaan-3’s Vikram lander touched down near the lunar south pole on 23 August 2023 (National Space Day).',
    revealTe: 'చంద్రయాన్-3 విక్రమ్ ల్యాండర్ ఆగస్టు 23, 2023న చంద్రుని దక్షిణ ధ్రువంపై దిగింది.',
  },
  {
    cat: 'Current GK',
    qEn: 'What is the name of India’s first solar observatory spacecraft at Lagrange Point L1?',
    qTe: 'సూర్యుడిని అధ్యయనం చేయడానికి లాగ్రాంజ్ పాయింట్ L1 వద్ద ఉన్న భారత తొలి అంతరిక్ష నౌక ఏది?',
    optsEn: ['Surya-1', 'Aditya-L1', 'XPoSat', 'Nisar'],
    optsTe: ['సూర్య-1', 'ఆదిత్య-L1', 'ఎక్స్‌పోశాట్', 'నిసార్'],
    a: 1,
    revealEn: 'Aditya-L1 studies solar winds, coronal mass ejections, and space weather continuously.',
    revealTe: 'ఆదిత్య-L1 సూర్యుని వాతావరణం మరియు సౌర తుఫానులను నిరంతరం అధ్యయనం చేస్తుంది.',
  },
  {
    cat: 'Current GK',
    qEn: 'Which river flows beside Amaravati and Vijayawada in Andhra Pradesh?',
    qTe: 'ఆంధ్రప్రదేశ్‌లోని అమరావతి మరియు విజయవాడ నగరాల పక్కన ప్రవహించే నది ఏది?',
    optsEn: ['Godavari', 'Krishna', 'Penna', 'Tungabhadra'],
    optsTe: ['గోదావరి', 'కృష్ణా', 'పెన్నా', 'తుంగభద్ర'],
    a: 1,
    revealEn: 'The Krishna River flows across Maharashtra, Karnataka, Telangana, and Andhra Pradesh into the Bay of Bengal.',
    revealTe: 'కృష్ణా నది విజయవాడ ప్రకాశం బ్యారేజ్ ద్వారా ప్రవహించి బంగాళాఖాతంలో కలుస్తుంది.',
  },
  {
    cat: 'What Am I?',
    qEn: 'What Am I? I have keys that open no locks, space but no room, and you can enter yet never go inside.',
    qTe: 'నేను ఎవరిని? నాకు తాళాలు లేని కీలు ఉంటాయి, గది లేని స్పేస్ ఉంటుంది, ఎంటర్ చేయవచ్చు కానీ లోపలికి వెళ్లలేరు.',
    optsEn: ['A Piano', 'A Keyboard', 'A Map', 'A Clock'],
    optsTe: ['పియానో', 'కీబోర్డ్', 'మ్యాప్', 'గడియారం'],
    a: 1,
    revealEn: 'A Computer Keyboard (Keys, Spacebar, and Enter key)!',
    revealTe: 'కంప్యూటర్ కీబోర్డ్ (కీస్, స్పేస్‌బార్ మరియు ఎంటర్ కీ)!',
  },
  {
    cat: 'What Am I?',
    qEn: 'What Am I? I have cities without houses, mountains without trees, and water without fish.',
    qTe: 'నేను ఎవరిని? నాలో ఇళ్లు లేని నగరాలు, చెట్లు లేని పర్వతాలు, చేపలు లేని నీరు ఉంటాయి.',
    optsEn: ['A Globe / Map', 'A Desert', 'A Cloud', 'A Mirror'],
    optsTe: ['మ్యాప్ / గ్లోబ్', 'ఎడారి', 'మేఘం', 'అద్దం'],
    a: 0,
    revealEn: 'A Map or Atlas shows cities, mountains, and oceans on paper!',
    revealTe: 'మ్యాప్ (భూపటం) నగరాలు, పర్వతాలు, సముద్రాలను చూపిస్తుంది!',
  },
  {
    cat: 'What Am I?',
    qEn: 'What Am I? The more you take away from me, the larger I become.',
    qTe: 'నేను ఎవరిని? నాలో నుండి ఎంత తీసేస్తే నేను అంత పెద్దదవుతాను.',
    optsEn: ['A Shadow', 'A Hole', 'A River', 'Time'],
    optsTe: ['నీడ', 'గుంత (Hole)', 'నది', 'సమయం'],
    a: 1,
    revealEn: 'A Hole — digging more dirt out makes the hole bigger!',
    revealTe: 'గుంత (Hole) — మట్టిని తవ్వి తీసే కొద్దీ గుంత పెద్దదవుతుంది!',
  },
];

export function FamilyTriviaQuiz({ lang = 'en' }: { lang?: 'en' | 'te' }) {
  const [cat, setCat] = useState<TriviaCategory>('All');
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [revealed, setRevealed] = useState<{ correct: boolean; textEn: string; textTe: string } | null>(null);

  const pool = cat === 'All' ? TRIVIA_BANK : TRIVIA_BANK.filter((q) => q.cat === cat);
  const item = pool[idx % pool.length];

  const answer = (choice: number) => {
    if (revealed) return;
    const right = choice === item.a;
    if (right) setScore((s) => s + 1);
    setRevealed({ correct: right, textEn: item.revealEn, textTe: item.revealTe });
  };

  const nextQ = () => {
    setRevealed(null);
    setIdx((i) => i + 1);
  };

  return (
    <div className="space-y-4 max-w-lg mx-auto">
      <div className="flex flex-wrap gap-1.5">
        {(['All', 'Indian History', 'Current GK', 'What Am I?'] as TriviaCategory[]).map((c) => (
          <button
            key={c}
            onClick={() => {
              setCat(c);
              setIdx(0);
              setRevealed(null);
            }}
            className={`min-h-[36px] px-3 rounded-full text-xs font-extrabold border ${
              cat === c ? 'bg-[#22C55E] text-[#052e16] border-[#4ade80]' : 'bg-[#071e30] border-[#1d6f8a] text-[#bae6fd]'
            }`}
          >
            {c === 'What Am I?' && lang === 'te' ? 'నేను ఎవరిని?' : c}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between text-xs font-mono font-extrabold text-[#fbbf24]">
        <span>Q{(idx % pool.length) + 1} / {pool.length}</span>
        <span>SCORE: {score}</span>
      </div>

      <div className="rounded-2xl bg-[#071e30] border border-[#1d6f8a] p-4 space-y-3">
        <p className="text-base font-extrabold text-white">{lang === 'te' ? item.qTe : item.qEn}</p>
        <p className="text-xs text-[#bae6fd]">{lang === 'te' ? item.qEn : item.qTe}</p>
        <div className="grid sm:grid-cols-2 gap-2">
          {(lang === 'te' ? item.optsTe : item.optsEn).map((opt, i) => (
            <button
              key={opt}
              onClick={() => answer(i)}
              className={`min-h-[48px] px-3 rounded-xl border text-left text-xs font-bold transition ${
                revealed && i === item.a
                  ? 'bg-[#16a34a] border-[#4ade80] text-white'
                  : 'bg-[#0f3f58] border-[#1d6f8a] text-white hover:border-[#2dd4bf]'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>

        {revealed && (
          <div className="rounded-xl bg-[#0b2f44] border border-[#2dd4bf]/50 p-3 space-y-1.5">
            <p className="text-xs font-extrabold text-[#4ade80]">
              {revealed.correct
                ? lang === 'te' ? 'సరిగ్గా చెప్పారు! (Correct!)' : 'Correct! సరిగ్గా చెప్పారు!'
                : lang === 'te' ? 'సరైన సమాధానం:' : 'Reveal:'}
            </p>
            <p className="text-xs text-white">{revealed.textTe}</p>
            <p className="text-[11px] text-[#bae6fd]">{revealed.textEn}</p>
            <button
              onClick={nextQ}
              className="mt-1 min-h-[38px] px-4 rounded-lg bg-[#22C55E] text-[#052e16] text-xs font-extrabold"
            >
              {lang === 'te' ? 'తదుపరి ప్రశ్న →' : 'Next Question →'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── 5. Sudoku 9x9 Brain Puzzle ───────────────────────────────────────────────
const SUDOKU_PRESETS: { label: string; puzzle: number[][]; solution: number[][] }[] = [
  {
    label: 'Easy',
    puzzle: [
      [5, 3, 0, 0, 7, 0, 0, 0, 0],
      [6, 0, 0, 1, 9, 5, 0, 0, 0],
      [0, 9, 8, 0, 0, 0, 0, 6, 0],
      [8, 0, 0, 0, 6, 0, 0, 0, 3],
      [4, 0, 0, 8, 0, 3, 0, 0, 1],
      [7, 0, 0, 0, 2, 0, 0, 0, 6],
      [0, 6, 0, 0, 0, 0, 2, 8, 0],
      [0, 0, 0, 4, 1, 9, 0, 0, 5],
      [0, 0, 0, 0, 8, 0, 0, 7, 9],
    ],
    solution: [
      [5, 3, 4, 6, 7, 8, 9, 1, 2],
      [6, 7, 2, 1, 9, 5, 3, 4, 8],
      [1, 9, 8, 3, 4, 2, 5, 6, 7],
      [8, 5, 9, 7, 6, 1, 4, 2, 3],
      [4, 2, 6, 8, 5, 3, 7, 9, 1],
      [7, 1, 3, 9, 2, 4, 8, 5, 6],
      [9, 6, 1, 5, 3, 7, 2, 8, 4],
      [2, 8, 7, 4, 1, 9, 6, 3, 5],
      [3, 4, 5, 2, 8, 6, 1, 7, 9],
    ],
  },
  {
    label: 'Medium',
    puzzle: [
      [0, 2, 0, 6, 0, 8, 0, 0, 0],
      [5, 8, 0, 0, 0, 9, 7, 0, 0],
      [0, 0, 0, 0, 4, 0, 0, 0, 0],
      [3, 7, 0, 0, 0, 0, 5, 0, 0],
      [6, 0, 0, 0, 0, 0, 0, 0, 4],
      [0, 0, 8, 0, 0, 0, 0, 1, 3],
      [0, 0, 0, 0, 2, 0, 0, 0, 0],
      [0, 0, 9, 8, 0, 0, 0, 3, 6],
      [0, 0, 0, 3, 0, 6, 0, 9, 0],
    ],
    solution: [
      [1, 2, 3, 6, 7, 8, 9, 4, 5],
      [5, 8, 4, 2, 3, 9, 7, 6, 1],
      [9, 6, 7, 1, 4, 5, 3, 2, 8],
      [3, 7, 2, 4, 6, 1, 5, 8, 9],
      [6, 9, 1, 5, 8, 3, 2, 7, 4],
      [4, 5, 8, 7, 9, 2, 6, 1, 3],
      [8, 3, 6, 9, 2, 4, 1, 5, 7],
      [2, 1, 9, 8, 5, 7, 4, 3, 6],
      [7, 4, 5, 3, 1, 6, 8, 9, 2],
    ],
  },
];

export function SudokuGame({ lang = 'en' }: { lang?: 'en' | 'te' }) {
  const [presetIdx, setPresetIdx] = useState(0);
  const preset = SUDOKU_PRESETS[presetIdx];
  const [grid, setGrid] = useState<number[][]>(() => preset.puzzle.map((r) => [...r]));
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [status, setStatus] = useState('');

  const loadPreset = (i: number) => {
    setPresetIdx(i);
    setGrid(SUDOKU_PRESETS[i].puzzle.map((r) => [...r]));
    setSelected(null);
    setStatus('');
  };

  const setNum = (n: number) => {
    if (!selected) return;
    const [r, c] = selected;
    if (preset.puzzle[r][c] !== 0) return;
    setGrid((g) => g.map((row, ri) => (ri === r ? row.map((v, ci) => (ci === c ? n : v)) : row)));
    setStatus('');
  };

  const checkSolution = () => {
    const complete = grid.every((r, ri) => r.every((v, ci) => v === preset.solution[ri][ci]));
    setStatus(
      complete
        ? lang === 'te' ? 'అద్భుతం! సుడోకు పూర్తయింది!' : 'Solved! Great focus!'
        : lang === 'te' ? 'ఇంకా కొన్ని గడులు సరిచేయాలి.' : 'Some cells are still empty or mismatched.'
    );
  };

  return (
    <div className="space-y-4 max-w-sm mx-auto text-center">
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {SUDOKU_PRESETS.map((p, i) => (
            <button
              key={p.label}
              onClick={() => loadPreset(i)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border ${
                presetIdx === i ? 'bg-[#22C55E] text-[#052e16] border-[#4ade80]' : 'bg-[#071e30] border-[#1d6f8a] text-white'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <button
          onClick={checkSolution}
          className="px-3.5 py-1.5 rounded-xl bg-[#fbbf24] text-[#061826] text-xs font-extrabold"
        >
          {lang === 'te' ? 'సరిచూడు' : 'Check'}
        </button>
      </div>

      <div className="grid grid-cols-9 bg-[#071e30] border-2 border-[#2dd4bf] rounded-xl overflow-hidden">
        {grid.map((row, r) =>
          row.map((val, c) => {
            const fixed = preset.puzzle[r][c] !== 0;
            const isSel = selected?.[0] === r && selected?.[1] === c;
            const borderR = c === 2 || c === 5 ? 'border-r-2 border-r-[#2dd4bf]' : 'border-r border-r-[#1d6f8a]/40';
            const borderB = r === 2 || r === 5 ? 'border-b-2 border-b-[#2dd4bf]' : 'border-b border-b-[#1d6f8a]/40';
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => setSelected([r, c])}
                className={`aspect-square text-xs font-extrabold flex items-center justify-center ${borderR} ${borderB} ${
                  isSel ? 'bg-[#0ea5e9] text-white' : fixed ? 'bg-[#0b2f44] text-[#fbbf24]' : 'bg-[#061826] text-[#4ade80]'
                }`}
              >
                {val || ''}
              </button>
            );
          })
        )}
      </div>

      <div className="grid grid-cols-5 gap-1.5">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => (
          <button
            key={n}
            onClick={() => setNum(n)}
            className="min-h-[42px] rounded-xl bg-[#0f3f58] border border-[#1d6f8a] text-sm font-extrabold text-white"
          >
            {n === 0 ? '⌫' : n}
          </button>
        ))}
      </div>
      {status && <p className="text-xs font-extrabold text-[#4ade80]">{status}</p>}
    </div>
  );
}

// ── 6. Leveled Math Challenge (+, −, ×, ÷) ───────────────────────────────────
function makeMathProblem(level: number): { prompt: string; answer: number; options: number[] } {
  const ops = level === 1 ? ['+', '-'] : level === 2 ? ['+', '-', '×'] : ['+', '-', '×', '÷'];
  const op = ops[Math.floor(Math.random() * ops.length)];
  const max = level * 12 + 8;
  let a = Math.floor(Math.random() * max) + 2;
  let b = Math.floor(Math.random() * Math.max(4, Math.floor(max / 2))) + 2;
  let answer = 0;

  if (op === '+') answer = a + b;
  else if (op === '-') {
    if (b > a) [a, b] = [b, a];
    answer = a - b;
  } else if (op === '×') {
    a = Math.floor(Math.random() * (level * 4 + 6)) + 2;
    b = Math.floor(Math.random() * 10) + 2;
    answer = a * b;
  } else {
    b = Math.floor(Math.random() * (level * 3 + 4)) + 2;
    answer = Math.floor(Math.random() * (level * 4 + 6)) + 2;
    a = b * answer;
  }

  const opts = new Set<number>([answer]);
  while (opts.size < 4) {
    const delta = (Math.floor(Math.random() * 9) + 1) * (Math.random() < 0.5 ? 1 : -1);
    if (answer + delta >= 0) opts.add(answer + delta);
  }
  return {
    prompt: `${a} ${op} ${b} = ?`,
    answer,
    options: [...opts].sort(() => Math.random() - 0.5),
  };
}

export function MathLevelsGame({ lang = 'en' }: { lang?: 'en' | 'te' }) {
  const [level, setLevel] = useState(1);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [problem, setProblem] = useState(() => makeMathProblem(1));
  const [msg, setMsg] = useState('');

  const pick = (val: number) => {
    if (val === problem.answer) {
      const nextScore = score + level * 10;
      const nextStreak = streak + 1;
      const nextLvl = nextStreak % 5 === 0 ? Math.min(5, level + 1) : level;
      setScore(nextScore);
      setStreak(nextStreak);
      setLevel(nextLvl);
      setMsg(lang === 'te' ? `సరిగ్గా ఉంది! లెవల్ ${nextLvl}` : `Correct! Level ${nextLvl}`);
      setProblem(makeMathProblem(nextLvl));
    } else {
      setStreak(0);
      setMsg(lang === 'te' ? `సరైన జవాబు: ${problem.answer}` : `Answer: ${problem.answer}`);
      setProblem(makeMathProblem(level));
    }
  };

  return (
    <div className="space-y-4 max-w-md mx-auto text-center">
      <div className="flex items-center justify-between text-xs font-mono font-extrabold text-[#fbbf24]">
        <span>{lang === 'te' ? `లెవల్ ${level}/5` : `LEVEL ${level}/5`}</span>
        <span>SCORE: {score}</span>
      </div>
      <div className="flex justify-center gap-1.5">
        {[1, 2, 3, 4, 5].map((lvl) => (
          <button
            key={lvl}
            onClick={() => {
              setLevel(lvl);
              setProblem(makeMathProblem(lvl));
              setMsg('');
            }}
            className={`px-3 py-1 rounded-full text-xs font-extrabold border ${
              level === lvl ? 'bg-[#22C55E] text-[#052e16] border-[#4ade80]' : 'bg-[#071e30] border-[#1d6f8a] text-white'
            }`}
          >
            L{lvl}
          </button>
        ))}
      </div>
      <div className="rounded-2xl bg-[#071e30] border border-[#1d6f8a] p-6">
        <p className="text-xs text-[#bae6fd] mb-2">
          {lang === 'te' ? 'కూడిక, తీసివేత, గుణకారం & భాగహారం' : 'Addition, Subtraction, Multiplication & Division'}
        </p>
        <p className="text-4xl font-black text-white font-mono">{problem.prompt}</p>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {problem.options.map((opt) => (
          <button
            key={opt}
            onClick={() => pick(opt)}
            className="min-h-[52px] rounded-xl bg-[#0f3f58] border border-[#1d6f8a] text-lg font-extrabold text-white font-mono hover:border-[#2dd4bf]"
          >
            {opt}
          </button>
        ))}
      </div>
      {msg && <p className="text-xs font-extrabold text-[#4ade80]">{msg}</p>}
    </div>
  );
}

export default function BrainGamesHub({ lang = 'en' }: { lang?: 'en' | 'te' }) {
  const [mode, setMode] = useState<'sudoku' | 'math' | 'trivia' | '2048' | 'stroop' | 'matrix'>('trivia');
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'trivia' as const, label: lang === 'te' ? 'భారత చరిత్ర, GK & నేను ఎవరిని?' : 'India History, GK & What Am I?', icon: Trophy },
          { id: 'sudoku' as const, label: lang === 'te' ? 'సుడోకు (Sudoku)' : 'Sudoku 9×9', icon: Grid3X3 },
          { id: 'math' as const, label: lang === 'te' ? 'గణిత లెవల్స్ (+−×÷)' : 'Math Levels (+−×÷)', icon: Sparkles },
          { id: '2048' as const, label: '2048 Puzzle', icon: Grid3X3 },
          { id: 'stroop' as const, label: 'Stroop Color-Brain', icon: Brain },
          { id: 'matrix' as const, label: 'Memory Matrix', icon: Sparkles },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setMode(t.id)}
              className={`min-h-[44px] px-3.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 ${
                mode === t.id ? 'bg-[#22C55E] text-[#052e16]' : 'bg-[#071e30] border border-[#1d6f8a] text-[#bae6fd]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {mode === 'trivia' && <FamilyTriviaQuiz lang={lang} />}
      {mode === 'sudoku' && <SudokuGame lang={lang} />}
      {mode === 'math' && <MathLevelsGame lang={lang} />}
      {mode === '2048' && <Game2048 />}
      {mode === 'stroop' && <StroopChallenge />}
      {mode === 'matrix' && <PatternMatrixGame />}
    </div>
  );
}
