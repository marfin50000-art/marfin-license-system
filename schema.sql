
-- MARFIN VIP DATABASE
-- Aman dijalankan pada database lama maupun baru.

CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  maintenance BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO settings (id, maintenance)
VALUES (1, FALSE)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS license_keys (
  id BIGSERIAL PRIMARY KEY,
  key_hash TEXT NOT NULL UNIQUE,
  key_prefix TEXT NOT NULL,
  duration_seconds INTEGER NOT NULL CHECK (duration_seconds > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  note TEXT
);

-- Tambahkan kolom untuk perangkat pada tabel lama.
ALTER TABLE license_keys
ADD COLUMN IF NOT EXISTS device_id TEXT;

CREATE INDEX IF NOT EXISTS license_keys_expires_at_idx
ON license_keys (expires_at);

CREATE INDEX IF NOT EXISTS license_keys_created_at_idx
ON license_keys (created_at DESC);

CREATE INDEX IF NOT EXISTS license_keys_device_id_idx
ON license_keys (device_id);
