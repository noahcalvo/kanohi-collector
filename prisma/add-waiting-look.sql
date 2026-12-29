-- Adds the masks of a pack that a player has looked into but not opened yet.
-- It only adds a column, so the site keeps working before and after it runs.
-- Safe to run multiple times.

ALTER TABLE "UserPackProgress"
  ADD COLUMN IF NOT EXISTS "waitingLook" TEXT[] DEFAULT ARRAY[]::TEXT[];
