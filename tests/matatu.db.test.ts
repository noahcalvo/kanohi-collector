import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { TEST_DATABASE_URL } from "./overlap";

it.skipIf(!TEST_DATABASE_URL)("migrates Matatu saves and replays twice without losing a wearer", async () => {
  const { PrismaClient } = await import("@prisma/client");
  const db = new PrismaClient({ datasourceUrl: TEST_DATABASE_URL });
  const migration = readFileSync("prisma/matatu-light-gray.sql", "utf8");
  try {
    await db.$transaction(async (tx) => {
      // Shadow the real tables, retaining their unique indexes, for this transaction only.
      for (const table of ["UserMask", "CompanyMember", "PackOpenPull"]) {
        await tx.$executeRawUnsafe(
          `CREATE TEMP TABLE "${table}" (LIKE public."${table}" INCLUDING ALL) ON COMMIT DROP`,
        );
      }
      await tx.$executeRaw`
        INSERT INTO "UserMask" (id, "userId", "maskId", "ownedCount", level, essence, "legacyGray", "equippedColor", "unlockedColors")
        VALUES ('1','a','12',5,4,3,false,'white','{white,orange}'),
               ('2','b','12',6,5,2,false,'white','{white,tan,"light gray"}'),
               ('3','c','12',7,6,1,true,'tan','{standard,"light gray",white,tan}'),
               ('4','a','5',1,1,0,true,'white','{white}')`;
      await tx.$executeRaw`
        INSERT INTO "CompanyMember" (id, "userId", character, "maskId", color)
        VALUES ('1','a','you','12','white'), ('2','a','kopaka','5','white'),
               ('3','b','you','12','white'), ('4','b','nuju','12','light gray'),
               ('5','c','you','12','light gray'), ('6','c','nuju','12','white')`;
      await tx.$executeRaw`
        INSERT INTO "PackOpenPull" (id, "packOpenId", idx, "maskId", rarity, color, "isNew",
          "wasColorNew", "essenceAwarded", "essenceRemaining", "finalEssenceRemaining",
          "levelBefore", "levelAfter", "finalLevelAfter", "unlockedColors")
        VALUES ('1','pack',0,'12','COMMON','white',false,true,1,2,2,3,3,3,'{white,"light gray"}'),
               ('2','pack',1,'5','RARE','white',true,true,0,0,0,0,1,1,'{white}')`;

      await tx.$executeRawUnsafe(migration);
      await tx.$executeRawUnsafe(migration);
      expect(await tx.$queryRaw`SELECT "equippedColor", "unlockedColors", "ownedCount", level, essence
        FROM "UserMask" ORDER BY id`).toEqual([
        { equippedColor: "light gray", unlockedColors: ["light gray", "orange"], ownedCount: 5, level: 4, essence: 3 },
        { equippedColor: "light gray", unlockedColors: ["standard", "tan", "light gray"], ownedCount: 6, level: 5, essence: 2 },
        { equippedColor: "tan", unlockedColors: ["standard", "light gray", "tan"], ownedCount: 7, level: 6, essence: 1 },
        { equippedColor: "white", unlockedColors: ["white"], ownedCount: 1, level: 1, essence: 0 },
      ]);
      expect(await tx.$queryRaw`SELECT color FROM "CompanyMember" ORDER BY id`).toEqual(
        ["light gray", "white", "standard", "light gray", "standard", "light gray"].map((color) => ({ color })),
      );
      expect(await tx.$queryRaw`SELECT color, "unlockedColors" FROM "PackOpenPull" ORDER BY idx`).toEqual([
        { color: "light gray", unlockedColors: ["light gray"] },
        { color: "white", unlockedColors: ["white"] },
      ]);
    });
  } finally {
    await db.$disconnect();
  }
});
