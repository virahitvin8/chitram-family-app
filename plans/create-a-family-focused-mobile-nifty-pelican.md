# Chitram — Family Telugu Movie App

## Context

The user wants a private family app called **Chitram** (C-H-I-T-R-A-M) for sharing Telugu movies with family members. It is inspired by the Movierulz dark-grid UI. The deliverable is built as a mobile-first React web app (PWA-installable on Android), since the sandbox can only produce React — not a compiled APK. The app uses localStorage for data persistence (simulating a backend), making it fully functional as a demo/prototype that could be wired to Firebase later.

**Important note to user:** This environment builds React web apps, not native Android APKs. The output will be a mobile-first Progressive Web App (PWA) that can be added to the Android home screen and behaves exactly like an app. If a true `.apk` file is needed, the codebase would need to be wrapped in Capacitor/Cordova (a separate step).

---

## Aesthetic Direction

- **Stance**: Dark cinema — deep black background (#0c0c0c), charcoal card surfaces, gold/amber accent for Telugu cinema warmth
- **Fonts**: `Rajdhani` (display, bold headings — South Indian feel) + `Inter` (body, clean readability)
- **Palette**: Near-black bg → charcoal cards → amber/gold primary → green for HD badge, blue for DVD badge
- **Layout**: Mobile-first (max 430px content column), scrollable grid of 2-column movie cards, bottom sheet for detail

---

## Architecture (Single-File React App)

All code lives in `src/app/App.tsx`. State is managed with `useState` + `useEffect` + `localStorage`.

### State Slices
```
movies[]         — title, poster, quality(HD|DVD), category(Family|Kids), teluguLink, uploadedAt
requests[]       — movieName, requestedBy, timestamp
familyMembers[]  — name (whitelist, seeded with defaults)
currentUser      — { name, role: 'family'|'admin'|null }
activeTab        — 'ALL' | 'HD' | 'DVD'
activeSubTab     — 'Family' | 'Kids'
selectedMovie    — movie | null (for bottom sheet)
view             — 'login' | 'home' | 'admin'
```

### Screens / Views
1. **Login Screen** — two cards: "Family Login" (enter name → checks whitelist) and "Admin Login" (enter password `chitram2024`)
2. **Home Screen** — header + tab bar + movie grid + floating "Request Movie" FAB
3. **Admin Panel** — tabbed: Movies (add/edit form) | Requests (read-only list)
4. **Bottom Sheet** — movie detail overlay with download link and metadata

---

## Navigation Structure

```
Top Tab Bar:  [ ALL ]  [ HD ]  [ DVD ]
                              ↓ when HD or DVD selected:
Sub-tab bar:  [ Family ]  [ Kids ]
```

- **ALL**: All movies sorted by `uploadedAt` descending, with HD/DVD/Family/Kids badges
- **HD > Family**: HD movies with category=Family
- **HD > Kids**: HD movies with category=Kids
- **DVD > Family**: DVD movies with category=Family
- **DVD > Kids**: DVD movies with category=Kids

---

## Components (all inline in App.tsx)

| Component | Description |
|---|---|
| `LoginScreen` | Two-card login (family name / admin password) |
| `HomeScreen` | Header, TabBar, SubTabBar, MovieGrid, RequestFAB |
| `MovieCard` | 2-column card: poster, title, quality badge, category tag, time-ago |
| `MovieBottomSheet` | Slide-up overlay: full poster, title, year, download button, close |
| `RequestModal` | Dialog: movie name input + submitter name + submit |
| `AdminPanel` | Tabbed admin: AddMovieForm, MovieList, RequestsList |
| `AddMovieForm` | Title, poster URL, video/download URL, quality radio, category radio |

---

## Seed Data (Telugu Movies — Realistic)

Pre-loaded movies to make it feel live:
- Pushpa 2: The Rule (HD, Family)
- Kalki 2898 AD (HD, Family)
- Devara Part 1 (HD, Family)
- Lucky Baskhar (DVD, Family)
- Hanuman (HD, Kids)
- Skanda (DVD, Family)
- Eagle (DVD, Family)
- Balagam (DVD, Family)

Seed family members: Ramesh, Priya, Sita, Ravi, Anjali, Guest

---

## Key Interactions

- **Family login**: type name → if in whitelist → enter home → name saved to localStorage
- **Admin login**: password `chitram2024` → admin panel
- **Tab switch**: ALL / HD / DVD — HD and DVD reveal sub-tabs
- **Movie card tap**: opens bottom sheet with download button (links to the `videoUrl`)
- **Download button**: opens video URL in new tab (simulates direct download link)
- **Request Movie FAB**: floating button → modal with movie name + auto-fills logged-in user name
- **Admin > Add Movie**: form posts to localStorage movies array → immediately visible in grid
- **Admin > Requests**: read-only list of submitted movie requests
- **Logout**: clears session, returns to login

---

## Files to Modify

1. **`src/app/App.tsx`** — full replacement with complete app
2. **`src/styles/fonts.css`** — add Google Fonts: Rajdhani (700, 600) + Inter (400, 500)
3. **`src/styles/theme.css`** — update tokens: dark cinema palette (black bg, charcoal card, amber accent)

---

## Verification

1. Login with family name "Ramesh" → enters home, sees movie grid
2. Switch HD tab → Family/Kids sub-tabs appear → grid filters correctly
3. Switch DVD tab → same sub-tab behavior
4. ALL tab → all movies in chronological order with format badges
5. Tap a movie card → bottom sheet appears with download button
6. Request movie FAB → modal opens, submit → appears in admin panel
7. Logout → return to login
8. Admin login (password: chitram2024) → admin panel with two tabs
9. Add a new movie via admin form → appears immediately in home grid
10. View requests tab in admin → shows family requests
