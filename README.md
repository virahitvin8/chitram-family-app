# FamilyPlayer (`v3.3.0`)

> **Ad-Free Family Media, Multilingual Live TV, Full-Screen Shorts, Brain Games, Way2News/Inshorts Cards, 6-Digit TV Connect & Family Chat Hub**  
> Built in a **Peacock Blue → Teal → Gold** retro-zen design as a **PWA + Android APK + iOS IPA** (Capacitor) with **automatic SHA-256 verified Over-The-Air (OTA) updates**.  
> Direct Downloads: [Android APK (`FamilyPlayer.apk`)](https://github.com/virahitvin8/chitram-family-app/releases/latest/download/FamilyPlayer.apk) • [iOS IPA (`FamilyPlayer-iOS-Unsigned.ipa`)](https://github.com/virahitvin8/chitram-family-app/releases/latest) • [Live Web PWA](https://chitrama.netlify.app)

---

## Visual Architecture (GitHub Mermaid Diagrams)

### 1. System Architecture (Client-Direct Streaming)
```mermaid
flowchart LR
    U["Family Devices\n(Android APK / PWA / TV)"] --> SB["Supabase\n(Chat, TV Codes, Vault Links, Cache)"]
    U --> YT["Official YouTube Embed\n(youtube-nocookie.com)"]
    U --> IPTV["Free-TV / iptv-org\n(.m3u / .m3u8 Live Streams)"]
    U --> DRIVE["Direct MP4 / MKV /\nGoogle Drive Links"]
    style SB fill:#22C55E,color:#000
    style U fill:#3B82F6,color:#fff
```
> **Zero video proxying:** Supabase stores *only* lightweight metadata (chat, room codes, movie links, watch progress, cached YouTube search JSON). Every device streams directly from the source, so unlimited relatives can watch simultaneously without server lag.

### 2. Automatic Git → Phone OTA Update Pipeline
```mermaid
flowchart TD
    PUSH["git push origin main"] --> CI["GitHub Actions\n(typecheck + vite build)"]
    CI --> ZIP["Package dist/ into\nfamilyplayer-ota-bundle.zip\n+ ota-manifest.json"]
    CI --> APK["Sign Android Release APK\n(com.ngrk.chitram)"]
    ZIP --> PAGES["Deploy to GitHub Pages\n(gh-pages)"]
    APK --> REL["Publish GitHub Release\n(FamilyPlayer.apk)"]
    PAGES --> APP["Installed Mobile App\n(@capgo/capacitor-updater)"]
    APP --> DONE["Updates Automatically\nWithout Reinstalling APK!"]
```

### 3. Phone ↔ TV 6-Digit Number-Code Connect (No QR, No Cables)
```mermaid
sequenceDiagram
    participant TV as TV (TV Display Mode)
    participant SB as Supabase Realtime Broadcast
    participant Phone as Phone (Remote / Cast Mode)
    TV->>TV: Generate 6-digit code (e.g. 482-915)
    TV->>SB: Subscribe tv_pair_482915
    Phone->>SB: User types 482915 & taps Connect
    Phone->>SB: Cast Movie / Zap Live TV / Play / Pause / Mute
    SB->>TV: Deliver command instantly
    TV->>TV: Opens media or executes remote action
```

---

## Core Features

1. **Ultra-Simple Name-Only First Open:** Ask only their name → jump straight into **Home** (no email, no OTP, no restricted list). Switch age profiles anytime.
2. **Age-Bracket Profiles (0–80):** `Little Kids (0–8)`, `Explorers (8–16)`, `Youth & Tech (16–25)`, `Adults (25–45)`, `Seniors (45–80)`.
3. **Family Chat (`Family Group` + Personal DMs):**
   - Strictly named **`Family Group`** for everyone + private 1-on-1 DMs
   - Text, compressed **Photo Sharing**, **Voice Notes**, reply quotes, live emoji reactions
   - One-tap **Share from FamilyPlayer** cards (Movies, Shorts, Live TV, Learning Hub)
   - Unread badges + In-App Toasts + Web & **Native Android Local Notifications** (`@capacitor/local-notifications`)
4. **Phone ↔ TV Connect (6-Digit Code):** No QR codes or cables — cast Movies/TV/Shorts/Hub and use your phone as a remote control over Supabase Realtime Broadcast.
5. **Dual-Mode Swipeable Live TV (IPTV):** `swiper` Virtual Slides + active-only `hls.js` + adult/NSFW stripping + strict Kids whitelist + visual **Channels Grid** drawer + 5.5s stream fallback.
6. **Family Movie Vault & Universal Player:** `@vidstack/react` + `hls.js` + official `youtube-nocookie.com` embed + Google Drive preview + **Open in VLC** + **Open in YouTube App**.
7. **Dedicated Admin Dashboard + Interactive "How It Works" Page:** Password-protected Admin View (manage Vault, users, broadcast announcements, IPTV playlists, OTA status, and change Admin Password).

---

## User Guide vs Admin Guide

### For Family Members (User Point of View)
1. **Install:** Download `FamilyPlayer.apk` from the latest GitHub Release (updates existing Chitram in-place) or open the GitHub Pages URL and tap **Add to Home Screen**.
2. **Enter Your Name:** Type your name on the welcome screen — no password needed.
3. **Watch & Learn:** Use **Home**, **Live TV** (swipe ↑↓ or tap **Channels**), **Shorts**, **Vault**, and **Hub**.
4. **Chat:** Open **Chat** → **Family Group** to talk to everyone, or tap any member's name for private 1-on-1 DMs. Use the camera/mic/film buttons to send photos, voice notes, or movies.
5. **Connect to TV:** Open FamilyPlayer on TV → tap **TV Connect** → **This Device is TV** to see a 6-digit code. Type that code on your phone to cast & remote-control.

### For Admin (Admin Point of View)
1. Tap the **Admin** shield tab (top bar on mobile / left rail on desktop).
2. Enter your **Admin Password** (configured separately; can be changed anytime inside Admin Dashboard).
3. Inside the Admin Dashboard you can:
   - Send a live **Broadcast Announcement** banner to every family device
   - Review active family members & delete outdated Vault movies/links
   - Add custom `.m3u` / `.m3u8` Live TV playlists
   - Monitor GitHub OTA update status & change the Admin Password

---

## Local Development

```bash
npm install
npm run dev         # Start Vite dev server
npm run typecheck   # TypeScript check
npm run build       # Typecheck + production PWA build
npm run mobile:sync # Build + sync Capacitor Android
```

### Supabase Setup
Run in Supabase SQL Editor:
1. `supabase/migrations/001_init.sql`
2. `supabase/migrations/002_familyplayer_chat_ota.sql`
