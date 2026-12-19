@AGENTS.md

## Claude Code Execution Protocol
- Read relevant sections of `FamilyPlayer_Master_Upgrade_Spec_v3_Antigravity_ClaudeCode.md`, `docs/FORENSIC_AUDIT.md`, and `docs/KNOWN_FAILURES.md` before modifying any feature.
- Check current branch, working tree, version metadata, and affected modules before editing.
- Read `docs/DESIGN_SYSTEM.md` before editing `src/features/**` or `src/components/**`.
- Read `supabase/migrations/001_init.sql`, `002_familyplayer_chat_ota.sql`, and subsequent migrations before editing queries in `src/services/**`.
- Keep each diff scoped to one ticket; add forward-only database migrations and tests rather than mutating applied production SQL.
- After each edit batch run `npm run typecheck`, `npm run build`, and relevant targeted tests; do not claim `VERIFIED` without execution evidence.
- Never commit signing credentials, `.keystore`/`.jks`/`.pem` files, or server/service-role secrets.
- Stop and escalate after three failed attempts at the same blocker, or when an owner gate (production migration, destructive data delete, key rotation, release publish) is reached.
