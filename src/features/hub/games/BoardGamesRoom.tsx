import { useEffect, useState } from 'react';
import { Dices, RotateCcw, Trophy, Users } from 'lucide-react';
import {
  applyLudoTokenMove,
  applySnakeLadderMove,
  createLudoInitialState,
  getLegalLudoTokens,
  LADDERS_MAP,
  LUDO_COLORS,
  SNAKES_MAP,
  toGlobalTrackIndex,
  type LudoColor,
  type LudoState,
} from './gameRules';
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
import { playDiceRollSound, playMoveSound, playWinSound } from '../../../services/gameSoundService';

export default function BoardGamesRoom() {
  const { userName, userId } = useAppStore();
  const [boardGame, setBoardGame] = useState<'snakes' | 'ludo'>('snakes');
  const [room, setRoom] = useState<GameRoomRecord | null>(null);
  const [joinCode, setJoinCode] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [p1TokenColor, setP1TokenColor] = useState('#38bdf8');
  const [ludoPair, setLudoPair] = useState<[LudoColor, LudoColor]>(['emerald', 'gold']);
  const [diceRolling, setDiceRolling] = useState(false);

  const triggerDiceAnimation = () => {
    playDiceRollSound();
    setDiceRolling(true);
    window.setTimeout(() => setDiceRolling(false), 360);
  };

  // Snakes & Ladders state
  const [snakesState, setSnakesState] = useState(() => ({
    positions: [1, 1] as [number, number],
    turnSeat: 0,
    lastRoll: null as number | null,
    note: 'Tap Roll Dice to start climbing!',
    winnerSeat: null as number | null,
  }));

  // Ludo state
  const [ludoState, setLudoState] = useState<LudoState>(() =>
    createLudoInitialState(['emerald', 'gold'])
  );
  const [rolledValue, setRolledValue] = useState<number | null>(null);

  useEffect(() => {
    if (!room || room.id.startsWith('local_game_')) return;
    const ch = subscribeGameRoomUpdates(room.id, (updated) => {
      setRoom(updated);
      if (updated.game_type === 'snakes' && updated.state_json?.positions) {
        setSnakesState(updated.state_json as typeof snakesState);
      } else if (updated.game_type === 'ludo' && updated.state_json?.tokens) {
        setLudoState(updated.state_json as LudoState);
      }
    });
    return () => {
      supabase.removeChannel(ch);
    };
  }, [room?.id]);

  // Bot auto-turn for Solo mode in Snakes & Ladders
  useEffect(() => {
    if (boardGame !== 'snakes' || room || snakesState.winnerSeat !== null || snakesState.turnSeat !== 1) return;
    const id = window.setTimeout(() => {
      const roll = Math.floor(Math.random() * 6) + 1;
      const move = applySnakeLadderMove(snakesState.positions[1], roll);
      const nextPos: [number, number] = [snakesState.positions[0], move.nextPos];
      setSnakesState({
        positions: nextPos,
        turnSeat: 0,
        lastRoll: roll,
        note:
          move.event === 'win'
            ? `Bot rolled ${roll} & reached 100!`
            : `Bot rolled ${roll} → square ${move.nextPos} (${move.event})`,
        winnerSeat: move.event === 'win' ? 1 : null,
      });
      if (move.event === 'win') {
        notifyFamilyGroupScoreboard(
          'Bot',
          `🐍 Snakes & Ladders: Bot reached #100 against ${userName || 'Player 1'}!`
        );
      }
    }, 650);
    return () => window.clearTimeout(id);
  }, [boardGame, room, snakesState]);

  // Bot auto-turn for Ludo Solo (`gold`)
  useEffect(() => {
    if (
      boardGame !== 'ludo' ||
      room ||
      ludoState.winner ||
      ludoState.activeColors[ludoState.turnColorIndex] !== 'gold'
    ) {
      return;
    }
    const id = window.setTimeout(() => {
      const roll = Math.floor(Math.random() * 6) + 1;
      const legal = getLegalLudoTokens(ludoState, 'gold', roll);
      if (legal.length === 0) {
        setLudoState((prev) => ({
          ...prev,
          turnColorIndex: (prev.turnColorIndex + 1) % prev.activeColors.length,
          lastNote: `Gold Bot rolled ${roll} — no legal token move.`,
        }));
      } else {
        setLudoState((prev) => applyLudoTokenMove(prev, 'gold', legal[0], roll));
      }
    }, 700);
    return () => window.clearTimeout(id);
  }, [boardGame, room, ludoState]);

  const handleHostRoom = async () => {
    try {
      const initial =
        boardGame === 'snakes' ? snakesState : createLudoInitialState(['emerald', 'gold']);
      const created = await createAuthoritativeGameRoom({
        gameType: boardGame,
        initialState: initial,
        playerName: userName || 'Player 1',
      });
      setRoom(created);
      setStatusMsg(`Room ${created.join_code} live — invite family with this code!`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Unable to host room.');
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const joined = await joinAuthoritativeGameRoom({
        joinCode,
        gameType: boardGame,
        playerName: userName || 'Player 2',
      });
      setRoom(joined);
      if (joined.game_type === 'snakes' && joined.state_json?.positions) {
        setSnakesState(joined.state_json as typeof snakesState);
      } else if (joined.game_type === 'ludo' && joined.state_json?.tokens) {
        setLudoState(joined.state_json as LudoState);
      }
      setStatusMsg(`Joined room ${joined.join_code}!`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Room not found.');
    }
  };

  const handleRollSnakes = async () => {
    if (snakesState.winnerSeat !== null) return;
    if (room && room.turn_user_id && room.turn_user_id !== userId) {
      setStatusMsg('Waiting for opponent turn...');
      return;
    }
    if (!room && snakesState.turnSeat !== 0) return;

    const mySeat = room ? room.players_json.find((p) => p.userId === userId)?.seat ?? 0 : 0;
    triggerDiceAnimation();
    const roll = Math.floor(Math.random() * 6) + 1;
    const move = applySnakeLadderMove(snakesState.positions[mySeat], roll);
    const nextPositions: [number, number] = [...snakesState.positions] as [number, number];
    nextPositions[mySeat] = move.nextPos;

    if (move.event === 'win') playWinSound();
    else playMoveSound();

    const nextState = {
      positions: nextPositions,
      turnSeat: mySeat === 0 ? 1 : 0,
      lastRoll: roll,
      note: `${userName || 'You'} rolled ${roll} → square ${move.nextPos} (${move.event})`,
      winnerSeat: move.event === 'win' ? mySeat : null,
    };
    setSnakesState(nextState);

    if (room) {
      const opp = room.players_json.find((p) => p.userId !== userId);
      const updated = await commitGameMove({
        room,
        nextState,
        nextTurnUserId: opp?.userId || room.turn_user_id,
        winnerId: nextState.winnerSeat !== null ? userId || 'win' : null,
      });
      setRoom(updated);
    }
  };

  const currentLudoColor = ludoState.activeColors[ludoState.turnColorIndex];
  const handleRollLudoDice = () => {
    if (ludoState.winner || rolledValue !== null) return;
    if (room && room.turn_user_id && room.turn_user_id !== userId) {
      setStatusMsg("Wait for opponent's Ludo turn.");
      return;
    }
    if (!room && currentLudoColor !== 'emerald') return;

    triggerDiceAnimation();
    const roll = Math.floor(Math.random() * 6) + 1;
    const legal = getLegalLudoTokens(ludoState, currentLudoColor, roll);
    if (legal.length === 0) {
      const nextState: LudoState = {
        ...ludoState,
        turnColorIndex: (ludoState.turnColorIndex + 1) % ludoState.activeColors.length,
        lastNote: `${currentLudoColor.toUpperCase()} rolled ${roll} — no legal token.`,
      };
      setLudoState(nextState);
      if (room) {
        const opp = room.players_json.find((p) => p.userId !== userId);
        commitGameMove({ room, nextState, nextTurnUserId: opp?.userId || null }).then(setRoom);
      }
      return;
    }
    setRolledValue(roll);
  };

  const handleSelectLudoToken = async (tokenIdx: number) => {
    if (rolledValue === null) return;
    const nextState = applyLudoTokenMove(ludoState, currentLudoColor, tokenIdx, rolledValue);
    if (nextState.winner) playWinSound();
    else playMoveSound();
    setLudoState(nextState);
    setRolledValue(null);

    if (room) {
      const samePlayerContinues =
        nextState.turnColorIndex === ludoState.turnColorIndex && !nextState.winner;
      const opp = room.players_json.find((p) => p.userId !== userId);
      const updated = await commitGameMove({
        room,
        nextState,
        nextTurnUserId: samePlayerContinues ? userId : opp?.userId || null,
        winnerId: nextState.winner ? userId || 'win' : null,
      });
      setRoom(updated);
    }
  };

  // Build 10x10 boustrophedon board (100 top-left -> 1 bottom-left)
  const snakeCells: number[] = [];
  for (let rowFromTop = 0; rowFromTop < 10; rowFromTop++) {
    const rank = 9 - rowFromTop;
    const base = rank * 10;
    for (let col = 0; col < 10; col++) {
      const num = rank % 2 === 0 ? base + col + 1 : base + (10 - col);
      snakeCells.push(num);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <button
            onClick={() => {
              setBoardGame('snakes');
              setRoom(null);
            }}
            className={`min-h-[44px] px-4 rounded-xl text-xs font-extrabold border ${
              boardGame === 'snakes'
                ? 'bg-[#22C55E] text-[#052e16] border-[#4ade80]'
                : 'bg-[#0c291b] text-[#cbead5] border-[#3f7e52]'
            }`}
          >
            🐍 Snakes &amp; Ladders
          </button>
          <button
            onClick={() => {
              setBoardGame('ludo');
              setRoom(null);
            }}
            className={`min-h-[44px] px-4 rounded-xl text-xs font-extrabold border ${
              boardGame === 'ludo'
                ? 'bg-[#22C55E] text-[#052e16] border-[#4ade80]'
                : 'bg-[#0c291b] text-[#cbead5] border-[#3f7e52]'
            }`}
          >
            🎲 Ludo (4-Token Classic)
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={handleHostRoom}
            className="min-h-[42px] px-3 rounded-xl bg-[#3B82F6] text-white text-xs font-extrabold flex items-center gap-1"
          >
            <Users className="w-3.5 h-3.5" /> Host Room
          </button>
          <form onSubmit={handleJoinRoom} className="flex gap-1">
            <input
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="Room Code"
              className="w-24 min-h-[42px] px-2.5 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-xs text-white uppercase"
            />
            <button type="submit" className="min-h-[42px] px-3 rounded-xl bg-[#F59E0B] text-[#052e16] font-extrabold text-xs">
              Join
            </button>
          </form>
        </div>
      </div>

      {statusMsg && <p className="text-xs font-bold text-[#86efac]">{statusMsg}</p>}

      {boardGame === 'snakes' ? (
        <div className="space-y-3">
          <LiveMatchScoreboard
            gameTitle="Snakes & Ladders"
            resetKey={room?.id || 'snakes'}
            player1={{
              name: room?.players_json?.[0]?.name || userName || 'Player 1',
              badge: 'Emerald Token',
              score: `#${snakesState.positions[0]}/100`,
              active: snakesState.turnSeat === 0,
            }}
            player2={{
              name: room?.players_json?.[1]?.name || (room ? 'Waiting Opponent' : 'Bot'),
              badge: 'Gold Token',
              score: `#${snakesState.positions[1]}/100`,
              active: snakesState.turnSeat === 1,
            }}
            winnerName={
              snakesState.winnerSeat !== null
                ? snakesState.winnerSeat === 0
                  ? room?.players_json?.[0]?.name || userName || 'Player 1'
                  : room?.players_json?.[1]?.name || 'Bot'
                : null
            }
          />
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl fp-glass-green p-3.5">
            <div>
              <p className="text-xs font-extrabold text-[#4ade80]">
                {snakesState.note}
              </p>
              <p className="text-[11px] text-[#cbead5]">
                🟢 P1: #{snakesState.positions[0]} • 🟡 {room ? 'P2' : 'Bot'}: #{snakesState.positions[1]}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleRollSnakes}
                disabled={snakesState.winnerSeat !== null || (!room && snakesState.turnSeat !== 0)}
                className="min-h-[48px] px-5 rounded-xl bg-[#F59E0B] text-[#052e16] font-extrabold text-sm flex items-center gap-1.5 disabled:opacity-50"
              >
                <Dices className="w-5 h-5" />
                {snakesState.lastRoll ? `Roll (${snakesState.lastRoll})` : 'Roll Dice'}
              </button>
              <button
                onClick={() =>
                  setSnakesState({
                    positions: [1, 1],
                    turnSeat: 0,
                    lastRoll: null,
                    note: 'New match — Roll Dice!',
                    winnerSeat: null,
                  })
                }
                className="w-12 h-12 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-[#cbead5] flex items-center justify-center"
                aria-label="Reset Snakes and Ladders"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-10 max-w-[460px] mx-auto border-4 border-[#15803d] rounded-2xl overflow-hidden bg-[#0c291b]">
            {snakeCells.map((num) => {
              const ladderTo = LADDERS_MAP[num];
              const snakeTo = SNAKES_MAP[num];
              const hasP1 = snakesState.positions[0] === num;
              const hasP2 = snakesState.positions[1] === num;
              return (
                <div
                  key={num}
                  className={`aspect-square border border-[#3f7e52]/40 p-0.5 flex flex-col items-center justify-between text-[9px] font-extrabold ${
                    ladderTo
                      ? 'bg-[#166534] text-[#fef08a]'
                      : snakeTo
                        ? 'bg-[#881337]/65 text-[#fda4af]'
                        : num % 2 === 0
                          ? 'bg-[#103624] text-[#cbead5]'
                          : 'bg-[#0c291b] text-[#86efac]'
                  }`}
                >
                  <span>{num}</span>
                  <div className="flex gap-0.5">
                    {hasP1 && <span className="w-3 h-3 rounded-full border border-white" style={{ backgroundColor: p1TokenColor }} />}
                    {hasP2 && <span className="w-3 h-3 rounded-full bg-[#fbbf24] border border-black" />}
                    {!hasP1 && !hasP2 && (ladderTo ? '🪜' : snakeTo ? '🐍' : null)}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="text-[#bae6fd] font-bold">Your Token Color:</span>
            {[
              { name: 'Peacock Blue', hex: '#38bdf8' },
              { name: 'Emerald', hex: '#4ade80' },
              { name: 'Ruby', hex: '#fb7185' },
              { name: 'Violet', hex: '#c084fc' },
            ].map((c) => (
              <button
                key={c.hex}
                type="button"
                onClick={() => setP1TokenColor(c.hex)}
                className={`px-2.5 py-1 rounded-full border text-[11px] font-bold flex items-center gap-1.5 ${
                  p1TokenColor === c.hex ? 'border-white text-white bg-[#0f3f58]' : 'border-[#1d6f8a] text-[#bae6fd]'
                }`}
              >
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: c.hex }} />
                {c.name}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <LiveMatchScoreboard
            gameTitle="Family Ludo"
            resetKey={room?.id || 'ludo'}
            player1={{
              name: room?.players_json?.[0]?.name || userName || 'Player 1',
              badge: 'Emerald Home',
              score: `${ludoState.tokens.emerald.filter((t) => t === 57).length}/4 Home`,
              active: currentLudoColor === 'emerald',
            }}
            player2={{
              name: room?.players_json?.[1]?.name || (room ? 'Waiting Opponent' : 'Opponent'),
              badge: 'Gold Home',
              score: `${ludoState.tokens.gold.filter((t) => t === 57).length}/4 Home`,
              active: currentLudoColor === 'gold',
            }}
            winnerName={
              ludoState.winner
                ? ludoState.winner === 'emerald'
                  ? room?.players_json?.[0]?.name || userName || 'Player 1'
                  : room?.players_json?.[1]?.name || 'Player 2'
                : null
            }
          />
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl fp-glass-green p-3.5">
            <div>
              <p className="text-xs font-extrabold text-[#4ade80]">{ludoState.lastNote}</p>
              <p className="text-[11px] text-[#cbead5]">
                Turn: <span className="uppercase text-[#fbbf24] font-bold">{currentLudoColor}</span>
                {rolledValue ? ` • Rolled ${rolledValue} — tap a highlighted token!` : ''}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleRollLudoDice}
                disabled={Boolean(ludoState.winner) || rolledValue !== null}
                className="min-h-[48px] px-5 rounded-xl bg-[#F59E0B] text-[#052e16] font-extrabold text-sm flex items-center gap-1.5 disabled:opacity-50"
              >
                <Dices className="w-5 h-5" />
                {rolledValue !== null ? `Pick Token (${rolledValue})` : 'Roll Ludo Dice'}
              </button>
              <button
                onClick={() => {
                  setLudoState(createLudoInitialState(['emerald', 'gold']));
                  setRolledValue(null);
                }}
                className="w-12 h-12 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-[#cbead5] flex items-center justify-center"
                aria-label="Reset Ludo"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Ludo King–style 4-Corner Classic Board + Color Selector */}
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="text-[#bae6fd] font-bold">Match Yards:</span>
            {(
              [
                ['emerald', 'gold'],
                ['sky', 'rose'],
                ['emerald', 'rose'],
                ['sky', 'gold'],
              ] as [LudoColor, LudoColor][]
            ).map((pair) => {
              const active = ludoPair[0] === pair[0] && ludoPair[1] === pair[1];
              return (
                <button
                  key={pair.join('-')}
                  type="button"
                  onClick={() => {
                    setLudoPair(pair);
                    setLudoState(createLudoInitialState(pair));
                    setRolledValue(null);
                  }}
                  className={`px-3 py-1 rounded-full border capitalize font-bold ${
                    active ? 'bg-[#22C55E] text-white border-[#38bdf8]' : 'bg-[#071e30] border-[#1d6f8a] text-[#bae6fd]'
                  }`}
                >
                  {pair[0]} vs {pair[1]}
                </button>
              );
            })}
          </div>

          <div className={`max-w-[360px] mx-auto aspect-square rounded-2xl border-4 border-[#fbbf24] bg-[#f8fafc] p-1.5 grid grid-cols-3 grid-rows-3 gap-1 shadow-2xl ${diceRolling ? 'ring-4 ring-[#2dd4bf]/60' : ''}`}>
            {(() => {
              const tokenDots = (globalTarget: number | null, homeTarget?: { color: LudoColor; step: number }) => {
                const here: { color: LudoColor; idx: number }[] = [];
                ludoState.activeColors.forEach((col) => {
                  ludoState.tokens[col].forEach((relPos, idx) => {
                    if (homeTarget && col === homeTarget.color && relPos === 50 + homeTarget.step) {
                      here.push({ color: col, idx });
                    } else if (globalTarget !== null && relPos >= 0 && relPos <= 50 && toGlobalTrackIndex(col, relPos) === globalTarget) {
                      here.push({ color: col, idx });
                    }
                  });
                });
                if (here.length === 0) return null;
                const fillMap: Record<LudoColor, string> = {
                  emerald: 'bg-[#16a34a] border-white',
                  gold: 'bg-[#eab308] border-[#422006]',
                  sky: 'bg-[#0284c7] border-white',
                  rose: 'bg-[#e11d48] border-white',
                };
                return (
                  <div className="flex flex-wrap items-center justify-center gap-0.5">
                    {here.map((t) => (
                      <span
                        key={`${t.color}-${t.idx}`}
                        className={`w-2.5 h-2.5 rounded-full border shadow transition-transform duration-300 scale-110 ${fillMap[t.color]}`}
                      />
                    ))}
                  </div>
                );
              };

              const topArmMap = (i: number): { g: number | null; h?: { color: LudoColor; step: number } } => {
                const r = Math.floor(i / 3);
                const c = i % 3;
                if (c === 0) return { g: 10 - r };
                if (c === 1) return r === 0 ? { g: 11 } : { g: null, h: { color: 'gold', step: r } };
                return { g: 12 + r };
              };
              const leftArmMap = (i: number): { g: number | null; h?: { color: LudoColor; step: number } } => {
                const r = Math.floor(i / 6);
                const c = i % 6;
                if (r === 0) return { g: c === 0 ? 51 : c - 1 };
                if (r === 1) return c === 0 ? { g: 50 } : { g: null, h: { color: 'emerald', step: c } };
                return { g: 49 - c };
              };
              const rightArmMap = (i: number): { g: number | null; h?: { color: LudoColor; step: number } } => {
                const r = Math.floor(i / 6);
                const c = i % 6;
                if (r === 0) return { g: 18 + c };
                if (r === 1) return c === 5 ? { g: 24 } : { g: null, h: { color: 'sky', step: 5 - c } };
                return { g: 30 - c };
              };
              const bottomArmMap = (i: number): { g: number | null; h?: { color: LudoColor; step: number } } => {
                const r = Math.floor(i / 3);
                const c = i % 3;
                if (c === 2) return { g: 31 + r };
                if (c === 1) return r === 5 ? { g: 37 } : { g: null, h: { color: 'rose', step: 5 - r } };
                return { g: 43 - r };
              };

              return (
                <>
                  <div className="rounded-xl bg-[#16a34a] p-2 grid grid-cols-2 gap-1.5 place-items-center border-2 border-[#052e16]">
                    {ludoState.tokens.emerald.map((pos, i) => (
                      <span key={i} className={`w-4 h-4 rounded-full border-2 border-white transition-all ${pos === -1 ? 'bg-[#4ade80] shadow' : 'bg-white/25'}`} />
                    ))}
                  </div>
                  <div className="rounded-lg bg-[#e2e8f0] grid grid-cols-3 grid-rows-6 gap-0.5 p-0.5 text-[8px] font-black text-[#0f172a]">
                    {Array.from({ length: 18 }).map((_, i) => {
                      const cell = topArmMap(i);
                      const tokens = tokenDots(cell.g, cell.h);
                      return (
                        <div key={i} className={`flex items-center justify-center rounded-sm ${i % 3 === 1 && i > 2 ? 'bg-[#facc15]' : 'bg-white'}`}>
                          {tokens || (i === 5 ? '★' : '')}
                        </div>
                      );
                    })}
                  </div>
                  <div className="rounded-xl bg-[#eab308] p-2 grid grid-cols-2 gap-1.5 place-items-center border-2 border-[#713f12]">
                    {ludoState.tokens.gold.map((pos, i) => (
                      <span key={i} className={`w-4 h-4 rounded-full border-2 border-white transition-all ${pos === -1 ? 'bg-[#fef08a] shadow' : 'bg-white/25'}`} />
                    ))}
                  </div>
                  <div className="rounded-lg bg-[#e2e8f0] grid grid-cols-6 grid-rows-3 gap-0.5 p-0.5 text-[8px] font-black text-[#0f172a]">
                    {Array.from({ length: 18 }).map((_, i) => {
                      const cell = leftArmMap(i);
                      const tokens = tokenDots(cell.g, cell.h);
                      return (
                        <div key={i} className={`flex items-center justify-center rounded-sm ${i >= 6 && i < 12 && i % 6 > 0 ? 'bg-[#22c55e]' : 'bg-white'}`}>
                          {tokens || (i === 1 ? '★' : '')}
                        </div>
                      );
                    })}
                  </div>
                  <div className="rounded-xl bg-gradient-to-br from-[#22c55e] via-[#facc15] to-[#0284c7] flex flex-col items-center justify-center text-[#061826] font-black text-xs shadow-inner">
                    <span>🏠</span>
                    <span>HOME</span>
                  </div>
                  <div className="rounded-lg bg-[#e2e8f0] grid grid-cols-6 grid-rows-3 gap-0.5 p-0.5 text-[8px] font-black text-[#0f172a]">
                    {Array.from({ length: 18 }).map((_, i) => {
                      const cell = rightArmMap(i);
                      const tokens = tokenDots(cell.g, cell.h);
                      return (
                        <div key={i} className={`flex items-center justify-center rounded-sm ${i >= 6 && i < 12 && i % 6 < 5 ? 'bg-[#0ea5e9]' : 'bg-white'}`}>
                          {tokens || (i === 16 ? '★' : '')}
                        </div>
                      );
                    })}
                  </div>
                  <div className="rounded-xl bg-[#e11d48] p-2 grid grid-cols-2 gap-1.5 place-items-center border-2 border-[#881337]">
                    {ludoState.tokens.rose.map((pos, i) => (
                      <span key={i} className={`w-4 h-4 rounded-full border-2 border-white transition-all ${pos === -1 ? 'bg-[#fda4af] shadow' : 'bg-white/25'}`} />
                    ))}
                  </div>
                  <div className="rounded-lg bg-[#e2e8f0] grid grid-cols-3 grid-rows-6 gap-0.5 p-0.5 text-[8px] font-black text-[#0f172a]">
                    {Array.from({ length: 18 }).map((_, i) => {
                      const cell = bottomArmMap(i);
                      const tokens = tokenDots(cell.g, cell.h);
                      return (
                        <div key={i} className={`flex items-center justify-center rounded-sm ${i % 3 === 1 && i < 15 ? 'bg-[#fb7185]' : 'bg-white'}`}>
                          {tokens || (i === 12 ? '★' : '')}
                        </div>
                      );
                    })}
                  </div>
                  <div className="rounded-xl bg-[#0284c7] p-2 grid grid-cols-2 gap-1.5 place-items-center border-2 border-[#0c4a6e]">
                    {ludoState.tokens.sky.map((pos, i) => (
                      <span key={i} className={`w-4 h-4 rounded-full border-2 border-white transition-all ${pos === -1 ? 'bg-[#7dd3fc] shadow' : 'bg-white/25'}`} />
                    ))}
                  </div>
                </>
              );
            })()}
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            {ludoState.activeColors.map((col) => {
              const legal =
                rolledValue !== null && col === currentLudoColor
                  ? getLegalLudoTokens(ludoState, col, rolledValue)
                  : [];
              const badgeStyle =
                col === 'emerald'
                  ? 'border-[#4ade80] bg-[#14532d]/80'
                  : 'border-[#fbbf24] bg-[#78350f]/55';
              return (
                <div key={col} className={`rounded-2xl border-2 p-4 space-y-3 ${badgeStyle}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold uppercase text-white">
                      {col} Tokens {col === currentLudoColor ? '• Active Turn' : ''}
                    </span>
                    {ludoState.winner === col && (
                      <span className="text-xs font-extrabold text-[#fbbf24] flex items-center gap-1">
                        <Trophy className="w-4 h-4" /> Winner!
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {ludoState.tokens[col].map((relPos, idx) => {
                      const canMove = legal.includes(idx);
                      const globalIdx = toGlobalTrackIndex(col, relPos);
                      const statusText =
                        relPos === -1
                          ? 'In Yard (needs 6)'
                          : relPos === 56
                            ? 'Finished!'
                            : relPos > 50
                              ? `Home Lane ${relPos - 50}/6`
                              : `Step ${relPos}/50 (Track #${globalIdx})`;
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={!canMove}
                          onClick={() => handleSelectLudoToken(idx)}
                          className={`min-h-[56px] p-2.5 rounded-xl text-left border transition-transform ${
                            canMove
                              ? 'bg-[#22C55E] text-[#052e16] border-white animate-pulse font-extrabold scale-[1.02]'
                              : 'bg-[#0c291b]/80 text-[#cbead5] border-[#3f7e52]/60'
                          }`}
                        >
                          <div className="text-xs font-extrabold">Token #{idx + 1}</div>
                          <div className="text-[10px] opacity-90">{statusText}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
