CREATE TABLE IF NOT EXISTS cloud_recovery_notices (
  environment TEXT NOT NULL CHECK(environment IN ('sandbox','live')),
  account_id TEXT NOT NULL REFERENCES accounts(id),
  order_id TEXT NOT NULL REFERENCES commerce_orders(id),
  paid_through INTEGER NOT NULL,
  notice_id TEXT NOT NULL UNIQUE,
  recipient TEXT NOT NULL,
  recovery_until INTEGER NOT NULL,
  next_attempt INTEGER NOT NULL,
  first_attempt INTEGER,
  email_id TEXT,
  confirmed_at INTEGER,
  confirmed_by TEXT CHECK(confirmed_by IN ('account','email')),
  PRIMARY KEY(environment,account_id,order_id,paid_through)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS cloud_notice_pending ON cloud_recovery_notices(environment,next_attempt)
  WHERE confirmed_at IS NULL;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS cloud_notice_cursor (
  environment TEXT PRIMARY KEY CHECK(environment IN ('sandbox','live')),
  last_order TEXT NOT NULL,
  next_scan INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS cloud_capacity_alert (
  environment TEXT PRIMARY KEY,
  next_attempt INTEGER NOT NULL,
  delivered_to_provider_at INTEGER
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS cloud_maintenance_clock (
  job TEXT PRIMARY KEY,
  signed_epoch INTEGER NOT NULL
);
