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
      {/* Subtle drifting highlight clouds */}
      <div className="pointer-events-none absolute -top-10 -left-10 w-44 h-44 rounded-full bg-[#86efac]/18 blur-2xl fp-animate-cloud" />
      <div className="pointer-events-none absolute top-2 right-6 w-28 h-28 rounded-full bg-[#fde047]/15 blur-xl fp-animate-float" />

      {/* Organic flowing bottom grass wave */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 120"
        preserveAspectRatio="none"
        className="pointer-events-none absolute bottom-0 left-0 w-[108%] h-10 sm:h-14 opacity-35 fp-animate-wave"
      >
        <path
          d="M0,64 C220,120 420,8 650,62 C880,116 1040,22 1200,58 L1200,120 L0,120 Z"
          fill="#052e16"
        />
      </svg>

      <div className="relative z-10">{children}</div>
    </section>
  );
}
