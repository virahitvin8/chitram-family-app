# FamilyPlayer v3.1+ — Release Notes

## Highlights
- **Astra Offline Resilience & GNSS Suite (`src/features/astra/AstraOfflinePage.tsx`):**
  - Hardware GNSS satellite radar (compass bearings + distances to rally points, cached family pins & regional hubs without internet/map tiles).
  - Ultra-compact `<160-byte` `FP-SOS` QR & SMS/Satellite-ready packet encoder + radar pin decoder.
  - Zero-network Astra survival, first-aid, ORS, blackout battery, and Telugu/English offline helper with spoken read-aloud.
  - Serverless WebRTC Peer Mesh over local Wi-Fi routers or hotspots (0 backend server needed) + automatic offline chat outbox recovery.
- **Bundled Offline Typography & Unified Living-Green Design:**
  - Bundled `@fontsource/inter` and `@fontsource/noto-sans-telugu` locally so English and Telugu render cleanly offline with zero external CDN requests.
  - Extended Living-Green tokens (`src/styles/tokens.css`, `cartoon.css`) across ErrorBoundary, cards, Admin telemetry chart, and Astra.
- **Security, Media, Calling & Platform Upgrades:**
  - Eliminated hardcoded default client admin password hash (`src/lib/adminAuth.ts`) and bound Admin controls to `room_members` owner role + optional device PIN.
  - Native Android ExoPlayer Media3 (`NativePlayerActivity`), verified `DownloadManager`, Android 11+ `<queries>` VLC visibility, Capacitor `8.7.1` Android (AGP `8.13.0` / SDK `36`) + Capacitor iOS Xcode archive pipeline.
