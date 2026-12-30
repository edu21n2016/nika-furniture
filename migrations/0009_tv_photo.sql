-- The category's own photo on the television of the home page: wide, with the whole furniture on it.
ALTER TABLE rooms ADD COLUMN tv_id INTEGER REFERENCES files(id);
