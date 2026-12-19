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
      {/* Subtle drifting peacock plumage highlights & feather-eye aura */}
      <div className="pointer-events-none absolute -top-10 -left-10 w-44 h-44 rounded-full bg-[#38bdf8]/20 blur-2xl fp-animate-cloud" />
      <div className="pointer-events-none absolute top-2 right-6 w-28 h-28 rounded-full bg-[#fbbf24]/20 blur-xl fp-animate-float" />
      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className="pointer-events-none absolute -right-4 -top-4 w-32 h-32 opacity-20"
      >
        <ellipse cx="60" cy="60" rx="48" ry="34" fill="none" stroke="#2dd4bf" strokeWidth="2.5" />
        <ellipse cx="60" cy="60" rx="32" ry="22" fill="none" stroke="#fbbf24" strokeWidth="2.5" />
        <circle cx="60" cy="60" r="11" fill="#0ea5e9" />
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
