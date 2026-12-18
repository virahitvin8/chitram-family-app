# FamilyPlayer — Agent Instructions

## Mission
Build **FamilyPlayer** (redeveloped from Chitram with seamless OTA conversion), a responsive family media, Live TV, learning, games, and Telegram/WhatsApp-style family chat hub (PWA + Capacitor Android APK), ages 0–80, zero app-level ads.

## Stack
React + TypeScript (strict) + Vite (`base: './'`) + Tailwind CSS + Lucide + Zustand + TanStack Query + `@vidstack/react` + `hls.js` + `swiper` + Supabase (metadata, chat & realtime) + Capacitor Android + `@capgo/capacitor-updater` (OTA updates).

## Commands
- `npm run dev` — start Vite dev server
- `npm run typecheck` — `tsc --noEmit`
- `npm run build` — `tsc --noEmit && vite build`
- `npm run mobile:sync` — `npm run build && npx cap sync android`

## Hard Invariants
1. **Never proxy video bytes** through any backend server. Stream directly from source to each client device.
2. **Never commit secrets or real API keys.** Use `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and optional `VITE_YOUTUBE_API_KEY` from `.env` (documented in `.env.example`).
3. **Never add** ad-stripping, signature decipherers, PO-token generators, DRM bypass, or YouTube download scrapers. YouTube plays only via `youtube-nocookie.com` embed. Download is enabled only for Family Vault direct/Drive items.
4. **Respect YouTube API quotas (June 2026 rules):** `search.list` is a separate 100 calls/day bucket. Always check `youtube_search_cache` (6h TTL) first; support URL/ID paste (`videos.list`); use channel RSS for followed channels (0 quota).
5. **Keep `base: './'`** in `vite.config.ts` for Capacitor `file://` and OTA bundle loading.
6. **Elder-friendly + kid-safe UX:** tap targets >= 48x48 (>= 56px on primary controls, >= 64px on Little Kids profile), labeled critical buttons, contrast >= 4.5:1, no pop-up clutter.
7. **Every external playlist/link** passes through the whitelist filter before display. Kids profiles show only allow-listed content.
8. **Works with missing Supabase env:** fall back to existing Chitram Supabase or local-demo mode (`localStorage`).
9. **Only `http:` and `https:` URLs** may be persisted or opened.
10. **Preserve Chitram APK upgrade path:** keep `applicationId "com.ngrk.chitram"` and release keystore so existing Chitram APK users upgrade seamlessly and receive automatic OTA updates from GitHub.
