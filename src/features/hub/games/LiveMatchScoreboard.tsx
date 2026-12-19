import { useEffect, useState } from 'react';
import { Clock, Crown, Trophy } from 'lucide-react';
import { FAMILY_GROUP_ID, sendChatMessage } from '../../../services/chatService';

export interface ScoreboardPlayer {
  name: string;
  badge: string;
  score: string | number;
  active: boolean;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export async function notifyFamilyGroupScoreboard(
  senderName: string,
  text: string
): Promise<void> {
  try {
    await sendChatMessage({
      channelId: FAMILY_GROUP_ID,
      senderName: senderName || 'FamilyPlayer',
      message: text,
    });
  } catch {}
}

export default function LiveMatchScoreboard({
  gameTitle,
  player1,
  player2,
  winnerName,
  resetKey,
}: {
  gameTitle: string;
  player1: ScoreboardPlayer;
  player2: ScoreboardPlayer;
  winnerName?: string | null;
  resetKey?: string | number;
}) {
  const [p1Sec, setP1Sec] = useState(0);
  const [p2Sec, setP2Sec] = useState(0);

  useEffect(() => {
    setP1Sec(0);
    setP2Sec(0);
  }, [resetKey]);

  useEffect(() => {
    if (winnerName) return;
    const id = window.setInterval(() => {
      if (player1.active) setP1Sec((s) => s + 1);
      else if (player2.active) setP2Sec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [player1.active, player2.active, winnerName]);

  const cards = [
    { ...player1, sec: p1Sec },
    { ...player2, sec: p2Sec },
  ];

  return (
    <div className="rounded-2xl bg-[#071e30] border border-[#1d6f8a] p-3 space-y-2.5">
      <div className="flex items-center justify-between text-[11px] font-mono">
        <span className="font-extrabold text-[#2dd4bf] uppercase tracking-wider">
          {gameTitle} • LIVE SCOREBOARD
        </span>
        <span className="text-[#bae6fd]">
          {winnerName ? `🏆 Winner: ${winnerName}` : 'Auto-syncs to Family Group'}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {cards.map((p, idx) => {
          const isWinner = winnerName && winnerName === p.name;
          return (
            <div
              key={`${idx}-${p.name}`}
              className={`rounded-xl p-3 border transition ${
                isWinner
                  ? 'bg-[#0f3f58] border-[#fbbf24] ring-2 ring-[#fbbf24]/60'
                  : p.active && !winnerName
                    ? 'bg-[#0f3f58] border-[#38bdf8] ring-2 ring-[#38bdf8]/60 shadow-lg'
                    : 'bg-[#0b2f44]/65 border-[#1d6f8a]/60 opacity-80'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-xs font-extrabold text-white truncate flex items-center gap-1">
                  {isWinner ? (
                    <Trophy className="w-3.5 h-3.5 text-[#fbbf24] flex-shrink-0" />
                  ) : p.active && !winnerName ? (
                    <Crown className="w-3.5 h-3.5 text-[#38bdf8] flex-shrink-0" />
                  ) : null}
                  {p.name}
                </span>
                <span className="text-[10px] font-mono font-bold text-[#fbbf24] flex items-center gap-1 flex-shrink-0">
                  <Clock className="w-3 h-3" />
                  {formatClock(p.sec)}
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between">
                <span className="text-[10px] text-[#bae6fd]">{p.badge}</span>
                <span className="text-sm font-black text-[#2dd4bf] font-mono">{p.score}</span>
              </div>
              {p.active && !winnerName && (
                <div className="mt-1 text-[10px] font-extrabold text-[#38bdf8] uppercase tracking-wider animate-pulse">
                  ● Active Turn
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
