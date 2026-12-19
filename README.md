# FamilyPlayer

> **One private place for the whole family to watch, talk, play, read, and find each other.**  
> Built in a **Peacock Blue → Teal → Gold** design across **Android APK**, **iOS IPA**, and **Web PWA**, with automatic OTA updates and zero app-level ads.

- **Android APK (Signed):** [Download `FamilyPlayer.apk`](https://github.com/virahitvin8/chitram-family-app/releases/latest/download/FamilyPlayer.apk)
- **iOS IPA (Sideload / AltStore):** [Latest GitHub Release (`FamilyPlayer-iOS-Unsigned.ipa`)](https://github.com/virahitvin8/chitram-family-app/releases/latest)
- **Web PWA:** [Open `chitrama.netlify.app`](https://chitrama.netlify.app)

---

## Why We Built FamilyPlayer

Most families juggle five separate apps every day: WhatsApp for chat, YouTube for clips, a browser for news, a TV remote for channels, and random game apps filled with ads. Each app pulls people into separate algorithms and keeps grandparents, kids, and parents apart.

FamilyPlayer puts everything into **one shared family room**:
- A grandfather watches Telugu devotional Live TV or reads a 60-word Telugu news card, then shares a link into **Family Group** in one tap.
- Two relatives play Chess, Snakes & Ladders, or Ludo while **their active turn & score updates post automatically to Family Group** for everyone else to cheer on.
- Parents open **Connect Me** to see named emoji pins connected by dashed flight-tracking lines and tap any member to zoom to their location.

---

## Side-by-Side Screen Guide

| Screen | What It Does | How It Connects the Family |
|---|---|---|
| **Home** | Clean launch pad with welcome avatar, room switcher, recent Vault movies, and live `Family Group` updates | Shows what relatives shared or played without switching apps |
| **Live TV** | Swipeable streams across `Telugu`, `English`, `Hindi`, `Indian`, `Science`, `Historical`, `Kids`, `Devotional`, `News`, `Movies`, and `Music` | Auto-skips dead streams, adjusts bitrate on slow 2G/3G links, rotates `Portrait ↔ Landscape`, and shares channels to chat |
| **YouTube & Shorts** | `Long Videos` grid + true full-screen vertical `Shorts` swipe with `← Back` and a `⚙` category picker | Embeds `youtube-nocookie.com` feeds (`videoEmbeddable=true` search + 20 RSS channels) with 1-tap share to `Family Group` |
| **Family Chat** | `Family Group` + private 1-on-1 DMs with photos, cross-device `webm`/`mp4` voice notes, and WebRTC HD voice/video calls | Shares movies, channels, and game results inline; rings closed devices via FCM HTTP v1 push |
| **Fun Hub** | `Chess` (Bot & 1v1), `Photo Jigsaw`, `Ludo`, `Snakes & Ladders`, `Tic-Tac-Toe`, `Bubble Burst`, `Fruit Slice`, `2048`, `Stroop`, `Memory Matrix`, `Trivia`, and offline `Stories` (`Telugu`, `Hindi`, `English`, `Indian`, `Science`, `Historical`, `Kids`, `Devotional`) | Live turn clocks highlight the active player (`Akshit` vs opponent) and post match results to `Family Group` |
| **Connect Me** | Opt-in GPS map with auto-detected self pin, dashed flight-tracking arcs, and member cards | Tap any family member below the map to `flyTo` their pin or start a voice/video call |
| **News** | Swipeable ↑↓ cards in `తెలుగు` (Way2News-style), `हिन्दी`, and `English` (Inshorts-style) across India, Science, Historical, Kids & Devotional | Clean RSS summaries stripped of raw markup; swipe cards and share links to chat |
| **Vault** | Family-shared movies and direct audio/video links with **Audio-Only Music Mode** (lockscreen MediaSession controls) and Android Media3 HW playback | Remembers watch position locally so you resume right where you left off |
| **TV Connect** | 6-digit numeric pairing code (no QR scan, no HDMI cables) over Supabase Realtime Broadcast | Cast any movie, channel, or photo from phone to TV and control playback remotely |
| **Settings** | Language (`English` / `తెలుగు`), Room Switcher, Quiet / Low-Power mode, OTA `Check for Updates` diagnostics, and Room Owner Admin tools | Keeps updates automatic via SHA-256 verified `@capgo/capacitor-updater` bundles |

---

## Architecture & Open-Source Foundations

```mermaid
flowchart LR
    U["Family Devices\n(Android APK / iOS IPA / Web PWA)"] --> SB["Supabase\n(Room RLS Chat, TV Codes, Vault, Edge Functions)"]
    U --> YT["YouTube\n(youtube-nocookie.com Embeds + RSS + Data API v3)"]
    U --> IPTV["Live TV\n(iptv-org & Free-TV M3U8 + hls.js Slow-Net ABR)"]
    U --> MAP["Connect Me\n(Leaflet + OpenStreetMap + Opt-in GPS)"]
    U --> PUSH["Calls & Push\n(WebRTC + Firebase FCM HTTP v1)"]
```

Built cleanly with open-source components and references:
- **Core Stack:** `React 18`, `TypeScript`, `Vite`, `Tailwind CSS`, `Zustand`, `TanStack Query`, `Capacitor 8`, `AndroidX Media3 ExoPlayer`.
- **Media & TV:** `hls.js` (custom slow-network low-bitrate startup & A/V sync recovery), `iptv-org/iptv` & `Free-TV/IPTV` public FTA playlists, `Gazibo-TV`-inspired dead-stream auto-skip.
- **Games & Avatars:** `chess.js`, `@dicebear/collection` (`notionists`, `micah`, `lorelei`, `openPeeps`, `adventurer`), custom React/Canvas `2048`, `Stroop`, `Memory Matrix`, `Trivia`, `Ludo`, and `Snakes & Ladders`.
- **OTA Pipeline:** `@capgo/capacitor-updater` with SHA-256 checksum verification (`ota-bundles` Supabase Storage + `app_config` + `chitrama.netlify.app/ota-manifest.json`).

---

## Compliance & Honest Platform Limits

- **YouTube (`AGENTS.md` §14–15):** Playback stays inside official `youtube-nocookie.com` embeds with permitted Data API v3 (`videoEmbeddable=true`) and public RSS feeds. FamilyPlayer does **not** strip YouTube-served ads, extract raw streams via `cookies.txt`/`yt-dlp`, or run background YouTube audio ripping. Audio-Only Music Mode with lockscreen controls applies to **Vault / direct audio & video streams**.
- **Pay-TV DRM Channels:** Channels like Star Maa or Zee Telugu require active carrier/DTH Widevine DRM sessions and are not carried by public FTA `.m3u` lists.

---

## Local Development

```bash
npm install
npm run test        # Vitest unit & security suite
npm run typecheck   # TypeScript check
npm run build       # Production Vite PWA build
npm run ota:manifest
npx cap sync android && npx cap sync ios
```
