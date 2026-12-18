/** Lists the demo folders: every top-level folder with a package.json and a wrangler.jsonc. */
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

export function demoFolders(root) {
  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith(".") && entry.name !== "dist" && entry.name !== "scripts")
    .map((entry) => entry.name)
    .filter((name) => existsSync(join(root, name, "package.json")) && existsSync(join(root, name, "wrangler.jsonc")))
    .sort();
}
