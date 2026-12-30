-- Where the shop is, in parts: area and landmark. The old address columns now hold the city.
ALTER TABLE settings ADD COLUMN area_en TEXT NOT NULL DEFAULT '';
ALTER TABLE settings ADD COLUMN area_am TEXT NOT NULL DEFAULT '';
ALTER TABLE settings ADD COLUMN landmark_en TEXT NOT NULL DEFAULT '';
ALTER TABLE settings ADD COLUMN landmark_am TEXT NOT NULL DEFAULT '';
-- A map that only repeats the city is not a place: empty means "look for the address".
UPDATE settings SET map_query = '' WHERE map_query = address_en;

-- What the shop promises for a piece, and whether its price is only where prices begin.
ALTER TABLE products ADD COLUMN delivery_en TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN delivery_am TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN guarantee_en TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN guarantee_am TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN price_from INTEGER NOT NULL DEFAULT 0;
