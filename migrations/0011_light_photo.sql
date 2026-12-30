-- 1: most of the photo's edge is white. The site tones it down a little, or the photo would melt into the white page and lose its frame.
ALTER TABLE files ADD COLUMN light INTEGER NOT NULL DEFAULT 0;
