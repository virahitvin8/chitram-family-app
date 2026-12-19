# Chitram.apk — Static Audit Report

- **File:** `Chitram.apk`
- **Size:** `4,926,213` bytes
- **SHA-256:** `873d03ef90dda7630b7566a18594d0e63501dcfd94a50be7dad3baefcc00a4f8`
- **Inspection Tools Available:** `/usr/bin/unzip`, `/usr/bin/keytool`, `strings` (`apksigner`, `aapt`, `aapt2`, `apkanalyzer`, `jadx` were **not installed** in the Linux build container; therefore binary XML decompilation of `AndroidManifest.xml` inside `Chitram.apk` was limited to string/asset inspection rather than raw AXMLEditor parsing).

## Certificate & Signing Continuity Finding (P0)
- Inspecting `META-INF/*.RSA` inside `Chitram.apk` with `keytool -printcert`:
  - `Owner: C=US, O=Android, CN=Android Debug`
  - `Issuer: C=US, O=Android, CN=Android Debug`
  - `SHA1: 0B:3D:82:2B:9F:61:C3:37:E8:1D:75:C9:71:9C:48:8C:A1:D3:E6:4C`
  - `SHA256: 62:8E:44:3E:83:B4:A6:3C:86:08:11:0C:31:77:B0:C9:C2:30:EA:E1:9C:D9:DF:85:00:59:93:62:50:A3:5D:34`
- **Implication:** The legacy snapshot `Chitram.apk` checked into Git was signed with an Android Debug key, whereas `v3.0.17+` release APKs were signed with the release keystore (now secured outside Git at `/home/akshit/Desktop/familyplayer-keystore-backup/chitram-release.keystore` and GitHub Secrets).
  - Devices running a **release-signed** APK (`v3.0.17+`) upgrade seamlessly in place with CI `FamilyPlayer.apk`.
  - Devices still running the **debug-signed** `Chitram.apk` snapshot (`SHA256: 62:8E:44:...`) cannot be upgraded over Android PackageInstaller by a release-signed APK due to Android's signature continuity check; they require uninstalling the debug APK once before installing release `FamilyPlayer.apk`.

## Bundled Web & Capacitor State in `Chitram.apk`
- `assets/capacitor.config.json`:
  - `appId`: `com.ngrk.chitram`
  - `appName`: `Chitram`
  - `server.cleartext`: `true` (**P0 insecure default** — disabled in v3.1+ `capacitor.config.json` and `AndroidManifest.xml` `usesCleartextTraffic="false"`).
- `assets/capacitor.plugins.json`: `[]` (no native Capacitor plugins bundled at baseline, explaining why file transfers, native video playback, background push notifications, and permission flows failed cleanly in baseline Android runtime).
- `assets/public/index.html`:
  - Title: `Chitram Family Movie App`
  - Bundle script: `/assets/index-Bf_WXf-s.js` (`529,318` bytes) with absolute root `/` script path rather than relative `./`.
- `assets/public/assets/index-Bf_WXf-s.js` string probes confirmed usage of legacy global tables (`movies`, `chat_messages`, `app_config`) and string constant `NGRK`, plus `assets/public/firebase-messaging-sw.js` (`3,695` bytes).
