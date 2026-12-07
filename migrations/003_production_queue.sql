ALTER TABLE outreach ADD COLUMN IF NOT EXISTS delivery_claimed_at TIMESTAMPTZ;
ALTER TABLE outreach ADD COLUMN IF NOT EXISTS delivery_attempts INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS outreach_queue_claim_idx ON outreach(status, scheduled_at) WHERE status = 'Scheduled';
