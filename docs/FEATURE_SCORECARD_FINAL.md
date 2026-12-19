# Final Feature Scorecard & Remaining Owner/Hardware Gates

> Follows v4 §0.4 strictly (`10` is reserved for features with both automated tests AND cross-device physical verification; honest gaps below remain visible).

| ID | Module | Baseline | Current Status | Automated / Build Proof | Final Score | Remaining Gap / Blocker |
|---|---|---:|---|---|---:|---|
| FP-AUD-001 | Startup & Performance | 3 | IMPLEMENTED | Lazy routes (`index` `140 kB`), `MainActivity.java` bridge fixed, Gradle APK & Xcode archive green | **8** | Physical cold-start trace on low-end Android (`NOT_AUDITED`) |
| FP-AUD-002 | Multi-Family Isolation | 2 | IMPLEMENTED | `003_multifamily_stories_calls_games.sql` + room-scoped services + `room_members` RLS | **7** | Owner must execute `003` SQL in Supabase Dashboard |
| FP-AUD-003 | Owner Role & PIN Gate | 2 | **VERIFIED (Unit)** | Removed hardcoded `DEFAULT_ADMIN_HASH`; owner RBAC (`activeRoomRole === 'owner'`) + Vitest verified | **8** | Server-side Edge Function admin verification on live Postgres |
| FP-AUD-004 | Family Chat & Outbox | 3 | IMPLEMENTED | Room UUID channels, voice notes, photo compression, offline queue & auto-flush on `online` | **8** | Two-phone push/reopen delivery verify (`NOT_AUDITED`) |
| FP-AUD-005 | Voice & Video Calls | 2 | IMPLEMENTED | Global room call inbox, Cloudflare STUN/TURN function, FCM push hook, explicit Accept gate | **7** | Requires `003` + `CF_TURN_*` + FCM secrets & 2-phone test |
| FP-AUD-006 | Family Stories (7-Day) | 2 | IMPLEMENTED | Dedicated `StoriesPage`, `storyService.ts`, `cleanup-expired-stories` Edge Function | **7** | Requires `003` deploy & 7-day cron activation |
| FP-AUD-007 | Live TV, Vault & Media3 | 3 | IMPLEMENTED | 21 broken rows backed up/pruned (`ENE REPEAT` kept); `NativePlayerActivity` Media3; verified `DownloadManager`; `<queries>` VLC | **8** | Physical ExoPlayer/VLC stream test (`NOT_AUDITED`) |
| FP-AUD-008 | YouTube Discovery | 4 | IMPLEMENTED | Compliant `youtube-nocookie.com`, 6h `youtube_search_cache`, verified Telugu channel RSS | **8** | Optional owner `VITE_YOUTUBE_API_KEY` secret |
| FP-AUD-009 | 6-Digit TV Connect | 3 | IMPLEMENTED | Two-way handshake ACK + gallery photo/video cast overlay | **7** | Physical phone-to-TV E2E (`NOT_AUDITED`) |
| FP-AUD-010 | News & Offline Fonts | 2 | **VERIFIED (Unit/Build)** | Publisher RSS swipe deck + attribution + bundled `@fontsource/inter` & `noto-sans-telugu` (0 CDN) | **9** | Physical carrier RSS font spot check (`NOT_AUDITED`) |
| FP-AUD-011 | Fun Hub Games | 3 | **VERIFIED (Unit)** | Modular `chess.js` + minimax bot, Photo/Selfie Jigsaw, `boardgame.io` Ludo & Snakes, Canvas arcade (`7/7` tests) | **8** | Multi-phone synced chess/Ludo test (`NOT_AUDITED`) |
| FP-AUD-012 | Family Map & Vault | 2 | IMPLEMENTED | Opt-in GPS precision/timer/stop + Private vs Shared Vault separation + offline cache mirror | **7** | Owner must execute `003` SQL |
| FP-AUD-013 | **Astra Offline GNSS, AI & Mesh** | 0 | **VERIFIED (Unit/Build)** | Passive satellite GNSS radar, <160B QR/SMS SOS packet + decoder, deterministic survival/Telugu AI (`8/8` tests), LAN WebRTC peer chat, outbox queue | **9** | Physical Airplane-Mode GNSS field walk & two-phone LAN hotspot P2P test (`NOT_AUDITED`) |
| FP-AUD-014 | Signing, CI Secrets & iOS | 1 | **CI VERIFIED** | Keystore moved to GitHub Secrets + external backup; CI release `v3.1.31` `FamilyPlayer.apk` (`12,078,813` bytes, v2 signed) + iOS archive (`1m35s`) | **9** | Owner `SUPABASE_SERVICE_ROLE_KEY` CI secret for auto-OTA push + Apple Cert for physical iOS |

- **P0 Open Defects:** `0` in committed source; cloud enforcement of `003` SQL remains an **Owner Gate** (per v4 §13).
