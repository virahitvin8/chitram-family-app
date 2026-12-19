<div align="center">

<img src="app-icon.png" alt="FamilyPlayer Logo" width="72" height="72" align="absmiddle" /> &nbsp; <strong style="font-size: 2.2rem;">FamilyPlayer</strong>

### One private place for the whole family to watch, talk, play, read, and find each other.

[![Android APK](https://img.shields.io/badge/Android_APK-Download_Latest-059669?style=for-the-badge&logo=android&logoColor=white)](https://github.com/virahitvin8/chitram-family-app/releases/latest/download/FamilyPlayer.apk)
[![iOS IPA](https://img.shields.io/badge/iOS_IPA-Download_Latest-0d9488?style=for-the-badge&logo=apple&logoColor=white)](https://github.com/virahitvin8/chitram-family-app/releases/latest/download/FamilyPlayer-iOS-Unsigned.ipa)
[![Web PWA](https://img.shields.io/badge/Web_PWA-Open_Live_App-047857?style=for-the-badge&logo=googlechrome&logoColor=white)](https://virahitvin8.github.io/chitram-family-app/)

</div>

---

## Downloads

| Platform | Direct Latest Link | Notes |
|---|---|---|
| **Android APK (Signed)** | [Download `FamilyPlayer.apk`](https://github.com/virahitvin8/chitram-family-app/releases/latest/download/FamilyPlayer.apk) | Signed release APK with automatic in-app OTA updates |
| **iOS IPA** | [Download `FamilyPlayer-iOS-Unsigned.ipa`](https://github.com/virahitvin8/chitram-family-app/releases/latest/download/FamilyPlayer-iOS-Unsigned.ipa) | Latest iOS archive for AltStore / Sideloadly |
| **Web PWA (Live)** | [Open GitHub Pages PWA](https://virahitvin8.github.io/chitram-family-app/) • [`chitrama.netlify.app`](https://chitrama.netlify.app) | Runs directly in Chrome, Safari, Edge, and TV browsers |

---

## How FamilyPlayer Works (Side-by-Side Screens)

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/01-onboarding.jpg" alt="Welcome Home Onboarding" width="100%" /><br />
      <strong>1. Family Island Onboarding</strong><br />
      <sub>Enter your name, pick an avatar or selfie, and join or create a private family room with one code.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/02-home.jpg" alt="Home Launchpad" width="100%" /><br />
      <strong>2. Home Launchpad</strong><br />
      <sub>Quick-launch tiles, live room activity feed, short news highlights, and instant in-app OTA updates.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/03-livetv.png" alt="Live TV Player" width="100%" /><br />
      <strong>3. Live TV &amp; Playlist Status</strong><br />
      <sub>Swipe ↑↓ across Telugu, Hindi, English, News, Kids, Serials, and Devotional channels with live green/offline red status dots, search bar, and edge Brightness/Audio gestures.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/04-youtube.jpg" alt="YouTube & Shorts" width="100%" /><br />
      <strong>4. YouTube &amp; Shorts</strong><br />
      <sub>Browse followed family channels, search Long Videos, or swipe full-screen Shorts and share clips straight into Family Chat.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/05-news.jpg" alt="Short News Deck" width="100%" /><br />
      <strong>5. Telugu, Hindi &amp; English News</strong><br />
      <sub>Swipe ↑↓ through clean short news cards across Telugu States, India, Science, Historical, Kids, and Devotional categories.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/06-chat.png" alt="Family Chat" width="100%" /><br />
      <strong>6. Family Group &amp; 1-on-1 Chat</strong><br />
      <sub>Real-time Family Group and private chats with photos, voice notes, shared media cards, and HD voice/video calls.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/07-funhub.jpg" alt="Fun Hub Games" width="100%" /><br />
      <strong>7. Fun Hub (English &amp; తెలుగు)</strong><br />
      <sub>Play Chess, Photo Jigsaw, Ludo, Snakes &amp; Ladders, Sudoku, Leveled Math (+−×÷), Indian History &amp; GK Trivia, and Stories.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/08-vault.jpg" alt="Movies & Family Vault" width="100%" /><br />
      <strong>8. Movies &amp; Family Vault</strong><br />
      <sub>Upload local videos or paste Drive/MP4/HLS links to watch together, resume where you left off, and download for offline viewing.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/09-how-it-works.png" alt="How FamilyPlayer Works" width="100%" /><br />
      <strong>9. Visual Guide &amp; TV Connect</strong><br />
      <sub>Pair any TV using a 6-digit code to cast movies, gallery photos, or Fun Hub games directly from your phone.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/10-settings.jpg" alt="Settings & OTA" width="100%" /><br />
      <strong>10. Settings, Language &amp; Admin</strong><br />
      <sub>Switch English/Telugu, manage family room invites, check OTA updates, or open the Room Owner Admin Dashboard.</sub>
    </td>
  </tr>
</table>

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
