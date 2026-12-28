-- Finds quickly whether a photo is still used by a piece, for the nightly cleaning.
CREATE INDEX product_photos_file ON product_photos (file_id);
