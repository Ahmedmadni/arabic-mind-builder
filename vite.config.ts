import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

const root = fileURLToPath(new URL(".", import.meta.url));

function hashBuildSources(): string {
  const hash = createHash("sha256");
  const files: string[] = [];
  const collect = (directory: string) => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const file = join(directory, entry.name);
      if (entry.isDirectory()) collect(file);
      else if (entry.isFile() && relative(root, file) !== "public/brainy-build.json") files.push(file);
    }
  };
  collect(join(root, "src"));
  collect(join(root, "public"));
  files.push(join(root, "package.json"), join(root, "vite.config.ts"));
  for (const file of files.sort()) {
    hash.update(relative(root, file));
    hash.update("\0");
    hash.update(readFileSync(file));
    hash.update("\0");
  }
  return hash.digest("hex").slice(0, 16);
}

// The loaded JS bundle and the static version endpoint must share this exact
// fingerprint. Unlike HTTP ETags, a source-content hash is independent of the
// SSR server's response generation time and reverse proxy behavior.
const buildVersion = hashBuildSources();
if (process.argv.includes("build")) {
  writeFileSync(
    join(root, "public/brainy-build.json"),
    JSON.stringify({ version: buildVersion }) + "\n",
    "utf8",
  );
}

export default defineConfig({
  define: {
    __BRAINY_BUILD_VERSION__: JSON.stringify(buildVersion),
  },
  tanstackStart: {
    server: {
      entry: "server",
    },
  },
});
