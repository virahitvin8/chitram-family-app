# Baseline Source & Snapshot Inventory

- **Repository:** `https://github.com/virahitvin8/chitram-family-app`
- **Branch:** `main`
- **Pre-upgrade Zip Reference:** `chitram-family-app-main.zip` (snapshot marker `dda43062912f18cf00516d3338d976e27f8bf175`, per master spec)
- **Bundled Baseline APK:** `Chitram.apk` (`4,926,213` bytes, SHA-256 `873d03ef90dda7630b7566a18594d0e63501dcfd94a50be7dad3baefcc00a4f8`)
- **Active Upgrade Head:** `bdb6719fd8275b75de16ca66fcb31fbfaee110dc` (plus local `.agents/` and untracked `NotificationPanel.tsx` kept excluded from commits)

## Baseline Version Discrepancies Observed
| Artifact | Recorded Baseline Value | Notes |
|---|---|---|
| Owner-reported build | `3.0.28` | Reported in runtime feedback |
| `src/app/constants.ts` (pre-v3.1) | `3.0.26` fallback | Diverged from Gradle |
| `android/app/build.gradle` (pre-v3.1) | `versionCode 3`, `versionName "3.0.0"` | Caused installed Android app version display mismatch |
| `.github/workflows/build-apk.yml` (pre-v3.1) | `3.0.${github.run_number}` | Generated OTA zips ahead of native APK code |
| **Unified v3.1+ Truth (`src/app/version.json`)** | `appVersion: "3.1.0"`, `nativeVersionCode: 4`, `minNativeVersionCode: 4`, `iosBuildNumber: "4"` | Feeds web Vite env, OTA manifest, Android Gradle (`ANDROID_VERSION_CODE`), and iOS `MARKETING_VERSION` |

## Stack & Platform Reality
- **Retained Core:** React `18.3.1`, TypeScript, Vite `6.3.5`, Tailwind CSS `4.1.12`, Zustand `5.1.0`, TanStack Query `5.108.8`, Supabase JS `2.108.2`, Vidstack `1.15.7`, `hls.js` `1.7.5`, Leaflet `1.9.4`, Motion `12.23.24`, Swiper `14.5.0`.
- **Upgraded Mobile Shell:** Aligned `@capacitor/core`, `@capacitor/cli`, `@capacitor/android`, `@capacitor/ios` to `8.7.1`, AGP `8.13.0`, Gradle `8.14.3`, Android `compileSdkVersion = 36`, `targetSdkVersion = 36`, `minSdkVersion = 24`.
- **Added Domain Packages:** `chess.js@1.4.0`, `boardgame.io@0.50.2`, `lottie-web@5.13.0`, `@dicebear/core@9.2.2`, `@dicebear/collection@9.4.3`, `@capacitor/app-launcher`, `@capacitor/browser`, `@capacitor/geolocation`, `@capacitor/push-notifications`, `vitest@3.2.7`, `@testing-library/react@16.3.0`.
- **Desktop macOS:** Supported initially via responsive PWA (`base: './'`); native Tauri wrapper excluded per v4 §4.11 until a native macOS signing/notarization decision is approved.
