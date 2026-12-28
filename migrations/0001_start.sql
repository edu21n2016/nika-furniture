-- Visitor texts are kept in both languages (_en, _am); one of them may be empty.
-- Times are UTC. Lists are shown by "sort", smallest first.

-- Every photo and film. A key that starts with "/" is a file of the website itself (the samples);
-- any other key is a file in the shop's storage.
CREATE TABLE files (
  id         INTEGER PRIMARY KEY,
  key        TEXT NOT NULL UNIQUE,
  key_sm     TEXT,                          -- about 800px wide, for cards and phones
  type       TEXT NOT NULL CHECK (type IN ('photo', 'film')),
  width      INTEGER,
  height     INTEGER,
  bytes      INTEGER NOT NULL DEFAULT 0,    -- both sizes together, for the storage meter
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE rooms (
  id         INTEGER PRIMARY KEY,
  slug       TEXT NOT NULL UNIQUE,
  name_en    TEXT NOT NULL DEFAULT '',
  name_am    TEXT NOT NULL DEFAULT '',
  tagline_en TEXT NOT NULL DEFAULT '',
  tagline_am TEXT NOT NULL DEFAULT '',
  cover_id   INTEGER NOT NULL REFERENCES files(id),
  top_id     INTEGER REFERENCES files(id),
  top_focus  TEXT,                          -- part of the top photo to keep in view, "50% 40%"
  sort       INTEGER NOT NULL DEFAULT 0,
  CHECK (name_en <> '' OR name_am <> '')
);

CREATE TABLE products (
  id             INTEGER PRIMARY KEY,
  slug           TEXT NOT NULL UNIQUE,
  room_id        INTEGER NOT NULL REFERENCES rooms(id),
  name_en        TEXT NOT NULL DEFAULT '',
  name_am        TEXT NOT NULL DEFAULT '',
  summary_en     TEXT NOT NULL DEFAULT '',
  summary_am     TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  description_am TEXT NOT NULL DEFAULT '',
  material_en    TEXT NOT NULL DEFAULT '',
  material_am    TEXT NOT NULL DEFAULT '',
  dimensions_en  TEXT NOT NULL DEFAULT '',
  dimensions_am  TEXT NOT NULL DEFAULT '',
  finish_en      TEXT NOT NULL DEFAULT '',
  finish_am      TEXT NOT NULL DEFAULT '',
  other_names    TEXT NOT NULL DEFAULT '',  -- never shown, only searched
  price_birr     INTEGER CHECK (price_birr > 0),
  offer_percent  INTEGER CHECK (offer_percent BETWEEN 1 AND 99),
  tag            TEXT CHECK (tag IN ('new', 'limited')),
  featured       INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0, 1)),
  made_to_order  INTEGER NOT NULL DEFAULT 0 CHECK (made_to_order IN (0, 1)),
  film_id        INTEGER REFERENCES files(id),
  status         TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  sort           INTEGER NOT NULL DEFAULT 0,
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  CHECK (name_en <> '' OR name_am <> '')
);
CREATE INDEX products_shown ON products (status, sort);
CREATE INDEX products_room ON products (room_id);

-- The first photo is the cover.
CREATE TABLE product_photos (
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  file_id    INTEGER NOT NULL REFERENCES files(id),
  sort       INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (product_id, file_id)
);

-- An uploaded film or a link to one on TikTok.
CREATE TABLE videos (
  id         TEXT PRIMARY KEY,
  title_en   TEXT NOT NULL DEFAULT '',
  title_am   TEXT NOT NULL DEFAULT '',
  caption_en TEXT NOT NULL DEFAULT '',
  caption_am TEXT NOT NULL DEFAULT '',
  kind       TEXT NOT NULL CHECK (kind IN ('workshop', 'showroom', 'delivery')),
  film_id    INTEGER REFERENCES files(id),
  tiktok_url TEXT,
  poster_id  INTEGER REFERENCES files(id),
  duration   TEXT,                          -- "0:48"
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  status     TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  sort       INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  CHECK (title_en <> '' OR title_am <> '')
);
CREATE INDEX videos_shown ON videos (status, sort);

CREATE TABLE hero_slides (
  id       TEXT PRIMARY KEY,
  photo_id INTEGER NOT NULL REFERENCES files(id),
  title_en TEXT NOT NULL DEFAULT '',
  title_am TEXT NOT NULL DEFAULT '',
  lead_en  TEXT NOT NULL DEFAULT '',
  lead_am  TEXT NOT NULL DEFAULT '',
  sort     INTEGER NOT NULL DEFAULT 0
);

-- Orders from the Contact page. Only the admin may read these.
-- The room and piece are also kept as text, so an order still makes sense after a piece is deleted.
CREATE TABLE inquiries (
  id         INTEGER PRIMARY KEY,
  name       TEXT NOT NULL,
  phone      TEXT NOT NULL,
  room       TEXT,
  product    TEXT,
  size       TEXT,
  message    TEXT NOT NULL DEFAULT '',
  photo_key  TEXT,                          -- in the private storage
  lang       TEXT NOT NULL CHECK (lang IN ('en', 'am')),
  status     TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'closed')),
  note       TEXT NOT NULL DEFAULT '',      -- the shop's own note
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
CREATE INDEX inquiries_list ON inquiries (status, created_at);

-- One row with the shop's details.
CREATE TABLE settings (
  id            INTEGER PRIMARY KEY CHECK (id = 1),
  phone         TEXT NOT NULL,              -- as people read it: 0921 559 767
  phone_tel     TEXT NOT NULL,              -- as phones dial it: +251921559767
  whatsapp      TEXT NOT NULL DEFAULT '',
  telegram      TEXT NOT NULL DEFAULT '',
  email         TEXT NOT NULL DEFAULT '',
  tiktok        TEXT NOT NULL DEFAULT '',
  instagram     TEXT NOT NULL DEFAULT '',
  facebook      TEXT NOT NULL DEFAULT '',
  address_en    TEXT NOT NULL DEFAULT '',
  address_am    TEXT NOT NULL DEFAULT '',
  map_query     TEXT NOT NULL DEFAULT '',
  hours_en      TEXT NOT NULL DEFAULT '',
  hours_am      TEXT NOT NULL DEFAULT '',
  open_days     TEXT NOT NULL DEFAULT '',   -- 0 = Sunday: "1,2,3,4,5,6"
  open_from     REAL NOT NULL DEFAULT 0,    -- 8.5 = 8:30 AM
  open_to       REAL NOT NULL DEFAULT 0,
  open_label_en TEXT NOT NULL DEFAULT '',   -- the opening time in words
  open_label_am TEXT NOT NULL DEFAULT ''
);
