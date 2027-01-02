import { cpSync, copyFileSync, readFileSync, writeFileSync } from "node:fs";

cpSync("assets", "public/assets", { recursive: true });
for (const [family, style] of [
  ["barlow-condensed", "700-normal"],
  ["barlow-condensed", "800-italic"],
  ["montserrat", "800-normal"],
]) {
  copyFileSync(
    `node_modules/@fontsource/${family}/files/${family}-latin-${style}.woff2`,
    `public/fonts/${style}.woff2`,
  );
}
const rows = readFileSync("timeline.csv", "utf8")
  .trim()
  .split(/\r?\n/)
  .slice(1);
const shots = {};
let cursor = 0;
for (const row of rows) {
  const [id, start, end] = row.split(",");
  if (+start !== cursor || +end <= cursor) throw Error(row);
  shots[id] = +start;
  cursor = +end;
}
if (cursor !== 900) throw Error("Incomplete timeline");
writeFileSync(".remotion/timeline.json", JSON.stringify(shots));
