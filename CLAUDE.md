@AGENTS.md

## Claude Code Workflow
- Keep diffs scoped to the current phase.
- After each edit batch run `npm run typecheck` and fix errors.
- Read `docs/DESIGN_SYSTEM.md` before touching `src/features/**`.
- Read `supabase/migrations/001_init.sql` and `002_familyplayer_chat_ota.sql` before changing queries in `src/services/**`.
- Commit at the end of each phase with conventional commits (`feat:`, `fix:`, `docs:`, `ci:`).
