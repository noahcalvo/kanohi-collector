import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { buildSync } from "esbuild";

// Makes out/sounds.html, one file that works without a server: yarn sounds:page

const PICTURES = {
  packTop: "pack/pack-top.png",
  packBottom: "pack/pack-bottom.png",
  head: "head/base.png",
  hau: "masks/1/red.png",
  hunaGray: "masks/7/standard.png",
  hunaOrange: "masks/7/orange.png",
  miru: "masks/3/green.png",
  vahi: "masks/13/gold.png",
};

const art = Object.fromEntries(
  Object.entries(PICTURES).map(([name, path]) => [
    name,
    `data:image/png;base64,${readFileSync(`public/${path}`).toString("base64")}`,
  ]),
);
const [{ text: script }] = buildSync({
  entryPoints: ["scripts/sounds/page.ts"],
  bundle: true,
  minify: true,
  write: false,
  define: { ART: JSON.stringify(art) },
}).outputFiles;

const page = readFileSync("scripts/sounds/page.html", "utf8");
mkdirSync("out", { recursive: true });
// A function, as the script may hold a "$&".
writeFileSync("out/sounds.html", page.replace("/*SCRIPT*/", () => script.replace(/<\/script/g, "<\\/script")));
console.log("out/sounds.html");
