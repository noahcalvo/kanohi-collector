-- Adds the sets of masks that a player saves in the shrine.
-- It only adds a table, so the site keeps working before and after it runs.
-- Safe to run multiple times.

CREATE TABLE IF NOT EXISTS "SavedSet" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "place" INTEGER NOT NULL,
    "worn" JSONB NOT NULL,

    CONSTRAINT "SavedSet_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "SavedSet_userId_fkey" FOREIGN KEY ("userId")
      REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "SavedSet_userId_place_key"
  ON "SavedSet"("userId", "place");
