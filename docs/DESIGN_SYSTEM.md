# FamilyPlayer — Living Green Design System (`src/styles/tokens.css` & `src/styles/cartoon.css`)

## Palette & Contrast Tokens
| Token | Value | Purpose | Contrast Guarantee |
|---|---|---|---|
| `--fp-bg` | `#052e16` | Deep forest canvas | Base canvas |
| `--fp-bg-soft` | `#0c291b` | Secondary wave & sheet surface | High depth separation |
| `--fp-surface` | `#103624` | Primary cards / glass containers | `#f8fafc` > `11:1` contrast |
| `--fp-surface-soft` | `#164730` | Hover / secondary cards | `#f8fafc` > `9:1` contrast |
| `--fp-border` | `#3f7e52` | Card dividers & wave contours | Crisp organic edges |
| `--fp-grass` | `#22c55e` | Positive CTA & active tabs | Uses `--fp-on-grass: #052e16` dark text (`> 6:1`) |
| `--fp-grass-light` | `#4ade80` | Focus ring & badges | Accessible active ring |
| `--fp-gold` | `#fbbf24` | Announcements / Astra SOS badges | High visibility |
| `--fp-danger` | `#e11d48` | Hangup / delete destructive actions (`.fp-danger`) | Distinct from brand |
| `--fp-text` | `#f8fafc` | Primary copy | WCAG AAA on surface |
| `--fp-text-muted` | `#cbead5` | Supporting metadata | WCAG AA+ on dark greens |

## Bundled Offline Typography (100% Zero-CDN)
- Latin & numeric UI: `@fontsource/inter` (`400`, `600`, `700` `.woff2` precached by Workbox).
- Telugu & mixed script: `@fontsource/noto-sans-telugu` (`400`, `600`, `700` `.woff2` precached locally) with `line-height: 1.55` on `:lang(te)` and `.fp-telugu-text`.
- Scale classes defined in `src/styles/tokens.css`: `.fp-type-display`, `.fp-type-title`, `.fp-type-section`.

## Motion, Accessibility & Charts
- Primary touch targets enforce `min-h-[48px]` (`>= 48x48 px`), rising to `>= 56px`–`64px` on onboarding/gate controls.
- Motion tokens (`--fp-motion-fast: 160ms`, `--fp-motion-normal: 220ms`) and floating waves respect both OS `prefers-reduced-motion: reduce` and Settings Quiet Mode (`[data-reduced-motion="true"]`).
- Data visualization (`AdminDashboardPage.tsx`) uses Recharts (`--fp-chart-1..4`, `--fp-chart-grid`) displaying measured room counts with explicit axis scales and units (`count`), never invented metrics.
