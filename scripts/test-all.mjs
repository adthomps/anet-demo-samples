/**
 * Runs each demo's own `npm test` in its own folder. Nothing is installed or
 * shared: the tests use only Node built-ins, so node_modules is not needed.
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { demoFolders } from "./demos.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
let failed = 0;
for (const folder of demoFolders(root)) {
  const pkg = JSON.parse(readFileSync(join(root, folder, "package.json"), "utf8"));
  const script = pkg.scripts?.test;
  if (!script) {
    console.log(`- ${folder}: no test script`);
    continue;
  }
  const files = script.replace(/^node --test\s*/, "").split(/\s+/).filter(Boolean);
  const run = spawnSync(process.execPath, ["--test", ...files], { cwd: join(root, folder), encoding: "utf8" });
  const pass = /# pass (\d+)/.exec(run.stdout)?.[1] ?? "?";
  const fail = /# fail (\d+)/.exec(run.stdout)?.[1] ?? "?";
  const ok = run.status === 0;
  if (!ok) failed += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${folder}: ${pass} passed, ${fail} failed`);
  if (!ok) console.log(run.stdout.split("\n").filter((line) => /not ok|Error|expected|actual/.test(line)).slice(0, 12).join("\n"));
}
process.exitCode = failed ? 1 : 0;
