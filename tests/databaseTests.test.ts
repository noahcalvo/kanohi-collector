import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/** These load nothing that connects to a database. */
const SAFE = [/^node:/, /^vitest$/, /^\.\.\/lib\/constants$/, /^\.\/overlap$/];

// The database client takes its address as soon as anything imports it. Imported at the top of
// a file, that's before the test's own address is set, so it could be the live database.
describe("tests that need a database", () => {
  const files = readdirSync(__dirname).filter((name) => name.endsWith(".db.test.ts"));

  it.each(files)("%s loads the app only once the test database is chosen", (name) => {
    const source = readFileSync(resolve(__dirname, name), "utf8");
    const imported = Array.from(
      source.matchAll(/^import (?!type\b)[^;]*?["']([^"']+)["'];/gm),
      (match) => match[1],
    );
    expect(imported).toContain("vitest");
    expect(imported.filter((path) => !SAFE.some((safe) => safe.test(path)))).toEqual([]);
  });
});
