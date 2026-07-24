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
| 🎥 In-App Video Player | ✅ Live | Custom HTML5 player, double-tap seek, vertical swipe (volume/brightness), aspect switcher (fit/stretch/crop) |
| 💬 Real-Time Chat | ✅ Live | Chat with family using branch colors (Neelam, Gangisetty, Ramisetty, Kola), reply, emojis, image sharing |
| 🎬 60s Reels | ✅ Live | vertical swipe reels, uploader, templates, filters (vintage, warm, etc.), heart reactions |
| 🔄 Auto-Update | ✅ Live | launch version check, update prompt banner for web refresh & direct APK updates |
| 🍿 HD / DVD Sections | ✅ Live | Two quality tiers, each with Family & Kids sub-sections |
| 📅 Timeline Feed | ✅ Live | ALL tab groups movies by Today / Yesterday / X days ago |
| ❤️ Favourites | ✅ Live | Heart any movie — saved to your device |
| 🔖 Watch Later | ✅ Live | Bookmark movies to watch later |
| ⭐ Star Ratings | ✅ Live | Rate any movie 1–5 stars |
| ⬇ Direct Download | ✅ Live | Opens admin's link directly — no ads |
| 🔍 Smart Search | ✅ Live | Search by title, actor, genre |
| 🎭 Genre Filters | ✅ Live | Action, Drama, Comedy, Kids, Cartoon + more |
| 🔔 New Movie Bell | ✅ Live | Badge shows count of movies added since last visit |
| 🌐 Telugu / English | ✅ Live | Full language toggle — all text switches |
| 📊 Admin Analytics | ✅ Live | Bar + pie charts, stats, genre breakdown |
| 🎞 Movie Requests | ✅ Live | Family submits request → admin sees it instantly |
| 🔑 Admin Panel | ✅ Live | Post movies, manage library, fulfill requests, app update config |

</div>

---

## 🏗 Architecture

```
CHITRAM
│
├── 🎬 Splash Screen          → Netflix-style NEELAM presents CHITRAM intro with peacock-blue lasers & audio sting
├── 🔐 Login                  → Family Login chip / Admin Password (admin password: chitram2024)
│
├── 📱 5-Tab Layout           → Bottom Navigation (Instagram-style with active indicators & badges)
│   ├── Tab 1: Home           → HD/DVD sections, Search, Genre Filters, Continue Watching strip
│   ├── Tab 2: Reels          → Vertical swipe short videos with uploader, template/filters
│   ├── Tab 3: Chat           → Real-time family group chat using Supabase Realtime
│   ├── Tab 4: Downloads      → List of downloaded / watch-history files
│   ├── Tab 5: Profile        → Stats, personal language toggle, active logout
│
└── ⚙️ Admin Panel            → Manage library, fulfill requests, set app version & APK download link
```

---

## 🛠 Tech Stack

| Layer | Technology | Source |
|---|---|---|
| **Frontend** | React 18 + TypeScript | — |
| **Backend** | Supabase (Database + Realtime) | [supabase.com](https://supabase.com) |
| **Styling** | Tailwind CSS v4 | — |
| **Build** | Vite 6 | — |
| **Animation** | Motion (Framer Motion fork) | [github.com/motiondivision/motion](https://github.com/motiondivision/motion) |
| **Icons** | Lucide React | [github.com/lucide-icons/lucide](https://github.com/lucide-icons/lucide) |
| **Date Utils** | date-fns | [github.com/date-fns/date-fns](https://github.com/date-fns/date-fns) |

---

## 🚀 Quick Start (Web App)

```bash
# Clone the project
git clone https://github.com/AkshitNeelam/chitram.git
# Install dependencies
npm install
# Run dev server
npm run dev
# Build production bundle
npm run build
```

---

## 🔌 Database Setup (Supabase)

1. Create a project at [supabase.com](https://supabase.com).
2. Go to the SQL Editor and execute the script:
   - [supabase_migration_v2.sql](file:///home/vnx_7/Desktop/Game/Chitram%20Family%20Movie%20App/supabase_migration_v2.sql)
3. Set your environment variables in `.env` or `src/lib/supabase.ts`.
4. Enable **Realtime** on `chat_messages` and `reels` tables inside your Supabase settings.

---

## 🗺 Roadmap

- [ ] Push notifications (Firebase Cloud Messaging)
- [x] True APK build via Capacitor
- [x] Family chat & Real-time messages
- [x] Continue Watching with progress tracking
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
