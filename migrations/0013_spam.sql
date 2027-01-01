-- Orders that look like spam. The shop sees them in their own group and can take them back; nothing is thrown away.
ALTER TABLE inquiries ADD COLUMN spam INTEGER NOT NULL DEFAULT 0;
-- 0: the robot check was missing or failed, for example because the order waited on a phone without internet.
ALTER TABLE inquiries ADD COLUMN checked INTEGER NOT NULL DEFAULT 1;
