CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sales_entries (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  customer_name VARCHAR(120) NOT NULL DEFAULT '',
  quantity NUMERIC(12, 3) NOT NULL CHECK (quantity > 0),
  unit VARCHAR(2) NOT NULL CHECK (unit IN ('kg', 'g')),
  rupee NUMERIC(12, 2) NOT NULL CHECK (rupee >= 0),
  payment_status VARCHAR(10) NOT NULL DEFAULT 'cash'
    CHECK (payment_status IN ('cash', 'online', 'pending')),
  pending_amount NUMERIC(12, 2) NOT NULL DEFAULT 0
    CHECK (pending_amount >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Safely upgrade existing databases without losing old rows
ALTER TABLE sales_entries
  ADD COLUMN IF NOT EXISTS customer_name VARCHAR(120) NOT NULL DEFAULT '';

ALTER TABLE sales_entries
  ADD COLUMN IF NOT EXISTS payment_status VARCHAR(10) NOT NULL DEFAULT 'cash'
    CHECK (payment_status IN ('cash', 'online', 'pending'));

ALTER TABLE sales_entries
  ADD COLUMN IF NOT EXISTS pending_amount NUMERIC(12, 2) NOT NULL DEFAULT 0
    CHECK (pending_amount >= 0);

CREATE INDEX IF NOT EXISTS idx_sales_entries_user_date
  ON sales_entries (user_id, date DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_sales_entries_user_customer
  ON sales_entries (user_id, LOWER(customer_name));