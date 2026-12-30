-- An order number is never used twice. Before, the number of a deleted order went to the next customer,
-- and a page that was still open could change or delete the wrong order.
CREATE TABLE inquiries_new (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL,
  phone       TEXT NOT NULL,
  room        TEXT,
  product     TEXT,
  size        TEXT,
  message     TEXT NOT NULL DEFAULT '',
  photo_key   TEXT,                          -- in the private storage
  photo_bytes INTEGER NOT NULL DEFAULT 0,
  lang        TEXT NOT NULL CHECK (lang IN ('en', 'am')),
  status      TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'closed')),
  note        TEXT NOT NULL DEFAULT '',      -- the shop's own note
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  client_id   TEXT,
  written_at  TEXT,
  told_at     TEXT
);
INSERT INTO inquiries_new (id, name, phone, room, product, size, message, photo_key, photo_bytes, lang, status, note, created_at, client_id, written_at, told_at)
  SELECT id, name, phone, room, product, size, message, photo_key, photo_bytes, lang, status, note, created_at, client_id, written_at, told_at FROM inquiries;
DROP TABLE inquiries;
ALTER TABLE inquiries_new RENAME TO inquiries;
CREATE INDEX inquiries_list ON inquiries (status, created_at);
CREATE UNIQUE INDEX inquiries_once ON inquiries (client_id);
CREATE INDEX inquiries_day ON inquiries (created_at);
CREATE INDEX inquiries_told ON inquiries (told_at);

-- When visitors could see it for the first time. That moment puts it first in the list; hiding and showing it again does not.
ALTER TABLE products ADD COLUMN shown_at TEXT;
UPDATE products SET shown_at = created_at WHERE status = 'published';
ALTER TABLE videos ADD COLUMN shown_at TEXT;
UPDATE videos SET shown_at = created_at WHERE status = 'published';

-- Pieces that were on the home page before places had numbers.
UPDATE products SET home_place = (
  SELECT count(*) FROM products AS earlier
  WHERE earlier.featured = 1 AND earlier.status = 'published' AND (earlier.sort < products.sort OR (earlier.sort = products.sort AND earlier.id > products.id))
) WHERE featured = 1 AND status = 'published' AND home_place IS NULL;
