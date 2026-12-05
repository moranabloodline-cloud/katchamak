-- Additive, dormant until DRAFTOPUS_AI_CONNECTIONS=preview. Existing keys stay read-only.
CREATE TABLE IF NOT EXISTS ai_clients (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, redirects TEXT NOT NULL, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS ai_requests (
  id TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  client_id TEXT NOT NULL REFERENCES ai_clients(id) ON DELETE CASCADE, request TEXT NOT NULL, expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS ai_connections (
  id TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, client_id TEXT NOT NULL,
  name TEXT NOT NULL, owner_kind TEXT NOT NULL, projects TEXT NOT NULL, scope TEXT NOT NULL,
  created_at INTEGER NOT NULL, expires INTEGER NOT NULL, revoked_at INTEGER, last_used INTEGER,
  request_window INTEGER NOT NULL DEFAULT 0, request_count INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS ai_connections_owner ON ai_connections(account_id,created_at);
CREATE TABLE IF NOT EXISTS ai_codes (
  digest TEXT PRIMARY KEY, connection_id TEXT NOT NULL REFERENCES ai_connections(id) ON DELETE CASCADE,
  redirect_uri TEXT NOT NULL, challenge TEXT NOT NULL, expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS ai_tokens (
  digest TEXT PRIMARY KEY, connection_id TEXT NOT NULL REFERENCES ai_connections(id) ON DELETE CASCADE,
  kind TEXT NOT NULL, resource TEXT NOT NULL, expires INTEGER NOT NULL, used_at INTEGER
);
CREATE INDEX IF NOT EXISTS ai_tokens_connection ON ai_tokens(connection_id);
CREATE TABLE IF NOT EXISTS ai_operations (
  connection_id TEXT NOT NULL REFERENCES ai_connections(id) ON DELETE CASCADE, id TEXT NOT NULL,
  project_id TEXT NOT NULL, tool TEXT NOT NULL, input_digest TEXT NOT NULL,
  base_revision INTEGER NOT NULL, recovery_pointer TEXT, result TEXT NOT NULL, receipt TEXT,
  created_at INTEGER NOT NULL, PRIMARY KEY(connection_id,id)
);
CREATE INDEX IF NOT EXISTS ai_operations_owner ON ai_operations(connection_id,created_at);
CREATE TABLE IF NOT EXISTS ai_rate_limits (
  bucket TEXT PRIMARY KEY, window INTEGER NOT NULL, count INTEGER NOT NULL
);
