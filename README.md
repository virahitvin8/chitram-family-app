<div align="center">

  <table align="center" style="border: none; border-collapse: collapse; background: transparent;">
    <tr style="border: none; background: transparent;">
      <td style="border: none; padding: 10px; background: transparent; vertical-align: middle;">
        <img src="./app-icon.png" alt="Chitram Logo" width="100" style="border-radius: 20px; box-shadow: 0 4px 20px rgba(0,0,0,0.4);" />
      </td>
      <td style="border: none; padding: 10px; background: transparent; vertical-align: middle; text-align: left;">
        <h1 style="border: none; margin: 0; font-size: 2.8em; color: #f0b429; font-family: 'Rajdhani', sans-serif; font-weight: 700; letter-spacing: 2px;">CHITRAM</h1>
        <p style="margin: 5px 0 0 0; font-size: 1.2em; color: #c0c4d8; font-family: 'Inter', sans-serif;">Family Telugu Movie Hub &middot; NGRK Families</p>
      </td>
    </tr>
  </table>

  <br />

<!-- Badges — shields.io + alexandresanlim/Badges4-README.md-Profile -->
[![Made with React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev)

[![Made with Love](https://img.shields.io/badge/Made%20with%20%E2%9D%A4%EF%B8%8F%20by-Akshit%20Neelam-f0b429?style=for-the-badge&logo=heart&logoColor=white)](#)
[![NGRK Families](https://img.shields.io/badge/Private%20App-NGRK%20Families%20Only-1a2a6c?style=for-the-badge&logo=lock&logoColor=f0b429)](#)
[![Telugu Movies](https://img.shields.io/badge/Telugu%20Movies-Only-f0b429?style=for-the-badge&logo=film&logoColor=1a2a6c)](#)
[![No Ads](https://img.shields.io/badge/Zero%20Ads-Direct%20Links-22c55e?style=for-the-badge&logo=adblock&logoColor=white)](#)

<br/>

> **CHITRAM** is a private, ad-free Telugu movie app built exclusively for the **Neelam, Gangisetty, Ramisetty, and Kola** families. Stream and download Telugu movies directly — no ads, no redirects, no noise.

</div>

---

## 📸 Family

<div align="center">

*A private cinema — built for our family, by Akshit*

| Family | Members |
|---|---|
| 🟡 **Neelam** | Akshit · Ramesh · Vimala |
| 🟢 **Gangisetty** | Muni Kumar · Pardvin · Guna Sai |
| 🔵 **Ramisetty** | Sreenu |
| 🟣 **Kola** | Divya · Siva |

</div>

---

## ✨ Features

<div align="center">

| Feature | Status | Description |
|---|---|---|
| 🔐 Family Login | ✅ Live | Tap your name — no password, no friction |
| 🎬 HD / DVD Sections | ✅ Live | Two quality tiers, each with Family & Kids sub-sections |
| 📅 Timeline Feed | ✅ Live | ALL tab groups movies by Today / Yesterday / X days ago |
| ❤️ Favourites | ✅ Live | Heart any movie — saved to your device |
| 🔖 Watch Later | ✅ Live | Bookmark movies to watch later |
| ⭐ Star Ratings | ✅ Live | Rate any movie 1–5 stars |
| ⬇ Direct Download | ✅ Live | Opens admin's link directly — no ads |
| ▶ Stream Online | ✅ Live | Opens in mobile video player |
| 🔍 Smart Search | ✅ Live | Search by title, actor, genre |
| 🎭 Genre Filters | ✅ Live | Action, Drama, Comedy, Kids, Cartoon + more |
| 🔔 New Movie Bell | ✅ Live | Badge shows count of movies added since last visit |
| 🌐 Telugu / English | ✅ Live | Full language toggle — all text switches |
| 📊 Admin Analytics | ✅ Live | Bar + pie charts, stats, genre breakdown |
| 🎞 Movie Requests | ✅ Live | Family submits request → admin sees it instantly |
| 🔑 Admin Panel | ✅ Live | Post movies, manage library, fulfill requests |

</div>

---

## 🏗 Architecture

```
CHITRAM
│
├── 🎬 Splash Screen          → Animated spinning "C" logo (2.4s)
├── 🔐 Login
│   ├── Family Login          → Tap name chip or type → NGRK surname check
│   └── Admin Login           → Password protected
│
├── 🏠 Home Screen
│   ├── Tab: ALL              → Timeline (Today / Yesterday / X days ago)
│   ├── Tab: HD → Family/Kids
│   ├── Tab: DVD → Family/Kids
│   ├── Tab: Downloads        → Movies you've opened
│   ├── Tab: ❤️ Favourites
│   ├── Tab: 🔖 Watch Later
│   ├── Genre Filter Strip    → 9 genres
│   └── 📩 Request Movie FAB
│
├── 🎞 Movie Card             → Poster · Quality badge · Heart · Bookmark
├── 📋 Movie Bottom Sheet     → Details · Stream · Download · Rate
│
└── ⚙️ Admin Panel
    ├── Post Movie            → Title · Telugu title · Actor · Genre · Link
    ├── Library               → All posted movies with delete
    ├── Requests              → Family requests with "Mark Done"
    └── Analytics             → Bar chart · Pie charts · Stat cards
```

---

## 🛠 Tech Stack

| Layer | Technology | Source |
|---|---|---|
| **Frontend** | React 18 + TypeScript | — |
| **Styling** | Tailwind CSS v4 | — |
| **Build** | Vite 5 | — |
| **Animation** | Motion (Framer Motion fork) | [github.com/motiondivision/motion](https://github.com/motiondivision/motion) |
| **Notifications** | Sonner | [github.com/emilkowalski/sonner](https://github.com/emilkowalski/sonner) |
| **Charts** | Recharts | [github.com/recharts/recharts](https://github.com/recharts/recharts) |
| **Icons** | Lucide React | [github.com/lucide-icons/lucide](https://github.com/lucide-icons/lucide) |
| **Date Utils** | date-fns | [github.com/date-fns/date-fns](https://github.com/date-fns/date-fns) |
| **UI Primitives** | Radix UI | [github.com/radix-ui/primitives](https://github.com/radix-ui/primitives) |
| **Class Merging** | tailwind-merge | [github.com/dcastil/tailwind-merge](https://github.com/dcastil/tailwind-merge) |

---

## 🎨 Design System

| Token | Value | Usage |
|---|---|---|
| Background | `#07091a` | Deep navy — cinema dark |
| Card | `#0d1230` | Slightly lighter navy |
| Primary | `#f0b429` | Gold/amber — matches logo |
| Secondary | `#141b3d` | Surface panels |
| Muted | `#6b7194` | Subtitles, labels |
| Border | `rgba(120,140,255,0.12)` | Subtle blue-tinted hairlines |

**Fonts:** `Rajdhani` (display, headings) + `Inter` (body)

---

## 🚀 Quick Start (Web App)

```bash
# Clone the project
git clone https://github.com/AkshitNeelam/chitram.git
cd chitram

# Install dependencies (pnpm)
pnpm install

# Run dev server
pnpm dev
```

**Admin credentials:**
- Password: `chitram2024`

**Family login:** Type any name from Neelam, Gangisetty, Ramisetty, or Kola families.

---

## 📱 Install as PWA on Android

1. Open the app URL in Chrome on your Android phone
2. Tap the **⋮ menu** (top right)
3. Tap **"Add to Home Screen"**
4. The app installs like a native APK — icon on home screen, full-screen, no browser UI

> For a true `.apk` file, wrap with **Capacitor** (`npm i @capacitor/core @capacitor/android`)

---

## ⚙️ Admin Workflow

```
1. Log in with password: chitram2024
2. Go to "Post Movie" tab
3. Fill in:
   • Movie Title (English + Telugu)
   • Lead Actor
   • Genre
   • Download / Stream Link  ← paste Google Drive or direct link
   • Poster URL
   • Quality: HD or DVD
   • Section: Family or Kids
4. Tap "Post Movie to App"
   → Movie appears instantly for all family members
```

---

## 📊 Data Storage

All data is stored in **localStorage** on each device:

| Key | What it stores |
|---|---|
| `chitram_movies` | All posted movies |
| `chitram_reqs` | Movie requests |
| `chitram_user` | Logged-in user (persisted across sessions) |
| `chitram_dl` | Downloaded movie IDs |
| `chitram_fav` | Favourite movie IDs |
| `chitram_later` | Watch Later IDs |
| `chitram_ratings` | Star ratings per movie |
| `chitram_lang` | Language preference (en/te) |

> **Note:** For real-time sync across all family devices, wire to **Firebase Firestore** or **Supabase** — the data model is already compatible.

---

## 🗺 Roadmap

- [ ] Firebase / Supabase backend for real-time sync
- [ ] Push notifications (Firebase Cloud Messaging)
- [ ] True APK build via Capacitor
- [ ] Family chat / comments on movies
- [ ] Continue Watching with progress tracking
- [ ] Hindi dubbed movies section
- [ ] Offline download with service worker

---

## 📜 Open Source Credits

This project was built using the following open-source repositories:

- [kyechan99/capsule-render](https://github.com/kyechan99/capsule-render) — Animated README header
- [alexandresanlim/Badges4-README.md-Profile](https://github.com/alexandresanlim/Badges4-README.md-Profile) — Badge styling
- [matiassingers/awesome-readme](https://github.com/matiassingers/awesome-readme) — README inspiration
- [anuraghazra/github-readme-stats](https://github.com/anuraghazra/github-readme-stats) — Stats cards
- [motiondivision/motion](https://github.com/motiondivision/motion) — Animations
- [emilkowalski/sonner](https://github.com/emilkowalski/sonner) — Toast notifications
- [recharts/recharts](https://github.com/recharts/recharts) — Analytics charts
- [lucide-icons/lucide](https://github.com/lucide-icons/lucide) — Icon set
- [date-fns/date-fns](https://github.com/date-fns/date-fns) — Date utilities

---

<!-- Capsule Render footer wave -->
![footer](https://capsule-render.vercel.app/api?type=waving&color=0d1230,f0b429&height=120&section=footer&animation=fadeIn)

<div align="center">

**Made with ❤️ by Akshit Neelam · NGRK Families · Telugu Cinema**

*Private · Ad-Free · Family Safe*

</div>
