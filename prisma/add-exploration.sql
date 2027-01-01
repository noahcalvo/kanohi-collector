-- Adds where a player explores, and the colors promised to a pack they have looked into.
-- It only adds columns, so the site keeps working before and after it runs.
-- Safe to run multiple times.

ALTER TABLE "UserPackProgress"
  ADD COLUMN IF NOT EXISTS "exploring" TEXT,
  ADD COLUMN IF NOT EXISTS "waitingColors" TEXT[] DEFAULT ARRAY[]::TEXT[];
