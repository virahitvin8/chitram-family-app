# Build, Signing & Verification Evidence Log

## Local Verification (Post-Final Edit — v3.2.1 Multilingual Sections, Poor-Network ABR & OTA Diagnostics)
1. `npm run test` (`vitest run`):
   - `tests/security/astraAndTenantSecurity.test.ts`: `8/8 passed`
   - `tests/security/resilienceFailureInjection.test.ts`: `6/6 passed`
   - `src/services/__tests__/mediaResilience.test.ts`: `8/8 passed`
   - `src/features/hub/__tests__/games.test.ts`: `7/7 passed`
   - `src/services/__tests__/securityAndMedia.test.ts`: `4/4 passed`
   - **Total:** `5 test files, 33/33 tests passed`
2. `npm run typecheck` (`tsc --noEmit`): exited `0`.
3. `npm run build` (`vite build`) + `npm run ota:manifest`: exited `0`, Workbox generated `dist/sw.js` with `101` precached entries (`4345.12 KiB`, including bundled `Inter` and `Noto Sans Telugu` `.woff2` fonts), and generated `dist/ota-manifest.json` (`v3.2.1`) after SW emission.
4. `npx cap sync android` & `npx cap sync ios`: both exited `0` (8 Capacitor plugins detected).

## GitHub Actions CI Evidence
- **Verified Green Release Run (`e9a33da`, Run `50474661139`):**
  - `build-android-and-release` (Job `155743252484`): **PASSED (`3m44s`)** — signed `FamilyPlayer.apk` + `familyplayer-ota-bundle.zip` published to [`v3.2.33`](https://github.com/virahitvin8/chitram-family-app/releases/tag/v3.2.33).
  - `build-ios-archive` (Job `155743252877`): **PASSED (`1m41s`)** — uploaded unsigned `FamilyPlayer-iOS-Unsigned` `.xcarchive` artifact on `macos-latest`.
- **Previous Green Baseline (`bdb6719`, Run `50465814186`):**
  - `build-android-and-release` (`5m22s`), `Verify APK Signature & Metadata` (`Verifies`, v2 scheme `true`), [`v3.1.31`](https://github.com/virahitvin8/chitram-family-app/releases/tag/v3.1.31).
- Verification run for `v3.2.1` triggers automatically upon pushing this commit to `main`.
