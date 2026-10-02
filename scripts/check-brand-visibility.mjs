// Fail CI when user-facing Brainy assets contain external builder badges.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const roots = ["src/screens", "src/components", "www", "public"];
const visibleFiles = [];
function scan(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) scan(path);
    else if (/\.(?:tsx?|jsx?|html|svg|webmanifest|json|css)$/i.test(entry.name)) visibleFiles.push(path);
  }
}
for (const root of roots) scan(root);
const forbidden = /(?:edit\s+with\s+lovable|made\s+with\s+lovable|lovable\s+badge|lovable\.app|lovable\.dev)/i;
const matches = visibleFiles.filter((path) => forbidden.test(readFileSync(path, "utf8")));
if (matches.length) {
  console.error("External builder branding found in UI assets:", matches.join(", "));
  process.exitCode = 1;
} else {
  console.log(`Brainy visual branding audit passed: ${visibleFiles.length} UI assets checked.`);
}
