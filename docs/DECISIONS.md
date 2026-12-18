# Architecture & Design Decisions

1. **Redeveloping `chitram-family-app` in-place:**
   - Kept `applicationId "com.ngrk.chitram"` and `chitram-release.keystore` in `android/app/build.gradle` so existing Chitram APK users can upgrade seamlessly to FamilyPlayer without uninstalling.
   - Bumped `versionCode` to `3` and `versionName` to `"3.0.0"`.
2. **Automatic Over-The-Air (OTA) Updates:**
   - Integrated `@capgo/capacitor-updater` + `otaService.ts` + GitHub Pages `ota-manifest.json` + `familyplayer-ota-bundle.zip` + Supabase `app_config` (`latest_version`, `ota_version`, `ota_bundle_url`, `apk_download_url`).
   - Any push to `main` triggers GitHub Actions to build `dist/`, package the OTA zip, deploy to GitHub Pages, and build the signed APK release. Installed apps automatically download and apply the new web bundle on next launch/resume without reinstalling.
3. **Telegram/WhatsApp-Style Family Chat:**
   - Upgraded `chat_messages` to support `channel_id` (`family_group` for the whole family + `dm:{a}_{b}` for personal 1-on-1 chats), `shared_media` JSONB for sharing FamilyPlayer movies/videos/shorts/TV/hub links as interactive cards, `reactions` JSONB, photo attachments, unread counters, and real-time browser/in-app notifications.
4. **Supabase Backwards Compatibility:**
   - Preserved all existing Chitram tables (`movies`, `requests`, `chat_messages`, `playback_progress`, `reels`, `app_config`) while adding `family_rooms`, `room_members`, `media_items`, `watch_progress`, `saved_channels`, `youtube_search_cache` and localStorage demo fallback.
