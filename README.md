<div align="center">

<img src="app-icon.png" alt="FamilyPlayer Logo" width="76" height="76" align="absmiddle" /> &nbsp; <strong style="font-size: 2.3rem;">FamilyPlayer</strong>

### One private place for the whole family to watch, talk, play, read, and find each other.

> **"Instead of training AI models, try FamilyPlayer. Organize the family with the feed you choose — wake up to reality, connect together, and train your family members, not the AI agents."**
>
> **"Control the feed you want to share with your family, pass wisdom from 0 to 100 years, and grow together in one private room."**

[![Android APK](https://img.shields.io/badge/Android_APK-Download_Latest-059669?style=for-the-badge&logo=android&logoColor=white)](https://github.com/virahitvin8/chitram-family-app/releases/latest/download/FamilyPlayer.apk)
[![iOS IPA](https://img.shields.io/badge/iOS_IPA-Download_Latest-0d9488?style=for-the-badge&logo=apple&logoColor=white)](https://github.com/virahitvin8/chitram-family-app/releases/latest/download/FamilyPlayer-iOS-Unsigned.ipa)
[![Web PWA](https://img.shields.io/badge/Web_PWA-Open_Live_App-0ea5e9?style=for-the-badge&logo=googlechrome&logoColor=white)](https://virahitvin8.github.io/chitram-family-app/)

</div>

---

## Downloads

| Platform | Direct Latest Link | Notes |
|---|---|---|
| **Android APK (Signed)** | [Download `FamilyPlayer.apk`](https://github.com/virahitvin8/chitram-family-app/releases/latest/download/FamilyPlayer.apk) | Signed release APK with automatic in-app OTA updates |
| **iOS IPA** | [Download `FamilyPlayer-iOS-Unsigned.ipa`](https://github.com/virahitvin8/chitram-family-app/releases/latest/download/FamilyPlayer-iOS-Unsigned.ipa) | Latest iOS archive for AltStore / Sideloadly |
| **Web PWA (Live)** | [Open `virahitvin8.github.io/chitram-family-app`](https://virahitvin8.github.io/chitram-family-app/) | Runs directly in Chrome, Safari, Edge, and TV browsers |

---

## How FamilyPlayer Works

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
      <strong>7. 0–100 Fun Hub &amp; Knowledge Library</strong><br />
      <sub>Play Chess + Lichess Puzzles, Sudoku, Math Levels (+−×÷), Ludo, Photo Jigsaw, plus in-app Bhagavad Gita, Valmiki Ramayana, Indian History, Project Gutenberg Books, Wger Yoga/Habits, Kiwix .zim, and Telugu Panchangam.</sub>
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
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#0d6c6e', 'primaryTextColor': '#ffffff', 'lineColor': '#2dd4bf', 'fontFamily': 'Inter, sans-serif'}}}%%
flowchart LR
    FP["🏠 FamilyPlayer"]
    DB["🗄️ Database • Supabase"]
    YT["▶️ YouTube"]
    TV["📺 Live TV • IPTV"]
    CM["📍 Connect Me • OpenStreetMap"]
    CP["📞 Calls & Push • Firebase"]

    FP --> DB
    FP --> YT
    FP --> TV
    FP --> CM
    FP --> CP

    style FP fill:#065f46,stroke:#34d399,stroke-width:3px,color:#ffffff
    style DB fill:#0f766e,stroke:#2dd4bf,stroke-width:2px,color:#ffffff
    style YT fill:#be123c,stroke:#fb7185,stroke-width:2px,color:#ffffff
    style TV fill:#0369a1,stroke:#38bdf8,stroke-width:2px,color:#ffffff
    style CM fill:#047857,stroke:#4ade80,stroke-width:2px,color:#ffffff
    style CP fill:#b45309,stroke:#fbbf24,stroke-width:2px,color:#ffffff
```
