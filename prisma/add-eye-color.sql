-- Existing players keep their original warm glow. Safe to apply before deployment.
ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "eyeColor" TEXT NOT NULL DEFAULT 'default';
