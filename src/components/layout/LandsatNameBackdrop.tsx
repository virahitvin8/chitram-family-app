import { useId } from 'react';

interface LandsatNameBackdropProps {
  name: string;
}

const SATELLITE_PALETTES = [
  ['#0ea5e9', '#10b981', '#0369a1', '#facc15'],
  ['#059669', '#2dd4bf', '#1d4ed8', '#a3e635'],
  ['#0284c7', '#14b8a6', '#047857', '#fde047'],
  ['#0891b2', '#22c55e', '#0f766e', '#fbbf24'],
];

/**
 * Renders the user's name in cutout Earth-from-space Landsat satellite texture
 * on a completely transparent background behind the Welcome avatar & banner.
 */
export default function LandsatNameBackdrop({ name }: LandsatNameBackdropProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const clean = (name || 'FAMILY').toUpperCase().replace(/[^A-Z0-9 ]/g, '').trim() || 'FAMILY';
  const letters = clean.slice(0, 12).split('');

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center sm:justify-end overflow-hidden px-3 opacity-35 select-none"
    >
      <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-1.5">
        {letters.map((ch, idx) => {
          if (ch === ' ') return <span key={idx} className="w-3" />;
          const pal = SATELLITE_PALETTES[idx % SATELLITE_PALETTES.length];
          const patId = `landsat-pat-${uid}-${idx}`;
          return (
            <svg
              key={idx}
              viewBox="0 0 60 72"
              className="w-9 h-11 sm:w-12 sm:h-14 drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]"
            >
              <defs>
                <pattern id={patId} width="60" height="72" patternUnits="userSpaceOnUse">
                  <rect width="60" height="72" fill={pal[0]} />
                  {/* River meanders, coastal deltas & canyon ridges resembling NASA Landsat Earth tiles */}
                  <path
                    d={`M-5,${12 + (idx % 3) * 8} Q20,${4 + (idx % 2) * 14} 35,34 T65,${52 - (idx % 3) * 6} L65,72 L-5,72 Z`}
                    fill={pal[1]}
                    opacity="0.92"
                  />
                  <path
                    d={`M-5,${28 + (idx % 4) * 5} C18,18 32,48 65,24`}
                    stroke={pal[2]}
                    strokeWidth="6"
                    fill="none"
                    opacity="0.85"
                  />
                  <path
                    d={`M${8 + (idx % 5) * 4},0 Q28,36 ${48 - (idx % 3) * 6},72`}
                    stroke={pal[3]}
                    strokeWidth="2.5"
                    fill="none"
                    opacity="0.65"
                  />
                  <circle cx={18 + (idx * 7) % 28} cy={22 + (idx * 11) % 28} r="7" fill={pal[2]} opacity="0.45" />
                </pattern>
              </defs>
              <text
                x="30"
                y="58"
                textAnchor="middle"
                fontFamily="Georgia, 'Times New Roman', serif"
                fontWeight="900"
                fontSize="58"
                fill={`url(#${patId})`}
                stroke="#ffffff"
                strokeOpacity="0.35"
                strokeWidth="1.2"
              >
                {ch}
              </text>
            </svg>
          );
        })}
      </div>
    </div>
  );
}
