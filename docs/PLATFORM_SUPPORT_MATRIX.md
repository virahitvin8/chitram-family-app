# Platform Support Matrix (Measured & Verified Status)

| Platform | Runtime Target | Build Pipeline Status | Verified Checks | Known Unverified / Pending Hardware Gates |
|---|---|---|---|---|
| **Android APK** | Capacitor `8.7.1`, `com.ngrk.chitram`, AGP `8.13.0`, SDK `36` (`minSdk 24`) | **CI GREEN** (`v3.1.31` release `FamilyPlayer.apk` `12,078,813` bytes, v2 signed) | Typecheck, Vite/PWA build, `cap sync android`, Gradle `assembleRelease`, `apksigner verify --verbose` | Physical Android two-device FCM wake, ExoPlayer hardware HEVC test, and in-place upgrade over `v3.0.17+` APK (`NOT_AUDITED` on Linux CI) |
| **iOS (iPhone)** | Capacitor `8.7.1` SPM, `com.ngrk.chitram` | **CI GREEN (Unsigned)** (`build-ios-archive` passed in `1m35s` on `macos-latest`) | Vite build, `cap sync ios`, `xcodebuild archive` (`FamilyPlayer-iOS-Unsigned`) | Apple Developer Distribution Team Provisioning Profile + physical iPhone APNs / CallKit testing (`BLOCKED` on owner Apple Dev account) |
| **Web / PWA** | Vite `6.3.5` + Workbox (`base: './'`) + bundled offline WOFF2 fonts | **VERIFIED** (`100` precache entries, `4280.78 KiB`) | Vitest (`19/19`), `tsc --noEmit`, `vite build`, offline font & asset bundling | Mobile Safari/Chrome interactive E2E screenshots (`NOT_AUDITED` without headless browser binaries) |
| **macOS Desktop** | Responsive Web / PWA | **SUPPORTED AS PWA** | Identical Vite/PWA bundle works in Safari/Chrome on macOS | Native Tauri wrapper intentionally `DEFERRED` per v4 §4.11 until signed desktop demand warrants it |
