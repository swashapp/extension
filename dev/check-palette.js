// Fails when a palette colour is written as a hex value instead of its token
// (ADR 0026). Palette values live once, in src/ui/styles/main.css. Read-only:
// it changes no files. Usage: node dev/check-palette.js
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = "src/ui";

// Main's palette and the retired role values that must not come back.
const PALETTE = [
  "b5e8d0",
  "26bc57",
  "f0f2a2",
  "fbe159",
  "ffc5c5",
  "d4aeed",
  "cc88f9",
  "ffd1a6",
  "ff6258",
  "7a46a6",
  "684087",
  "22102e",
  "8a55b5",
];

// The token file itself, the new-tab scene (an illustration that blends hex
// keys in script) and the user-chosen new-tab background presets.
const ALLOWED = new Set([
  "src/ui/styles/main.css",
  "src/ui/components/new-tab/scene.tsx",
  "src/ui/data/new-tab-colors.ts",
]);

const pattern = new RegExp(`#(?:${PALETTE.join("|")})(?![0-9a-f])`, "i");

function* files(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* files(path);
    else if (/\.(css|tsx?)$/.test(name)) yield path;
  }
}

const found = [];
for (const path of files(ROOT)) {
  const file = relative(".", path);
  if (ALLOWED.has(file)) continue;
  readFileSync(path, "utf8")
    .split("\n")
    .forEach((line, index) => {
      if (pattern.test(line))
        found.push(`${file}:${index + 1}: ${line.trim()}`);
    });
}

if (found.length) {
  console.error("Palette colours written as hex; use the tokens in main.css:");
  console.error(found.join("\n"));
  process.exit(1);
}
console.log("Palette check passed.");
