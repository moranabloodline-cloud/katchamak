CREATE TABLE IF NOT EXISTS account_deletions (
  account_id TEXT PRIMARY KEY REFERENCES accounts(id),
  issuer TEXT NOT NULL,
  subject TEXT NOT NULL,
  next_attempt INTEGER NOT NULL,
  prepared_at INTEGER,
  finished_at INTEGER
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS account_deletion_due ON account_deletions(next_attempt) WHERE finished_at IS NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS account_deletion_subject ON account_deletions(subject) WHERE finished_at IS NOT NULL;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS account_deletion_challenges (
  account_id TEXT PRIMARY KEY REFERENCES accounts(id),
  challenge TEXT NOT NULL,
  code_digest TEXT,
  expires INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS account_deletion_block_checkout
BEFORE INSERT ON commerce_orders
WHEN (SELECT status FROM accounts WHERE id=NEW.account_id) IN ('deleting','deleted')
BEGIN
  SELECT raise(ABORT,'Account unavailable');
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS account_deletion_block_legacy_checkout
BEFORE INSERT ON paddle_checkouts
WHEN (SELECT status FROM accounts WHERE id=NEW.account_id) IN ('deleting','deleted')
BEGIN
  SELECT raise(ABORT,'Account unavailable');
END;
