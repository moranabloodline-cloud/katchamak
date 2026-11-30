CREATE TABLE IF NOT EXISTS commerce_live_test_receipts (
  transaction_id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES commerce_orders(id),
  subscription_id TEXT,
  discount_id TEXT NOT NULL,
  currency TEXT NOT NULL,
  verified_at INTEGER NOT NULL,
  period_start INTEGER,
  period_end INTEGER
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS commerce_live_test_receipt_order ON commerce_live_test_receipts(order_id,period_end);
