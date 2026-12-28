import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { bakeAll } from "./maskArt";

const files = bakeAll("art/masks");
files.forEach((data, path) => {
  const target = join("public/masks", path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, data);
});
console.log(`${files.size} files`);
