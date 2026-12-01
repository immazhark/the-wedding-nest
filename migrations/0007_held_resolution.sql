-- Proposed dormant administrative disposition record. No deployment or migration execution.
-- Linkable event/operator metadata; lifecycle and activation require separate review.
-- This does not mark the notification accepted, release the hold or permit deletion.
CREATE TABLE notification_hold_resolution (
  event_id          TEXT PRIMARY KEY NOT NULL REFERENCES outbox(id) ON DELETE CASCADE,
  event_created_at  TEXT NOT NULL,
  reviewed_attempts INTEGER NOT NULL CHECK (reviewed_attempts >= 0),
  reviewed_reason   TEXT NOT NULL CHECK (reviewed_reason IN ('invalid_event', 'provider', 'attempts_exhausted')),
  disposition       TEXT NOT NULL CHECK (disposition IN ('closed_without_replay', 'handled_manually')),
  resolved_at       TEXT NOT NULL,
  operator          TEXT NOT NULL
);

CREATE TRIGGER notification_hold_resolution_immutable BEFORE UPDATE ON notification_hold_resolution
BEGIN
  SELECT RAISE(ABORT, 'Held resolution cannot be rewritten');
END;
