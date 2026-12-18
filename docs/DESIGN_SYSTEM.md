# FamilyPlayer Design System

## Visual Tokens
- **Background:** `#0B0B0F` (OLED cinema dark)
- **Card Surface:** `#16161D`
- **Elevated Surface:** `#20202A`
- **Border:** `#272733`
- **Primary Accent:** `#E50914` (Play CTA, active tab, progress bar)
- **Download / Success Accent:** `#22C55E`
- **Info Accent:** `#3B82F6`
- **Warning Accent:** `#F59E0B`
- **Text Primary:** `#F4F4F6`
- **Text Muted:** `#A1A1AA`
- **Font:** Inter / system sans-serif. Titles 16px bold, metadata 13px, badges 11px.
- **Radius:** 16px cards, 24px big tiles.

## Per-Profile Accessibility Scale
| Profile | Age | Min Tap Target | Text | Navigation |
|---|---|---|---|---|
| Little Kids | 0–8 | 72px | Icons only, huge tiles | Minimal (single Back button) |
| Explorers | 8–16 | 56px | Icon + short label | Bottom bar |
| Youth & Tech | 16–25 | 48px (56px primary) | Standard | Bottom bar / Left rail |
| Adults | 25–45 | 48px (56px primary) | Standard | Bottom bar / Left rail |
| Seniors | 45–80 | 64px | 120% text scale, high contrast | Huge labels |

## Navigation & Gestures
- **Mobile (`< 768px`):** Fixed bottom bar (`Home`, `Live TV`, `Shorts`, `Chat`, `Hub`, `Vault` — compact 5-6 items with unread Chat badge). Search & Downloads in top bar.
- **Tablet / Desktop / TV (`>= 768px`):** Left rail + 3–4 column grid + D-pad `focus-visible` 3px outline.
- **Gestures:** Tap = play/pause; Swipe up/down = next/previous channel or short; Long-press top-left 3s = Parent Gate.
