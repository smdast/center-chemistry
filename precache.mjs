import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const read = (f) => readFileSync(f, "utf8");
const files = ["assets/study.js", "assets/study.css", "appearance.js"];
const index = read("template.html")
  .replace("BUNDLE", files[0])
  .replace("STYLES", files[1]);
writeFileSync("index.html", index);
const template = read("sw.template.js").replace(
  "ASSETS",
  files.map(JSON.stringify).join(","),
);
const hash = createHash("sha256").update(template);
for (const path of [
  ...files,
  "index.html",
  "theme.css",
  "fonts.css",
  "manifest.webmanifest",
  "privacy.html",
])
  hash.update(read(path).replaceAll("\r", ""));
writeFileSync(
  "sw.js",
  template.replace("VERSION", hash.digest("hex").slice(0, 12)),
);
