-- 1: the furniture stands on a plain background. The site may then let the background run on, so the whole piece is seen in a wide place.
ALTER TABLE files ADD COLUMN plain INTEGER NOT NULL DEFAULT 0;
