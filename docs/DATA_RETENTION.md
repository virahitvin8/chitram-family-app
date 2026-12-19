# Data Retention & Storage Lifecycle Policy

1. **Family Stories / Family Scroll (`stories` table & `family-media` bucket):**
   - Ephemeral lifetime strictly `7 days` (`expires_at = created_at + interval '7 days'`).
   - UI queries filter `expires_at > now()`.
   - Edge Function `cleanup-expired-stories` deletes expired database rows AND purges underlying Storage objects (deployable as scheduled cron once `SUPABASE_SERVICE_ROLE_KEY` is configured).
2. **YouTube Search Cache (`youtube_search_cache`):**
   - Cached search metadata expires after `6 hours` (`expires_at`) per YouTube Data API compliance. No video or audio stream bytes are stored.
3. **Live Family Locations (`family_locations`):**
   - Ephemeral opt-in coordinates expire automatically at `sharing_until` (`15` or `60` minutes). Stop-sharing updates `sharing_enabled = false` immediately.
4. **Offline Local Caches (`localStorage`):**
   - `fp_astra_offline_outbox` retains up to `50` queued messages and deletes items on delivery confirmation.
   - `fp_astra_offline_waypoints` retains up to `60` user-saved/imported emergency pins locally on device and clears upon Sign Out.
5. **Account / Sign Out Wipe (`signOutFromFamilyPlayer`):**
   - Clears active room, profile keys, offline waypoints/caches, and local session state from the device cleanly.
