# Privacy, Location Consent & Emergency Telemetry

1. **Opt-In Only Location Prompts:** `MainActivity.java` no longer requests GPS on startup. Coarse/fine GPS permission (`requestOptInLocationPermission`) prompts only when the member taps `Detect & Share Location` in `FamilyMapPage` or `Lock Satellite GNSS` in `AstraOfflinePage`.
2. **Tenant & Freshness Enforcement:** `family_locations` RLS in `003_multifamily_stories_calls_games.sql` permits reads strictly for authenticated members of the same `room_id` while `sharing_enabled = true AND sharing_until > now()`.
3. **No City Fallback Pretending Live GPS:** Never synthesizes a city centroid as a live user pin on Family Map. Offline Astra Radar explicitly separates `(Cached Pin)` from live GNSS hardware fixes and regional static reference hubs.
4. **Precision Control & Immediate Revocation:** Members can switch between exact GPS and approximate (`~1.1 km` rounded coordinates) before sharing, and tap `Stop Sharing` at any moment to clear their pin immediately.
5. **Calling Consent:** Ambient glow lines on the map show proximity only; tapping audio/video still creates a standard ringing invitation requiring explicit **Accept / Reject** on the recipient device.
