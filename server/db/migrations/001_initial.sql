-- Initial FinChatAdvisor schema.
-- Collections share a key/value JSON shape so the SQLite store can implement
-- the same minimal interface as the in-memory Map store.

CREATE TABLE IF NOT EXISTS budgets (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS expenses (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS goals (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS scores (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS gameSessions (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Users are keyed by normalized lowercase email. `id` is stable and used by
-- every domain collection as the user isolation boundary.
CREATE TABLE IF NOT EXISTS users (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Opaque session tokens are stored as SHA-256 hashes, never in plaintext.
CREATE TABLE IF NOT EXISTS authSessions (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_auth_sessions_expires ON authSessions(key);
