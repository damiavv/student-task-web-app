// Starts Vitest from a working directory with an uppercase drive letter.
// On Windows, "c:\..." vs "C:\..." makes Vitest load two copies of itself and fail with
// "Vitest failed to find the runner". `firebase emulators:exec` can pass the lowercase form.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const fix = (p) => p.replace(/^[a-z]:/, (d) => d.toUpperCase());
const root = fix(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."));
const require = createRequire(path.join(root, "package.json"));
const vitestBin = fix(path.join(path.dirname(require.resolve("vitest/package.json")), "vitest.mjs"));

const child = spawn(process.execPath, [vitestBin, "run", ...process.argv.slice(2)], {
  cwd: root,
  stdio: "inherit",
  env: process.env,
});
child.on("exit", (code) => process.exit(code ?? 1));
