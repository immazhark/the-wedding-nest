-- Additive indexes for stable operator keyset pagination; no data or policy changes.
-- Apply only to an authorized database using the existing migration process.
CREATE INDEX IF NOT EXISTS idx_enquiries_created_at_id
  ON enquiries (created_at, id);
CREATE INDEX IF NOT EXISTS idx_enquiries_status_created_at_id
  ON enquiries (status, created_at, id);
