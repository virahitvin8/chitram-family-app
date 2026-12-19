# Build, Signing & Verification Evidence Log

## Local Verification (Post-Final Edit — v5 Resilience Upgrade)
1. `npm run test` (`vitest run`):
   - `tests/security/astraAndTenantSecurity.test.ts`: `8/8 passed`
   - `tests/security/resilienceFailureInjection.test.ts`: `6/6 passed`
   - `src/services/__tests__/securityAndMedia.test.ts`: `4/4 passed`
   - `src/features/hub/__tests__/games.test.ts`: `7/7 passed`
   - **Total:** `4 test files, 25/25 tests passed`
2. `npm run typecheck` (`tsc --noEmit`): exited `0`.
3. `npm run build` (`vite build`) + `npm run ota:manifest`: exited `0`, Workbox generated `dist/sw.js` with `101` precached entries (`4319.28 KiB`, including bundled `Inter` and `Noto Sans Telugu` `.woff2` fonts), and generated `dist/ota-manifest.json` after SW emission.
4. `npx cap sync android` & `npx cap sync ios`: both exited `0` (8 Capacitor plugins detected).

## GitHub Actions CI Evidence
- **Verified Green Release Run (`bdb6719`, Run `50465814186`):**
  - `build-android-and-release` (Job `155715600835`): **PASSED (`5m22s`)** — AGP `8.13.0`, Gradle `8.14.3`, Android SDK `36`.
    - `Verify APK Signature & Metadata`: `Verifies`, `Verified using v2 scheme (APK Signature Scheme v2): true`, `Number of signers: 1`.
    - Release published: [`v3.1.31`](https://github.com/virahitvin8/chitram-family-app/releases/tag/v3.1.31) with `FamilyPlayer.apk` (`12,078,813` bytes) and `familyplayer-ota-bundle.zip` (`1,423,534` bytes).
  - `build-ios-archive` (Job `155715601071`): **PASSED (`1m35s`)** — uploaded unsigned `FamilyPlayer-iOS-Unsigned` `.xcarchive` artifact on `macos-latest`.
- Final verification run for this Astra Offline + v4 documentation push triggers immediately upon committing this batch to `main`.
