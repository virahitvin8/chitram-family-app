import { useEffect, useMemo, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { RotateCcw, Users, Cpu, Flag } from 'lucide-react';
import {
  commitGameMove,
  createAuthoritativeGameRoom,
  joinAuthoritativeGameRoom,
  subscribeGameRoomUpdates,
  type GameRoomRecord,
} from '../../../services/gameRoomService';
import { supabase } from '../../../lib/supabase';
import { useAppStore } from '../../../store/useAppStore';
import LiveMatchScoreboard, { notifyFamilyGroupScoreboard } from './LiveMatchScoreboard';

const PIECE_UNICODE: Record<string, string> = {
  wp: '♙', wn: '♘', wb: '♗', wr: '♖', wq: '♕', wk: '♔',
  bp: '♟', bn: '♞', bb: '♝', br: '♜', bq: '♛', bk: '♚',
};

const PIECE_VALUES: Record<string, number> = {
  p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000,
};

export function evaluateChessBoard(chess: Chess): number {
  if (chess.isCheckmate()) return chess.turn() === 'w' ? -99999 : 99999;
  if (chess.isDraw()) return 0;
  let score = 0;
  for (const row of chess.board()) {
    for (const sq of row) {
      if (!sq) continue;
      const val = PIECE_VALUES[sq.type] || 0;
      score += sq.color === 'w' ? val : -val;
    }
  }
  return score;
}

export function pickBestBotMove(fen: string): string | null {
  const game = new Chess(fen);
  const moves = game.moves({ verbose: true });
  if (moves.length === 0) return null;

  let bestMove = moves[0].san;
  let bestScore = Infinity; // Bot plays Black ('b'), minimizes White advantage

  for (const mv of moves) {
    game.move(mv);
    if (game.isCheckmate()) {
      game.undo();
      return mv.san;
    }
    // 1-ply reply search (fast on low-end mobile phones)
    const oppMoves = game.moves({ verbose: true });
    let worstForBot = -Infinity;
    if (oppMoves.length === 0) {
      worstForBot = evaluateChessBoard(game);
    } else {
      for (const om of oppMoves.slice(0, 24)) {
        game.move(om);
        const s = evaluateChessBoard(game);
        if (s > worstForBot) worstForBot = s;
        game.undo();
      }
    }
    game.undo();
    if (worstForBot < bestScore) {
      bestScore = worstForBot;
      bestMove = mv.san;
    }
  }
  return bestMove;
}

export default function ChessGame() {
  const { userName, userId } = useAppStore();
  const [mode, setMode] = useState<'bot' | 'multi'>('bot');
  const [fen, setFen] = useState(() => new Chess().fen());
  const [selectedSq, setSelectedSq] = useState<Square | null>(null);
  const [room, setRoom] = useState<GameRoomRecord | null>(null);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [chessTheme, setChessTheme] = useState<'peacock' | 'classic' | 'royal'>('peacock');
  const [statusMsg, setStatusMsg] = useState('');
  const [myColor, setMyColor] = useState<'w' | 'b'>('w');

  const chess = useMemo(() => new Chess(fen), [fen]);
  const legalTargets = useMemo(() => {
    if (!selectedSq) return new Set<string>();
    return new Set(chess.moves({ square: selectedSq, verbose: true }).map((m) => m.to));
  }, [chess, selectedSq]);

  useEffect(() => {
    if (!room || room.id.startsWith('local_game_')) return;
    const ch = subscribeGameRoomUpdates(room.id, (updated) => {
      setRoom(updated);
      if (updated.state_json?.fen) {
        setFen(String(updated.state_json.fen));
        setSelectedSq(null);
      }
    });
    return () => {
      supabase.removeChannel(ch);
    };
  }, [room?.id]);

  // Bot turn execution
  useEffect(() => {
    if (mode !== 'bot' || chess.isGameOver() || chess.turn() !== 'b') return;
    const id = window.setTimeout(() => {
      const botSan = pickBestBotMove(fen);
      if (botSan) {
        const next = new Chess(fen);
        next.move(botSan);
        setFen(next.fen());
      }
    }, 380);
    return () => window.clearTimeout(id);
  }, [mode, fen, chess]);

  const handleHostMulti = async () => {
    setStatusMsg('');
    try {
      const created = await createAuthoritativeGameRoom({
        gameType: 'chess',
        initialState: { fen: new Chess().fen(), lastMove: null },
        playerName: userName || 'Player 1',
      });
      setRoom(created);
      setMyColor('w');
      setFen(String(created.state_json.fen));
      setMode('multi');
      setStatusMsg(`Room created! Share code: ${created.join_code} (You play White)`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Unable to start chess room.');
    }
  };

  const handleJoinMulti = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('');
    try {
      const joined = await joinAuthoritativeGameRoom({
        joinCode: joinCodeInput,
        gameType: 'chess',
        playerName: userName || 'Player 2',
      });
      setRoom(joined);
      const seat = joined.players_json.find((p) => p.userId === userId)?.seat ?? 1;
      setMyColor(seat === 0 ? 'w' : 'b');
      setFen(String(joined.state_json.fen || new Chess().fen()));
      setMode('multi');
      setStatusMsg(`Joined Chess Room ${joined.join_code} (Playing ${seat === 0 ? 'White' : 'Black'})`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Invalid chess room code.');
    }
  };

  const handleSquareTap = async (sq: Square) => {
    if (chess.isGameOver()) return;
    if (mode === 'bot' && chess.turn() !== 'w') return;
    if (mode === 'multi') {
      if (!room) {
        setStatusMsg('Create or join a Chess room first.');
        return;
      }
      if (chess.turn() !== myColor) {
        setStatusMsg("Wait for your opponent's move.");
        return;
      }
    }

    if (selectedSq && legalTargets.has(sq)) {
      const next = new Chess(fen);
      try {
        const move = next.move({ from: selectedSq, to: sq, promotion: 'q' });
        const nextFen = next.fen();
        setFen(nextFen);
        setSelectedSq(null);

        if (mode === 'multi' && room) {
          const nextSeat = room.players_json.find((p) => p.userId !== userId);
          const winnerId = next.isCheckmate() ? userId || 'winner' : null;
          const updated = await commitGameMove({
            room,
            nextState: { fen: nextFen, lastMove: move.san },
            nextTurnUserId: nextSeat?.userId || null,
            winnerId,
          });
          setRoom(updated);
          if (next.isCheckmate()) {
            notifyFamilyGroupScoreboard(
              userName,
              `♟️ Chess Match Finished! ${userName} won by Checkmate (${move.san})!`
            );
          }
        } else if (next.isCheckmate()) {
          notifyFamilyGroupScoreboard(
            userName,
            `♟️ ${userName} won Solo Chess by Checkmate (${move.san})!`
          );
        }
        return;
      } catch {}
    }

    const piece = chess.get(sq);
    const activeSide = mode === 'bot' ? 'w' : myColor;
    if (piece && piece.color === activeSide && chess.turn() === activeSide) {
      setSelectedSq(sq);
    } else {
      setSelectedSq(null);
    }
  };

  const ranks = myColor === 'b' ? ['1', '2', '3', '4', '5', '6', '7', '8'] : ['8', '7', '6', '5', '4', '3', '2', '1'];
  const files = myColor === 'b' ? ['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a'] : ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

  const gameStateLabel = chess.isCheckmate()
    ? `Checkmate! ${chess.turn() === 'w' ? 'Black' : 'White'} wins`
    : chess.isDraw()
      ? 'Draw / Stalemate'
      : chess.inCheck()
        ? `Check on ${chess.turn() === 'w' ? 'White' : 'Black'}!`
        : `${chess.turn() === 'w' ? 'White' : 'Black'} to move`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <button
            onClick={() => {
              setMode('bot');
              setRoom(null);
              setMyColor('w');
              setFen(new Chess().fen());
            }}
            className={`min-h-[44px] px-4 rounded-xl text-xs font-extrabold flex items-center gap-1.5 border ${
              mode === 'bot' ? 'bg-[#22C55E] text-[#052e16] border-[#4ade80]' : 'bg-[#0c291b] text-[#cbead5] border-[#3f7e52]'
            }`}
          >
            <Cpu className="w-4 h-4" /> Solo vs Bot
          </button>
          <button
            onClick={handleHostMulti}
            className={`min-h-[44px] px-4 rounded-xl text-xs font-extrabold flex items-center gap-1.5 border ${
              mode === 'multi' ? 'bg-[#3B82F6] text-white border-[#38bdf8]' : 'bg-[#0c291b] text-[#cbead5] border-[#3f7e52]'
            }`}
          >
            <Users className="w-4 h-4" /> Host Family Chess
          </button>
        </div>

        <form onSubmit={handleJoinMulti} className="flex gap-1.5">
          <input
            type="text"
            value={joinCodeInput}
            onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
            placeholder="Chess Room Code"
            className="w-32 min-h-[44px] px-3 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-xs text-white uppercase"
          />
          <button
            type="submit"
            className="min-h-[44px] px-3 rounded-xl bg-[#F59E0B] text-[#052e16] font-extrabold text-xs"
          >
            Join
          </button>
        </form>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold px-2">
        <span className="text-[#fbbf24]">{gameStateLabel}</span>
        {room && <span className="text-[#4ade80]">Room: {room.join_code}</span>}
        <div className="flex items-center gap-1.5">
          {(['peacock', 'classic', 'royal'] as const).map((th) => (
            <button
              key={th}
              type="button"
              onClick={() => setChessTheme(th)}
              className={`px-2.5 py-1 rounded-lg border capitalize ${
                chessTheme === th
                  ? 'bg-[#22C55E] text-white border-[#38bdf8]'
                  : 'bg-[#071e30] border-[#1d6f8a] text-[#bae6fd]'
              }`}
            >
              {th}
            </button>
          ))}
          <button
            onClick={() => {
              setFen(new Chess().fen());
              setSelectedSq(null);
            }}
            className="px-3 py-1.5 rounded-lg bg-[#0c291b] border border-[#3f7e52] text-[#cbead5] flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {statusMsg && <p className="text-xs font-bold text-[#86efac] px-2">{statusMsg}</p>}

      <LiveMatchScoreboard
        gameTitle="Family Chess"
        resetKey={room?.id || mode}
        player1={{
          name: room?.players_json?.[0]?.name || userName || 'Player 1',
          badge: 'White Pieces',
          score: `${Math.max(0, Math.round(evaluateChessBoard(chess) / 100))} pts`,
          active: chess.turn() === 'w',
        }}
        player2={{
          name: room?.players_json?.[1]?.name || (mode === 'bot' ? 'Bot' : 'Waiting Opponent'),
          badge: 'Black Pieces',
          score: `${Math.max(0, Math.round(-evaluateChessBoard(chess) / 100))} pts`,
          active: chess.turn() === 'b',
        }}
        winnerName={
          chess.isCheckmate()
            ? chess.turn() === 'w'
              ? room?.players_json?.[1]?.name || (mode === 'bot' ? 'Bot' : 'Black')
              : room?.players_json?.[0]?.name || userName || 'White'
            : null
        }
      />

      {/* 3D-Styled Chess Board with Theme Selector */}
      <div
        className="w-full max-w-[440px] mx-auto aspect-square rounded-2xl overflow-hidden grid grid-cols-8 border-4 border-[#1d6f8a] shadow-2xl"
        style={{ boxShadow: '0 12px 0 #071e30, 0 22px 40px rgba(0,0,0,0.45)' }}
      >
        {ranks.map((r, rIdx) =>
          files.map((f, fIdx) => {
            const sq = `${f}${r}` as Square;
            const piece = chess.get(sq);
            const isLight = (rIdx + fIdx) % 2 === 0;
            const isSel = selectedSq === sq;
            const isTarget = legalTargets.has(sq);
            const lightCls =
              chessTheme === 'classic'
                ? 'bg-[#f5ebd6] text-[#1c1917]'
                : chessTheme === 'royal'
                  ? 'bg-[#e0e7ff] text-[#1e1b4b]'
                  : 'bg-[#cffafe] text-[#061826]';
            const darkCls =
              chessTheme === 'classic'
                ? 'bg-[#78350f] text-[#fef3c7]'
                : chessTheme === 'royal'
                  ? 'bg-[#312e81] text-[#e0e7ff]'
                  : 'bg-[#0e7490] text-[#f8fafc]';
            return (
              <button
                key={sq}
                type="button"
                onClick={() => handleSquareTap(sq)}
                className={`relative flex items-center justify-center text-2xl sm:text-3xl select-none transition-colors ${
                  isSel ? 'bg-[#fbbf24]' : isLight ? lightCls : darkCls
                }`}
                aria-label={sq}
              >
                {piece ? (
                  <span
                    className={
                      piece.color === 'w'
                        ? 'text-white drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.9)]'
                        : 'text-[#052e16] drop-shadow-[0_1px_1px_rgba(255,255,255,0.4)]'
                    }
                  >
                    {PIECE_UNICODE[`${piece.color}${piece.type}`]}
                  </span>
                ) : null}
                {isTarget && (
                  <span
                    className={`absolute w-3.5 h-3.5 rounded-full ${
                      piece ? 'ring-4 ring-[#fbbf24]' : 'bg-[#052e16]/45'
                    }`}
                  />
                )}
              </button>
            );
          })
        )}
      </div>

      {chess.isGameOver() && (
        <div className="text-center text-sm font-extrabold text-[#4ade80] flex items-center justify-center gap-2">
          <Flag className="w-4 h-4" /> Match finished: {gameStateLabel}
        </div>
      )}
    </div>
  );
}
