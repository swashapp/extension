import { cpSync, mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawn } from "node:child_process";

const root = resolve(import.meta.dirname, "..");
const workspace = mkdtempSync(join(tmpdir(), "swash-ui-tests-"));
const cleanup = () => rmSync(workspace, { recursive: true, force: true });

try {
  for (const path of [
    "src",
    "public",
    "test/ui",
    "package.json",
    "tsconfig.json",
  ]) {
    cpSync(join(root, path), join(workspace, path), { recursive: true });
  }
  symlinkSync(
    join(root, "node_modules"),
    join(workspace, "node_modules"),
    "dir",
  );
} catch (error) {
  cleanup();
  throw error;
}

const child = spawn(
  process.execPath,
  [
    join(workspace, "node_modules/vitest/vitest.mjs"),
    "run",
    "--config",
    "test/ui/vitest.config.ts",
    ...process.argv.slice(2),
  ],
  { cwd: workspace, stdio: "inherit", env: process.env },
);

// Ctrl+C reaches the child through the terminal; wait for it to exit so the
// workspace is removed instead of leaked.
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal));
}

child.on("exit", (code, signal) => {
  cleanup();
  process.exitCode = code ?? (signal ? 1 : 0);
});
