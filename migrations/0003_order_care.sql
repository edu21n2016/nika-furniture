-- Order photos count for the storage limit too.
ALTER TABLE inquiries ADD COLUMN photo_bytes INTEGER NOT NULL DEFAULT 0;
-- When the customer wrote the order. It can be older than created_at when their internet was off.
ALTER TABLE inquiries ADD COLUMN written_at TEXT;
-- When the shop was told on Telegram. Empty: not yet, so it is tried again.
ALTER TABLE inquiries ADD COLUMN told_at TEXT;
UPDATE inquiries SET told_at = created_at;

CREATE INDEX inquiries_day ON inquiries (created_at);
CREATE INDEX inquiries_told ON inquiries (told_at);

-- How many orders each visitor sent today. Holds a scrambled address, and only for the current day.
CREATE TABLE order_counts (
  day     TEXT NOT NULL,
  visitor TEXT NOT NULL,
  count   INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (day, visitor)
);
