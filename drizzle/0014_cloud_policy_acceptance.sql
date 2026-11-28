CREATE TABLE IF NOT EXISTS commerce_cloud_acceptance (
  order_id TEXT PRIMARY KEY REFERENCES commerce_orders(id),
  policy_version TEXT NOT NULL,
  accepted_at INTEGER NOT NULL
);
