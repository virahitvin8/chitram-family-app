# FamilyPlayer — System Architecture (Online Cloud + Offline Serverless Astra)

```mermaid
flowchart LR
  subgraph Client["FamilyPlayer App (React 18 + Capacitor 8)"]
    UI["Living-Green Pages\n(Home, TV, YT, Chat, Stories, News, FunHub, Vault, Map, Astra)"]
    Bridge["nativeBridge.ts\n(ExoPlayer Media3 + DownloadManager + Permissions)"]
    Astra["Astra Offline Engine\n(GNSS Radar, Knowledge Retrieval, QR/SMS SOS, WebRTC LAN Peer, Outbox Queue)"]
  end

  subgraph Edge["Supabase Cloud + Edge Functions (RLS Isolated)"]
    PG["Postgres 003 RLS\n(family_rooms, room_members, stories, call_sessions, family_locations, game_rooms)"]
    RT["Realtime Channels\n(fp_realtime_chat_, fp_room_calls_, fp_room_map_, fp_game_)"]
    ST["Private Storage Buckets\n(family-media, ota-bundles)"]
    EF["Edge Functions\n(turn-credentials, send-call-push, news-rss-proxy, cleanup-expired-stories)"]
  end

  subgraph OffGrid["Zero-Internet / Grid Shutdown Path"]
    GNSS["Device GNSS Receivers\n(GPS / GLONASS / Galileo / NavIC)"]
    SMS["OS Messages / Satellite SOS\n(sms:?body=FP-SOS|1|...)"]
    LAN["Direct WebRTC DataChannel\n(Local Hotspot/Router, iceServers=[])"]
  end

  UI --> Bridge
  UI --> Astra
  UI <-->|HTTPS + Auth JWT| PG
  UI <-->|WebSocket| RT
  UI --> EF
  UI <-->|Signed URLs| ST
  Astra <-->|Passive Timing Signals| GNSS
  Astra -->|"<160-byte Packet"| SMS
  Astra <-->|"FP1: Offer/Answer QR"| LAN
```

## Core Trust & Reliability Boundaries
1. **Direct Media Principle:** Backend/Edge never proxies video bytes. Live TV/Vault/Media3 streams direct from authorized HTTP/HTTPS URLs; YouTube plays exclusively inside `youtube-nocookie.com` embeds.
2. **Tenant Isolation:** Every private room feature keys on `auth.uid()` membership inside `room_members` verified by Postgres RLS in `supabase/migrations/003_multifamily_stories_calls_games.sql`.
3. **Resilience Under Complete Blackout:** Even when Supabase, DNS, cellular towers, and external map tiles fail simultaneously, `AstraOfflinePage` continues operating via bundled PWA shell + local WOFF2 fonts + passive GNSS satellite fixes + offline medical/disaster knowledge retrieval + offline chat queue + LAN WebRTC peer chat + compact SMS/QR SOS payloads.
