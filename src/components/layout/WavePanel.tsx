import type { ReactNode } from 'react';

interface WavePanelProps {
  children: ReactNode;
  className?: string;
  compact?: boolean;
}

export default function WavePanel({ children, className = '', compact = false }: WavePanelProps) {
  return (
    <section
      className={`relative overflow-hidden rounded-3xl fp-wave-hero text-white ${
        compact ? 'p-4 sm:p-5' : 'p-5 sm:p-7'
      } ${className}`}
    >
      {/* Krishna Peacock Feather (Mor Pankh) dancing gently beside welcome banner */}
      <div className="pointer-events-none absolute -top-10 -left-10 w-44 h-44 rounded-full bg-[#38bdf8]/20 blur-2xl fp-animate-cloud" />
      <div className="pointer-events-none absolute top-2 right-6 w-28 h-28 rounded-full bg-[#fbbf24]/20 blur-xl fp-animate-float" />
      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className="pointer-events-none absolute right-2 top-1 w-24 h-24 sm:w-28 sm:h-28 opacity-90 fp-animate-float drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)]"
      >
        <defs>
          <radialGradient id="morEye" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#0f172a" />
            <stop offset="38%" stopColor="#1d4ed8" />
            <stop offset="68%" stopColor="#14b8a6" />
            <stop offset="100%" stopColor="#fbbf24" />
          </radialGradient>
        </defs>
        {/* Quill stem */}
        <path d="M22,110 Q48,72 78,28" stroke="#fef08a" strokeWidth="3" strokeLinecap="round" fill="none" />
        {/* Feather barbs radiating */}
        <path d="M62,48 C34,36 22,58 42,76 C58,88 86,74 96,46 C104,24 88,10 68,18 C52,24 50,38 62,48 Z" fill="#0d9488" opacity="0.85" />
        <path d="M66,44 C46,36 38,54 52,68 C64,78 86,66 92,44 C96,28 84,18 68,24 Z" fill="#0ea5e9" opacity="0.85" />
        {/* Iridescent Mor Pankh eye */}
        <ellipse cx="75" cy="40" rx="18" ry="22" transform="rotate(24 75 40)" fill="url(#morEye)" stroke="#fde047" strokeWidth="1.5" />
        <ellipse cx="76" cy="39" rx="7" ry="10" transform="rotate(24 76 39)" fill="#061826" />
        <circle cx="74" cy="36" r="2.2" fill="#ffffff" opacity="0.85" />
      </svg>

      {/* Flowing peacock feather wave */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 120"
        preserveAspectRatio="none"
        className="pointer-events-none absolute bottom-0 left-0 w-[108%] h-10 sm:h-14 opacity-35 fp-animate-wave"
      >
        <path
          d="M0,64 C220,120 420,8 650,62 C880,116 1040,22 1200,58 L1200,120 L0,120 Z"
          fill="#04131f"
        />
      </svg>

      <div className="relative z-10">{children}</div>
    </section>
  );
}
