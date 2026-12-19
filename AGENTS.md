# FamilyPlayer — Shared Project Agent Rules (v5 Resilience-First + Media Compliance)

## Mission and Stack
- **Primary Mission:** FamilyPlayer is a local-first family continuity, communication, offline navigation, offline knowledge/AI, preparedness, media, and games system built over the Chitram codebase (`React 18 + TypeScript + Vite + Tailwind + Lucide + Zustand + TanStack Query + Vidstack + hls.js + Leaflet + Swiper + Supabase + Capacitor Android/iOS + Capgo OTA`).
- Preserve the existing Android upgrade path (`applicationId` / namespace `com.ngrk.chitram` and existing release signing identity). Never rewrite the app into another framework without measured evidence and owner approval.
- Primary targets: responsive app-level ad-free operation across **Android APK**, **iOS** (Xcode archive / TestFlight target), **Web / PWA**, and optional **FamilyNode** LAN relay.

## Authoritative v5 Resilience Invariants (§19)
1. **Local-First:** Critical UI and domain state read and write local storage first (`FamilyLocalStore` IndexedDB/SQLite mirror). No cloud call is ever required to launch, browse local data, or record an outgoing message/check-in.
2. **Offline-Core:** Profiles, joined family rooms, queued messages, downloaded regional map packs, offline AI/knowledge packs, Emergency Kit checklists, and solo games operate with all external endpoints blocked.
3. **No Mandatory Backend ("Serverless Local Core"):** Supabase is an optional remote sync, notification, and backup adapter—never the sole data store or required signaling hub.
4. **Durable Queue & Truthful States:** Every outgoing packet is persisted transactionally with a unique `packetId`, expiry/TTL, priority (`0` emergency .. `3` bulk), and truthful lifecycle state (`Saved on this device` -> `Queued` -> `Relayed` -> `Delivered to device` -> `Acknowledged` -> `Expired`). Never claim remote delivery merely because a local send succeeded.
5. **Transport Abstraction:** Feature UI communicates through `ConnectivityBroker` and domain stores, never coupling core resilience UI tightly to a single cloud channel.
6. **Honest Satellite & Radio Hardware Reporting:** Surface D2D / Satellite IP / LoRa / BLE / Wi-Fi Direct only when real OS/hardware/provider capabilities exist. Passive one-way GNSS (`GPS/GLONASS/Galileo/NavIC`) computes position locally without cell signal and must never be misrepresented as two-way satellite messaging.
7. **Offline Maps & Attribution:** Pre-downloaded regional tiles/grids operate offline without hitting live tile servers; retain ODbL OpenStreetMap attribution, cache bounds responsibly, and clearly mark last-known remote family pins with age and expiry.
8. **Local AI Grounding:** Emergency and offline AI runs zero-network local retrieval/on-device guidance first, cites bundled source pack revisions, refuses to fabricate uncertain medical/rescue claims, and keeps prompts/history private on device by default.
9. **Tenant & Crypto Hygiene:** Family isolation, explicit opt-in location, short TTLs, anti-replay signatures/checks, and zero raw private data in discovery beacons apply across both local peer transfers and cloud RLS rows.
10. **Constrained-Link Honesty & Radio Limits:** Never represent narrowband SMS/QR/LoRa text paths as HD voice/video channels. Emergency packets preempt bulk sync.
11. **OS Background Reality & Battery Honesty:** Account for Android Doze / iOS suspension honestly; never pretend background sockets survive indefinitely without OS push/foreground execution, and offer Low-Power Blackout Mode without claiming devices run unpowered.

## Preserved Media, Security & Build Invariants
12. **Never proxy video bytes** through any backend server; stream directly from authorized source URLs.
13. **Never commit secrets, keystores, or service keys** (`*.keystore`, `*.jks`, `*.p12`, `*.pem`, `.env*`, `SUPABASE_SERVICE_ROLE_KEY`, TURN/FCM keys). Never put privileged keys in `VITE_*` or client bundles.
14. **Never add** YouTube ad stripping, stream extraction, signature deciphering, PO-token generation, DRM bypass, download scraping (`NewPipeExtractor`, `yt-dlp`, `YTXTube`), or unsupported background YouTube playback.
15. **YouTube playback** remains inside official `youtube-nocookie.com` embeds with permitted YouTube Data API v3 / channel RSS discovery (`youtube_search_cache` 6h TTL). Never claim YouTube-served ads are removed.
16. **Keep `base: './'`** in `vite.config.ts` for Capacitor `file://` & OTA compatibility; keep Workbox caching web shell/fonts/UI only (never video streams); enforce `http:`/`https:`-only external URL validation and Little Kids allow-lists.
17. **Human Approval Gates & Verification Honesty:** Production DB migrations (`003`), destructive deletions, signing key rotation, paid provider provisioning, and third-party news syndication require owner confirmation. Always report exact commands run and clearly mark hardware-untested flows `NOT_AUDITED` / `NOT RUN`.

## Accessibility & Commands
- Minimum tap target `>= 48x48 px` (`>= 56px` primary CTAs, `>= 64px` Little Kids/Seniors), `>= 4.5:1` contrast, bundled local `Inter` + `Noto Sans Telugu` fonts, and reduced-motion / Low-Power support.
- Scripts: `npm run dev` | `npm run typecheck` | `npm run build` | `npm run test` | `npm run mobile:sync`
- Forward-only SQL migrations in `supabase/migrations/00X_*.sql`; inspect `docs/DESIGN_SYSTEM.md`, `docs/FORENSIC_AUDIT.md`, and `docs/ARCHITECTURE.md` before major UI changes.
