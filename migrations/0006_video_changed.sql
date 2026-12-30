-- When a video was last changed, so the second of two people to save does not wipe the work of the first.
ALTER TABLE videos ADD COLUMN updated_at TEXT NOT NULL DEFAULT '';
