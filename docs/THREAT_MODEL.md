# FamilyPlayer — Security & Privacy Threat Model

## 1. Trust Boundaries
1. **Untrusted Client Device (Android APK / iOS / Web PWA):** Contains public `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, plus user session JWT from `supabase.auth`. Cannot be trusted to enforce authorization, room isolation, invite validation, call permission bypassing, or OTA pointer integrity.
2. **Supabase PostgreSQL + RLS (`001_init.sql` + `003_multifamily_stories_calls_games.sql`):** Enforces multi-family isolation via `auth.uid()` and `public.is_room_member(room_id)` across `chat_messages`, `family_stories`, `call_sessions`, `family_locations`, `media_items`, `game_rooms`, and `storage.objects`.
3. **Supabase Edge Functions (Server-Side Secrets):** Hold privileged credentials (`CF_TURN_TOKEN_ID`, `CF_TURN_API_TOKEN`, `FCM_SERVICE_ACCOUNT_JSON`, `SUPABASE_SERVICE_ROLE_KEY`).
4. **GitHub Actions Release Pipeline:** Holds Android release keystore & passwords (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`) and optional `SUPABASE_SERVICE_ROLE_KEY` for publishing verified OTA manifests.

## 2. Mitigated Threats
| Threat | Previous Exposure (`v3.0.28`) | Mitigation Implemented / Ready |
|---|---|---|
| Cross-family data read/write | Legacy global `chat_messages`, `family_users`, `movies` with `USING (true)` RLS | `003` drops permissive `USING (true)` policies and replaces them with `is_room_member(room_id)` / `auth.uid() = user_id`; services scope queries by active `room_id`. |
| Unauthorized OTA redirect / tampering | `app_config` writable by anon key (`WITH CHECK (true)`) & unvalidated URL | `003` locks `app_config` writes to `service_role`; `otaService.ts` checks `isTrustedOtaUrl` allow-list + `minNativeVersionCode` compatibility. |
| Self-join via raw UUID | `members_insert_self` allowed direct insert into `room_members` | `003` restricts direct insert to room owner and validates invite hashes server-side inside `join_room_by_code()`. |
| Release signing secret exposure | `chitram-release.keystore` + Gradle passwords committed in repo | Keystore backed up externally, scrubbed from working tree & `build.gradle`, `.gitignore` hardened, secrets uploaded to GitHub CI (`gh secret set`). NOTE: older Git commits still retain history blobs until owner approves repository history rewrite or Play key rotation. |
| Unconsented / stale location exposure | Global `family_users` coordinates & city fallback on `'family_map_world'` | `family_locations` requires opt-in, `sharing_until > now()`, active `room_id` membership, pause/stop control, and manual permission request on user tap. |
| Call hijacking / background drop | Chat-thread-only WebRTC listener (`fp_call_${channelId}`), STUN-only | Global room call listener (`GlobalCallOverlay`), persistent `call_sessions`, Cloudflare TURN credentials Edge Function, explicit callee Accept/Decline gate before camera/mic access. |
| Story storage bloat | Missing `reels` table (`404`) and zero cleanup | `family_stories` defaults `expires_at = now() + 7 days`; `purge_expired_stories()` + `cleanup-expired-stories` Edge Function remove both metadata rows and Storage objects. |
