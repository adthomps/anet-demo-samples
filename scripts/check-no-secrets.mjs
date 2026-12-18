/**
 * Fails if a folder that is about to be shared holds sandbox credentials.
 *
 *   node scripts/check-no-secrets.mjs            checks the working folders
 *   node scripts/check-no-secrets.mjs dist/...   checks a packed copy
 *
 * Never prints a secret value: only the file and the rule that matched.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve, basename } from "node:path";
import { fileURLToPath } from "node:url";

const here = resolve(fileURLToPath(import.meta.url), "..", "..");
const target = resolve(process.argv[2] || here);
const packed = target !== here;
const SKIP_DIRS = new Set(["node_modules", ".wrangler", ".git", "dist"]);
const SECRET_FILES = /^(\.dev\.vars(\..+)?|\.env(\..+)?|.*\.p12|.*\.pem|.*\.key)$/;
const ALLOWED_FILES = new Set([".dev.vars.example"]);
// The published Authorize.Net SIM fingerprint example key, used in a unit test.
const DOCUMENTED_EXAMPLE_KEYS = new Set([
  "72207A5E14B41DD15E473510AF35F5F0972FD6E5D421532C36B47A126F30512CA230F0F73C45D5FAC07D8A8C3265AE20B220FAB37B667491FCD5D1C11B8E0F5B",
]);
const RULES = [
  ["assigned credential", /\b(ANET_API_LOGIN_ID|ANET_TRANSACTION_KEY|ANET_SIGNATURE_KEY|ANET_PUBLIC_CLIENT_KEY|ANET_SIMPLE_CHECKOUT_LINK_ID|ANET_CUSTOMER_PROFILE_ID)\s*=\s*["']?(?!\$)([^"'\s#]{4,})/],
  ["transaction key literal", /\b(transactionKey|x_tran_key)\b\s*[:=]\s*["']([A-Za-z0-9]{16})["']/],
  ["long hex key", /\b[0-9A-Fa-f]{128}\b/g],
];

const problems = [];
const notes = [];
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    const rel = relative(target, path);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(path);
      continue;
    }
    if (SECRET_FILES.test(entry.name) && !ALLOWED_FILES.has(entry.name)) {
      if (packed) problems.push(`${rel}: secret file must not be shared`);
      else notes.push(`${rel}: local secret file (ignored by .gitignore, left out of the pack)`);
      continue;
    }
    if (statSync(path).size > 512 * 1024 || /\.(png|jpg|ico|tar|zip)$/i.test(entry.name)) continue;
    const text = readFileSync(path, "utf8");
    for (const [name, rule] of RULES) {
      for (const match of text.matchAll(new RegExp(rule.source, "g"))) {
        if (name === "long hex key" && DOCUMENTED_EXAMPLE_KEYS.has(match[0].toUpperCase())) continue;
        if (name === "assigned credential" && basename(path) === ".dev.vars.example") continue;
        problems.push(`${rel}: ${name}`);
        break;
      }
    }
  }
}
walk(target);
for (const note of notes) console.log(`note  ${note}`);
for (const problem of problems) console.log(`FAIL  ${problem}`);
console.log(problems.length ? `${problems.length} problem(s). Nothing should be shared until they are fixed.` : `No credentials found in ${packed ? "the pack" : "shareable files"}.`);
process.exitCode = problems.length ? 1 : 0;
