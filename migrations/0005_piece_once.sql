-- The number a new piece gets on the phone. When the internet fails in the middle, saving again must not make a second piece.
ALTER TABLE products ADD COLUMN client_id TEXT;
CREATE UNIQUE INDEX products_once ON products (client_id);
