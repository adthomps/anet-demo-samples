/**
 * Builds a clean, shareable copy of the demos in dist/anet-demos/:
 * no .dev.vars, node_modules, .wrangler, or local archives. Writes a
 * MANIFEST.json with each file's size and SHA-256, then runs the secret
 * check on the copy. This copy is what goes to GitHub.
 */
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { demoFolders } from "./demos.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "dist", "anet-demos");
const EXCLUDE = /^(node_modules|\.wrangler|\.git|dist|\.dev\.vars(\..+)?|\.env(\..+)?|.*\.(tar|zip|p12|pem|key)|worker-configuration\.d\.ts)$/;
const keep = (path) => basename(path) === ".dev.vars.example" || !EXCLUDE.test(basename(path));

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const file of ["README.md", ".gitignore", "package.json"]) cpSync(join(root, file), join(out, file));
cpSync(join(root, "scripts"), join(out, "scripts"), { recursive: true, filter: keep });
const folders = demoFolders(root);
for (const folder of folders) cpSync(join(root, folder), join(out, folder), { recursive: true, filter: keep });

const files = [];
(function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path);
    else files.push({ path: relative(out, path).split("\\").join("/"), bytes: statSync(path).size, sha256: createHash("sha256").update(readFileSync(path)).digest("hex") });
  }
})(out);
files.sort((a, b) => a.path.localeCompare(b.path));
const samples = folders.map((folder) => JSON.parse(readFileSync(join(root, folder, "expected-findings.json"), "utf8")));
writeFileSync(join(out, "MANIFEST.json"), JSON.stringify({ name: "anet-demos", samples: samples.map((s) => ({ sample: s.sample, product: s.expected.product, companions: s.expected.companions })), files }, null, 2) + "\n");
console.log(`Packed ${folders.length} demos, ${files.length} files, into ${relative(root, out)}`);
const check = spawnSync(process.execPath, [join(root, "scripts", "check-no-secrets.mjs"), out], { encoding: "utf8" });
process.stdout.write(check.stdout);
process.exitCode = check.status;
