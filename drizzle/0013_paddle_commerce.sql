CREATE TABLE IF NOT EXISTS commerce_customers (
  environment TEXT NOT NULL CHECK(environment IN ('sandbox','live')),
  account_id TEXT NOT NULL REFERENCES accounts(id),
  association TEXT NOT NULL UNIQUE,
  customer_id TEXT,
  PRIMARY KEY(environment,account_id),
  UNIQUE(environment,customer_id)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS commerce_orders (
  id TEXT PRIMARY KEY,
  environment TEXT NOT NULL CHECK(environment IN ('sandbox','live')),
  account_id TEXT NOT NULL REFERENCES accounts(id),
  offer TEXT NOT NULL CHECK(offer IN ('lifetime','cloud')),
  product_id TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  transaction_id TEXT,
  state TEXT NOT NULL CHECK(state IN ('creating','pending','complete','canceled','review')),
  created_at INTEGER NOT NULL,
  UNIQUE(environment,transaction_id)
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS commerce_open_order ON commerce_orders(environment,account_id,offer)
 WHERE state IN ('creating','pending','review');
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS commerce_subscriptions (
  environment TEXT NOT NULL,
  subscription_id TEXT NOT NULL,
  order_id TEXT NOT NULL UNIQUE REFERENCES commerce_orders(id),
  customer_id TEXT NOT NULL,
  price_id TEXT NOT NULL,
  status TEXT NOT NULL,
  scheduled_action TEXT,
  scheduled_at INTEGER,
  next_billed_at INTEGER,
  ended_at INTEGER,
  provider_updated_at INTEGER NOT NULL,
  PRIMARY KEY(environment,subscription_id)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS commerce_receipts (
  environment TEXT NOT NULL,
  transaction_id TEXT NOT NULL,
  order_id TEXT NOT NULL REFERENCES commerce_orders(id),
  subscription_id TEXT,
  amount_minor INTEGER NOT NULL CHECK(amount_minor>0),
  credit_minor INTEGER NOT NULL DEFAULT 0 CHECK(credit_minor>=0),
  currency TEXT NOT NULL,
  paid_at INTEGER NOT NULL,
  period_start INTEGER,
  period_end INTEGER,
  PRIMARY KEY(environment,transaction_id)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS commerce_receipt_order ON commerce_receipts(order_id,period_end);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS commerce_adjustments (
  environment TEXT NOT NULL,
  adjustment_id TEXT NOT NULL,
  transaction_id TEXT NOT NULL,
  action TEXT NOT NULL,
  status TEXT NOT NULL,
  amount_minor INTEGER NOT NULL,
  provider_updated_at INTEGER NOT NULL,
  PRIMARY KEY(environment,adjustment_id)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS commerce_adjustment_tx ON commerce_adjustments(environment,transaction_id);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS commerce_events (
  environment TEXT NOT NULL,
  event_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  processed_at INTEGER NOT NULL,
  PRIMARY KEY(environment,event_id)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS commerce_request_limits (
  environment TEXT NOT NULL,
  account_id TEXT NOT NULL REFERENCES accounts(id),
  action TEXT NOT NULL,
  window_start INTEGER NOT NULL,
  attempts INTEGER NOT NULL,
  PRIMARY KEY(environment,account_id,action)
);
