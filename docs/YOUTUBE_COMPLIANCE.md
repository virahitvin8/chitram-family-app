# YouTube Integration Compliance Checklist

1. **Official Playback Only:** All YouTube long videos, shorts, and channel items render through YouTube's official privacy-enhanced `https://www.youtube-nocookie.com/embed/...` IFrame player (`UniversalPlayer.tsx`, `YouTubePage.tsx`) with standard minimum viewport (`>= 200x200 px`), native controls un-occluded, and outbound attribution links.
2. **App-Level Ad-Free UX (Honest Boundary):** FamilyPlayer renders zero third-party ad networks, banners, or popups inside the app shell. As documented in `AGENTS.md`, FamilyPlayer **never strips, blocks, or bypasses YouTube's own ads**, and never deciphers stream signatures, generates PO tokens, or embeds `NewPipeExtractor` / `yt-dlp` / `YTXTube`.
3. **Quota & Discovery Efficiency:**
   - Followed Telugu/Family channels fetch via public YouTube channel RSS feeds (`news-rss-proxy` + fallback).
   - Search uses official Data API v3 (`search.list` only after checking `youtube_search_cache` 6h TTL, avoiding redundant quota consumption).
   - Known links/IDs normalize without consuming search quota.
4. **No Background Ripping:** Native `appStateChange` pauses web video playback cleanly on backgrounding (`App.tsx` line 131).
