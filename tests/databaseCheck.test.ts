import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { missingNames } from "../scripts/databaseCheck";

const datamodel = {
  models: [
    {
      name: "Player",
      dbName: null,
      fields: [
        { name: "id", kind: "scalar" },
        { name: "mood", kind: "enum" },
        { name: "masks", kind: "object" },
      ],
    },
    {
      name: "Mask",
      dbName: "old_masks",
      fields: [{ name: "color", dbName: "mask_color", kind: "scalar" }],
    },
  ],
  enums: [
    { name: "Mood", dbName: null, values: [{ name: "CALM", dbName: null }, { name: "BRAVE", dbName: null }] },
  ],
};
const everything = ["Player.id", "Player.mood", "old_masks.mask_color", "Mood.CALM", "Mood.BRAVE"];

describe("what the database is missing", () => {
  it("is nothing when every column and enum value is there", () => {
    expect(missingNames(datamodel, everything)).toEqual([]);
  });

  it("doesn't mind what the database has on top", () => {
    expect(missingNames(datamodel, [...everything, "Player.next", "Mood.NEW"])).toEqual([]);
  });

  it.each(everything)("names %s", (name) => {
    const found = everything.filter((other) => other !== name);
    expect(missingNames(datamodel, found)).toEqual([name]);
  });
});

describe("a build that can't reach the database", () => {
  function check(vercelEnv: string | undefined) {
    const { status, stdout, stderr } = spawnSync(
      resolve("node_modules/.bin/vite-node"),
      ["scripts/check-database.ts"],
      {
        encoding: "utf8",
        // Nothing listens on port 1.
        env: { ...process.env, VERCEL_ENV: vercelEnv, DATABASE_URL: "postgresql://x:x@127.0.0.1:1/x" },
      },
    );
    return { status, output: stdout + stderr };
  }

  it("stops on the live site", () => {
    const { status, output } = check("production");
    expect(output).toContain("Can't reach database server");
    expect(status).toBe(1);
  });

  it("goes on for a preview, and says so", () => {
    const { status, output } = check("preview");
    expect(output).toContain("Can't reach database server");
    expect(status).toBe(0);
  });

  it("doesn't look for one off Vercel", () => {
    const { status, output } = check(undefined);
    expect(output).not.toContain("Can't reach database server");
    expect(status).toBe(0);
  });
});
