# Repository Selection Decisions (`ADOPT` / `REFERENCE_ONLY` / `REJECT`)

Every dependency and reference repository below was verified directly via the GitHub API (`research/starred-repositories.jsonl` + `research/repository-catalogue.csv`) before selection.

## `ADOPT` — Integrated into FamilyPlayer v3.1+
1. **`ionic-team/capacitor` (`8.7.1`)** — Aligned Core, CLI, Android, iOS, Browser, Geolocation, Push Notifications, App Launcher. Preserves `com.ngrk.chitram` upgrade path and Capacitor 8 SPM iOS target. (MIT)
2. **`supabase/supabase-js` (`^2.108.2`)** — Multi-tenant room isolation (`003_multifamily_stories_calls_games.sql`), Realtime private room channels, Storage, Edge Functions. (MIT)
3. **`androidx/media` (`media3 1.5.1`)** — Integrated into `NativePlayerActivity.java` for native Android ExoPlayer hardware acceleration + resume position on HLS/MP4. (Apache-2.0)
4. **`jhlywa/chess.js` (`^1.4.0`)** — Full legal chess move engine, castling, en passant, promotion, checkmate, and deterministic minimax bot (`ChessGame.tsx`). (BSD-2-Clause)
5. **`boardgameio/boardgame.io` (`^0.50.2`)** — Turn-based game state structure paired with server-synced `game_rooms` (`BoardGamesRoom.tsx`). (MIT)
6. **`dicebear/dicebear` (`9.x`)** — Local deterministic SVG avatars using strictly CC0/CC-BY audited collections (`thumbs`, `fun-emoji`, `bottts`, `lorelei`). (MIT core)
7. **`Leaflet/Leaflet` (`^1.9.4`)** — Online OSM interactive map layer + Astra offline vector/canvas grid fallback. (BSD-2-Clause)
8. **`fontsource/fontsource` (`@fontsource/inter`, `@fontsource/noto-sans-telugu`)** — Locally bundled WOFF2 Latin & Telugu typography for 100% offline PWA/APK/iOS rendering without external font CDNs. (OFL-1.1 / MIT)
9. **`Cap-go/capacitor-updater` (`^8.54.6`)** — In-app OTA bundle applicator with strict trusted-host + `minNativeVersionCode` validation. (MPL-2.0)
10. **`vitest-dev/vitest` (`^3.2.7`)** — Fast Vite-native unit, game-rule, media-security, and offline resilience test runner. (MIT)
11. **`recharts/recharts` (`2.15.2`)** — Already installed; unified under Living-Green tokens for Admin telemetry panels. (MIT)

## `REFERENCE_ONLY` — Studied Architecture Without Bloat or Copyleft Lock-in
1. **`virahitvin8/sky4all` (MIT) & `techjarves/Odysseus-Portable` (MIT)** — Owner-starred offline voice + assistant workflows inspiring **Astra Offline Helper** (serverless instant survival/emergency/family Q&A).
2. **`opengeos/GeoLibre` (MIT), `virahitvin8/nellore-health-gis`, `virahitvin8/seva-gis` (Apache-2.0)** — GeoAI & India civic coordinate inspiration for offline GNSS family waypoint compass + local regional offline markers.
3. **`timmbogner/Farm-Data-Relay-System` (MIT)** — Off-grid relay protocol ideas applied in pure-software smartphone equivalents: GNSS offline tracking, SMS Satellite-relay packets (`sms:?body=...`), and Manual WebRTC QR/SDP peer handshake (`AstraOfflinePage`) without internet/servers.
4. **`coturn/coturn` (BSD-3-Clause), `livekit/livekit` (Apache-2.0), `livekit/client-sdk-js` (Apache-2.0)** — Evaluated for high-scale multi-party SFU upgrade; zero-cost Cloudflare Realtime TURN (`1,000 GB/mo` free) + Supabase signaling implemented first.
5. **`huggingface/transformers.js` (Apache-2.0) & `mlc-ai/web-llm` (Apache-2.0)** — Evaluated for offline browser AI; deferred as optional capability detection (`navigator.gpu`) because gigabyte model weights fail on offline grid-down devices unless pre-downloaded, whereas Astra's instant bundled offline knowledge & retrieval engine boots in <5 ms with 0 network.

## `REJECT` — Policy / Licence / Invariant Violations
1. **`TeamNewPipe/NewPipeExtractor` (GPL-3.0)** — Violates `AGENTS.md` Invariant #14 (YouTube extraction/deciphering prohibition) and copyleft incompatibility.
2. **`Koustubh12345/YTXTube` (GPL-3.0)** — Violates `AGENTS.md` Invariant #14 (bypasses YouTube player/restrictions).
3. **`yt-dlp/yt-dlp` (Unlicense)** — Violates `AGENTS.md` Invariant #14 (YouTube downloading/extraction ban).
4. **`kiwix/kiwix-android` (GPL-3.0)** — Multi-GB ZIM reader + GPL-3 license mismatch for our TypeScript/Capacitor core (`REJECT`).
5. **Way2News / Inshorts Private Endpoints** — Terms prohibit scraping/reproduction without written publisher syndication agreements; replaced with direct RSS + attribution links.

## v5 Resilience Candidates Evaluated (`RESEARCH_MORE` / `REFERENCE_ONLY`)
- **Storage (`capacitor-community/sqlite` MIT vs custom `FamilyLocalStore` IndexedDB):** Chose zero-dependency IndexedDB (`src/storage/familyLocalStore.ts`) + AES-256-GCM export immediately across Web/Android/iOS without risking native SQLite plugin build regressions; `capacitor-community/sqlite` stays `RESEARCH_MORE` for encrypted native SQLCipher upgrade after two-device SQLite testing.
- **Offline Maps (`protomaps/PMTiles` BSD-3-Clause, `maplibre/maplibre-native`, `organicmaps/organicmaps`, `valhalla/valhalla`):** `GraphHopper` excluded for primary routing because upstream README dropped offline routing support; `PMTiles` + `maplibre-native` tracked as `RESEARCH_MORE` alongside immediate Leaflet IndexedDB regional raster + coordinate graticule offline cache (`src/services/offlineMapPackService.ts`).
- **On-Device Inference & Voice (`ggml-org/llama.cpp` MIT, `pytorch/executorch` BSD-3-Clause, `k2-fsa/sherpa-onnx` Apache-2.0, `ggerganov/whisper.cpp` MIT):** Kept lightweight instant Astra RAG grounded with source pack citations (`src/services/astraOfflineService.ts`) while gating optional GGUF/WebGPU native model pack runners until real thermal/RAM benchmarks exist.
- **P2P & Mesh (`libp2p/js-libp2p`, `yjs/yjs`, `meshtastic/Meshtastic-Android`):** WebRTC manual LAN Offer/Answer + physical QR/file carry-forward (`FP-CARRY1:`) shipped now; Meshtastic (`GPL-3.0`) remains a separate external hardware companion (`REFERENCE_ONLY`).
