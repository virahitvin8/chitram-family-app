CREATE TABLE IF NOT EXISTS movies (
  id            TEXT PRIMARY KEY,
  title         TEXT NOT NULL,
  "teluguTitle" TEXT,
  actor         TEXT,
  genre         TEXT,
  year          INTEGER DEFAULT 2024,
  poster        TEXT,
  quality       TEXT DEFAULT 'HD',
  category      TEXT DEFAULT 'Family',
  "videoUrl"    TEXT NOT NULL,
  downloadable  BOOLEAN DEFAULT true,
  "releaseDate" TEXT,
  "uploadedAt"  BIGINT,
  rating        TEXT,
  duration      TEXT
);

CREATE TABLE IF NOT EXISTS requests (
  id            TEXT PRIMARY KEY,
  "movieName"   TEXT NOT NULL,
  "requestedBy" TEXT NOT NULL,
  timestamp     BIGINT,
  status        TEXT DEFAULT 'pending'
);

ALTER TABLE movies   ENABLE ROW LEVEL SECURITY;
ALTER TABLE requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "read_movies"   ON movies;
DROP POLICY IF EXISTS "write_movies"  ON movies;
DROP POLICY IF EXISTS "delete_movies" ON movies;
DROP POLICY IF EXISTS "update_movies" ON movies;
DROP POLICY IF EXISTS "read_requests"   ON requests;
DROP POLICY IF EXISTS "write_requests"  ON requests;
DROP POLICY IF EXISTS "update_requests" ON requests;

CREATE POLICY "read_movies"   ON movies FOR SELECT USING (true);
CREATE POLICY "write_movies"  ON movies FOR INSERT WITH CHECK (true);
CREATE POLICY "delete_movies" ON movies FOR DELETE USING (true);
CREATE POLICY "update_movies" ON movies FOR UPDATE USING (true);
CREATE POLICY "read_requests"   ON requests FOR SELECT USING (true);
CREATE POLICY "write_requests"  ON requests FOR INSERT WITH CHECK (true);
CREATE POLICY "update_requests" ON requests FOR UPDATE USING (true);

ALTER TABLE movies   REPLICA IDENTITY FULL;
ALTER TABLE requests REPLICA IDENTITY FULL;

ALTER PUBLICATION supabase_realtime ADD TABLE movies;
ALTER PUBLICATION supabase_realtime ADD TABLE requests;
