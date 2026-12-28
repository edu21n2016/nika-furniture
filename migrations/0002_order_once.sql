-- The number the visitor's browser gives an order. When the internet fails in the middle, the browser
-- sends the same order again; the shop must still get it only once.
ALTER TABLE inquiries ADD COLUMN client_id TEXT;
CREATE UNIQUE INDEX inquiries_once ON inquiries (client_id);
