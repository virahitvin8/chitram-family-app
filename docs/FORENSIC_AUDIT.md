# FamilyPlayer — Phase 0 Forensic Repository Audit

- **Target repo:** `https://github.com/virahitvin8/chitram-family-app`
- **Audited commit:** `dda4306` (`chitram-family-app`)
- **Working tree state before this file:** clean except modified root `AGENTS.md` (`# xcW — The Bench`) and untracked `src/app/components/NotificationPanel.tsx`
- **Verification checks run on `dda4306`:**
  - `npm run typecheck` (`tsc --noEmit`): exited `0`.
  - `npm run build` (`tsc --noEmit && vite build`): exited `0` (dist built in 4.74s; `dist/assets/index-fkoJLd79.js` emitted as a single 1,529.91 kB JS bundle with Vite chunk-size warning).

---

## 1. Confirmed Stack, Build & Version Discrepancies

| Area | Verified Source Evidence | Audit Consequence |
|---|---|---|
| App stack | React (`18.3.1`), TypeScript, Vite (`6.3.5`), Tailwind v4 (`@tailwindcss/vite`), Zustand, TanStack Query, Supabase JS (`src/lib/supabase.ts`), Lucide, Motion, Swiper (`^14.5.0`), `hls.js` (`^1.7.5`), `@vidstack/react` (`^1.15.7`), Leaflet (`^1.9.4`) | Keep React + Vite + Tailwind + Supabase architecture and upgrade cleanly in place. |
| React dependency placement | `package.json` L95-106 places `react` and `react-dom` in optional `peerDependencies` rather than `dependencies` | Move `react` and `react-dom` to `dependencies`. |
| Capacitor major-version skew | `package.json` L82-83 uses `@capacitor/cli: "^7.6.6"` alongside `@capacitor/core` and `@capacitor/android` `^8.4.0` | Align CLI and native packages on the same supported Capacitor v8 major before adding iOS or native plugins. |
| Platforms present | `android/` and web/PWA (`vite-plugin-pwa`, `public/manifest.webmanifest`) exist; no `ios/` or native `macos/` project directory exists | iOS requires `@capacitor/ios` (`npx cap add ios`) and macOS hardware/build pipeline; macOS desktop is PWA-first unless Tauri is chosen. |
| Version mismatches | `android/app/build.gradle` L9-10 hardcodes `versionCode 3` and `versionName "3.0.0"`; `src/app/constants.ts` L4 falls back to `"3.0.26"`; `.github/workflows/build-apk.yml` L32 injects `VITE_APP_VERSION=3.0.${{ github.run_number }}`; owner tested `v3.0.28` | Separate `native_version` (`versionCode` + `versionName`) from `ota_version` so native APK upgrades (permissions, `MainActivity`, Media3) cannot be confused with JS-only OTA updates. |
| Bundle size & startup lag | `vite build` produces one main chunk `dist/assets/index-fkoJLd79.js` (`1,529.91 kB` / `456.24 kB` gzip) with 1,926-line `FunHubPage.tsx` loaded statically in `src/app/App.tsx` | Lazy-load routes/tabs and heavy modules (`FunHubPage`, `FamilyMapPage`/Leaflet, player codecs) to eliminate cold-start and resume lag. |

---

## 2. P0 — Security, Signing, and Multi-Family Privacy Issues

1. **Signing material & build secrets in tracked files (`P0`)**
   - `android/app/chitram-release.keystore` is committed in the repository, and release keystore credentials appear directly in `android/app/build.gradle` L19-26.
   - `.gitignore` does not exclude `*.keystore`, `*.jks`, `*.p12`, or `*.pem`.
   - `src/lib/supabase.ts` L4-6 embeds `DEFAULT_SUPABASE_URL` and `DEFAULT_SUPABASE_ANON_KEY`, which `.github/workflows/build-apk.yml` L109-133 uses in CI to create storage buckets and upsert `app_config`.
   - **Action gate:** Preserve `applicationId "com.ngrk.chitram"` and the existing keystore signing identity (after verifying Play App Signing / encrypted backup) while moving keystore passwords to CI secrets and scrubbing tracked signing material with explicit owner approval.
2. **`capacitor.config.json` enables global cleartext (`P0`)**
   - `capacitor.config.json` L23-25 configures `"server": { "cleartext": true }`. Restrict cleartext to explicit local development profiles only.
3. **Permissive RLS policies & client-writable OTA configuration (`P0`)**
   - `supabase/migrations/002_familyplayer_chat_ota.sql` L29-94 defines `USING (true)` / `WITH CHECK (true)` policies on `chat_messages` (read/insert/update), `family_users` (read/insert/update), and `app_config` (read/insert/update).
   - `supabase_setup.sql` L38-44 defines `USING (true)` / `WITH CHECK (true)` policies on `movies` (select/insert/delete/update) and `requests` (select/insert/update).
   - `src/services/otaService.ts` L71-88 reads `ota_bundle_url` and `ota_version` from `app_config` — because any client can currently write `app_config`, OTA target URLs are not trust-locked, and Capgo updates lack server-verified manifest signatures/hashes from a locked source.
   - `supabase/migrations/001_init.sql` L104 sets `members_insert_self` to `WITH CHECK (auth.uid() = user_id)`, which does not restrict direct `room_members` inserts without invite-code proof if a client bypasses `join_room_by_code()`.
4. **Legacy global tables & client-side filtering instead of multi-family isolation (`P0`)**
   - `src/services/chatService.ts` L10-27 & L77-100 reads/writes global `chat_messages` (`channel_id = 'family_group'` or `'dm:{a}__{b}'`) keyed on display names rather than `auth.uid()` + `room_id`, relying only on client-side `isChannelForUser()`.
   - `src/services/profilePersistenceService.ts` L57-85 upserts into global `family_users` with `onConflict: 'name'`.
   - `src/services/vaultService.ts` L9-27 defaults room code locally to `'NGRK-FAMILY'` while querying legacy unscoped `movies` instead of consistently reading/writing `family_rooms` + `media_items`.
   - `src/features/map/FamilyMapPage.tsx` reads global `family_users` coordinates and exposes `FALLBACK_CITIES` city coordinates (`Hyderabad, IN`, `Bengaluru, IN`, etc.) instead of opt-in same-room live location with freshness expiry.
   - `src/features/shorts/ShortsPage.tsx` L55-87 and `src/app/components/ReelUploader.tsx` L67-76 use global `reels` table/storage bucket with no `room_id` scope and no 7-day automated lifecycle cleanup.

---

## 3. P1 — Root Causes of User-Reported `v3.0.28` Failures

1. **Voice / Video Calling & "Permission Denied"**
   - `src/services/webrtcService.ts` L21-23 configures only `stun:stun.l.google.com:19302` with zero TURN relays (breaks across symmetric NAT / carrier CGNAT mobile networks).
   - Signaling uses `supabase.channel('fp_call_' + channelId)` inside `ChatPage.tsx`: if the recipient is on another tab (`Home`, `Live TV`), another DM, backgrounded, or closed, the SDP offer never arrives (`ChatPage.tsx` never mounts the listener), and `acceptCall()` in `webrtcService.ts` L212 fires `onCallConnected()` before ICE/DTLS finishes connecting.
   - `android/app/src/main/java/com/ngrk/chitram/MainActivity.java` L28-33 overwrites Capacitor's `WebChromeClient` with a bare `new WebChromeClient()` solely for `onPermissionRequest`, which drops Capacitor's default file chooser (`onShowFileChooser`), geolocation permission handler (`onGeolocationPermissionsShowPrompt`), and video fullscreen handler (`onShowCustomView`). Additionally, JS-only OTA updates do not deliver native `MainActivity.java` or `AndroidManifest.xml` changes to phones still running older base APKs.
2. **Movies Playback, Download & VLC Handoff Failures**
   - `src/components/player/UniversalPlayer.tsx` L134-139 catches all HTML5 `<video>` errors with one generic string (`"Unable to play this video in the built-in player. Try Download or Open in External Player below."`), giving zero diagnosis for unsupported codecs (MKV/HEVC/AC3 in Chromium WebView), expired URLs, HTTP 403/404, or CORS/range blocks.
   - `src/components/player/ExternalFallbackBar.tsx` L21-28 triggers VLC via `window.location.href = 'intent:...'`, which Capacitor's `WebViewClient` can drop or ignore cleanly rather than invoking a native launcher/intent plugin with fallback detection.
   - `src/services/downloadService.ts` marks entries completed (`location: 'device'` / `'browser'`) immediately after calling `window.open(..., '_system')` or triggering an anchor click without verifying actual bytes written or download status.
   - `src/app/components/MovieRulzGrabber.tsx` still exists in the source tree.
3. **Design System Split & Settings**
   - Onboarding/splash/loaders moved toward green cartoon styling while signed-in views (`AppShell.tsx`, `HomePage.tsx`, `YouTubePage.tsx`, `SettingsPage.tsx`, `FunHubPage.tsx`) remain on dark `#0B0B0F` / `#16161D` / `#E50914` surfaces (`docs/DESIGN_SYSTEM.md`).
   - `SettingsPage.tsx` has no **Sign Out** button (`localStorage` + `supabase.auth.signOut()` + active room reset).
4. **Fun Hub Multiplayer & Games (`1,926` lines in `FunHubPage.tsx`)**
   - Seven single-device games sit inline in one 1,926-line component; `multiplayerGameService.ts` sends unvalidated client broadcast events (`rps`, `country`, `math`, `trivia`, `snakes`, `ludo`) with no reconnection state sync, no `chess.js` legality engine wired into Chess rooms, and no custom-photo cropping + turn-synced jigsaw board for Mona Lisa / photo puzzles.

---

## 4. Platform & Policy Boundaries Relevant to the Request

- **YouTube playback & ad controls:** YouTube ads are controlled by YouTube's official embed/player runtime. FamilyPlayer will ship with zero app-level ads and use `youtube-nocookie.com` / YouTube IFrame Player API + YouTube Data API v3 / channel RSS feeds (plus optional launch in the official YouTube app), rather than stream extractors (`NewPipeExtractor`, `YTXTube`, `yt-dlp`), ad-stripping, or signature/PO-token circumvention.
- **Telugu News feeds:** Short-news cards must source official/licensed publisher RSS or APIs with publisher attribution and read-more links, separate from private Family Updates, without scraping Way2News or Inshorts.
- **Destructive / infra owner gates open before Phase 1:** Deleting/archiving movies other than **E and E Repeat**, rotating or scrubbing `chitram-release.keystore`, choosing calling infrastructure (LiveKit Cloud vs self-hosted LiveKit + coturn), choosing iOS/macOS scope, and selecting the multiplayer engine (`boardgame.io` vs `Colyseus`).
