-- Keep gray for existing masks and for any created by the old site during deployment.
-- The new site sets this to false and records gray in unlockedColors when drawn.
ALTER TABLE "UserMask"
  ADD COLUMN IF NOT EXISTS "legacyGray" BOOLEAN NOT NULL DEFAULT true;
