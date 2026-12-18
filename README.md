# FamilyPlayer

> **Zero-ad Family Media, Live TV, Shorts, Learning, Games & Family Chat Hub**  
> Built as a **PWA + Android APK** (Capacitor) with **automatic Over-The-Air (OTA) updates** from GitHub.  
> Redeveloped from `chitram-family-app` with full seamless upgrade compatibility (`com.ngrk.chitram`).

---

## Features

- **Age-Bracket Profiles (0–80):**
  - `Little Kids (0–8)` — icon-first big tiles, strict kid-safe IPTV & content filter
  - `Explorers (8–16)` — PhET Science Labs, Scratch, Blockly, Oppia, Kiwix, Puzzles
  - `Youth & Tech (16–25)` — freeCodeCamp, roadmap.sh, AI-For-Beginners, Neural Nets, OSSU
  - `Adults (25–45)` — Family Movie Vault, Finance, Fitness, Audio, Telugu Culture
  - `Seniors (45–80)` — oversized accessible UI, Audiobooks, Open Library, Telugu Panchangam, Live TV
- **Dual-Mode Swipeable Live TV (IPTV):**
  - Full-screen vertical swipe channel zapping (`swiper` Virtual Slides + active-only `hls.js`)
  - One-tap visual **Channels Grid** drawer with category chips (`All`, `Telugu`, `Kids`, `News`, `Movies`, `Science`, `Music`, `Devotional`)
  - 5.5-second stream-health timeout with Retry & **Skip to Next Channel**
  - Automatic adult/NSFW stripping and strict kid-safe filtering
- **Vertical Shorts Feed:**
  - `100dvh` scroll-snap feed keeping only active ± 1 items mounted
  - Combines family reels and official `youtube-nocookie.com` Shorts
- **Family Movie Vault & Universal Player:**
  - Client-direct streaming (`.mp4`, `.webm`, `.mkv`, HLS `.m3u8`, Google Drive, YouTube) — **never proxies video bytes**
  - `@vidstack/react` + `hls.js` + `youtube-nocookie.com` + Google Drive preview
  - One-tap **Watch**, **Download** (direct/Drive Vault items), **Share to Chat**, and **Open in VLC**
  - Quota-safe YouTube search (6h Supabase cache + direct URL/ID paste + zero-quota RSS feeds)
- **Telegram / WhatsApp-Style Family Chat:**
  - **Family Group** (`family_group`) where everyone chats together
  - **Personal 1-on-1 DMs** (`dm:<userA>__<userB>`)
  - Photo sharing, reply quotes, live emoji reactions, unread badges, and real-time notifications
  - **Share from FamilyPlayer** rich cards for Movies, Live TV channels, Shorts, and Learning Hub resources
- **No Login / No Admin Password Blocker:**
  - Open directly with your display name (editable in Settings) — no family login wall or admin password required
  - Optional Parent Lock PIN inside Settings for protecting kid profiles

---

## Automatic Over-The-Air (OTA) Updates

Every push to `main` runs [`.github/workflows/build-apk.yml`](.github/workflows/build-apk.yml), which:
1. Runs `npm run typecheck` and `npm run build`
2. Packages `dist/` into `familyplayer-ota-bundle.zip` and generates `ota-manifest.json`
3. Deploys the PWA & OTA manifest to GitHub Pages (`gh-pages`)
4. Builds the signed Android Release APK (`com.ngrk.chitram`, signed with `chitram-release.keystore`)
5. Publishes a GitHub Release with `app-release.apk` and `familyplayer-ota-bundle.zip`

**Existing Chitram APK users** can install the latest `app-release.apk` directly over Chitram (same package ID & keystore — no uninstall needed). After that, `@capgo/capacitor-updater` automatically downloads and applies new web bundle updates over the air on launch/resume whenever you push to `main`.

---

## Local Development

```bash
npm install
npm run dev         # Start Vite dev server
npm run typecheck   # TypeScript check
npm run build       # Typecheck + production PWA build
npm run mobile:sync # Build + sync Capacitor Android
```

### Environment Variables (optional)
See [`.env.example`](.env.example):
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_YOUTUBE_API_KEY`
- `VITE_OTA_MANIFEST_URL`

### Supabase Setup
Run the SQL migrations in your Supabase SQL Editor:
1. `supabase/migrations/001_init.sql`
2. `supabase/migrations/002_familyplayer_chat_ota.sql`

---

## Family Install Guide (3 Steps)
1. **Android:** Download `app-release.apk` from the latest GitHub Release and install (updates existing Chitram in-place).
2. **iPhone / Desktop / TV:** Open the GitHub Pages URL and tap **Add to Home Screen** (PWA).
3. Choose your age profile, enter your name in **Settings**, and start watching or chatting!
