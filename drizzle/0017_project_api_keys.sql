CREATE TABLE IF NOT EXISTS project_api_keys (
  id TEXT PRIMARY KEY NOT NULL,
  account_id TEXT NOT NULL REFERENCES accounts(id),
  project_id TEXT NOT NULL,
  owner_kind TEXT NOT NULL CHECK(owner_kind IN ('legacy','independent')),
  source TEXT NOT NULL CHECK(source IN ('legacy','cloud')),
  name TEXT NOT NULL,
  prefix TEXT NOT NULL,
  key_hash TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL,
  read_window INTEGER NOT NULL DEFAULT 0,
  read_count INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS project_api_keys_owner_project ON project_api_keys(account_id, project_id, created_at);
