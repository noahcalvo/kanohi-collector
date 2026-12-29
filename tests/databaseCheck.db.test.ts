import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import type { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Changes a table, so it only runs with a local throwaway Postgres.
// See "Testing" in README.md.
const url = process.env.TEST_DATABASE_URL;
if (url && !["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname)) {
  throw new Error("TEST_DATABASE_URL must point at this computer");
}

function check(vercelEnv: string) {
  const { status, stdout, stderr } = spawnSync(
    resolve("node_modules/.bin/vite-node"),
    ["scripts/check-database.ts"],
    { encoding: "utf8", env: { ...process.env, VERCEL_ENV: vercelEnv, DATABASE_URL: url } },
  );
  return { status, output: stdout + stderr };
}

describe.skipIf(!url)("a build", () => {
  let prisma: PrismaClient;

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    ({ prisma } = await import("../lib/db/prisma"));
  });

  afterAll(() => prisma.$disconnect());

  it("goes on when the database matches", () => {
    expect(check("production")).toMatchObject({ status: 0 });
  });

  describe("when a column is missing", () => {
    beforeAll(async () => {
      await prisma.$executeRaw`ALTER TABLE "UserPackProgress" RENAME "waitingLook" TO "notYet"`;
    });

    afterAll(async () => {
      await prisma.$executeRaw`ALTER TABLE "UserPackProgress" RENAME "notYet" TO "waitingLook"`;
    });

    it("stops on the live site, and names only that column", () => {
      const { status, output } = check("production");
      expect(output.match(/^ {2}\S+$/gm)).toEqual(["  UserPackProgress.waitingLook"]);
      expect(status).toBe(1);
    });

    it("goes on for a preview, and names it too", () => {
      const { status, output } = check("preview");
      expect(output).toContain("UserPackProgress.waitingLook");
      expect(status).toBe(0);
    });
  });
});
