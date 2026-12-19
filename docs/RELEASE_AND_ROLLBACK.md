# Release Integrity, Signing Continuity & Rollback Procedure

## Android Signing Continuity (`com.ngrk.chitram`)
- **Release Keystore Status:** Exported outside Git to `/home/akshit/Desktop/familyplayer-keystore-backup/chitram-release.keystore` (`chmod 600`; SHA-256 prefix `788eb0f61ea5`) and stored encrypted in GitHub Actions Secrets (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`). Never stored inside repo or Vite bundles.
- **Baseline Debug Snapshot Distinction (`Chitram.apk`):** Static inspection confirmed `Chitram.apk` checked into old commits (`SHA-256: 873d03ef...`) carried `CN=Android Debug` (`62:8E:44:...`). Devices running `v3.0.17+` release APKs upgrade in place with `FamilyPlayer.apk`; devices still on the debug snapshot require uninstalling the debug binary once before installing release-signed `FamilyPlayer.apk`.

## Server-Only OTA Publishing & Rollback
1. GitHub Actions builds web assets + `ota-manifest.json` (`version`, `minNativeVersionCode`, `sha256`, `bytes`, `bundleUrl`, `apkUrl`).
2. When `SUPABASE_SERVICE_ROLE_KEY` is configured in GitHub Secrets, CI uploads `familyplayer-ota-bundle.zip` to Storage and updates `app_config` **exclusively server-side** (anon clients have read-only access under `003` RLS).
3. Client `otaService.ts` rejects any bundle outside trusted release/Supabase hosts or requiring a higher `minNativeVersionCode` (directing to APK install instead of applying an incompatible web layer).
4. **Rollback:** Calling `CapacitorUpdater.reset()` or publishing the prior release zip tag restores the embedded native web bundle immediately without reinstalling the APK.
