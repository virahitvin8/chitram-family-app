import { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Users, Cpu } from 'lucide-react';
import { evaluateTicTacToe, pickTicTacToeBotMove } from './gameRules';
import {
  commitGameMove,
  createAuthoritativeGameRoom,
  joinAuthoritativeGameRoom,
  subscribeGameRoomUpdates,
  type GameRoomRecord,
} from '../../../services/gameRoomService';
import { supabase } from '../../../lib/supabase';
import { useAppStore } from '../../../store/useAppStore';

export function TicTacToePanel() {
  const { userName, userId } = useAppStore();
  const [board, setBoard] = useState<('X' | 'O' | null)[]>(Array(9).fill(null));
  const [turn, setTurn] = useState<'X' | 'O'>('X');
  const [mode, setMode] = useState<'bot' | 'multi'>('bot');
  const [room, setRoom] = useState<GameRoomRecord | null>(null);
  const [myMark, setMyMark] = useState<'X' | 'O'>('X');
  const [joinCode, setJoinCode] = useState('');
  const [msg, setMsg] = useState('');

  const result = evaluateTicTacToe(board);

  useEffect(() => {
    if (!room || room.id.startsWith('local_game_')) return;
    const ch = subscribeGameRoomUpdates(room.id, (updated) => {
      setRoom(updated);
      if (Array.isArray(updated.state_json?.board)) setBoard(updated.state_json.board);
      if (updated.state_json?.turn) setTurn(updated.state_json.turn);
    });
    return () => {
      supabase.removeChannel(ch);
    };
  }, [room?.id]);

  useEffect(() => {
    if (mode !== 'bot' || result || turn !== 'O') return;
    const id = window.setTimeout(() => {
      const idx = pickTicTacToeBotMove(board, 'O');
      if (idx >= 0) {
        const next = [...board];
        next[idx] = 'O';
        setBoard(next);
        setTurn('X');
      }
    }, 320);
    return () => window.clearTimeout(id);
  }, [mode, turn, board, result]);

  const handleHost = async () => {
    const empty = Array(9).fill(null);
    const created = await createAuthoritativeGameRoom({
      gameType: 'tictactoe',
      initialState: { board: empty, turn: 'X' },
      playerName: userName || 'Player X',
    });
    setRoom(created);
    setMode('multi');
    setMyMark('X');
    setBoard(empty);
    setTurn('X');
    setMsg(`Room code: ${created.join_code} (You are X)`);
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const joined = await joinAuthoritativeGameRoom({
        joinCode,
        gameType: 'tictactoe',
        playerName: userName || 'Player O',
      });
      setRoom(joined);
      setMode('multi');
      const seat = joined.players_json.find((p) => p.userId === userId)?.seat ?? 1;
      setMyMark(seat === 0 ? 'X' : 'O');
      if (Array.isArray(joined.state_json?.board)) setBoard(joined.state_json.board);
      setTurn(joined.state_json?.turn || 'X');
      setMsg(`Joined ${joined.join_code} as ${seat === 0 ? 'X' : 'O'}`);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Room not found.');
    }
  };

  const handleCell = async (idx: number) => {
    if (board[idx] || result) return;
    if (mode === 'bot' && turn !== 'X') return;
    if (mode === 'multi') {
      if (!room) {
        setMsg('Host or join a room first.');
        return;
      }
      if (turn !== myMark) {
        setMsg("Wait for opponent's turn.");
        return;
      }
    }

    const next = [...board];
    const mark = mode === 'bot' ? 'X' : myMark;
    next[idx] = mark;
    const nextTurn = mark === 'X' ? 'O' : 'X';
    setBoard(next);
    setTurn(nextTurn);

    if (mode === 'multi' && room) {
      const nextOutcome = evaluateTicTacToe(next);
      const opp = room.players_json.find((p) => p.userId !== userId);
      const updated = await commitGameMove({
        room,
        nextState: { board: next, turn: nextTurn },
        nextTurnUserId: opp?.userId || null,
        winnerId: nextOutcome && nextOutcome !== 'draw' ? userId || 'win' : null,
      });
      setRoom(updated);
    }
  };

  const reset = () => {
    setBoard(Array(9).fill(null));
    setTurn('X');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center justify-between">
        <div className="flex gap-2">
          <button
            onClick={() => {
              setMode('bot');
              setRoom(null);
              reset();
            }}
            className={`min-h-[42px] px-3.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 border ${
              mode === 'bot' ? 'bg-[#22C55E] text-[#052e16] border-[#4ade80]' : 'bg-[#0c291b] text-[#cbead5] border-[#3f7e52]'
            }`}
          >
            <Cpu className="w-4 h-4" /> vs Bot
          </button>
          <button
            onClick={handleHost}
            className={`min-h-[42px] px-3.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 border ${
              mode === 'multi' ? 'bg-[#3B82F6] text-white border-[#38bdf8]' : 'bg-[#0c291b] text-[#cbead5] border-[#3f7e52]'
            }`}
          >
            <Users className="w-4 h-4" /> Family 1v1
          </button>
        </div>

        <form onSubmit={handleJoin} className="flex gap-1">
          <input
            type="text"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            placeholder="Code"
            className="w-24 min-h-[42px] px-2.5 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-xs text-white uppercase"
          />
          <button type="submit" className="min-h-[42px] px-3 rounded-xl bg-[#F59E0B] text-[#052e16] text-xs font-extrabold">
            Join
          </button>
        </form>
      </div>

      {msg && <p className="text-xs font-bold text-[#86efac]">{msg}</p>}

      <div className="max-w-[290px] mx-auto grid grid-cols-3 gap-2.5">
        {board.map((val, i) => (
          <button
            key={i}
            onClick={() => handleCell(i)}
            className={`aspect-square rounded-2xl border-2 text-4xl font-extrabold flex items-center justify-center ${
              val === 'X'
                ? 'bg-[#22C55E]/25 border-[#4ade80] text-[#4ade80]'
                : val === 'O'
                  ? 'bg-[#F59E0B]/25 border-[#fbbf24] text-[#fbbf24]'
                  : 'bg-[#0c291b] border-[#3f7e52] text-white'
            }`}
          >
            {val}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-center gap-3">
        <span className="text-sm font-extrabold text-[#fbbf24]">
          {result === 'draw' ? 'Match Draw!' : result ? `${result} Wins!` : `${turn}'s Turn`}
        </span>
        <button
          onClick={reset}
          className="min-h-[42px] px-4 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-xs font-bold text-[#cbead5] flex items-center gap-1"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Play Again
        </button>
      </div>
    </div>
  );
}

export function BubbleBurstCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !playing) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = ['#4ade80', '#38bdf8', '#fbbf24', '#fb7185', '#c084fc'];
    const bubbles = Array.from({ length: 10 }, () => ({
      x: 30 + Math.random() * 280,
      y: 260 + Math.random() * 140,
      r: 20 + Math.random() * 16,
      vy: 1.1 + Math.random() * 1.4,
      color: palette[Math.floor(Math.random() * palette.length)],
    }));

    let raf = 0;
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const b of bubbles) {
        b.y -= b.vy;
        if (b.y < -30) {
          b.y = canvas.height + 25;
          b.x = 30 + Math.random() * (canvas.width - 60);
        }
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = b.color;
        ctx.fill();
        ctx.strokeStyle = '#ffffff88';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);

    const onTap = (ev: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const px = ((ev.clientX - rect.left) / rect.width) * canvas.width;
      const py = ((ev.clientY - rect.top) / rect.height) * canvas.height;
      for (const b of bubbles) {
        if (Math.hypot(px - b.x, py - b.y) <= b.r + 8) {
          b.y = canvas.height + 30;
          b.x = 30 + Math.random() * (canvas.width - 60);
          setScore((s) => s + 10);
          break;
        }
      }
    };
    canvas.addEventListener('pointerdown', onTap);
    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener('pointerdown', onTap);
    };
  }, [playing]);

  return (
    <div className="space-y-3 text-center">
      <div className="flex items-center justify-between max-w-sm mx-auto">
        <span className="text-sm font-extrabold text-[#4ade80]">Score: {score}</span>
        <button
          onClick={() => {
            if (!playing) setScore(0);
            setPlaying(!playing);
          }}
          className="min-h-[42px] px-4 rounded-xl bg-[#22C55E] text-[#052e16] font-extrabold text-xs flex items-center gap-1.5"
        >
          <Play className="w-4 h-4" /> {playing ? 'Pause' : 'Start Bubble Burst'}
        </button>
      </div>
      <canvas
        ref={canvasRef}
        width={360}
        height={320}
        className="w-full max-w-sm mx-auto rounded-2xl bg-[#052e16] border-2 border-[#3f7e52] touch-none"
      />
    </div>
  );
}

export function FruitSliceCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !running) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const fruits = ['🍎', '🍊', '🍉', '🥭', '🍍', '💣'];
    const items = Array.from({ length: 5 }, (_, i) => ({
      x: 50 + i * 65,
      y: 340 + i * 40,
      vy: -(5.4 + Math.random() * 2.2),
      vx: (Math.random() - 0.5) * 2.4,
      icon: fruits[i % fruits.length],
    }));
    const trail: { x: number; y: number }[] = [];

    let raf = 0;
    const loop = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = '32px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (const it of items) {
        it.x += it.vx;
        it.y += it.vy;
        it.vy += 0.12;
        if (it.y > canvas.height + 40) {
          it.y = canvas.height + 20;
          it.vy = -(5.4 + Math.random() * 2.3);
          it.x = 40 + Math.random() * (canvas.width - 80);
          it.icon = fruits[Math.floor(Math.random() * fruits.length)];
        }
        ctx.fillText(it.icon, it.x, it.y);
      }

      if (trail.length > 1) {
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(trail[0].x, trail[0].y);
        for (let i = 1; i < trail.length; i++) ctx.lineTo(trail[i].x, trail[i].y);
        ctx.stroke();
        if (trail.length > 10) trail.shift();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const onMove = (ev: PointerEvent) => {
      if (ev.buttons === 0 && ev.pointerType === 'mouse') return;
      const rect = canvas.getBoundingClientRect();
      const px = ((ev.clientX - rect.left) / rect.width) * canvas.width;
      const py = ((ev.clientY - rect.top) / rect.height) * canvas.height;
      trail.push({ x: px, y: py });
      for (const it of items) {
        if (Math.hypot(px - it.x, py - it.y) < 28) {
          if (it.icon === '💣') {
            setLives((lv) => {
              const next = lv - 1;
              if (next <= 0) setRunning(false);
              return Math.max(0, next);
            });
          } else {
            setScore((s) => s + 15);
          }
          it.y = canvas.height + 35;
          it.vy = -(5.5 + Math.random() * 2);
          it.icon = fruits[Math.floor(Math.random() * fruits.length)];
        }
      }
    };
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerdown', onMove);
    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onMove);
    };
  }, [running]);

  return (
    <div className="space-y-3 text-center">
      <div className="flex items-center justify-between max-w-sm mx-auto text-xs font-extrabold">
        <span className="text-[#4ade80]">Score: {score}</span>
        <span className="text-[#fb7185]">Lives: {'❤️'.repeat(lives) || 'Game Over'}</span>
        <button
          onClick={() => {
            setScore(0);
            setLives(3);
            setRunning(!running);
          }}
          className="min-h-[42px] px-4 rounded-xl bg-[#F59E0B] text-[#052e16]"
        >
          {running ? 'Stop' : 'Slice Fruits'}
        </button>
      </div>
      <canvas
        ref={canvasRef}
        width={360}
        height={320}
        className="w-full max-w-sm mx-auto rounded-2xl bg-[#052e16] border-2 border-[#3f7e52] touch-none"
      />
    </div>
  );
}

export function MemoryMathPanel() {
  const EMOJIS = ['🌿', '🥭', '🦚', '🐘', '🪔', '⚽'];
  const [cards, setCards] = useState<{ id: number; icon: string; matched: boolean }[]>(() =>
    [...EMOJIS, ...EMOJIS]
      .sort(() => Math.random() - 0.5)
      .map((icon, idx) => ({ id: idx, icon, matched: false }))
  );
  const [flipped, setFlipped] = useState<number[]>([]);

  const tapCard = (idx: number) => {
    if (flipped.length === 2 || flipped.includes(idx) || cards[idx].matched) return;
    const next = [...flipped, idx];
    setFlipped(next);
    if (next.length === 2) {
      const [a, b] = next;
      if (cards[a].icon === cards[b].icon) {
        setCards((prev) =>
          prev.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c))
        );
        setFlipped([]);
      } else {
        setTimeout(() => setFlipped([]), 650);
      }
    }
  };

  const reset = () => {
    setFlipped([]);
    setCards(
      [...EMOJIS, ...EMOJIS]
        .sort(() => Math.random() - 0.5)
        .map((icon, idx) => ({ id: idx, icon, matched: false }))
    );
  };

  return (
    <div className="space-y-4 text-center">
      <div className="max-w-xs mx-auto grid grid-cols-4 gap-2">
        {cards.map((c, idx) => {
          const open = c.matched || flipped.includes(idx);
          return (
            <button
              key={c.id}
              onClick={() => tapCard(idx)}
              className={`aspect-square rounded-xl border-2 text-2xl font-bold flex items-center justify-center ${
                c.matched
                  ? 'bg-[#22C55E]/30 border-[#4ade80]'
                  : open
                    ? 'bg-[#164730] border-[#fbbf24]'
                    : 'bg-[#0c291b] border-[#3f7e52] text-[#86efac]'
              }`}
            >
              {open ? c.icon : '?'}
            </button>
          );
        })}
      </div>
      <button
        onClick={reset}
        className="min-h-[42px] px-4 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-xs font-bold text-[#cbead5]"
      >
        Shuffle Cards
      </button>
    </div>
  );
}
