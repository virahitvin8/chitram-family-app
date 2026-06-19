-- ============================================================
-- CHITRAM FAMILY APP — Complete Supabase Database Setup
-- Run this entire script in:
-- Supabase Dashboard → SQL Editor → New Query → Paste → Run
-- ============================================================

-- ── 1. MOVIES TABLE ─────────────────────────────────────────

CREATE TABLE IF NOT EXISTS movies (
  id            TEXT PRIMARY KEY,
  title         TEXT NOT NULL,
  "teluguTitle" TEXT,
  actor         TEXT,
  genre         TEXT,
  year          INTEGER DEFAULT 2024,
  poster        TEXT DEFAULT 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=400&h=560&fit=crop&auto=format',
  quality       TEXT DEFAULT 'HD' CHECK (quality IN ('HD', 'DVD')),
  category      TEXT DEFAULT 'Family' CHECK (category IN ('Family', 'Kids')),
  "videoUrl"    TEXT NOT NULL,
  downloadable  BOOLEAN DEFAULT true,
  "releaseDate" TEXT,
  "uploadedAt"  BIGINT DEFAULT EXTRACT(EPOCH FROM NOW()) * 1000,
  rating        TEXT,
  duration      TEXT
);

-- ── 2. REQUESTS TABLE ───────────────────────────────────────

CREATE TABLE IF NOT EXISTS requests (
  id            TEXT PRIMARY KEY,
  "movieName"   TEXT NOT NULL,
  "requestedBy" TEXT NOT NULL,
  timestamp     BIGINT DEFAULT EXTRACT(EPOCH FROM NOW()) * 1000,
  status        TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'fulfilled'))
);

-- ── 3. ENABLE REAL-TIME ─────────────────────────────────────
-- This makes movies appear INSTANTLY on all family devices

ALTER TABLE movies   REPLICA IDENTITY FULL;
ALTER TABLE requests REPLICA IDENTITY FULL;

-- Add tables to Supabase Realtime publication
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'movies'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE movies;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'requests'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE requests;
  END IF;
END $$;

-- ── 4. ROW LEVEL SECURITY (RLS) ─────────────────────────────
-- Allow everyone to READ movies (family members)
-- Allow everyone to INSERT (admin posts, family requests)
-- Allow everyone to UPDATE/DELETE (admin manages content)
-- Since this is a private family app with app-level auth,
-- we keep RLS permissive (security is handled in the app).

ALTER TABLE movies   ENABLE ROW LEVEL SECURITY;
ALTER TABLE requests ENABLE ROW LEVEL SECURITY;

-- Movies: public read, public write (app controls who can write)
DROP POLICY IF EXISTS "Allow public read movies"   ON movies;
DROP POLICY IF EXISTS "Allow public insert movies" ON movies;
DROP POLICY IF EXISTS "Allow public delete movies" ON movies;

CREATE POLICY "Allow public read movies"
  ON movies FOR SELECT USING (true);

CREATE POLICY "Allow public insert movies"
  ON movies FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public delete movies"
  ON movies FOR DELETE USING (true);

CREATE POLICY "Allow public update movies"
  ON movies FOR UPDATE USING (true);

-- Requests: public read, public write
DROP POLICY IF EXISTS "Allow public read requests"   ON requests;
DROP POLICY IF EXISTS "Allow public insert requests" ON requests;
DROP POLICY IF EXISTS "Allow public update requests" ON requests;

CREATE POLICY "Allow public read requests"
  ON requests FOR SELECT USING (true);

CREATE POLICY "Allow public insert requests"
  ON requests FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public update requests"
  ON requests FOR UPDATE USING (true);

-- ── 5. INDEXES for performance ───────────────────────────────

CREATE INDEX IF NOT EXISTS idx_movies_uploaded_at
  ON movies ("uploadedAt" DESC);

CREATE INDEX IF NOT EXISTS idx_movies_quality
  ON movies (quality);

CREATE INDEX IF NOT EXISTS idx_movies_category
  ON movies (category);

CREATE INDEX IF NOT EXISTS idx_requests_status
  ON requests (status);

CREATE INDEX IF NOT EXISTS idx_requests_timestamp
  ON requests (timestamp DESC);

-- ── 6. SAMPLE DATA (optional — delete after testing) ────────
-- Uncomment the lines below to add a test movie

/*
INSERT INTO movies (id, title, "teluguTitle", actor, genre, year, quality, category, "videoUrl", "uploadedAt")
VALUES (
  'sample_001',
  'Pushpa 2: The Rule',
  'పుష్ప 2: ది రూల్',
  'Allu Arjun',
  'Action',
  2024,
  'HD',
  'Family',
  'https://www.youtube.com/watch?v=SAMPLE',
  EXTRACT(EPOCH FROM NOW()) * 1000
) ON CONFLICT (id) DO NOTHING;
*/

-- ── DONE ────────────────────────────────────────────────────
-- Your Chitram database is ready!
-- Project URL: https://aorljuausaulfewubqze.supabase.co
