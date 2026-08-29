CREATE TABLE IF NOT EXISTS app_state (
  id INTEGER PRIMARY KEY,
  data TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT
);
INSERT INTO app_state (id, data, version, updated_at) VALUES (1, '{"v":2,"savedAt":"2026-08-29T00:00:00.000Z","courses":[{"id":"c1","name":"台大 iOS App 程式設計","term":"115-1","mode":"weekly","start":"2026-09-14","weeks":16,"entries":{},"sessions":[],"total":0}]}', 1, '2026-08-29T07:00:00Z')
  ON CONFLICT(id) DO NOTHING;
