-- ═══════════════════════════════════════════════════════════════════════
-- CHITRAM v2.0 — Supabase Migration
-- Run this in your Supabase SQL Editor (Dashboard > SQL > New Query)
-- ═══════════════════════════════════════════════════════════════════════

-- ─── 1. Chat Messages ────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS chat_messages (
  id            TEXT PRIMARY KEY,
  sender_name   TEXT NOT NULL,
  message       TEXT,
  media_url     TEXT,
  media_type    TEXT,  -- 'image', 'video', 'audio'
  timestamp     BIGINT NOT NULL,
  reply_to      TEXT   -- references another chat_messages.id
);

ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "read_chat"   ON chat_messages;
DROP POLICY IF EXISTS "write_chat"  ON chat_messages;

CREATE POLICY "read_chat"  ON chat_messages FOR SELECT USING (true);
CREATE POLICY "write_chat" ON chat_messages FOR INSERT WITH CHECK (true);

ALTER TABLE chat_messages REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE chat_messages;


-- ─── 2. Playback Progress (Resume from where stopped) ────────────────

CREATE TABLE IF NOT EXISTS playback_progress (
  id                TEXT PRIMARY KEY,  -- format: {user_name}_{movie_id}
  user_name         TEXT NOT NULL,
  movie_id          TEXT NOT NULL,
  progress_seconds  FLOAT NOT NULL DEFAULT 0,
  duration_seconds  FLOAT,
  last_watched      BIGINT NOT NULL
);

ALTER TABLE playback_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "read_progress"   ON playback_progress;
DROP POLICY IF EXISTS "write_progress"  ON playback_progress;
DROP POLICY IF EXISTS "update_progress" ON playback_progress;
DROP POLICY IF EXISTS "delete_progress" ON playback_progress;

CREATE POLICY "read_progress"   ON playback_progress FOR SELECT USING (true);
CREATE POLICY "write_progress"  ON playback_progress FOR INSERT WITH CHECK (true);
CREATE POLICY "update_progress" ON playback_progress FOR UPDATE USING (true);
CREATE POLICY "delete_progress" ON playback_progress FOR DELETE USING (true);


-- ─── 3. Reels (60-second short videos) ───────────────────────────────

CREATE TABLE IF NOT EXISTS reels (
  id              TEXT PRIMARY KEY,
  creator_name    TEXT NOT NULL,
  video_url       TEXT NOT NULL,
  thumbnail_url   TEXT,
  caption         TEXT,
  song_name       TEXT,
  filter_applied  TEXT,
  template        TEXT,
  likes           TEXT[] DEFAULT '{}',
  views           INTEGER DEFAULT 0,
  created_at      BIGINT NOT NULL
);

ALTER TABLE reels ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "read_reels"   ON reels;
DROP POLICY IF EXISTS "write_reels"  ON reels;
DROP POLICY IF EXISTS "update_reels" ON reels;
DROP POLICY IF EXISTS "delete_reels" ON reels;

CREATE POLICY "read_reels"   ON reels FOR SELECT USING (true);
CREATE POLICY "write_reels"  ON reels FOR INSERT WITH CHECK (true);
CREATE POLICY "update_reels" ON reels FOR UPDATE USING (true);
CREATE POLICY "delete_reels" ON reels FOR DELETE USING (true);

ALTER TABLE reels REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE reels;


-- ─── 4. App Config (version tracking, settings) ──────────────────────

CREATE TABLE IF NOT EXISTS app_config (
  key         TEXT PRIMARY KEY,
  value       TEXT NOT NULL,
  updated_at  BIGINT
);

ALTER TABLE app_config ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "read_config"   ON app_config;
DROP POLICY IF EXISTS "write_config"  ON app_config;
DROP POLICY IF EXISTS "update_config" ON app_config;

CREATE POLICY "read_config"   ON app_config FOR SELECT USING (true);
CREATE POLICY "write_config"  ON app_config FOR INSERT WITH CHECK (true);
CREATE POLICY "update_config" ON app_config FOR UPDATE USING (true);

-- Seed initial config values
INSERT INTO app_config (key, value, updated_at) VALUES
  ('latest_version', '2.0.0', EXTRACT(EPOCH FROM NOW()) * 1000),
  ('apk_download_url', '', EXTRACT(EPOCH FROM NOW()) * 1000)
ON CONFLICT (key) DO NOTHING;


-- ═══════════════════════════════════════════════════════════════════════
-- Done! All 4 new tables created with RLS policies.
-- Real-time enabled for: chat_messages, reels
-- ═══════════════════════════════════════════════════════════════════════
