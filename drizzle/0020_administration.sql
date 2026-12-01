CREATE TABLE IF NOT EXISTS admin_test_accounts (
  target_key TEXT PRIMARY KEY,
  marked_at INTEGER NOT NULL,
  marked_by TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS site_invitation_suppressions (
  email TEXT PRIMARY KEY,
  suppressed_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS admin_deletion_challenges (
  actor_id TEXT PRIMARY KEY,
  target_key TEXT NOT NULL,
  challenge TEXT NOT NULL,
  code_digest TEXT NOT NULL,
  expires INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  claim TEXT
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS admin_account_deletions (
  account_id TEXT PRIMARY KEY REFERENCES account_deletions(account_id),
  actor_id TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS commerce_orders_member_lookup ON commerce_orders(account_id,environment,offer,created_at);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS draftopus_identity_lookup_by_account ON draftopus_identity_accounts(account_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS account_audit_recent ON account_audit(created_at DESC,id DESC);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS account_audit_action_recent ON account_audit(action,created_at DESC,id DESC);
