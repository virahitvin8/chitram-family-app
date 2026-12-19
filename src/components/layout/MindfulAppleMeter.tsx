import { useId } from 'react';

interface MindfulAppleMeterProps {
  scrollCount: number;
  dailyBudget?: number;
}

/**
 * Transparent whiteboard paper-sketch Apple indicator placed near the top notch
 * that fills progressively from 0% to 100% sparkling red as the user scrolls short feeds.
 */
export default function MindfulAppleMeter({ scrollCount, dailyBudget = 20 }: MindfulAppleMeterProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const pct = Math.min(100, Math.round((Math.max(0, scrollCount) / dailyBudget) * 100));
  const fillTopY = 58 - (pct / 100) * 44; // sweeps cleanly upward inside the apple contour

  return (
    <div
      className="pointer-events-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/25 shadow-lg"
      title={`Mindful Scroll Meter: ${scrollCount} scrolls (${pct}%)`}
    >
      <svg viewBox="0 0 64 64" className="w-7 h-7 overflow-visible">
        <defs>
          <clipPath id={`apple-fill-${uid}`}>
            <rect x="0" y={fillTopY} width="64" height={64 - fillTopY} className="transition-all duration-300" />
          </clipPath>
          <radialGradient id={`apple-shine-${uid}`} cx="35%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#fca5a5" />
            <stop offset="55%" stopColor="#ef4444" />
            <stop offset="100%" stopColor="#b91c1c" />
          </radialGradient>
        </defs>
        {/* Stem & leaf in whiteboard black-and-white sketch style */}
        <path d="M32 14 C33 8, 37 5, 40 4" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        <path d="M33 10 C38 6, 46 8, 46 13 C41 15, 36 14, 33 10 Z" fill="none" stroke="#ffffff" strokeWidth="1.8" />
        {/* Red filling layer clipped to scroll % */}
        <path
          d="M32 17 C24 12, 11 16, 11 31 C11 47, 21 58, 28 58 C30 58, 31 56, 32 56 C33 56, 34 58, 36 58 C43 58, 53 47, 53 31 C53 16, 40 12, 32 17 Z"
          fill={`url(#apple-shine-${uid})`}
          clipPath={`url(#apple-fill-${uid})`}
        />
        {/* Crisp transparent whiteboard sketch outline */}
        <path
          d="M32 17 C24 12, 11 16, 11 31 C11 47, 21 58, 28 58 C30 58, 31 56, 32 56 C33 56, 34 58, 36 58 C43 58, 53 47, 53 31 C53 16, 40 12, 32 17 Z"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.5"
          strokeDasharray="3 1"
        />
        {pct >= 25 && <circle cx="22" cy="28" r="2.2" fill="#ffffff" opacity="0.85" />}
      </svg>
      <div className="text-left leading-none">
        <span className="text-[10px] font-black text-white block">{pct}%</span>
        <span className="text-[9px] text-[#fca5a5] font-bold">{scrollCount} swipes</span>
      </div>
    </div>
  );
}
