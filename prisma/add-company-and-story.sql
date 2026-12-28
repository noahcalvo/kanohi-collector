-- Adds who wears which mask, and the story moments each player has reached.
-- It only adds tables, so the site keeps working before and after it runs.
-- Safe to run multiple times.

CREATE TABLE IF NOT EXISTS "CompanyMember" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "character" TEXT NOT NULL,
    "maskId" TEXT,
    "color" TEXT,

    CONSTRAINT "CompanyMember_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "CompanyMember_userId_fkey" FOREIGN KEY ("userId")
      REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "StoryEntry" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "reachedAt" TIMESTAMP(3),
    "seenAt" TIMESTAMP(3),
    "giftOpenedAt" TIMESTAMP(3),

    CONSTRAINT "StoryEntry_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "StoryEntry_userId_fkey" FOREIGN KEY ("userId")
      REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "CompanyMember_userId_character_key"
  ON "CompanyMember"("userId", "character");

CREATE UNIQUE INDEX IF NOT EXISTS "CompanyMember_userId_maskId_color_key"
  ON "CompanyMember"("userId", "maskId", "color");

CREATE UNIQUE INDEX IF NOT EXISTS "StoryEntry_userId_key_key"
  ON "StoryEntry"("userId", "key");
