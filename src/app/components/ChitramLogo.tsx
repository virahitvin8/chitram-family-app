import { useId } from "react";

// ─── CHITRAM MAGIC LOGO ───────────────────────────────────────────────────────
// Matches image-2.png: cosmic "C" film reel, gold + navy, live animations

export default function ChitramLogo({ size = 44, spin = false }: { size?: number; spin?: boolean }) {
  const raw = useId();
  const id = raw.replace(/:/g, ""); // safe for SVG IDs

  // Point on circle at angle α (degrees CW from 12 o'clock)
  const pt = (r: number, α: number) => ({
    x: 100 + r * Math.sin((α * Math.PI) / 180),
    y: 100 - r * Math.cos((α * Math.PI) / 180),
  });

  // 4-point sparkle star path
  const sparkPath = (x: number, y: number, R: number) => {
    const r = R * 0.15;
    return [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
      const angle = (i * 45 - 90) * (Math.PI / 180);
      const len = i % 2 === 0 ? R : r;
      return `${i === 0 ? "M" : "L"} ${(x + len * Math.cos(angle)).toFixed(2)} ${(y + len * Math.sin(angle)).toFixed(2)}`;
    }).join(" ") + " Z";
  };

  // C arc: from 55° to 305° CW from top (250° arc, opening right)
  const filmHoles = Array.from({ length: 12 }, (_, k) => {
    const α = 55 + k * (250 / 11);
    return { α, outer: pt(91, α), inner: pt(69, α) };
  });

  const stars = [
    { x: 168, y: 27,  R: 10, color: "#fff9d4", delay: 0 },
    { x: 22,  y: 34,  R: 8,  color: "#c8e8ff", delay: 0.5 },
    { x: 174, y: 173, R: 9,  color: "#fff9d4", delay: 1.0 },
    { x: 18,  y: 170, R: 7,  color: "#a0ccff", delay: 1.5 },
    { x: 100, y: 8,   R: 7,  color: "#fff9d4", delay: 0.8 },
    { x: 55,  y: 60,  R: 5,  color: "#c8e8ff", delay: 0.3 },
    { x: 152, y: 52,  R: 4,  color: "#fff5a0", delay: 1.2 },
    { x: 48,  y: 148, R: 4,  color: "#a0ccff", delay: 0.7 },
  ];

  const bgDots = [
    { x:72,y:18 },{ x:130,y:15 },{ x:172,y:50 },{ x:188,y:100 },
    { x:178,y:150 },{ x:145,y:186 },{ x:100,y:192 },{ x:55,y:186 },
    { x:22,y:150 },{ x:12,y:100 },{ x:22,y:50 },{ x:55,y:18 },
    { x:118,y:28 },{ x:38,y:70 },{ x:30,y:132 },{ x:166,y:132 },
    { x:162,y:70 },{ x:82,y:178 },{ x:65,y:40 },{ x:142,y:40 },
  ];

  const cStart = pt(80, 55);
  const cEnd   = pt(80, 305);

  return (
    <svg width={size} height={size} viewBox="0 0 200 200" fill="none"
      xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Chitram logo">
      <defs>
        <radialGradient id={`${id}bg`} cx="50%" cy="50%" r="50%">
          <stop offset="0%"   stopColor="#0d1b4b" />
          <stop offset="65%"  stopColor="#090e28" />
          <stop offset="100%" stopColor="#07091a" />
        </radialGradient>

        <linearGradient id={`${id}gold`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%"   stopColor="#ffe8a0" />
          <stop offset="30%"  stopColor="#f0b429" />
          <stop offset="70%"  stopColor="#f0b429" />
          <stop offset="100%" stopColor="#c8820a" />
        </linearGradient>

        <radialGradient id={`${id}neb`} cx="35%" cy="50%" r="75%">
          <stop offset="0%"   stopColor="#7090ff" stopOpacity="0.55" />
          <stop offset="45%"  stopColor="#3050bb" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#07091a"  stopOpacity="0" />
        </radialGradient>

        <radialGradient id={`${id}gem`} cx="30%" cy="25%" r="70%">
          <stop offset="0%"   stopColor="#fffbea" />
          <stop offset="40%"  stopColor="#f0b429" />
          <stop offset="100%" stopColor="#7a5000" />
        </radialGradient>

        <filter id={`${id}cGlow`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <filter id={`${id}sGlow`} x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="3.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <filter id={`${id}soft`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.5" />
        </filter>

        <style>{`
          @keyframes ${id}pulse {
            0%,100%{opacity:.45} 50%{opacity:1}
          }
          @keyframes ${id}nebula {
            0%,100%{opacity:.55;transform:scale(1)} 50%{opacity:.9;transform:scale(1.05)}
          }
          @keyframes ${id}twinkle0 {
            0%,100%{opacity:.15;transform:scale(.6)} 50%{opacity:1;transform:scale(1.15)}
          }
          @keyframes ${id}twinkle1 {
            0%,100%{opacity:.25;transform:scale(.7)} 60%{opacity:1;transform:scale(1.1)}
          }
          @keyframes ${id}twinkle2 {
            0%,100%{opacity:.1;transform:scale(.5)} 40%{opacity:.9;transform:scale(1.2)}
          }
          @keyframes ${id}ring {
            from{transform:rotate(0deg)} to{transform:rotate(360deg)}
          }
          @keyframes ${id}ringR {
            from{transform:rotate(0deg)} to{transform:rotate(-360deg)}
          }
          @keyframes ${id}gemPulse {
            0%,100%{opacity:.9} 50%{opacity:1;filter:brightness(1.3)}
          }
          @keyframes ${id}dotField {
            0%,100%{opacity:.2} 50%{opacity:.6}
          }
        `}</style>
      </defs>

      {/* Cosmic background */}
      <circle cx="100" cy="100" r="99" fill={`url(#${id}bg)`} />
      <circle cx="100" cy="100" r="98" stroke="#f0b429" strokeWidth="0.6" opacity="0.25" />
      <circle cx="100" cy="100" r="94" stroke="#4060cc" strokeWidth="0.4" opacity="0.2" />

      {/* Star field */}
      {bgDots.map((d, i) => (
        <circle key={`bd${i}`} cx={d.x} cy={d.y}
          r={0.6 + (i % 4) * 0.35}
          fill={i % 3 === 0 ? "#a0c8ff" : "#ffffff"}
          opacity={0.15 + (i % 5) * 0.08}
          style={{
            animation: `${id}twinkle${i%3} ${2.2 + i*0.28}s ease-in-out infinite ${i*0.15}s`,
            transformOrigin: `${d.x}px ${d.y}px`,
          }}
        />
      ))}

      {/* Nebula glow */}
      <ellipse cx="68" cy="100" rx="60" ry="68"
        fill={`url(#${id}neb)`}
        style={{
          animation: `${id}nebula 4s ease-in-out infinite`,
          transformOrigin: "68px 100px",
        }}
      />
      <ellipse cx="75" cy="100" rx="38" ry="42"
        fill="#f0b429" fillOpacity="0.07"
        style={{ animation: `${id}pulse 5s ease-in-out infinite 1s` }}
      />

      {/* Outer rotating ring */}
      <g style={{
        animation: spin ? `${id}ring 12s linear infinite` : `${id}ring 40s linear infinite`,
        transformOrigin: "100px 100px",
      }}>
        {Array.from({ length: 24 }, (_, i) => {
          const p = pt(96, i * 15);
          return (
            <circle key={`or${i}`} cx={p.x} cy={p.y}
              r={i % 3 === 0 ? 1.4 : 0.7}
              fill={i % 6 === 0 ? "#f0b429" : "#6080cc"}
              opacity={i % 3 === 0 ? 0.7 : 0.3}
            />
          );
        })}
      </g>

      {/* Counter-rotating inner ring */}
      <g style={{
        animation: `${id}ringR ${spin ? "20s" : "60s"} linear infinite`,
        transformOrigin: "100px 100px",
      }}>
        {Array.from({ length: 16 }, (_, i) => {
          const p = pt(86, i * 22.5 + 11);
          return (
            <circle key={`ir${i}`} cx={p.x} cy={p.y}
              r={0.6} fill="#a0c8ff" opacity="0.25"
            />
          );
        })}
      </g>

      {/* THE GRAND C */}
      <path
        d={`M ${cStart.x.toFixed(1)} ${cStart.y.toFixed(1)} A 80 80 0 1 0 ${cEnd.x.toFixed(1)} ${cEnd.y.toFixed(1)}`}
        stroke="#4080ff" strokeWidth="36" strokeLinecap="round" fill="none"
        opacity="0.18" filter={`url(#${id}soft)`}
        style={{ animation: `${id}pulse 5s ease-in-out infinite` }}
      />
      <path
        d={`M ${cStart.x.toFixed(1)} ${cStart.y.toFixed(1)} A 80 80 0 1 0 ${cEnd.x.toFixed(1)} ${cEnd.y.toFixed(1)}`}
        stroke="#f0b429" strokeWidth="24" strokeLinecap="round" fill="none"
        opacity="0.22" filter={`url(#${id}soft)`}
        style={{ animation: `${id}pulse 5s ease-in-out infinite 0.6s` }}
      />
      <path
        d={`M ${cStart.x.toFixed(1)} ${cStart.y.toFixed(1)} A 80 80 0 1 0 ${cEnd.x.toFixed(1)} ${cEnd.y.toFixed(1)}`}
        stroke={`url(#${id}gold)`} strokeWidth="16" strokeLinecap="round" fill="none"
        filter={`url(#${id}cGlow)`}
      />
      <path
        d={`M ${cStart.x.toFixed(1)} ${cStart.y.toFixed(1)} A 80 80 0 1 0 ${cEnd.x.toFixed(1)} ${cEnd.y.toFixed(1)}`}
        stroke="white" strokeWidth="2.5" strokeLinecap="round" fill="none"
        opacity="0.3"
      />

      {/* Film sprocket holes */}
      {filmHoles.map((h, i) => (
        <g key={`fh${i}`}>
          <rect
            x={h.outer.x - 2.2} y={h.outer.y - 1.8}
            width={4.4} height={3.6} rx={1}
            fill="#07091a" stroke="#f0b429" strokeWidth="0.4" strokeOpacity="0.5"
            transform={`rotate(${h.α}, ${h.outer.x}, ${h.outer.y})`}
          />
          <rect
            x={h.inner.x - 2.2} y={h.inner.y - 1.8}
            width={4.4} height={3.6} rx={1}
            fill="#07091a" stroke="#f0b429" strokeWidth="0.4" strokeOpacity="0.5"
            transform={`rotate(${h.α}, ${h.inner.x}, ${h.inner.y})`}
          />
        </g>
      ))}

      {/* Sparkle stars */}
      {stars.map((s, i) => (
        <g key={`sp${i}`}
          style={{
            animation: `${id}twinkle${i%3} ${1.8+i*0.4}s ease-in-out infinite ${s.delay}s`,
            transformOrigin: `${s.x}px ${s.y}px`,
          }}>
          <circle cx={s.x} cy={s.y} r={s.R * 0.9}
            fill={s.color} opacity="0.25"
            filter={`url(#${id}sGlow)`} />
          <path d={sparkPath(s.x, s.y, s.R)} fill={s.color}
            filter={`url(#${id}sGlow)`} />
          <circle cx={s.x} cy={s.y} r={s.R * 0.12} fill="white" opacity="0.9" />
        </g>
      ))}

      {/* Lens flare dots */}
      {[80, 115, 155, 200, 245, 280].map((α, i) => {
        const p = pt(80, α);
        return (
          <circle key={`lf${i}`} cx={p.x} cy={p.y}
            r={[2, 1.4, 1, 1.4, 1, 1.8][i]}
            fill="white"
            opacity={[0.65, 0.45, 0.3, 0.45, 0.3, 0.55][i]}
          />
        );
      })}

      {/* Central gemstone */}
      <circle cx="100" cy="100" r="22" fill="#f0b429" opacity="0.12"
        filter={`url(#${id}soft)`} />
      <circle cx="100" cy="100" r="16" fill="none"
        stroke="#f0b429" strokeWidth="1.2" opacity="0.5" />
      <circle cx="100" cy="100" r="11" fill={`url(#${id}gem)`}
        style={{ animation: `${id}gemPulse 3s ease-in-out infinite` }}
      />
      <line x1="100" y1="89" x2="100" y2="111" stroke="white" strokeWidth="0.8" opacity="0.25" />
      <line x1="89" y1="100" x2="111" y2="100" stroke="white" strokeWidth="0.8" opacity="0.25" />
      <line x1="92" y1="92" x2="108" y2="108" stroke="white" strokeWidth="0.5" opacity="0.15" />
      <line x1="108" y1="92" x2="92" y2="108" stroke="white" strokeWidth="0.5" opacity="0.15" />
      <ellipse cx="96" cy="96" rx="3.5" ry="2.5" fill="white" opacity="0.6"
        transform="rotate(-30, 96, 96)" />
      <circle cx="100" cy="100" r="3.5" fill="#fffbea" opacity="0.95" />
      <circle cx="100" cy="100" r="1.5" fill="white" />
    </svg>
  );
}
