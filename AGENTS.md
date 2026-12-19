# FamilyPlayer — Shared Project Agent Rules

## Mission and Stack
- Upgrade the existing Chitram / FamilyPlayer application in place (`React 18 + TypeScript + Vite + Tailwind CSS + Lucide + Zustand + TanStack Query + Vidstack + hls.js + Swiper + Supabase + Capacitor Android/iOS + Capgo OTA`).
- Preserve working features and the existing Android upgrade path (`applicationId` / namespace `com.ngrk.chitram` and the existing release signing key identity). Do not rewrite the app into another framework without measured evidence and owner approval.
- Primary target: responsive ad-free-at-the-app-level family media, communication, stories, news, family map, TV Connect, and multiplayer games across Android APK, iOS, and PWA fallback.

## Hard Invariants
1. **Never proxy video bytes** through any backend server. Devices stream directly from authorized source URLs.
2. **Never commit secrets, keystores, or service keys** (`*.keystore`, `*.jks`, `*.p12`, `*.pem`, `.env*`, `SUPABASE_SERVICE_ROLE_KEY`, LiveKit/TURN/FCM server keys). Never expose privileged secrets in `VITE_*`, client code, or public artifacts.
3. **Never add** YouTube ad stripping, stream extraction, signature deciphering, PO-token generation, DRM bypass, audio/video separation, YouTube download scrapers (`NewPipeExtractor`, `yt-dlp`, `YTXTube`), or unsupported background playback.
4. **YouTube playback** uses official privacy-enhanced embeds (`youtube-nocookie.com`) and permitted YouTube Data API v3 / channel RSS feeds. FamilyPlayer has zero app-level ads; never misrepresent YouTube-served ads as removed.
5. **Respect YouTube API quotas:** check `youtube_search_cache` (6h TTL) before `search.list`; resolve known IDs/URLs via `videos.list` (or link normalization); use channel RSS for followed-channel feeds where supported. Search/browse works inside FamilyPlayer without requiring URL paste.
6. **Keep `base: './'`** in `vite.config.ts` for Capacitor `file://` and OTA bundle loading; never cache or proxy video streams inside Workbox.
7. **Only `http:` and `https:` URLs** may be persisted or opened. Validate hosts, redirects, and allow-lists before playing/opening external media or playlists. Keep external IPTV/playlist screening intact (`Little Kids` profile sees allow-listed items only).
8. **Server-side family isolation:** family membership, chat, calls, stories, Vault, games, and location sharing must enforce `auth.uid()` + server-side family membership via Supabase RLS and RPCs — never display names or client-only filters.
9. **Consent & calling boundaries:** location sharing is opt-in, family-scoped, time-limited, and revocable. Call initiation never bypasses explicit recipient accept/reject.
10. **Single version truth:** app version, Android `versionCode` / `versionName`, iOS `CFBundleShortVersionString` / `CFBundleVersion`, and OTA manifest version derive from unified version metadata without reusing or downgrading `versionCode`.
11. **Work cleanly when env vars are missing** via explicit local-demo safeguards or documented defaults without masquerading offline/local data as synchronized production data.
12. **Human approval gates:** schema/RLS changes on production, destructive data deletion, signing-key rotation, OTA trust-root changes, and billable third-party provisioning require explicit owner approval.
13. **Verification honesty:** a `typecheck` or `vite build` pass is not end-to-end verification. State exact commands run and distinguish compiled code from tested/device-verified behavior.

## Accessibility & User Experience
- Age brackets: Little Kids (`0–8`), Explorers (`8–16`), Youth & Tech (`16–25`), Adults (`25–45`), Seniors (`45–80`).
- Minimum tap target `>= 48x48` (`>= 56px` primary buttons, `>= 64px` for Little Kids/Seniors), `>= 4.5:1` contrast, `prefers-reduced-motion` support, and clear English + Telugu i18n labels.

## Commands & Workflow
- `npm run dev` — start Vite dev server
- `npm run typecheck` — `tsc --noEmit`
- `npm run build` — `tsc --noEmit && vite build`
- `npm run test` — automated unit/rule tests
- `npm run mobile:sync` — `npm run build && npx cap sync android` (and `ios` where configured)
- Inspect `docs/DESIGN_SYSTEM.md` and `docs/FORENSIC_AUDIT.md` before editing `src/features/**`.
- Add forward-only SQL migrations (`supabase/migrations/00X_*.sql`); never mutate already-applied production SQL history silently.
- Benchmark `docs/AI_COLLABORATION.md` for bench interaction norms.
