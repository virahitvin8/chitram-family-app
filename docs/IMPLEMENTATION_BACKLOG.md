# Implementation Backlog & Ticket Closure Status

| Ticket | Title | Priority | Target Scope | Status |
|---|---|---|---|---|
| FP-SEC-001 | Back up & prune broken ToffeeShare movies, strip repo keystore secrets, disable cleartext HTTP | P0 | `supabase` live `movies`, `build.gradle`, `.gitignore`, CI secrets | **IMPLEMENTED / VERIFIED** (21 rows backed up & pruned -> `ENE REPEAT`; CI secrets active) |
| FP-SEC-002 | Multi-family RLS migration (`003`), Edge Functions (`turn-credentials`, `news-rss-proxy`, `send-call-push`, `cleanup-expired-stories`) | P0 | `supabase/migrations/003_*.sql`, `supabase/functions/*` | **IMPLEMENTED** (Blocked on Owner running `003` & setting server secrets) |
| FP-SEC-003 | Eliminate hardcoded `DEFAULT_ADMIN_HASH` leak; bind Admin Workspace to room owner role + optional device PIN | P0 | `src/lib/adminAuth.ts`, `AdminDashboardPage.tsx`, `tests/security/` | **IMPLEMENTED / UNIT TESTED** |
| FP-REL-001 | Unify version truth (`version.json`), fix Android Gradle/AGP 8.13/SDK 36 build, add Capacitor iOS CI archive | P0 | `src/app/version.json`, `build-apk.yml`, `build.gradle`, `ios/` | **IMPLEMENTED / CI VERIFIED** (`v3.1.31` signed APK + iOS archive) |
| FP-MED-001 | Native Android ExoPlayer Media3 + verified `DownloadManager` byte check + `<queries>` VLC visibility | P1 | `FamilyPlayerNativePlugin.java`, `NativePlayerActivity.java`, `AndroidManifest.xml` | **IMPLEMENTED** (Physical Android playback `NOT_AUDITED`) |
| FP-CALL-001 | Room-scoped global call listener, `MainActivity` permission bridge fix, Cloudflare TURN & FCM hooks | P1 | `MainActivity.java`, `webrtcService.ts`, `GlobalCallOverlay.tsx`, `pushService.ts` | **IMPLEMENTED** (Two-device physical call E2E `NOT_AUDITED`) |
| FP-NEWS-001 | Telugu & English publisher RSS deck + attribution + bundled offline `Inter` / `Noto Sans Telugu` fonts | P1 | `newsService.ts`, `NewsPage.tsx`, `tokens.css`, `main.tsx` | **IMPLEMENTED / UNIT TESTED** |
| FP-GAME-001 | Modular Fun Hub with legal `chess.js` + bot, Photo/Selfie Jigsaw, `boardgame.io` Ludo & Snakes & Ladders, Canvas arcade | P2 | `src/features/hub/*`, `gameRoomService.ts` | **IMPLEMENTED / UNIT TESTED** (2-device room sync `NOT_AUDITED`) |
| FP-ASTRA-001 | Astra Offline Resilience Suite: passive GNSS satellite radar, <160B SMS/QR SOS relay, offline knowledge AI, LAN WebRTC peer mesh, outbox queue | P1 | `astraOfflineService.ts`, `offlineEmergencyDataset.ts`, `AstraOfflinePage.tsx`, `tests/security/` | **IMPLEMENTED / UNIT TESTED** |
