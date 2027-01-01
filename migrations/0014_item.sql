-- What the customer needs, in their own words: "a bed", "a wardrobe with a mirror".
ALTER TABLE inquiries ADD COLUMN item TEXT NOT NULL DEFAULT '';
