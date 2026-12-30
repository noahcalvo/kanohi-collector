-- Adds what friends call a player, their code, who is friends with whom, and the packs they send.
-- It only adds columns and tables, so the site keeps working before and after it runs.
-- Safe to run multiple times.

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "friendName" TEXT,
  ADD COLUMN IF NOT EXISTS "friendCode" TEXT;

CREATE TABLE IF NOT EXISTS "Friendship" (
    "id" TEXT NOT NULL,
    "userAId" TEXT NOT NULL,
    "userBId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    "endedById" TEXT,

    CONSTRAINT "Friendship_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Friendship_userAId_fkey" FOREIGN KEY ("userAId")
      REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Friendship_userBId_fkey" FOREIGN KEY ("userBId")
      REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "FriendPack" (
    "id" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "receiverId" TEXT NOT NULL,
    "senderName" TEXT NOT NULL,
    "clientRequestId" TEXT NOT NULL,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "openedAt" TIMESTAMP(3),

    CONSTRAINT "FriendPack_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "FriendPack_senderId_fkey" FOREIGN KEY ("senderId")
      REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "FriendPack_receiverId_fkey" FOREIGN KEY ("receiverId")
      REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "User_friendCode_key" ON "User"("friendCode");

CREATE UNIQUE INDEX IF NOT EXISTS "Friendship_userAId_userBId_key"
  ON "Friendship"("userAId", "userBId");

CREATE INDEX IF NOT EXISTS "Friendship_userBId_idx" ON "Friendship"("userBId");

CREATE UNIQUE INDEX IF NOT EXISTS "FriendPack_senderId_clientRequestId_key"
  ON "FriendPack"("senderId", "clientRequestId");

CREATE INDEX IF NOT EXISTS "FriendPack_receiverId_sentAt_idx"
  ON "FriendPack"("receiverId", "sentAt");
