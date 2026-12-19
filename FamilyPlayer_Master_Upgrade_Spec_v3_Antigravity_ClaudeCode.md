# FamilyPlayer — Master Upgrade Specification & Agent Execution Manual

**For Google Antigravity + Claude Code**  
**Target repository:** `https://github.com/virahitvin8/chitram-family-app`  
**Source archive audited:** `chitram-family-app-main.zip`  
**Archive snapshot marker:** `dda43062912f18cf00516d3338d976e27f8bf175`  
**User-reported baseline:** Family Player v3.0.28  
**Document revision:** 3.0 — 19 December 2026  
**Product target:** Premium, ad-free-at-the-app-level family media, communication, social, news and games ecosystem across Android, iOS and macOS/web.

> **Mission:** Upgrade the existing FamilyPlayer/Chitram codebase in place. First secure and stabilize the system, then build the requested family-first experience through small verified phases. Do not throw away working features or rewrite the app merely because a different framework is fashionable. Inspect, measure, explain, implement, test and document every change.

> **Critical platform boundary:** This blueprint does **not** authorize YouTube ad blocking, YouTube stream extraction, DRM circumvention, background playback outside the permitted player, or unauthorized downloads. FamilyPlayer itself must contain no third-party advertising. YouTube must use permitted official playback; the ads YouTube serves remain under YouTube's control. Fully ad-free media can be provided for original, licensed, public-domain or otherwise authorized sources.

---

## 0. Instruction hierarchy and how the agents must work

This file unifies three different inputs. Keep their roles distinct:

1. **The separately uploaded `AGENTS.md` — “xcW — The Bench”.** This is the collaboration/working-style sheet. Apply its useful engineering rules: inspect the relevant files first, preserve existing conventions, do the requested work rather than narrating a plan, make reasonable reversible assumptions, produce complete deliverables, and never claim unverified results. Its persona and chat-voice text is not an application feature specification.
2. **The `AGENTS.md` inside the uploaded FamilyPlayer source archive.** This is the project-specific technical instruction file. It defines the React/TypeScript/Vite/Tailwind/Capacitor/Supabase baseline and the hard invariants for direct video streaming, YouTube playback, relative Vite base path, kid-safe link filtering, environment fallback, URL schemes, and preserving the Chitram Android upgrade identity. Keep these rules in force and update them only through an explicit, reviewed change.
3. **This master specification.** It is the full product scope and implementation blueprint built from the feature requests, the source archive, the supplied GitHub repository directory, and current primary documentation.

Do not overwrite the repository's project `AGENTS.md` with the separately uploaded “xcW — The Bench” file. If its working principles need to live in the repo, preserve the project rules in `/AGENTS.md` and place the collaboration sheet in `/docs/AI_COLLABORATION.md` or merge only the compatible working principles without losing project invariants.

Both Antigravity and Claude Code must:

1. Read this complete file and the repository's current `AGENTS.md`, `CLAUDE.md`, `README.md`, `docs/DECISIONS.md`, `docs/DESIGN_SYSTEM.md`, `docs/LICENSES.md`, `supabase/migrations/001_init.sql`, `supabase/migrations/002_familyplayer_chat_ota.sql`, `supabase_setup.sql`, and the affected feature/service files before editing.
2. Treat the supplied ZIP as a dated source snapshot, not a substitute for the live private repository. Confirm current branch, commit and working tree first; compare the live checkout with the archive before relying on source observations.
3. Inspect before modifying. Preserve working routes, components, data contracts and the existing Android upgrade path. Do not replace the current framework simply because an alternative appears in the repository catalogue.
4. Work directly on a bounded task. Do not fill the chat with a narrated plan; create the actual audit/spec/task files in the repository as the work product. Stop only when an approval or missing credential/device is genuinely required.
5. Record the exact files, schema objects, endpoints, package versions, current user flows, reproducible bugs and test evidence in `docs/FORENSIC_AUDIT.md` and `docs/KNOWN_FAILURES.md`.
6. Treat this plan as product requirements, but treat the checked-out source, current upstream API docs, platform documentation, license texts and live database configuration as authoritative for implementation details.
7. Never claim a task is fixed merely because the code compiles. Demonstrate it with automated tests and, where device behavior matters, real Android/iOS/macOS testing. Mark unrun checks clearly.
8. Keep each change reviewable and reversible. One specialist owns a ticket and branch/worktree. Do not let agents concurrently edit the same files or shared API/schema contracts.
9. Update this specification's implementation status, `docs/DECISIONS.md`, `docs/LICENSES.md`, `docs/KNOWN_FAILURES.md` and release evidence as work progresses.

### Required status labels

- `NOT_STARTED` — not investigated.
- `AUDITED` — code, data, policy and runtime behavior inspected; evidence recorded.
- `BLOCKED` — requires credentials, a vendor agreement, a device, store approval or a product decision.
- `IMPLEMENTED` — code merged on a feature branch, with tests.
- `VERIFIED` — acceptance criteria passed on the required targets.
- `REJECTED` — unsafe, incompatible, legally unsuitable or not worth the maintenance cost; rationale recorded.

Do not label an untested change `VERIFIED`.

---

# 1. Existing codebase: audited facts and starting point

The following observations are from the uploaded source ZIP, not assumptions. The ZIP comment carries snapshot marker `dda43062912f18cf00516d3338d976e27f8bf175`; recheck each observation against the live private repository before implementation because the branch may have changed after the archive was made. This was a static source review: no claim is made here that `npm run typecheck`, `npm run build`, Android builds, production migrations or device tests passed.

## 1.1 Current stack

| Area | Current source evidence | Consequence |
|---|---|---|
| Frontend | React 18, TypeScript, Vite 6, Tailwind CSS 4 | Keep the React/TypeScript architecture unless an audit proves a specific limitation. `react` and `react-dom` appear under optional peer dependencies rather than ordinary app dependencies; verify and normalize this in the package manifest. |
| App state/data | Zustand, TanStack Query, Supabase JS | Reuse existing state and query patterns; avoid introducing a second global state/data framework. |
| UI | Radix UI, MUI, Lucide React, `motion`, Swiper, existing custom components | Build the new green design system from the existing tools before adding animation dependencies. Do not install React Native-only animation libraries into this Capacitor app. |
| Media | Vidstack, hls.js, YouTube privacy-enhanced iframe embeds | Diagnose source/codec/network/player behavior before replacing the media layer. |
| Backend | Supabase Auth, Postgres, Realtime, Storage | Retain Supabase unless load/security/cost tests show a concrete reason to add a separate service. |
| Mobile shell | Capacitor core/Android 8.x, Capacitor CLI 7.6.x, Capgo updater 8.x | Android wrapper exists. CLI and native packages are on different major versions; align all Capacitor packages to one compatible major before native work. |
| Other platforms | PWA/web resources present; no `ios/` directory and no native macOS project in the archive | PWA and Android are the current delivery targets. iOS needs `@capacitor/ios` and an Xcode build pipeline. macOS is initially the responsive PWA; a native desktop shell is a separate decision. |
| App version | `src/app/constants.ts` falls back to `3.0.26`; Android `versionName` is `3.0.0`; user-reported build is `3.0.28` | Reconcile version metadata before building or publishing. Do not silently choose one. |
| Android identity | `applicationId` and namespace are `com.ngrk.chitram`; app label is FamilyPlayer | Preserve the application ID and the same signing identity for upgrades unless a formally approved migration is planned. |

## 1.2 Existing features worth retaining and improving

- Home, Live TV, YouTube, movie/vault browsing, Family Chat, Vault, profile selection, settings, family map, TV Connect, Downloads, Search, How It Works and Fun Hub screens already exist.
- Supabase migrations define newer `family_rooms`, `room_members`, `media_items`, watch progress, saved channels and YouTube search cache objects.
- The project already contains official `youtube-nocookie.com` iframe integration, HLS playback, a universal player, download and external-player fallbacks, family chat, a WebRTC call client, reels upload, a 6-digit phone-to-TV pairing flow and several game prototypes.
- The existing app has a custom theme system, responsive UI components, Supabase migrations, GitHub Actions build/release workflow, GitHub Pages OTA manifest and Capgo updater integration.
- The current agent rules correctly prohibit media-byte proxying, YouTube signature deciphering, PO-token generation, DRM bypass and YouTube download scrapers. Preserve and strengthen these rules.

## 1.3 High-priority defects and architectural gaps found in the archive

### P0 — Security and release integrity

1. **Signing material is present in the source archive.** The archive includes `android/app/chitram-release.keystore`, and release-signing credentials are hard-coded in `android/app/build.gradle`. Do not print, copy or repeat any secret value. Remove secrets from tracked files and Git history after determining exposure scope. Keep a secure encrypted backup and use protected CI secrets or a secrets manager. Do not blindly replace the Android signing identity: first verify Play App Signing / upload-key status and create a safe upgrade/rotation plan for existing `com.ngrk.chitram` installations.
2. **The ignore rules do not adequately exclude signing files.** Add suitable patterns for keystores, JKS/P12/PEM files and local secret files. Ensure examples use placeholders only.
3. **`capacitor.config.json` enables cleartext traffic.** Disable it in production; permit cleartext only in a clearly isolated local development profile if absolutely required.
4. **The supplied `002_familyplayer_chat_ota.sql` has permissive policies.** It includes broad policies equivalent to `USING (true)` / `WITH CHECK (true)` for chat, profile/location and app configuration records. That is not a safe multi-family authorization model. Check the live database policies and grants first, then replace them with member/role-specific RLS and least-privilege grants.
5. **OTA/app configuration must not be writable by ordinary clients.** Public read access to carefully selected non-sensitive configuration may be acceptable; writes must be restricted to trusted server/admin roles. Verify bundle host, signature/hash and version before applying an update. Do not load and execute an arbitrary URL from a broadly writable database row.
6. **The `room_members` insertion path needs an invite validation review.** The initial migration allows a user to insert a membership row when `auth.uid() = user_id`; this must not let a user add themselves to any room simply by knowing/guessing a room UUID. Validate invitations server-side and protect ownership/role changes.
7. **Older `supabase_setup.sql` policies are broad.** Audit `movies`, request tables and every exposed table. A table is not safe merely because RLS is toggled on; grants, policies, views, RPC functions and Storage policies all matter.

### P0 — CI, OTA and administrator trust boundary

1. **The GitHub Actions workflow uses the public Supabase anon key for privileged writes.** `.github/workflows/build-apk.yml` first reads `VITE_SUPABASE_ANON_KEY`, then falls back to extracting `DEFAULT_SUPABASE_ANON_KEY` from `src/lib/supabase.ts`; it uses that key to create a public `ota-bundles` bucket, upload the OTA bundle and upsert `app_config`. An anon key is client-visible by design. The current broad policies in migration `002_familyplayer_chat_ota.sql` make those writes especially dangerous. Remove the fallback and never use an anon key for OTA publishing. Use a server-only CI secret (or a narrowly scoped signed publishing endpoint), deny client writes, verify the uploaded object and manifest, and fail the workflow when publication fails. Never put the service-role key in `VITE_*` variables or client bundles.
2. **OTA publication errors are swallowed.** The workflow uses `|| true` for storage and configuration writes. A release can look successful even when the OTA bundle/config update failed. Replace this with explicit checks, object hash/size verification, manifest fetch verification and a staged rollback path.
3. **OTA version and Android binary version are not unified.** CI creates `3.0.${{ github.run_number }}` for the web bundle, while `android/app/build.gradle` remains `versionName "3.0.0"` and `versionCode 3`. The displayed app fallback is `3.0.26`; the owner-reported installed build is `3.0.28`. Make one version manifest feed web, Android and iOS build metadata. Never silently downgrade or reuse an Android `versionCode`.
4. **The admin password check is client-side.** `src/lib/adminAuth.ts` contains a compiled default password hash and verifies a password locally using `localStorage`. This is not server authorization. Replace admin access with authenticated user identity plus server-validated family-owner/admin roles and RLS/Edge Function checks. Remove the client-side default password path after a migration plan.
5. **OTA trust must be separated from app configuration.** Public clients may read a carefully limited manifest, but only CI or a narrowly authorized server identity may publish OTA bundles or update OTA pointers. Restrict allowed hosts to the release pipeline, pin versions, validate archive structure/size/hash, canary first, and preserve rollback to the embedded bundle.

### P0 — Repository-specific hard invariants to preserve

- Never proxy video bytes through any FamilyPlayer backend. Supabase stores metadata and access control; each client streams directly from an approved origin.
- Never add YouTube ad stripping, stream extraction, signature deciphering, PO-token generation, DRM bypass or YouTube download scrapers. Playback remains inside the official privacy-enhanced embed.
- Keep `base: './'` in `vite.config.ts` unless a verified platform-specific build requires an explicit change and the OTA/file URL tests pass.
- Keep the app usable when environment variables are absent using the existing Chitram backend compatibility or an explicit local-demo mode; never make a silent local demo look like synchronized production data.
- Only persist/open `http:` and `https:` URLs. Validate redirects and host allow-lists before loading external media or playlist links.
- Every external playlist/link must pass a whitelist before display; Little Kids profiles can only see allow-listed content.
- Keep YouTube search caching at the current six-hour TTL. Current project instructions call for checking the cache before `search.list`, using `videos.list` for ID/URL resolution, and channel RSS for followed-channel updates where suitable. The primary YouTube user flow must be browse/search inside FamilyPlayer; URL/ID paste can remain a secondary “Add link” utility, not a required user journey.
- The YouTube Data API currently documents a separate default 100-calls/day bucket for `search.list`; recheck current quota docs before each release and avoid hard-coding assumptions beyond the current approved implementation.

### P0 — Concrete CI/API exposure path

The supplied `.github/workflows/build-apk.yml` contains this data flow:

```text
GitHub Actions
  -> VITE_SUPABASE_ANON_KEY (or extracts the fallback anon key from src/lib/supabase.ts)
  -> POST /storage/v1/bucket to create public ota-bundles
  -> POST /storage/v1/object/ota-bundles/familyplayer-ota-bundle.zip
  -> POST /rest/v1/app_config to change latest_version / ota_bundle_url / apk_download_url
```

Because the anon key is intended to be present in client applications, it must not be treated as a privileged CI credential. The current SQL creates broad write policies for `app_config`; this combination allows a client-visible key to be used for release configuration writes. Fix the database policies and CI credential flow together. Use a server-only publishing identity stored as a protected GitHub Actions secret, remove the source-code regex fallback, verify all uploads, and make failure fatal. Never solve this by adding `service_role` to `VITE_*` or another browser-exposed variable.

### P0 — Family and location privacy

1. `profilePersistenceService.ts` syncs profile information to the legacy global `family_users` table keyed by `name`, rather than a stable `auth.uid()` plus family membership. That table also holds `contact_info`, `device_id`, latitude/longitude and last-seen fields without a family scope in the supplied migration.
2. `chatService.ts` constructs group/direct channel identifiers from display names and uses client-side checks. Client-side filtering is not an authorization boundary.
3. `ChatPage.tsx` and `webrtcService.ts` rely on Supabase Realtime Broadcast attached to a chat-derived channel. The call listener is created with the active channel identifier; a recipient not subscribed to that channel (for example, because Chat is closed or the app is backgrounded) can miss the offer.
4. `FamilyMapPage.tsx` reads global `family_users` coordinates and uses a broadly named realtime channel. A location-denied state can display city fallback information. Location should only be visible to opted-in members of the same family, and only while the share is active and fresh.
5. The Vault service still has legacy/global `movies` and local-storage paths rather than consistently using the room-scoped `media_items` model.
6. `src/app/constants.ts` contains a hard-coded family/name roster and `isNGRKMember()` returns `true`; this is neither a scalable family registry nor a security boundary. Move family membership and display data to the authenticated database model.

### P1 — Messaging and calling

- The WebRTC client is configured with a public STUN server but no production TURN strategy. STUN alone cannot connect reliably through restrictive mobile/carrier/corporate networks.
- There is no robust persistent call invitation + remote push delivery flow for a killed/backgrounded app. The inspected `package.json` includes local notifications but not the Capacitor Push Notifications plugin; the Android Gradle workflow only conditionally applies Google Services if `google-services.json` exists. Local notifications do not wake a closed app for a new incoming call.
- Add durable call states, push tokens, recipient accept/reject, busy/decline/missed states, connection recovery, call end/timeout and call history.

### P1 — Build, OTA and platform delivery

- `package.json` currently lists `@capacitor/core` and `@capacitor/android` on 8.x but `@capacitor/cli` on 7.x. The native toolchain must be aligned and locked as a tested set before adding iOS plugins or changing native build files.
- `capacitor.config.json` sets `CapacitorUpdater.autoUpdate` to `false`; `otaService.ts` implements its own manual download/apply logic. Reconcile the intended manual/automatic behavior and make sure `notifyAppReady()` is called only after the app has reached a stable ready state.
- Capgo OTA updates the web layer (HTML/JS/CSS/assets); native plugin changes, permission/manifest/plist changes and native SDK additions still require a normal signed app binary. The release matrix must make this distinction explicit.
- The workflow currently builds a PWA/OTA bundle and Android APK only. There is no iOS build job in the archive. GitHub Pages/public release publishing may expose the web bundle publicly even while source code is private; audit `dist/` for secrets/source maps before publishing.
- `README.md` describes automatic OTA from GitHub. Verify the actual workflow and update host after the current security fixes; do not describe OTA as working until the manifest and installed devices are tested.

### P1 — User identity and administrative scope

- The current default admin hash in `src/lib/adminAuth.ts` is compiled into client code and compared locally. Replace it with server-enforced owner/admin authorization.
- The user-facing project scope specifies name-only initial onboarding and family-code join. Keep this simple flow while using a stable anonymous Supabase identity behind the UI; do not secure data by matching display names.
- The current project instructions define age profiles from 0–8 through 45–80, parent gate behavior, large tap targets and strict kid-content whitelists. Carry these requirements into all features, not only the onboarding screen.

### P1 — Media / downloads / untrusted sources

- `UniversalPlayer.tsx` supports multiple source types but currently exposes a generic playback failure. Add diagnostics that distinguish unsupported MIME/codec, expired URL, HTTP 403/404, HLS manifest/segment failure, CORS/range errors, DRM requirement and network failure.
- `downloadService.ts` can record an item even when a real file transfer has not completed. A download must not be shown as complete until the bytes are actually stored and verified.
- `MovieRulzGrabber.tsx` scrapes a piracy-oriented source through a CORS proxy. Remove/disable this path and remove any source references/data flows from the product. Use only content that the app is authorized to play or link to.
- External-player handoff must use platform-supported intents/share/open APIs, validate URL schemes and report when no compatible app is installed.

### P1 — Stories / news / games

- `ReelUploader.tsx` writes to a global `reels` table/storage bucket without the target family membership model or seven-day object cleanup.
- `ShortsPage.tsx` mixes sample content, family reels and YouTube content. Split **YouTube Shorts** from **Family Stories** and do not mix data or retention rules.
- Home has basic greeting/launch destinations but no real family activity/news stream.
- Fun Hub includes several single-device prototypes. Multiplayer game types in `multiplayerGameService.ts` do not yet cover fully validated chess/Tic-Tac-Toe/puzzle gameplay. Chess should use a proven rules engine, not handwritten incomplete legality logic.

### P1 — Version and build reliability

- Fix Capacitor package major-version alignment before `cap sync`/native build. Core and Android are v8 packages while the CLI is v7 in the inspected manifest.
- Promote React and React DOM into normal production dependencies if they are currently only peer/optional dependencies despite application imports.
- Establish one version source for web, Android, iOS and desktop release metadata. User says the current product is v3.0.28, but the archive defaults disagree as documented above.
- Run a reproducible build on a clean checkout. Save logs and dependency lockfile changes.

---

# 2. Product vision and experience requirements

FamilyPlayer must feel like a polished family social and entertainment ecosystem, not a set of disconnected demo pages.

## 2.1 Main navigation and Home

Home should have:

- Welcome greeting with the signed-in member's display name and selected avatar.
- Clear destinations: **Live TV**, **YouTube**, **Movies**, **Family Chat**, **Family Stories**, **Fun Hub**, **Vault**, **Family Map / Connect Me**, **News** and **Settings**.
- A **What's Happening? / Family Updates** feed for private family events: new messages, shared photos/videos, stories, voice/video calls, joined members and family game invitations.
- A separate **Telugu News / Latest** feed for public news. Never blend public news data into private family events or expose family activity publicly.
- Continue Watching / Recently Shared only when data permissions and consent allow it.

## 2.2 Visual direction — Green Grass / Living Green

Replace the current black/red visual direction with a consistent, premium green system:

- Palette: fresh leaf green, grass green, deep forest green, warm neutral surfaces and readable high-contrast text. Define tokens, do not scatter hex codes across screens.
- Flowing, organic gradients and subtle wave/grass-inspired surfaces for hero sections, cards and loading states.
- Motion should be purposeful: short transitions, tactile press states, animated progress/loading, smooth feed movement and clear call states. Avoid constant decorative motion that drains battery or distracts older users.
- Keep a quiet mode and `prefers-reduced-motion` support.
- Minimum 48×48 dp tap targets; larger primary controls for accessibility. Maintain readable type, 4.5:1 normal text contrast and clear labels.
- Apply the system across all signed-in screens, not only sign-in: home, Live TV, YouTube, chat, stories, Vault, map, games and settings.
- Avatar library: rich but original/appropriately licensed avatar styles; allow camera/photo upload with explicit user consent. Do not copy Reddit's branding or proprietary assets. Evaluate DiceBear styles individually; the generator code and each art style may have different licences.

## 2.3 Onboarding and multiple families

- Preserve the requested low-friction first-open flow: **Create a family** or **Join with a family code**, enter a display name, choose an avatar and enter Home. Do not force email/OTP/password as a prerequisite for the first join unless the owner later changes that decision.
- Use Supabase anonymous authentication (or an equivalent trusted session identity) behind the scenes so every profile has a stable `auth.uid()`. The display name is presentation data, never the security identity. Document the account-recovery limitation of anonymous identities and offer optional account linking/recovery as a later setting.
- One account/device identity can belong to multiple families. The current active family is an explicit context switch, and every family-owned query/mutation receives the active `family_id` and is independently checked by RLS.
- A user can create multiple family rooms; each room has its own owner/admin, membership, invite controls and data namespace. Never impose a hard-coded allow-list of names or family surnames.
- Family owner/admin controls invitations, roles, member removal, room settings and data export/deletion. Sign-out lives in Settings.
- Invite codes must be high entropy, stored as a hash, rate-limited, expiring, revocable and use-limited; validate atomically through a server-side RPC/Edge Function. Never accept a raw room UUID or a name match as proof of invitation.
- A family code must not let a caller arbitrarily promote themselves to owner/admin. Owner creation and role changes require a trusted server operation.
- Provide device/session management and optional account recovery where the selected auth method supports it.

## 2.4 Social features

- Family Chat: individual and group conversations, read/delivery state where reliable, typing indicators, image/video/file attachments, voice notes, reply/reactions, message deletion/edit rules, mute/block/report for family-admin moderation.
- Family Stories: photo/video/voice-note stories with 30-second and 60-second capture limits; family-only audience by default; seven-day expiry; creator deletion; report/mute controls; upload progress and resumable upload.
- Family activity feed: event types and actor attribution; privacy filters per member and family.
- Presence: online/last-seen is optional and configurable. Do not infer presence from location.
- Do not claim WhatsApp/Telegram/Reddit feature parity. Implement the high-value family workflows well, then add functionality behind explicit product decisions.

---

# 3. Target architecture — extend the current stack safely

## 3.1 Recommended baseline

```text
React + TypeScript + Vite + Tailwind
  ├── Shared design system and feature modules
  ├── TanStack Query for server state
  ├── Zustand for local UI/session state only
  ├── Capacitor Android + iOS native shells
  ├── PWA / responsive web for desktop browser
  └── Optional Tauri desktop package only if a real native macOS need is confirmed

Supabase
  ├── Auth (real user identity)
  ├── Postgres (family-scoped domain model + RLS)
  ├── Realtime (presence, chat updates, game-room events)
  ├── Storage (private family/user media buckets)
  ├── Edge Functions (trusted operations, signed URLs, push, provider adapters, LiveKit token issuing)
  ├── Scheduled jobs (story expiry, cleanup, retention, reconciliation)
  └── CI-only privileged publishing identity (OTA object upload and app_config release pointer)

Realtime calling
  ├── LiveKit client SDK (web/Android/iOS as needed)
  ├── LiveKit server / managed LiveKit service
  ├── TURN/ICE support (LiveKit networking or securely operated coturn)
  ├── FCM + APNs push notification delivery
  └── Native push/call lifecycle adapters for Android and iOS

Optional game server
  ├── boardgame.io for turn-based game state OR Colyseus for authoritative real-time rooms
  └── Supabase/Postgres for durable records and family authorization
```

**Do not deploy both boardgame.io and Colyseus at the beginning.** Prototype a target game with one framework, compare reconnection, authority, hosting, monitoring and React integration, then select one. Supabase can remain the primary data backend.

## 3.2 Domain module boundaries

Keep feature code behind service/repository interfaces and typed domain models:

- `identity/` — auth, profile, devices, avatar.
- `families/` — family creation, invitations, member roles, active family context.
- `feed/` — private family activity only.
- `news/` — public provider registry and Telugu news adapter layer.
- `chat/` — conversations, messages, attachments, push delivery.
- `calls/` — invitation lifecycle, LiveKit tokens, call state, push.
- `stories/` — uploads, audience, expiry and deletion.
- `media/` — source adapters, playback diagnostics, download jobs.
- `youtube/` — official YouTube embeds and compliant metadata/search.
- `games/` — single-player, rules engines, multiplayer rooms.
- `vault/` — private collections, file authorization and retention.
- `location/` — consent, location freshness and family-only visibility.
- `settings/` — security, notification, privacy, account and sign-out.

No feature may read a legacy global table directly once the new repository interface is introduced. Migrate behind adapters, then remove the legacy path after parity checks.

## 3.3 Multi-tenant database target

The exact table names may adapt to the live schema, but the ownership rules must remain:

| Entity | Minimum important fields | Authorization rule |
|---|---|---|
| `families` | `id`, `name`, `created_by`, timestamps | Only members can read; owner/admin can manage. |
| `family_members` | `family_id`, `user_id`, `role`, `joined_at`, `status` | User sees membership for own authorized families; owner/admin manages members. |
| `family_invites` | `family_id`, `token_hash`, `expires_at`, `max_uses`, `uses`, `created_by`, `revoked_at` | Never expose token hash; server validates code and atomically consumes invite. |
| `profiles` | `user_id`, `display_name`, `avatar`, privacy settings | Member controls own profile; family-visible fields limited to family members. |
| `conversations` | `id`, `family_id`, `kind`, `created_by` | Same-family members only. |
| `conversation_members` | `conversation_id`, `user_id`, `role`, `muted_at` | Only participants and authorized admins. |
| `messages` | `id`, `family_id`, `conversation_id`, `sender_id`, `body`, `asset_id`, timestamps | RLS checks both family membership and conversation membership. |
| `calls` | `id`, `family_id`, `conversation_id`, `caller_id`, status, room id, timestamps | Only invited participants and family-authorized members. Never expose LiveKit API secret. |
| `stories` | `id`, `family_id`, `owner_id`, `asset_path`, `media_type`, `expires_at`, visibility | Same-family audience; only owner/admin may delete under policy. |
| `media_assets` | `id`, `family_id`, `owner_id`, `storage_path`, mime, size, checksum | Private storage; issue short-lived signed URLs after authorization. |
| `vault_items` | `id`, `family_id`, `owner_id`, `visibility`, metadata, asset id | Owner-private or family-shared per explicit setting. |
| `user_locations` | `user_id`, `family_id`, coordinates, precision, `updated_at`, `sharing_until` | Only same-family members when sharing is enabled and the point is fresh. |
| `notification_tokens` | `user_id`, platform, token, device id, last seen | A user can add/remove only their own tokens; token never shown to other members. |
| `game_rooms` / `game_moves` | family, game, participants, authoritative state, turn, version | Server validates move, membership and turn. |
| `news_items` | source id, canonical URL, language, title/short summary, rights metadata, published time | Publicly readable only to the extent the provider licence permits. |
| `audit_events` | actor, family, action, target, timestamp, safe metadata | Admin/security visibility; never log message bodies, tokens or precise location unnecessarily. |

### RLS and database rules

- Enable RLS on every exposed table and set least-privilege SQL grants. Supabase's RLS documentation explicitly notes that policies and grants are both necessary; adding a policy does not automatically revoke broad default grants.
- No broad `USING (true)` or `WITH CHECK (true)` policy for private tables. A public policy is allowed only for deliberately public, curated rows, with columns and operations constrained.
- Derive identity from `auth.uid()`, never from `display_name`, query parameter, local storage or a client-supplied `user_id`.
- A membership predicate must check the target row's `family_id` and current `auth.uid()` membership. A conversation row must additionally verify conversation participation.
- Use a trusted, narrowly scoped `SECURITY DEFINER` function only where needed (for example atomic invite redemption). Set a safe `search_path`, validate all inputs and restrict `EXECUTE` grants.
- Avoid recursive RLS policies. Consider a security-reviewed helper function or denormalized membership relation.
- Audit views: views may bypass RLS unless configured with `security_invoker` or safely restricted. Audit RPCs, Edge Functions and Storage bucket policies as well as table policies.
- Do not expose Supabase `service_role`/secret keys to Vite/browser/Capacitor clients. Use only public/anon client key in the app; trusted secrets stay in server-side Edge Functions/environment secrets.
- Make migrations forward-only and reversible where practical. Back up and stage before production. Run cross-family negative tests with two independent accounts.

Supabase reference: [Row Level Security documentation](https://supabase.com/docs/guides/database/postgres/row-level-security).

---

# 4. Feature implementation specifications

## 4.1 Identity, multiple family rooms and privacy

**Required flow**

1. Launch → sign in/create identity (OTP/email/passkey or an audited supported auth method).
2. Create family OR enter invitation code.
3. Validate invitation server-side, attach authenticated user to family with least-privilege role.
4. Choose display name/avatar, privacy defaults and notification preferences.
5. Enter Home with current family context visible and an easy family switcher.

**Acceptance criteria**

- A user can join two families and switch between them without seeing mixed feed/chat/Vault/story/map data.
- A user not in a family cannot read its members, messages, stories, files, calls or location even if they guess a UUID or call the API directly.
- A display-name collision does not merge users.
- Invite codes expire/revoke and are rate-limited; brute-force tests are included.
- Sign-out is in Settings and clears local sensitive caches/tokens. Other device sessions can be revoked where auth supports it.

## 4.2 Family Chat and social feed

- Add real conversations with server-side participant validation.
- Message delivery status must be explicit: queued, sent, delivered (only when confirmed), read (only when read receipts are enabled/confirmed), failed.
- Attachments are uploaded to private Storage paths scoped to family/conversation. Validate file type, size, ownership and access.
- Add image/video preview, voice-note recording and playback, reply, emoji reaction, delete/edit policy and search only within authorized scope.
- Notifications must be delivered by remote push when app is backgrounded/closed. Realtime is for live updates, not a replacement for push delivery.
- Create the Family Updates feed from event records; allow notification controls per event type.
- Add family member report/mute/admin moderation, with family-specific retention and clear audit trail.

**Definition of done:** tests cover two-user direct message, group chat, attachments, reconnect, offline queue, duplicate events, notification deep-link, sign-out, and cross-family denial.

## 4.3 Voice and video calling — WhatsApp/Telegram-like reliability

**Preferred evaluation candidate:** LiveKit. It provides an open-source WebRTC SFU with browser, Swift, Android, Flutter and other SDKs, JWT auth, UDP/TCP/TURN networking and scalable room support. Do not hand-roll a multi-party SFU.

**Call lifecycle**

`created → ringing → accepted → connecting → connected → reconnecting → ended | rejected | missed | failed`

- Persist a call invitation before sending push. The recipient's app must receive the invite even when no chat page is open.
- Use a trusted backend/Edge Function to create a signed LiveKit access token with the exact family/call room and participant permissions. API secrets must never be client-side.
- Send FCM/APNs push with minimal content and deep link. Avoid exposing private message/call metadata on a lock screen by default.
- The callee explicitly accepts or rejects. Do not auto-start microphone/camera merely because a caller created an invite.
- Configure ICE with STUN and TURN relay fallback. Use LiveKit-managed TURN or securely deploy and monitor coturn; restrict credentials with time-limited credentials and rate limits.
- Handle microphone/camera permission denial, Bluetooth/audio route, speaker toggle, camera switch, mute, video off, network loss, app background/resume, participant disconnect, call timeout, busy, retry and hangup.
- Add OS-native incoming-call presentation where supported (CallKit on iOS; Android's current call notification/telecom integration as appropriate). Validate app store rules and notification permission behavior.
- Start with one-to-one calls, then group voice/video after network/device tests.
- Adaptive video quality: 720p/1080p can be offered when bandwidth/device allows; never guarantee HD under poor networks. Prioritize stable audio.
- Store call metadata only as long as necessary. Do not record calls by default.

**Acceptance tests**

- Two independent physical devices on separate networks; callee app foreground, background and terminated.
- Wi-Fi-to-mobile, mobile-to-Wi-Fi, restrictive NAT/TURN relay, loss/recovery, permission deny/restore.
- Ring/accept/reject/missed/busy/hangup and race conditions (two incoming calls, duplicate push, expired call).
- Verify no one outside family/conversation can obtain a token or join a call room.

References: [LiveKit server](https://github.com/livekit/livekit), [LiveKit browser client SDK](https://github.com/livekit/client-sdk-js), [coturn](https://github.com/coturn/coturn).

## 4.4 Family Stories and Family Scroll

- Separate this from YouTube Shorts. Family Stories contain user-generated images, 30-second/60-second video, selfie clips and voice notes.
- Default audience: active family only. Any wider audience must be a separate, explicit product setting with consent and abuse reporting.
- Upload to private storage with resumable uploads, mime/codec validation, maximum byte limits, thumbnail generation and progress feedback.
- Add `expires_at = created_at + interval '7 days'` as the default lifecycle, with deletion override by owner/admin.
- A scheduled job finds expired rows, deletes related thumbnails/objects and then marks/removes records safely. Use idempotent deletion and retry queue; test storage deletion failure. Database TTL alone does not delete Storage bytes.
- Make server-side cleanup—not a client timer—the source of truth. The UI hides expired stories immediately using `expires_at` and server time.
- User can delete their own story early. Family admin can remove content under a documented moderation policy.
- Add story views/reactions only if product privacy choices define who can see those records.

**Acceptance tests:** exact expiry boundary, timezone edge cases, orphaned object cleanup, repeated cleanup job, interrupted upload, member removal and cross-family denial.

## 4.5 Live TV and movies / universal player

### Player repair requirements

- Introduce typed source adapters: HLS, DASH if supported by selected player/license, progressive MP4/WebM, authorized Google Drive preview/share source, native OS external-player source and official embedded player source.
- Validate URL scheme (`https` preferred), redirect target, host allow-list, MIME type, manifest, byte-range support, CORS, token expiry and source rights before attempting playback.
- Capture structured errors with stage (`resolve`, `request`, `manifest`, `segment`, `decode`, `DRM`, `native-handoff`) and source type. Never show an unhelpful generic error only.
- Test hardware decode, rotation, mini-player, fullscreen, audio focus, headset/Bluetooth, buffering, resume, subtitle/caption selection and aspect ratio.
- For Android native playback, evaluate AndroidX Media3/ExoPlayer through a Capacitor plugin or native player screen. Keep the web player for the PWA. Do not add a native engine until a proof-of-concept shows what Vidstack/HLS.js cannot do.
- Add platform-specific external player open/share intent support. Report that no compatible app exists rather than claiming launch succeeded.
- Download only media whose owner/source explicitly allows it. A download reaches `complete` only after actual file transfer, size/checksum verification and saved URI are confirmed.
- Use signed/expiring URLs for private family files. Never place secret source credentials in the client.
- **Never proxy video bytes through any app backend.** This is a hard project invariant, not an optimization preference. Keep stream delivery directly from the authorized source to the player. Supabase may store media metadata, access rules and signed references, not the stream payload.

### Phone-to-TV Connect — retain and complete the existing 6-digit pairing

- Keep the existing TV Connect screen and 6-digit pairing-code concept. A TV creates a short-lived, high-entropy pairing session; the phone enters the code and receives a scoped remote-control capability.
- Code generation, expiry, rate limiting, one-time redemption, pairing revocation and family authorization must be enforced server-side. Do not make a predictable Realtime topic or public channel name the only security mechanism.
- The phone may cast a permitted media reference and send play/pause/seek/mute/channel-change commands. Do not relay the video bytes through Supabase or the app backend; the TV loads the same approved direct source itself.
- Provide disconnect, pair-new-device, room switching and timeout behavior. Show the TV name and phone name before confirming.

### Catalogue policy

- Remove piracy-source scraping and disable the `MovieRulzGrabber.tsx` path.
- The requested movie catalogue rule is to retain only **“E and E Repeat”** and remove other catalogue entries from the user-facing product. First back up and soft-archive unapproved catalogue rows; do not irreversibly delete media/database records until owner-approved retention and backup checks pass.
- Source/stream links must be licensed, public domain, creator-owned or explicitly authorized. Validate region and expiry.

## 4.6 YouTube and the requested “ad-free YouTube” experience

### What FamilyPlayer can deliver

- A clean **FamilyPlayer app with no app-level advertising**.
- A dedicated YouTube entry with in-app browse/search, long-form video browsing and a separately designed vertical Shorts discovery surface. Users must not be required to paste a YouTube URL to discover/watch content. Keep URL/ID paste only as an optional secondary “Add link” utility, using the approved Data API/official embed path.
- Official YouTube privacy-enhanced iframe embeds (`youtube-nocookie.com`) with unmodified player controls, attribution, captions/settings, and all required playback behavior.
- Family collections/playlists of links/embeds, parental/safety controls that do not obstruct permitted playback, watch progress only where allowed, and official open-in-YouTube fallback.
- For content that FamilyPlayer itself hosts or is licensed to distribute, it may offer an ad-free player, subject to that media licence.

### What agents must not build

- No blocking/removing/replacing YouTube-served ads.
- No extracting YouTube stream URLs, signature deciphering, PO-token generation, proxy frontends or other measures intended to bypass restrictions.
- No downloading, separating audio/video, background playback when the approved player is not visible, or DRM circumvention.
- Do not integrate NewPipe/NewPipeExtractor, LibreTube, Piped, yt-dlp, Invidious, SponsorBlock or return-youtube-dislike as an operational path to provide YouTube ad bypass. They may be kept in a **research-only / do-not-integrate** list for architecture comparison and legal review; do not copy code or combine mechanisms to circumvent restrictions.
- Do not misrepresent a YouTube embed as an ad-free player. Users with YouTube Premium should use supported official YouTube experiences; a third-party embed must not promise Premium benefits it cannot verify.

### Implementation notes

- Keep playback inside the standard official player. Maintain YouTube attribution and links. Do not overlay controls in ways that cover, modify or disable YouTube's controls.
- Use the YouTube IFrame Player API and approved Data API features only. Provide accurate client identification/origin/context. Keep the player viewport at least 200×200 pixels and make it properly responsive.
- Do not create a clone that mass-aggregates YouTube content and is difficult to distinguish from YouTube. Add independent FamilyPlayer value such as family watch lists, shared recommendations, family safety settings and mixed-source discovery, while keeping YouTube content clearly attributed.
- Check the six-hour `youtube_search_cache` before calling `search.list`; use `videos.list` for a known ID/URL and channel RSS for followed-channel updates where suitable. The currently published Data API quota documentation lists a separate default bucket of 100 `search.list` calls/day and 10,000 units/day for the other listed methods; recheck before each release because quotas can change. Never assume a cached value or old quota note remains current.
- YouTube links should open the official YouTube app when available, or the system browser, when required by policy.

References: [YouTube Developer Policies](https://developers.google.com/youtube/terms/developer-policies/), [YouTube Policy Compliance Guide](https://developers.google.com/youtube/terms/developer-policies-guide), [YouTube IFrame Player Parameters](https://developers.google.com/youtube/player_parameters), [YouTube Data API quota calculator](https://developers.google.com/youtube/data/determine_quota_cost).

## 4.7 Telugu news and short-news experience

Build a **Telugu News** section that feels quick and readable, inspired by short-news products but independently implemented and rights-compliant.

- Categories: Andhra Pradesh, Telangana, India, World, Business, Sports, Cinema/Entertainment, Technology, Education, Weather and local civic updates.
- User can choose Telugu/English, text size, region and category preferences.
- News cards show source name, headline, published/updated time, short original summary where allowed, attribution and a clear **Read at source** link.
- Use provider-approved APIs, publisher RSS/Atom feeds, public data feeds or a licensed aggregator agreement. Validate each source's feed/API and terms before ingesting.
- Way2News and Inshorts are product inspirations/providers to investigate, not automatically licensed content sources. Do not scrape either app, reverse engineer private endpoints, or copy their summaries/images/article bodies. Inshorts terms restrict copying/reproducing/altering its content. Way2News terms limit use of its material to personal use and prohibit network redistribution/reuse without authorization. No public API/feed integration is assumed: contact each publisher for written API, syndication or partner permission first.
- Do not republish a publisher's entire article. Keep any displayed snippet within the rights/contract allowance; store canonical URL, attribution and provider ID. Thumbnails require reuse rights.
- If the app generates a short Telugu summary from a licensed/accessible source, label it as a FamilyPlayer summary, preserve source attribution, provide the original link and implement factuality/editorial checks. Never fabricate headlines, numbers or quotes.
- Keep source adapters isolated so a publisher can be turned off when a feed breaks or licence changes.
- Include duplicate detection, stale-news filtering, source trust configuration, correction/removal workflow and user report.
- Provide no scraping of paywalls, login-only content or app private endpoints.

References: [Inshorts Terms and Conditions](https://inshorts.com/tnc) and [Way2News Terms and Conditions](https://www.way2news.com/terms.html). The Way2News website markets short hyperlocal news in eight languages, but this is not proof of a public developer API or redistribution permission. Obtain current written partner terms before ingestion.

## 4.8 Fun Hub — real games, not placeholders

Build a polished game lobby with playable modes and clear instructions. No static HTML placeholder, external demo page or fake multiplayer state.

| Game | Required delivery | Technical direction |
|---|---|---|
| Bubble Burst | Responsive touch game, score, levels, pause/restart, sound toggle | Canvas/SVG/React; local deterministic rules. |
| Fruit Slice | Swipe/drag slicing, collision, combo/score, lives, pause | Canvas or Phaser; test touch latency and low-end phones. |
| Image puzzle / Mona Lisa puzzle | Choose/upload/take photo or select licensed curated image; scramble tiles; solve; timer/hints; accessible keyboard/touch | Client puzzle engine; store image privately; multiplayer state only after game room proof. Do not assume Mona Lisa image source is licensed: validate specific source and image rights. |
| Tic-Tac-Toe | Local two-player, bot and family multiplayer; turn indicator, rematch | boardgame.io or Colyseus / authoritative server if multiplayer. |
| Memory Math / Memory Match | Difficulty settings, scoring, timer, solo and family mode | deterministic client state; multiplayer with server turn validation. |
| Chess | Complete legal chess, clocks, undo/replay rules, solo bot and multiplayer | `chess.js` for rules; evaluate Stockfish only with GPL obligations understood. Server validates moves/turn ownership. |
| Snakes & Ladders | Dice, rules, turns, reconnect, multiplayer | authoritative turn-based engine. |
| Ludo | 2–4 player room, dice, legal movement, captures/safe squares, disconnect/rejoin | authoritative turn-based engine; test edge cases. |
| Fun Facts | Curated educational facts with source/reference, category and age filters | editorial dataset; no unsupported health/science claims. |

### Game quality gates

- Implement polished boards, pieces, animations, responsive layouts, clear player/turn/score indicators and useful empty/loading/error states.
- No unlicensed character art, board art, photos, sounds or music. Store each asset's provenance and licence.
- Server decides the authoritative result for multiplayer. Clients submit an action; they do not write arbitrary board state or scores.
- Use server-generated game room codes, family membership checks, participant limits, rate limits and reconnection tokens.
- Add replay/event logs and deterministic test cases for rules.
- Do not ship every game prototype at once. Prioritize: (1) excellent Tic-Tac-Toe and image puzzle, (2) chess, (3) Ludo/Snakes & Ladders, (4) remaining arcade games.

## 4.9 Vault

- Separate `My Private Vault` from `Family Shared Vault` in both UI and schema.
- Default to private user folder. Family-shared items require explicit share action/visibility setting.
- Store files in private Supabase Storage buckets with signed URLs issued only after authorization.
- Add quota usage, upload size/type limits, file checksum, backup/restore procedure, deletion/retention rules and family-owner transfer workflow.
- Ensure files are scoped by both `family_id` and owner or share permissions. Do not rely on obscurity of a URL.
- Migrate away from legacy `movies` and localStorage-only persistence after parity/backup verification.

## 4.10 Connect Me / Family Map

- Ask for location permission only when the user chooses to enable sharing or taps detect location.
- Show a member only if: same active family, member has explicitly opted in, share window is active, and the coordinate is recent enough.
- Provide visible sharing state, pause/stop, precision controls, expiration time and one-time share mode.
- No location on public pages, no global `family_map_world` broadcast, no city fallback represented as a live GPS pin, and no stale coordinate shown as current.
- Use a location freshness threshold (configurable, e.g. a few minutes for live sharing) and show “last updated” clearly.
- Nearby-member glow/connection line is a visual relationship only; it must never imply a call is active or accepted.
- Tapping Connect Me creates a call invitation; the recipient receives and accepts/rejects it.
- Audit tile-server licensing, attribution, caching rules and rate limits. Leaflet is a map library, not a map tile provider.

## 4.11 iOS and macOS

- iOS: add and maintain the Capacitor iOS platform only after aligning Capacitor versions. Implement APNs push, camera/microphone/location permissions, photo library, background lifecycle, CallKit-compatible calling and iOS media behavior. Test on simulator and physical iPhone.
- macOS first milestone: responsive PWA in Safari/Chrome if browser use meets the need. If installable desktop packaging, native file access, notifications or window/menu integration is necessary, run a separate Tauri evaluation. Do not add Tauri simply to tick “macOS”.
- Keep a shared web feature core and platform adapters. Do not expect Android native APIs to work unchanged on iOS/macOS.
- Document platform gaps explicitly; do not claim support for a platform until its build/test pipeline exists.

---

# 5. GitHub repository research catalogue

The following catalogue combines the repositories supplied in the user's HTML reference with additional candidates for missing product areas. A repository appearing here does **not** mean it is approved for integration. Before importing code, the Repository Researcher must verify the exact repository, current default branch, last meaningful activity, issue/security state, dependencies, licence and compatibility. The user's current stack should win over adding a second framework without a measured reason.

## 5.1 Keep / evaluate first for the current React + Capacitor + Supabase stack

| Repository | Purpose | Initial decision |
|---|---|---|
| [ionic-team/capacitor](https://github.com/ionic-team/capacitor) | Current cross-platform native bridge | **Keep / upgrade coherently**; align core, CLI, Android and iOS majors. |
| [supabase/supabase](https://github.com/supabase/supabase) | Auth, Postgres, Realtime, Storage, Edge Functions | **Keep**; harden schema, grants and RLS before feature growth. |
| [tailwindlabs/tailwindcss](https://github.com/tailwindlabs/tailwindcss) | Existing utility styling and design tokens | **Keep**; implement green design tokens. |
| [lucide-icons/lucide](https://github.com/lucide-icons/lucide) | Icons | **Keep**; maintain consistent icon language. |
| [motiondivision/motion](https://github.com/motiondivision/motion) | React motion/gesture animation (formerly Framer Motion) | **Keep/evaluate**; project already uses `motion`. |
| [swiper/swiper](https://github.com/nolimits4web/swiper) | Carousels and touch feed UI | **Keep/evaluate**; project already uses Swiper. |
| [microsoft/playwright](https://github.com/microsoft/playwright) | Web end-to-end/visual testing | **Adopt for PWA/web flows**. |
| [getsentry/sentry](https://github.com/getsentry/sentry) | Crash/error/performance tracking | **Adopt/evaluate** with privacy-conscious event scrubbing. |
| [tus/tus-js-client](https://github.com/tus/tus-js-client) | Resumable uploads | **Evaluate** for story and Vault uploads. |
| [dicebear/dicebear](https://github.com/dicebear/dicebear) | Generated avatars | **Evaluate**; verify each art-style licence separately. |
| [androidx/media](https://github.com/androidx/media) | Android Media3/ExoPlayer | **Evaluate native Android adapter** for formats the web player cannot handle. |
| [livekit/livekit](https://github.com/livekit/livekit) | WebRTC SFU server for voice/video | **Top calling candidate**; supports multiple platforms and TURN networking. Apache-2.0 server. |
| [livekit/client-sdk-js](https://github.com/livekit/client-sdk-js) | Browser/React calling SDK | **Evaluate** for current Capacitor WebView and PWA. |
| [coturn/coturn](https://github.com/coturn/coturn) | STUN/TURN relay server | **Evaluate** if self-hosted TURN is needed; secure operations required. |
| [boardgameio/boardgame.io](https://github.com/boardgameio/boardgame.io) | Turn-based board game rules/multiplayer | **Prototype** for chess/Tic-Tac-Toe/Ludo-type turn-based games. MIT licence. |
| [colyseus/colyseus](https://github.com/colyseus/colyseus) | Authoritative real-time multiplayer rooms | **Alternative to boardgame.io**; choose one based on prototype. MIT licence. |
| [jhlywa/chess.js](https://github.com/jhlywa/chess.js) | Complete chess rules/move validation | **Adopt/evaluate**; pair with a server-authoritative turn check. BSD-2-Clause. |
| [phaserjs/phaser](https://github.com/phaserjs/phaser) | 2D browser game framework | **Evaluate** for Bubble Burst/Fruit Slice only if Canvas/SVG implementation is insufficient. |
| [PixiJS/PixiJS](https://github.com/pixijs/pixijs) | Fast 2D WebGL/WebGPU renderer | **Alternative** to Phaser for performance-heavy 2D scenes; do not add both without a prototype. |
| [official-stockfish/Stockfish](https://github.com/official-stockfish/Stockfish) | Chess engine / bot opponent | **Optional**; GPL obligations and distribution model must be reviewed before bundling. |
| [Leaflet/Leaflet](https://github.com/Leaflet/Leaflet) | Existing web maps | **Keep** initially; fix data privacy and tile provider usage. BSD-2-Clause. |
| [maplibre/maplibre-gl-js](https://github.com/maplibre/maplibre-gl-js) | GPU/vector maps | **Alternative** if 3D/vector performance is required. BSD-3-Clause. |
| [vitest-dev/vitest](https://github.com/vitest-dev/vitest) | Unit/integration test runner | **Adopt/evaluate** with current Vite project. |
| [testing-library/react](https://github.com/testing-library/react-testing-library) | React component testing | **Adopt/evaluate**. |
| [rbren/rss-parser](https://github.com/rbren/rss-parser) | RSS/Atom parsing for publisher-approved feeds | **Evaluate** for Telugu news adapters; parsing does not grant content rights. |
| [notofonts/noto-fonts](https://github.com/notofonts/noto-fonts) | Multilingual fonts including Telugu | **Evaluate** for Telugu typography; verify font licence and subset only needed assets. |
| [axe-core](https://github.com/dequelabs/axe-core) | Accessibility checks | **Adopt** in CI and visual reviews. |
| [appium/appium](https://github.com/appium/appium) | Cross-platform mobile automation | **Evaluate** for Android/iOS critical flows. |
| [maestro](https://github.com/mobile-dev-inc/maestro) | Mobile UI flow testing | **Evaluate** as a simpler mobile smoke-test layer. |

### Additional candidates for features missing from the original directory

| Repository | Purpose | Decision |
|---|---|---|
| [iptv-org/iptv](https://github.com/iptv-org/iptv) | Public IPTV playlist directory and channel metadata | **Discovery only.** Every stream still requires channel/source verification and playlist allow-list approval; a public URL is not proof of distribution rights. |
| [livekit/client-sdk-js](https://github.com/livekit/client-sdk-js) | LiveKit browser/WebRTC SDK | **Top calling candidate** for the existing React app; Apache-2.0. Verify native platform SDK pairing and current compatibility. |
| [firebase/firebase-admin-node](https://github.com/firebase/firebase-admin-node) | Server-side FCM administration | **Evaluate** for a server-side push sender; credentials remain in Edge Function/CI secret storage, never in the client. |
| [ionic-team/capacitor-plugins](https://github.com/ionic-team/capacitor-plugins) | Official Capacitor plugin repository | **Reference** for plugin compatibility. Check the current independent package for Push Notifications, Camera, Geolocation and Filesystem; install only what is needed. |
| [colyseus/colyseus](https://github.com/colyseus/colyseus) | Authoritative multiplayer rooms and state synchronization | **Alternative to boardgame.io** for multiplayer games needing authoritative realtime sync/reconnect; MIT. Do not run both initially. |
| [jhlywa/chess.js](https://github.com/jhlywa/chess.js) | Chess rules and legal move engine | **Adopt/evaluate** for chess legality; use server-side validation for multiplayer. BSD-2-Clause. |
| [official-stockfish/Stockfish](https://github.com/official-stockfish/Stockfish) | Chess engine for bot play | **Optional.** Review GPL distribution obligations and binary packaging before bundling. |
| [PixiJS/PixiJS](https://github.com/pixijs/pixijs) | High-performance 2D rendering | **Alternative** to Phaser for arcade graphics. Avoid installing both unless a measured prototype justifies it. |
| [dicebear/dicebear](https://github.com/dicebear/dicebear) | Deterministic generated avatars | **Evaluate**. The engine is MIT, but individual avatar styles have separate licences; audit each selected style. |
| [rbren/rss-parser](https://github.com/rbren/rss-parser) | RSS/Atom parsing | **Evaluate** for publisher-approved feeds only. The parser's MIT licence does not confer rights to feed content. |

## 5.2 Media and YouTube repositories — reference vs allowed integration

| Repository | Purpose | Decision |
|---|---|---|
| [TeamNewPipe/NewPipe](https://github.com/TeamNewPipe/NewPipe) | Alternative Android YouTube client | **Do not integrate for YouTube playback/ad bypass.** Reference only; review GPL-3.0 obligations. |
| [TeamNewPipe/NewPipeExtractor](https://github.com/TeamNewPipe/NewPipeExtractor) | YouTube/site stream extraction | **Do not integrate.** It conflicts with this project's permitted official YouTube embed architecture. |
| [libre-tube/LibreTube](https://github.com/libre-tube/LibreTube) | Alternative YouTube client | **Do not integrate for bypass.** Reference only; GPL-3.0 review needed. |
| [TeamPiped/Piped](https://github.com/TeamPiped/Piped) | Third-party YouTube frontend/backend | **Do not use as a YouTube restriction bypass/proxy.** Reference only. |
| [yt-dlp/yt-dlp](https://github.com/yt-dlp/yt-dlp) | Site media extractor/downloader | **Do not integrate for YouTube downloads/extraction.** Also review project licence and source-specific terms for any unrelated use. |
| [iv-org/invidious](https://github.com/iv-org/invidious) | Alternative YouTube frontend/API | **Do not integrate as a bypass.** AGPL-3.0 and service-policy review needed. |
| [androidx/media](https://github.com/androidx/media) | Native media playback | **Approved candidate for non-YouTube authorized media.** |
| [mpv-player/mpv](https://github.com/mpv-player/mpv) | Cross-platform media engine | **Research only** until native binding, binary size and GPL compliance are reviewed. |
| [ajayyy/SponsorBlock](https://github.com/ajayyy/SponsorBlock) | Sponsor segment skipping | **Do not use to alter the YouTube player or suppress ad/sponsor content there.** |
| [Anarios/return-youtube-dislike](https://github.com/Anarios/return-youtube-dislike) | Third-party dislike metadata | **Not required**; avoid unless a clear compliant product need and source terms are approved. |
| [polymorphicshade/Tubular](https://github.com/polymorphicshade/Tubular) | NewPipe fork | **Do not integrate for bypass.** Reference only; check GPL and upstream status. |
| [hls-js/hls.js](https://github.com/video-dev/hls.js) | HLS playback in browsers | **Keep**; already part of the app. |
| [vidstack/player](https://github.com/vidstack/player) | Media player UI/framework | **Keep/evaluate**; already used in the app. |

## 5.3 Cross-platform and framework alternatives — research, not an automatic rewrite

| Repository | Purpose | Decision |
|---|---|---|
| [flutter/flutter](https://github.com/flutter/flutter) | Cross-platform UI | Reference only; current product already uses React/Capacitor. |
| [facebook/react-native](https://github.com/facebook/react-native) | Native React mobile framework | Reference only; avoid a second mobile implementation unless a measured limitation justifies migration. |
| [expo/expo](https://github.com/expo/expo) | React Native tooling | Reference only. |
| [JetBrains/compose-multiplatform](https://github.com/JetBrains/compose-multiplatform) | Kotlin shared UI | Reference only. |
| [tauri-apps/tauri](https://github.com/tauri-apps/tauri) | Desktop application shell | Evaluate only if a native macOS desktop deliverable is needed beyond PWA. |
| [vercel/next.js](https://github.com/vercel/next.js) | React full-stack web framework | Not required for the current Vite SPA unless server-rendering is justified. |
| [Solido/awesome-flutter](https://github.com/Solido/awesome-flutter) | Flutter package index | Research aggregator only. |
| [jondot/awesome-react-native](https://github.com/jondot/awesome-react-native) | React Native package index | Research aggregator only. |
| [JStumpp/awesome-android](https://github.com/JStumpp/awesome-android) | Native Android library index | Research aggregator only. |

## 5.4 UI, visual effects, design and creative tools

| Repository | Purpose | Decision |
|---|---|---|
| [airbnb/lottie-android](https://github.com/airbnb/lottie-android) | Vector animation on Android | Evaluate only if CSS/Motion animations do not meet needs. |
| [rive-app/rive-runtime](https://github.com/rive-app/rive-runtime) | Interactive state-machine animations | Evaluate for avatars/loading/empty states; verify runtime and asset licence. |
| [software-mansion/react-native-reanimated](https://github.com/software-mansion/react-native-reanimated) | React Native native-thread animation | Not applicable to current Capacitor React stack; research only. |
| [software-mansion/react-native-gesture-handler](https://github.com/software-mansion/react-native-gesture-handler) | React Native gestures | Not applicable unless migrating to React Native. |
| [framer/motion](https://github.com/framer/motion) | Motion library legacy project path | Prefer current [motiondivision/motion](https://github.com/motiondivision/motion); avoid duplicate dependency. |
| [greensock/GSAP](https://github.com/greensock/GSAP) | Timeline animation | Evaluate only for complex web motion not covered by existing Motion. Check licence for intended use. |
| [mrdoob/three.js](https://github.com/mrdoob/three.js) | Web 3D rendering | Optional; avoid heavy 3D on low-end phones unless justified. |
| [pmndrs/react-three-fiber](https://github.com/pmndrs/react-three-fiber) | React renderer for Three.js | Optional paired with Three.js. |
| [coil-kt/coil](https://github.com/coil-kt/coil) | Android image loading | Native Android module only. |
| [bumptech/glide](https://github.com/bumptech/glide) | Android image/GIF loading | Native Android alternative; avoid duplicate image engines. |
| [androideen/awesome_flutter_animation](https://github.com/androideen/awesome_flutter_animation) | Flutter animation index | Research only; validate repository availability. |
| [shadcn-ui/ui](https://github.com/shadcn-ui/ui) | React component patterns | Reference only; existing Radix/MUI components should be restyled before adding duplicates. |
| [simple-icons/simple-icons](https://github.com/simple-icons/simple-icons) | Brand icons | Use only where brand display is allowed; observe each brand's rules. |
| [penpot/penpot](https://github.com/penpot/penpot) | Open design tool | Useful for design handoff; not a runtime dependency. |
| [excalidraw/excalidraw](https://github.com/excalidraw/excalidraw) | Architecture/flow diagrams | Documentation tool, not a product runtime requirement. |
| [bradtraversy/design-resources-for-developers](https://github.com/bradtraversy/design-resources-for-developers) | Design-resource directory | Research only; validate individual asset rights. |
| [goabstract/Awesome-Design-Tools](https://github.com/goabstract/Awesome-Design-Tools) | Design tool index | Research only; verify repo status. |

## 5.5 Backend, deployment, updates and device connectivity candidates

| Repository | Purpose | Decision |
|---|---|---|
| [pocketbase/pocketbase](https://github.com/pocketbase/pocketbase) | Embedded backend alternative | Do not introduce beside Supabase without a migration/hosting case. |
| [fastapi/fastapi](https://github.com/fastapi/fastapi) | Python API framework | Optional for a distinct data processing service, not a replacement for Supabase by default. |
| [nestjs/nest](https://github.com/nestjs/nest) | Node server framework | Optional if a dedicated game/provider API becomes necessary. |
| [shorebirdtech/shorebird](https://github.com/shorebirdtech/shorebird) | Flutter OTA update framework | Not applicable to current Capacitor app. |
| [Cap-go/capacitor-updater](https://github.com/Cap-go/capacitor-updater) | Capacitor OTA updates | Already used; audit bundle trust, signature validation, rollback and store-policy compliance. |
| [sparkle-project/Sparkle](https://github.com/sparkle-project/Sparkle) | macOS app updates | Only if a separate native macOS app is created; not for PWA/Capacitor iOS. |
| [boskokg/flutter_blue_plus](https://github.com/boskokg/flutter_blue_plus) | Flutter Bluetooth plugin | Not applicable unless Flutter is adopted. |
| [dotintent/react-native-ble-plx](https://github.com/dotintent/react-native-ble-plx) | React Native BLE library | Not applicable to current stack. |
| [NordicSemiconductor/Android-BLE-Library](https://github.com/NordicSemiconductor/Android-BLE-Library) | Android BLE | Not currently required by product requirements. |
| [ionic-team/capacitor-plugins](https://github.com/ionic-team/capacitor-plugins) | Official Capacitor plugins | Evaluate Push Notifications, Camera, Filesystem, Geolocation and App plugins. |

## 5.6 Monitoring, telemetry and automated testing

| Repository | Purpose | Decision |
|---|---|---|
| [open-telemetry/opentelemetry-collector](https://github.com/open-telemetry/opentelemetry-collector) | Vendor-neutral telemetry pipeline | Evaluate after Sentry/error monitoring baseline; do not overbuild observability. |
| [prometheus/prometheus](https://github.com/prometheus/prometheus) | Metrics | Useful for self-hosted LiveKit/game services. |
| [grafana/grafana](https://github.com/grafana/grafana) | Dashboards | Pair with metrics when operating backend infrastructure. |
| [PostHog/posthog](https://github.com/PostHog/posthog) | Product analytics | Optional; use privacy-conscious events, no message bodies/location/identifiers without lawful basis. |
| [louislam/uptime-kuma](https://github.com/louislam/uptime-kuma) | Service uptime monitoring | Useful for self-hosted services. |
| [microsoft/playwright](https://github.com/microsoft/playwright) | Browser automation | Adopt for web/PWA e2e. |
| [appium/appium](https://github.com/appium/appium) | Mobile UI automation | Evaluate for Android/iOS. |
| [dequelabs/axe-core](https://github.com/dequelabs/axe-core) | Accessibility | Adopt for accessible UI verification. |
| [vitest-dev/vitest](https://github.com/vitest-dev/vitest) | Unit testing | Adopt for TypeScript logic. |
| [testing-library/react](https://github.com/testing-library/react-testing-library) | Component testing | Adopt for React UI. |

## 5.7 AI agent, skills, memory and orchestration repositories

| Repository | Purpose | Decision |
|---|---|---|
| [ComposioHQ/awesome-claude-skills](https://github.com/ComposioHQ/awesome-claude-skills) | Claude skill catalogue | Research; inspect each skill before copying. |
| [travisvn/awesome-claude-skills](https://github.com/travisvn/awesome-claude-skills) | Claude skill catalogue | Research; verify maintenance. |
| [BehiSecc/awesome-claude-skills](https://github.com/BehiSecc/awesome-claude-skills) | Claude skill catalogue | Research; verify maintenance. |
| [modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers) | MCP server examples | Use least privilege; read-only GitHub/docs tools first. |
| [langchain-ai/langgraph](https://github.com/langchain-ai/langgraph) | Stateful workflow orchestration | Useful if building a separate autonomous workflow service; not needed just to use Antigravity/Claude Code. |
| [crewAIInc/crewAI](https://github.com/crewAIInc/crewAI) | Role-based multi-agent framework | Evaluate only for a separately hosted agent service. |
| [microsoft/autogen](https://github.com/microsoft/autogen) | Multi-agent orchestration | Research alternative; do not run multiple frameworks in parallel without need. |
| [FoundationAgents/MetaGPT](https://github.com/FoundationAgents/MetaGPT) | Software-team agent patterns | Reference for process patterns; require human review. |
| [letta-ai/letta](https://github.com/letta-ai/letta) | Persistent agent memory | Evaluate for a separate agent platform; ordinary repository docs may be sufficient. |
| [mem0ai/mem0](https://github.com/mem0ai/mem0) | Agent memory layer | Alternative to Letta, not an automatic dependency. |
| [All-Hands-AI/OpenHands](https://github.com/All-Hands-AI/OpenHands) | Autonomous coding agent | Optional sandboxed coding agent; do not let it access production secrets. |
| [e2b-dev/awesome-ai-agents](https://github.com/e2b-dev/awesome-ai-agents) | Agent catalogue | Research aggregator; verify candidate projects. |

### Catalogue use rule

Do not install every repository. Most are examples, reference projects, alternatives or incompatible stacks. For each candidate produce a row in `research/repository-catalogue.csv` containing:

`repo,category,homepage,default_branch,commit_sha,license_spdx,license_file_url,last_push,archived,stars,forks,open_issues,security_notes,platforms,stack_compatibility,api_compatibility,maintenance_score,license_score,security_score,fit_score,decision,reviewed_at,reviewer,notes`.

A candidate is approved only when the reviewer records a concrete feature it solves, a specific version/commit, compatibility evidence, transitive licence review, security review and a rollback/uninstall plan.

---

# 6. Repository discovery pipeline — 10,000+ candidate scale

Do not ask a coding model to paste 10,000 full README files into one prompt. Build a repeatable ingestion/indexing pipeline, then feed specialists only the relevant shortlists.

## 6.1 Sources

1. Public starred repositories of `virahitvin8` through the official GitHub REST API.
2. Additional starred repositories available through authenticated GitHub account access only when the user connects the account.
3. GitHub repository search queries grouped by capability: `capacitor`, `react`, `supabase`, `webrtc`, `livekit`, `turn server`, `video player`, `HLS`, `story feed`, `RSS parser`, `Telugu language`, `board game engine`, `chess`, `puzzle`, `map`, `push notifications`, `accessibility`, `observability`, `agent skills`.
4. Curated Awesome lists from the catalogue above.
5. Official SDK/repository links referenced in vendor documentation.

## 6.2 Collection process

- Use GitHub API pagination (`per_page=100` where supported) until the endpoint returns no next page. Respect rate limits and retry-after headers.
- For each repository fetch metadata, README, licence file/SPDX ID, default branch, languages, release tags, last meaningful push, archive status, security advisories where available and dependency manifests.
- Pin the exact commit SHA reviewed. A mutable `main`/`master` branch is not a reproducible dependency.
- Store README text and metadata in a local index/SQLite/JSONL. Preserve source URL and retrieval time.
- Deduplicate by canonical repository URL and fork origin. Do not double count forks as independent projects.
- Summarize each README into: problem solved, architecture, install path, dependencies, platform support, security posture, licence, maintenance and relevance.
- Prioritize the top 20–50 candidates per feature. The remainder stays indexed as research, not active dependencies.
- Refresh metadata on a schedule and recheck approved dependencies before releases.

### Useful GitHub API endpoints

- Starred repositories for the authenticated user: `GET https://api.github.com/user/starred?per_page=100&page=1` (requires an appropriate authenticated session/token for private account activity).
- Public repositories starred by a named user: `GET https://api.github.com/users/virahitvin8/starred?per_page=100&page=1`.
- Repository metadata: `GET https://api.github.com/repos/{owner}/{repo}`.
- README: `GET https://api.github.com/repos/{owner}/{repo}/readme`.
- Licence: `GET https://api.github.com/repos/{owner}/{repo}/license`.
- Contents/dependency files: `GET https://api.github.com/repos/{owner}/{repo}/contents/{path}`.

Official docs: [GitHub starring endpoints](https://docs.github.com/en/rest/activity/starring), [repository endpoints](https://docs.github.com/en/rest/repos/repos), [repository contents](https://docs.github.com/en/rest/repos/contents).

## 6.3 Candidate score model

Score each candidate 0–5 per dimension and record evidence:

- Product fit: does it solve a documented FamilyPlayer requirement?
- Stack compatibility: React/TypeScript/Capacitor/Supabase or a justified isolated service.
- Licence compatibility: compatible with distribution and commercial plans; obligations are understood.
- Security: maintenance, advisories, dependency health, permissions, secrets, supply-chain history.
- Maintenance: meaningful recent activity, release cadence, responsive maintainers, issue health.
- Integration cost: bundle size, native build requirements, backend operations, support burden.
- Policy fit: YouTube/source/store/privacy compliance.

Hard-reject candidates with incompatible rights, malicious behavior, abandoned critical dependencies, known unmitigated vulnerabilities, or a design purpose that conflicts with this product's platform/source restrictions.

---

# 7. Multi-agent team for Antigravity and Claude Code

Use both tools as two frontends to one disciplined engineering process. The shared `AGENTS.md` defines global invariants; `CLAUDE.md` and Antigravity project rules only add tool-specific workflow. Keep tickets and decisions in the repository so agents do not depend on chat history.

## 7.1 Roles

| Agent | Responsibility | Must produce |
|---|---|---|
| Chief Architect / Planner | Owns architecture, scope, sequence and dependency decisions | Architecture map, ADRs, tickets, phase gates |
| Repository Auditor | Maps repo, scripts, packages, migrations, secrets, licences and dependency tree | Forensic audit, risk register, repository catalogue |
| Security / Supabase Agent | Auth, tenant isolation, RLS, Storage, RPC, OTA trust and privacy | Threat model, secure migrations, cross-family tests |
| Design System Agent | Green Grass theme, navigation, components, motion, accessibility | Tokens, component library, screen-by-screen screenshots |
| Identity / Family Agent | Auth, invites, membership, multiple family contexts | Onboarding and membership tests |
| Chat / Realtime Agent | Messages, events, push and presence | Delivery and offline/reconnect test evidence |
| Calling Agent | LiveKit, TURN, call invitations, native lifecycle | Physical-device call test report |
| Media Agent | TV/player, download verification, external-player support | Source adapters, diagnostics and playback matrix |
| YouTube Compliance Agent | Official embed/API flows and policy verification | Policy review checklist, embed tests, source attribution |
| News Agent | Telugu news provider registry, RSS/API ingestion, licensing | Source register, rights evidence, Telugu feed tests |
| Stories / Vault Agent | Media uploads, privacy, expiry and retention | Private Storage policies and cleanup tests |
| Games Agent | Game rules, visuals, multiplayer state | Unit rules tests, server authority and room test evidence |
| Maps Agent | Consent-based GPS and private map | Opt-in/expiry/cross-family tests |
| QA / Accessibility Agent | Regression, e2e, performance, a11y and device matrix | Test report with recordings/logs/screenshots |
| Release / Watchdog Agent | CI/CD, versioning, signing, OTA, rollout and rollback | Release checklist and rollback runbook |

## 7.2 Elephant & Goldfish memory workflow

- **Elephant memory (persistent):** approved architecture decisions, domain model, API contracts, licences, secrets policy, accepted dependencies, test commands, known bugs, failed approaches and release procedures.
- **Goldfish context (ephemeral):** one small ticket, exact files involved, acceptance criteria and relevant tests. Start a fresh focused context for the next ticket.
- **Planner:** creates small dependency-ordered tasks. A task must be testable in isolation.
- **Specialist:** one owner per ticket; edits only its assigned branch/worktree and files.
- **Verifier:** runs the tests and inspects the diff without assuming the implementer is correct.
- **Watchdog:** detects repeated errors, scope creep, endless loops, destructive changes and unreviewed dependencies.

### Loop / failure rules

1. Record the first failure with full command, error, environment and relevant logs.
2. Attempt a fix only when the cause is understood. Do not repeatedly change unrelated code.
3. Maximum **three materially different attempts** for the same failure. Then stop, preserve the failing state, record evidence and escalate to the Planner/human.
4. Never suppress a failing test, remove a security check, loosen RLS or disable error reporting to make a build green.
5. Never auto-merge a failed build or bypass a review gate.
6. Maintain a known-failures log with root cause, resolution and regression test.
7. Require human approval before production migrations, destructive deletes, signing-key action, permission/security-policy changes, paid vendor provisioning or production deployment.

## 7.3 Project `AGENTS.md` — canonical technical invariants

Keep the project-specific `AGENTS.md` in the repository as the technical source of truth. Merge the following clarifications into it; do not remove its current stack, commands or user-facing constraints.

```md
# FamilyPlayer — Shared Project Agent Rules

## Mission and stack
- Upgrade the current Chitram/FamilyPlayer app in place; current baseline is React + TypeScript + Vite + Tailwind + Supabase + Capacitor Android + PWA.
- Preserve working features and the Chitram Android upgrade path. Do not rewrite the app or change framework without measured evidence and owner approval.
- Preserve `applicationId` / namespace `com.ngrk.chitram` and the exact existing release signing identity for existing installations. Keep the private signing material in protected encrypted storage / CI secrets. Never print or commit signing passwords or service credentials.
- Keep `base: './'` in `vite.config.ts` for Capacitor file URL and OTA loading; change only with an end-to-end platform test.

## Hard invariants
1. Never proxy video bytes through any backend. Devices stream directly from authorized source URLs.
2. Never add YouTube ad stripping, stream extraction, signature deciphering, PO-token generation, DRM bypass, audio/video separation, YouTube download scrapers or unsupported background playback.
3. YouTube playback uses the official `youtube-nocookie.com` embed / permitted API flow. FamilyPlayer itself has zero app-level ads; do not promise removal of ads served by YouTube.
4. Never put Supabase service-role keys, LiveKit API secrets, FCM/APNs secrets, signing credentials or other privileged secrets in `VITE_*`, client code or public artifacts. Supabase anon keys are public and must be protected by RLS/grants.
5. Only persist/open `http:` and `https:` URLs. Validate host, redirects and provider allow-lists.
6. All external M3U/M3U8/playlists pass through a provider whitelist. Little Kids profiles are restricted to explicitly approved items.
7. Preserve six-hour YouTube search caching; check cache before `search.list`; use `videos.list` to resolve known IDs/links and channel RSS for followed-channel updates where suitable. Recheck current quota policy before release.
8. Preserve `base: './'` and app-shell-only PWA caching; never cache/proxy video stream bytes through Workbox.
9. Support missing env variables through the existing Chitram backend compatibility or an explicit local-demo mode. Do not silently present local-only changes as synchronized data.
10. Family membership, chat, calls, stories, Vault, games and location are always enforced server-side by stable `auth.uid()` and family membership, not display names or client-side filtering.
11. Location is opt-in, family-scoped, time-limited and revocable. Call initiation never bypasses recipient acceptance.
12. App version, Android `versionCode`, Android `versionName`, iOS version and OTA bundle version come from one release source. Never reuse/downgrade Android `versionCode`.
13. Production RLS/grants, signing, migrations, OTA hosts, release publication, destructive data changes and paid services require explicit human approval.
14. No feature is `VERIFIED` without its required test evidence. A typecheck/build alone is not end-to-end verification.

## Accessibility and user experience
- Age profiles: Little Kids 0–8, Explorers 8–16, Youth & Tech 16–25, Adults 25–45, Seniors 45–80.
- Tap target minimum 48×48; primary controls larger; Little Kids and Seniors use larger controls/text.
- Contrast at least 4.5:1 for normal text; label critical controls; support reduced motion; avoid popup clutter.
- Main journey is in-app discovery. Pasting a YouTube URL/ID is optional, never a prerequisite.

## Commands and workflow
- `npm run dev`, `npm run typecheck`, `npm run build`, `npm run mobile:sync` are the documented baseline; confirm exact scripts before use.
- Read `docs/DESIGN_SYSTEM.md` before editing `src/features/**`.
- Read `supabase/migrations/001_init.sql` and `002_familyplayer_chat_ota.sql` before editing services/queries.
- Never edit an already-applied production migration; add a forward-only migration and tests.
- One ticket, one owner, one branch/worktree. Keep diffs focused and update related tests/docs.
- After each edit batch run typecheck, build and relevant targeted tests. Stop after three materially different failed attempts and report root-cause evidence.
- Do not narrate plans unnecessarily; create the audit/task/checklist artifacts and perform the bounded work.
```

**Signing-key preservation note:** the source project currently keeps a keystore file in the Android project and embeds signing credentials in Gradle. The owner also requires in-place upgrades for `com.ngrk.chitram`. Do not simply delete or regenerate the key. First secure a protected backup, move signing to a protected CI secret while using the exact same key, verify the produced APK signature against the installed build, then remove tracked secret material from the repository/history as a deliberate security operation. If the key has been exposed, document a platform-specific recovery plan before changing anything.

## 7.4 Root-level `CLAUDE.md`

Keep the existing `@AGENTS.md` reference and its workflow requirements. Add the following:

```md
@AGENTS.md

## Claude Code execution protocol
- Read the relevant sections of `FamilyPlayer_Master_Upgrade_Spec_v3_Antigravity_ClaudeCode.md` before changing a feature.
- Check current branch, working tree, app version and affected modules before editing.
- Read `docs/DESIGN_SYSTEM.md` before editing `src/features/**`.
- Read the existing Supabase migrations before changing query/service behavior.
- Inspect related callers, services, SQL policies, Storage policies and tests before changing shared contracts.
- Keep each diff scoped to one ticket; do not narrate a plan when the requested work can be done directly.
- After each edit batch run `npm run typecheck`, `npm run build` and relevant targeted tests.
- Add forward-only database migrations and RLS tests; never rewrite an applied production migration.
- For every new dependency, record exact version, licence, maintenance/security evidence, bundle/native impact and removal plan.
- Stop after three materially different failed attempts and write a blocker report.
- Never run production migrations, publish a release, alter signing credentials or delete production data without explicit owner approval.
```

## 7.5 Antigravity project instructions

Use this document and root `AGENTS.md` as shared rules. In Antigravity, configure the project-level instructions/rules feature available in the installed version to load the root `AGENTS.md` and this plan. Keep tool-specific settings in the Antigravity workspace rather than inventing unsupported filenames. Store repeatable specialist procedures as small skills under a documented project skills directory, and reference them by task; do not let a skill override safety, licences or RLS rules.

Suggested skills to author:

- `repo-forensic-audit` — code/tree/manifest/migration map, secret scan and build baseline.
- `supabase-tenant-security` — schema/RLS/grants/Storage/RPC review and negative tests.
- `capacitor-platform-adapter` — Android/iOS lifecycle, plugins, permissions and build.
- `media-player-debugging` — source/codec/network/player failure diagnostics.
- `youtube-policy-review` — official API/embed implementation review.
- `webrtc-call-qa` — call lifecycle, push, ICE/TURN and physical device matrix.
- `telugu-news-rights-audit` — feed verification, licence and attribution.
- `game-engine-audit` — game rules, authoritative multiplayer and reconnect.
- `accessibility-visual-qa` — screenshots, responsive checks, reduced motion and contrast.
- `release-safety` — version, signing, OTA, SBOM, staged deployment and rollback.

---

# 8. Execution roadmap and release gates

Do not implement all features in one giant unreviewable commit. Complete the following gates in order. The planner may run independent read-only research tracks in parallel, but changes to shared code/schema remain serialized.

## Phase 0 — Freeze, backup and forensic audit (P0)

**Tasks**
- Confirm current private-repo branch/commit and compare to supplied ZIP.
- Clean working tree; create protected audit branch/tag.
- Reproduce install, typecheck, web build and Android build from clean checkout.
- Record exact versions and reconcile the `3.0.26` / `3.0.0` / user-reported `3.0.28` mismatch.
- Secret scan repository and full Git history; assess signing keystore/password exposure. Preserve the same signing identity for upgrades, but migrate the keystore/password to protected CI storage before any cleanup. Do not publish a new APK until the signature and signing response are approved.
- Export/back up production database schema/data and Storage object inventory. No destructive change.
- Inventory RLS, grants, Storage, RPCs, views, Edge Functions and realtime channels. Reproduce the CI OTA write path using the anon key and broad `app_config` policies in a local/staging environment; do not test against production.
- Map routes/screens/services to database objects and external providers.
- Reproduce current player, download, incoming-call, notification, map, TV pairing, admin authorization and Vault bugs with evidence.

**Exit gate:** signed audit report, known-bugs list, secure backup verified, no source secret in the working branch, clean reproducible baseline and an owner-approved signing-key response plan.

## Phase 1 — P0 Security / tenant isolation

- Add `family_members`/invite validation and stable identity mapping.
- Replace global chat/profile/location/Vault policies with family-scoped RLS and least-privilege grants.
- Repair invite redemption RPC and set safe search path.
- Restrict OTA admin writes and replace the GitHub Actions anon-key publishing path with a server-only publishing identity. Verify signed/hash-checked updates and make failed OTA uploads stop the workflow.
- Make Storage buckets private and implement signed URL issuance.
- Disable release cleartext traffic; audit CORS and allowed hosts.
- Remove or feature-flag legacy global data paths until migrated.

**Exit gate:** negative tests prove Family A cannot read/write Family B data; unauthenticated client cannot change OTA config, profile/location or chat; storage/object permissions pass.

## Phase 2 — Build and platform foundation

- Align Capacitor 8 packages and CLI; add `@capacitor/ios` and iOS native project.
- Fix React/React DOM dependency declaration and type/build issues.
- Unify version source and native build metadata; set correct user-approved version.
- Repair production cleartext/HTTPS configuration.
- Verify OTA version compatibility and safe rollback.
- Make Android and iOS CI artifacts reproducible; PWA smoke tests.

**Exit gate:** clean Android build, iOS simulator build, PWA build; app ID preserved; installed Android upgrade tested with approved signing strategy.

## Phase 3 — Identity, home and green design system

- Implement real identity, family create/join, invite validation, multi-family switcher and Settings sign-out.
- Implement new green design tokens and apply to every signed-in destination.
- Add polished avatar selector.
- Add Home destinations and separate family activity feed/news entry points.
- Add loading/error/offline/empty states and accessibility tests.

**Exit gate:** multi-family switching test, no data crossover, all primary routes usable at mobile/tablet/desktop sizes, accessibility baseline passed.

## Phase 4 — Chat, push and calls

- Implement server-validated conversations and attachments.
- Add native remote-push plugin(s), FCM/APNs provider setup, device-token lifecycle and deep links for calls/messages. Keep local notifications as a separate in-app feature.
- Prototype LiveKit one-to-one call; add TURN relay, token issuer, call invitation table and push delivery.
- Add iOS/Android lifecycle handling and call UI.
- Verify on physical devices and separate networks.

**Exit gate:** reliable incoming/outgoing call foreground/background/terminated-app tests; chat delivery offline/online test; same-family restriction proven.

## Phase 5 — Player, TV and authorized media

- Remove piracy source grabber.
- Diagnose all player failures with typed diagnostics.
- Add HLS/MP4/Drive source validation and Android Media3 proof-of-concept if needed.
- Fix genuine download completion and OS external player handoff.
- Implement full/mini player/orientation and media session behavior.
- Keep only approved `E and E Repeat` movie catalogue entry in UI after safe data backup/archival.

**Exit gate:** playback matrix passes across Android/PWA/iOS for supported authorized sources; failed source diagnostics actionable; no unauthorized provider/source remains.

## Phase 6 — YouTube and Telugu news

- Rework YouTube screen using official embeds/API only, with long-form and Shorts-style discovery clearly distinguished.
- Remove any noncompliant extraction/bypass dependencies or routes.
- Add policy-reviewed search/cache/attribution and open-in-YouTube fallback.
- Build Telugu News provider registry; onboard only feeds/APIs with rights documentation.
- Implement short Telugu summaries only where rights and factuality checks permit.

**Exit gate:** YouTube playback policy checklist signed; no ad blocking/download/stream extraction/background bypass; news-source rights register complete and source links work.

## Phase 7 — Stories, family social and Vault

- Separate Family Stories from YouTube Shorts.
- Implement private/resumable upload, 7-day expiry and storage deletion.
- Build Family Updates feed event model.
- Migrate Vault to private per-user and shared-family scopes.
- Add quotas, recovery and deletion behavior.

**Exit gate:** story expiry removes both database row and object; Vault access matrix passes; no legacy unscoped data path used in current UI.

## Phase 8 — Fun Hub games

- Ship polished Tic-Tac-Toe + image puzzle first.
- Add chess via chess.js with tested legal moves, bot and authoritative multiplayer.
- Add Ludo/Snakes & Ladders via selected turn-based engine.
- Add Bubble Burst/Fruit Slice/Memory Math/Fun Facts with original/licensed assets.

**Exit gate:** rule-based unit tests, multi-client turn sync/reconnect, anti-cheat server authority, low-end phone performance and no placeholders.

## Phase 9 — Connect Me / family map

- Replace global location channels with family-scoped opt-in location.
- Add share timer, stop sharing, fresh/stale labels and precision controls.
- Ensure calls from map use normal invite/accept lifecycle.
- Verify tile attribution and provider terms.

**Exit gate:** no location is visible without consent; expired/stale location is hidden or marked stale; cross-family negative test passes.

## Phase 10 — macOS, performance and release

- Deliver PWA desktop experience first. Evaluate Tauri only for validated desktop-specific requirements.
- Performance test Android low/mid/high devices, iPhone and desktop browser.
- Add crash/ANR, service uptime and privacy-scrubbed performance monitoring.
- Generate SBOM and dependency/licence report; scan vulnerabilities.
- Stage rollout, OTA canary, rollback and support/incident process.

**Exit gate:** platform matrix passed, store/privacy/policy review complete, release signed safely, rollback tested and documentation updated.

---

# 9. Testing matrix — required before marking features verified

| Area | Minimum automated tests | Manual/device verification |
|---|---|---|
| Auth/family | create/join, expired/revoked invite, two families, role changes, session expiry | two independent accounts/devices |
| RLS | SELECT/INSERT/UPDATE/DELETE denial across families and roles | direct API/PostgREST tests; do not rely on UI hiding |
| Chat | message, attachment, offline retry, duplicate push, participant access | Android foreground/background/terminated + iOS |
| Calling | invite lifecycle, token authorization, busy, reject, timeout, reconnect, end | two physical devices, Wi-Fi/mobile, TURN relay |
| Player | URL validation, HLS manifest/segment failures, expired source, codec error, full/miniplayer | Android/iOS/web supported sources |
| Downloads | bytes actually stored, integrity check, cancellation, quota, permissions | file appears in correct destination and opens |
| YouTube | official embed events, sizing, attribution, error fallback | actual device and browser; policy checklist |
| News | RSS parsing, stale item, duplicate, source disabled, attribution, Telugu text | proof that publisher URL opens and no unauthorized text/image copied |
| Stories | upload, 30/60 sec limit, expiry, deletion retry, family access | object cleanup and UI expiry boundary |
| Games | deterministic rules, illegal move denial, room join/leave, reconnect, turn conflict | 2–4 device game session where relevant |
| Vault | owner/private/family shared/removed member, signed URL expiry | unauthorized user cannot open object URL |
| Map | opt-in/out, stale point, precision, family boundary | permission denial, revoke and location freshness |
| Visual/accessibility | responsive, contrast, keyboard, screen reader labels, reduced motion | screen review across phone/tablet/desktop |
| Release | dependency lock, version, signature verification, OTA object hash/manifest, server-only CI publishing, rollback | install/update existing Android build and iOS TestFlight/dev build; verify same signing certificate for Android upgrade |

---

# 10. Required repository files and deliverables

Create/update these project files as implementation progresses:

```text
/AGENTS.md
/CLAUDE.md
/FamilyPlayer_Master_Upgrade_Spec_v3_Antigravity_ClaudeCode.md
/docs/ARCHITECTURE.md
/docs/DECISIONS.md
/docs/THREAT_MODEL.md
/docs/DATA_RETENTION.md
/docs/PRIVACY_AND_LOCATION.md
/docs/YOUTUBE_COMPLIANCE.md
/docs/NEWS_SOURCE_RIGHTS.md
/docs/LICENSES.md
/docs/RELEASE_AND_ROLLBACK.md
/docs/KNOWN_FAILURES.md
/docs/AI_COLLABORATION.md
/docs/PLATFORM_SUPPORT_MATRIX.md
/research/repository-catalogue.csv
/research/repository-summaries/
/research/source-rights-register.csv
/supabase/migrations/   # new forward-only migrations; never rewrite applied production migrations
/tests/security/        # cross-family and permission tests
/tests/e2e/             # web/mobile user flows
```

For every phase the agents must produce:

- A short summary of the user-visible change.
- Files changed and why.
- Database migrations and deployment order (if any).
- Dependencies added/removed with exact versions/licences.
- Test commands, pass/fail output and device evidence.
- Security/privacy impacts.
- Known limitations and rollback method.
- A clear `VERIFIED`, `BLOCKED` or `NOT_VERIFIED` status.

---

# 11. Exact starting prompt for Antigravity

Copy this prompt into the Antigravity project conversation after opening the repository root:

```text
You are the Chief Architect and Repository Auditor for FamilyPlayer. Work directly, inspect first, preserve existing conventions and report only verified results. The separately uploaded “xcW — The Bench” AGENTS.md is a collaboration-style sheet; the AGENTS.md inside the repository is the project technical contract and must not be overwritten.

First read:
- FamilyPlayer_Master_Upgrade_Spec_v3_Antigravity_ClaudeCode.md
- AGENTS.md
- README.md
- CLAUDE.md
- docs/DECISIONS.md
- docs/DESIGN_SYSTEM.md
- docs/LICENSES.md
- supabase/migrations/001_init.sql
- supabase/migrations/002_familyplayer_chat_ota.sql
- supabase_setup.sql

Do not implement feature changes yet. Audit the checked-out repository against the blueprint. Confirm the current commit, working tree, source tree, package/dependency versions, scripts, version metadata, Capacitor platforms, database schema/policies/grants, Storage policies, auth model, chat/call lifecycle, player/download flow, map, stories, Vault and games.

Perform a secret and signing-material risk assessment without printing any secret value. Flag keystore and hard-coded signing credentials, explain how to preserve the existing com.ngrk.chitram upgrade path while moving signing material out of source control, and do not rotate or delete the production signing key without human approval.

Create docs/FORENSIC_AUDIT.md, docs/THREAT_MODEL.md (draft), docs/KNOWN_FAILURES.md and research/repository-catalogue.csv. Mark all assumptions. Reproduce the current npm typecheck/build and Android build if the environment supports them. Do not change production data or execute a production migration.

Return:
1. Confirmed architecture map.
2. P0/P1/P2 issue register with exact file paths and evidence.
3. Data-flow and trust-boundary map.
4. Build and version discrepancies.
5. Recommended phase-0/phase-1 tickets with acceptance criteria.
6. Blockers requiring owner approval.

Stop after the audit. Do not claim the app has been upgraded.
```

# 12. Exact starting prompt for Claude Code

```text
You are the implementation lead for FamilyPlayer. Treat the repository's AGENTS.md and FamilyPlayer_Master_Upgrade_Spec_v3_Antigravity_ClaudeCode.md as mandatory project instructions.

Before coding, inspect the branch and read all relevant architecture, migrations and service files. First execute the Phase 0 audit only. Antigravity may have produced docs/FORENSIC_AUDIT.md; independently verify its claims against source. Do not blindly trust another agent's conclusions.

Do not change architecture, dependencies, database policies, production data, signing material or external service configuration until the audit is reviewed. Never print secrets. Preserve applicationId com.ngrk.chitram and the existing Android upgrade path. Explicitly report the version mismatch between user-reported 3.0.28, src/app/constants.ts fallback and Android Gradle metadata.

After audit review, take one assigned ticket at a time. Create a feature branch, make the smallest safe change, add tests, run npm run typecheck and npm run build, inspect the diff and write a concise evidence report. Do not fill the chat with plan narration; maintain the work plan as repository artifacts. Run no more than three materially different attempts at the same failure. Stop and escalate if the root cause is unclear or a destructive action is required.

Do not implement YouTube ad blocking, YouTube extraction/download, DRM circumvention, piracy scraping or unauthorized news scraping. Use official YouTube embeds and licensed news/media sources. Build FamilyPlayer's own UI without app-level ads; do not claim YouTube-served ads can be removed.

For each ticket return: files changed, behavior changed, migrations, dependency/licence evidence, tests, screenshots/logs where applicable, risks, rollback and verification status.
```

---

# 13. Human approval gates — never automate these actions

The agents must stop and request owner approval before:

- Changing production Supabase RLS, grants, functions or schema; running a migration; deleting records or Storage objects.
- Removing user media, stories, Vault files, messages or a movie catalogue record permanently.
- Rotating, deleting, replacing or moving the production signing key; altering app ID/package identity; publishing a release.
- Changing OTA trust roots, app update hosts, signing keys or rollout configuration.
- Enabling location sharing defaults, exposing a new audience, changing retention or adding analytics that collect user data.
- Buying/activating LiveKit, TURN, push, news, map tile or cloud services that incur a bill.
- Adding a dependency with GPL/AGPL/SSPL or other copyleft/commercial obligations, or importing code/assets with unclear licence.
- Publishing a Telugu news provider integration without documented permission/terms.

---

# 14. Definition of a successful FamilyPlayer upgrade

The project is successful only when all of the following are true:

- Existing Android users can receive a safe update under the preserved application ID and approved signing plan.
- Android and iOS builds exist and pass device tests. Desktop web/PWA works; macOS native packaging is either delivered or explicitly scoped out with a reason.
- Every private family feature enforces server-side family membership. No global legacy table or client-side-only filter is used for private content.
- Family create/join/switch, chat, remote push, reliable voice/video calling, Family Stories, Vault, Family Map and family games work across separate devices.
- YouTube uses the official permitted player/API path. FamilyPlayer has no app-level ads, but does not block or misrepresent YouTube-served ads.
- Telugu news uses documented publisher/provider permissions and displays correct attribution/links. No unauthorized Way2News/Inshorts scraping or redistribution exists.
- TV/movie sources are authorized and player errors are diagnosable. Downloads only work where source permissions allow them and are verified after transfer.
- The green design system is consistently applied, responsive, accessible and performant.
- Games are actual playable implementations with validated rules and server-authoritative multiplayer where multiplayer is offered.
- Story expiry removes both database metadata and media objects. Vault sharing/retention rules work.
- Security, accessibility, dependency licence, supply chain and performance checks pass.
- Monitoring, backup, incident response, release staging and rollback are documented and tested.
- CI never uses the public anon key for privileged OTA writes; signing identity stays consistent with existing Chitram APKs and is stored as a protected asset.
- The 6-digit TV pairing flow is scoped, expiring and secure; TV streaming remains direct from the approved source.

**Final instruction to both agents:** improve the real application, not a mock-up. Build from the repository evidence, protect family privacy first, comply with source/platform licences and policies, and prove each feature with tests. If a requested outcome conflicts with a platform's rules or a source's rights, clearly state the constraint and deliver the closest lawful, technically supportable alternative instead of silently bypassing the restriction.

---

# 15. External policy and technical references

These are the primary reference documents for the constraints in this blueprint. Agents must recheck them at implementation time because provider terms and SDK versions can change.

1. [YouTube API Services Developer Policies](https://developers.google.com/youtube/terms/developer-policies/) — player integrity, ads, API data, attribution, prohibited circumvention and download/background-play restrictions.
2. [Complying with YouTube Developer Policies](https://developers.google.com/youtube/terms/developer-policies-guide) — examples covering player controls, ads, background playback, downloads and independent product value.
3. [YouTube IFrame Player Parameters](https://developers.google.com/youtube/player_parameters) — supported embed/player configuration.
4. [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security) — policies, grants, anonymous/authenticated roles, views and server-only secret keys.
5. [Inshorts Terms and Conditions](https://inshorts.com/tnc) — restrictions on accessing and redistributing its app content without written permission.
6. [LiveKit server](https://github.com/livekit/livekit) and [LiveKit JS client](https://github.com/livekit/client-sdk-js) — production WebRTC SFU and SDK candidate.
7. [coturn](https://github.com/coturn/coturn) — STUN/TURN server option.
8. [boardgame.io](https://github.com/boardgameio/boardgame.io) and [Colyseus](https://github.com/colyseus/colyseus) — turn-based and authoritative multiplayer candidates.
9. [GitHub starring API](https://docs.github.com/en/rest/activity/starring), [repository API](https://docs.github.com/en/rest/repos/repos) and [contents API](https://docs.github.com/en/rest/repos/contents) — repository inventory pipeline.
10. [Capacitor v8 iOS setup](https://capacitorjs.com/docs/v8/ios) and [platform FAQ](https://capacitorjs.com/docs/v8/getting-started/faqs) — iOS setup and the distinction between official and community desktop targets.
11. [Capgo Updater documentation](https://capgo.app/docs/plugins/updater/) and [native compatibility](https://capgo.app/docs/live-updates/compatibility/) — OTA only updates the web layer; native plugin/project changes need a new binary.
12. [Supabase Realtime Authorization](https://supabase.com/docs/guides/realtime/authorization) — private channel authorization for Broadcast/Presence.
13. [Way2News Terms and Conditions](https://www.way2news.com/terms.html) and [Inshorts Terms and Conditions](https://inshorts.com/tnc) — provider content-use restrictions; no API or redistribution rights are assumed.
14. [LiveKit server](https://github.com/livekit/livekit), [LiveKit JS client](https://github.com/livekit/client-sdk-js) and [coturn](https://github.com/coturn/coturn) — WebRTC/SFU and TURN candidates.
15. [GitHub iptv-org/iptv](https://github.com/iptv-org/iptv) — playlist discovery only; validate each channel and stream rights independently.



---

# 16. Source-specific audit checklist and known baseline values

Use this table to prevent the next agent from repeating discovery or assuming the archive was a clean production-ready foundation.

| File | Confirmed baseline observation | Required action |
|---|---|---|
| `package.json` | Capacitor core/Android are 8.x while CLI is 7.x; React/React DOM are optional peer dependencies; existing app uses Zustand, TanStack Query, Vidstack, HLS.js, Leaflet, Motion and Swiper. | Align Capacitor versions; verify React dependencies as direct dependencies; keep the existing app stack. |
| `vite.config.ts` | `base: './'`; PWA precaches app-shell assets and does not list video formats in glob patterns. | Preserve relative base and no-video-cache behavior. |
| `capacitor.config.json` | `appId: com.ngrk.chitram`; updater `autoUpdate: false`; `server.cleartext: true`. | Keep app ID; reconcile manual updater behavior; disable cleartext in production. |
| `android/app/build.gradle` | `applicationId` is `com.ngrk.chitram`; `versionCode` 3; `versionName` `3.0.0`; release signing values are embedded in Gradle; keystore file is inside the archive. | Preserve signing identity; move credentials into protected CI storage only after verifying same-key build; unify versions. |
| `src/app/constants.ts` | `APP_VERSION` fallback `3.0.26`; hard-coded example family/member names; `isNGRKMember()` returns `true`. | Make version generated; remove personal family roster from production logic; use DB memberships. |
| `.github/workflows/build-apk.yml` | Builds PWA/OTA/Android APK; `VITE_APP_VERSION` is based on workflow run number; it uses the public anon key (or extracts it from source) to write storage and `app_config`; several upload operations ignore errors. | Use server-only publishing identity; fatal checks; verify published artifact/manifest; sync Android versionCode/versionName. |
| `src/lib/supabase.ts` | Includes a default Supabase URL and anon key fallback. | Treat anon key as public; rely on correct RLS/grants; never embed service-role secrets. Keep documented Chitram compatibility without opening production access. |
| `supabase/migrations/001_init.sql` | Defines `family_rooms`, `room_members`, `media_items`, `watch_progress`, `saved_channels`, `youtube_search_cache`; `room_members` client insert policy permits self insert without validating a secret invite; `join_room_by_code` needs a safe search path/rate-limit review. | Implement server-controlled invitation redemption, membership authorization and RLS tests. |
| `supabase/migrations/002_familyplayer_chat_ota.sql` | Legacy `chat_messages`, global `family_users` and `app_config` include broad policies with `USING (true)`/`WITH CHECK (true)`; chat records use channel IDs and sender names rather than a complete family/user authorization relation. | New forward-only migration; bind records to family, user and conversation; restrict app_config writes and location reads/writes. |
| `src/services/webrtcService.ts` | Broadcast signaling attached to a caller-supplied chat channel; only Google public STUN; no TURN configuration; no persistent incoming-call queue. | Persistent call session + push + private call room + TURN/SFU strategy + device lifecycle tests. |
| `src/services/chatService.ts` / `src/features/chat/ChatPage.tsx` | Chat grouping uses `channel_id` conventions and display names; client-side channel filtering exists. | Use stable UUIDs, family/conversation participant membership and server-side authorization. |
| `src/features/map/FamilyMapPage.tsx` / `family_users` | Location uses legacy global `family_users` data path. | Move to opt-in `user_locations` family scope with time/precision controls and stale-data handling. |
| `src/app/components/ReelUploader.tsx` / `src/features/shorts/ShortsPage.tsx` | Upload/query path uses legacy `reels` table/storage. | Migrate to private family Stories with seven-day server-side expiry and actual object cleanup. |
| `src/app/components/MovieRulzGrabber.tsx` | Contains a MovieRulz URL grabber/scraping UI path. | Remove the feature from product navigation and disconnect its source path; allow only approved media sources. |
| `src/services/downloadService.ts` | Uses external-open/download links and records entries in local storage; some branches can record a download without proving a complete local file transfer. | Distinguish opened externally from downloaded locally; only mark complete after actual transfer/integrity confirmation. |
| `src/lib/adminAuth.ts` | Default admin password hash is compiled into client code and compared locally. | Replace with backend role authorization; no client-local hash as security control. |
| `src/features/hub/FunHubPage.tsx` | Includes Bubble Burst, Fruit Slice, image puzzle/spot-diff, Tic-Tac-Toe, Memory Match, Mini Chess, stories and multiplayer arena UI. | Improve the working prototypes; do not rebuild blindly. Add legal chess rules and authoritative multiplayer coverage. |
| `src/services/multiplayerGameService.ts` | Existing multiplayer types include RPS, country, math, trivia, snakes and ludo; not a complete synchronized chess/TTT/puzzle engine. | Audit current room protocol; add missing game types with authoritative server validation. |
| `src/features/tvconnect/TvConnectPage.tsx` / `src/services/tvCastService.ts` | Existing 6-digit TV connect concept and remote-control service are present. | Preserve it and add secure pairing, expiry, rate limits, authorization and reconnect handling. |

### Required commands for the first implementation session

```bash
# Run from the private repository root after checking out the intended branch.
git status --short
git rev-parse HEAD
node --version
npm --version
npm ci
npm run typecheck
npm run build

# Native Android baseline after the web build succeeds:
npx cap sync android
cd android && ./gradlew assembleDebug
```

Record actual output. Do not claim success before these commands finish successfully. A signed release build must wait until the signing-key preservation/CI-secret plan has been tested against the existing app signature.

### First three engineering tickets after the audit

1. **FP-SEC-001 — Lock down Supabase and OTA publishing.** Inventory all current policies/grants/storage buckets/RPCs; add forward-only tenant RLS migration; remove anon-key writes and source-code extraction from CI; use CI-only publishing identity; add cross-family negative tests.
2. **FP-REL-002 — Reconcile build identity and release pipeline.** Align Capacitor package majors; declare required React dependencies correctly; implement one version source for PWA/OTA/APK/iOS; preserve `com.ngrk.chitram` and same signing certificate; remove `cleartext` from production; test OTA rollback.
3. **FP-CALL-003 — Make call invitations reach the right device.** Add persistent call records, family/conversation participants, private signaling authorization, push tokens and FCM/APNs delivery; add TURN/SFU proof-of-concept; run foreground/background/terminated-app call tests on two real devices.

Only after these blockers are controlled should the agents work on the full visual refresh, news, stories, games and media improvements in the roadmap.
