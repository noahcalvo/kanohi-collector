-- Adds the Common and the Rare that a player has marked as their favorites.
-- It only adds a column, so the site keeps working before and after it runs.
-- Safe to run multiple times.

ALTER TABLE "UserPackProgress"
  ADD COLUMN IF NOT EXISTS "favoriteMasks" TEXT[] DEFAULT ARRAY[]::TEXT[];
