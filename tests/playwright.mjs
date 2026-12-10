import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
export function loadPlaywright() {
  const candidates = [
    process.env.PW_PACKAGE,
    join(process.cwd(), "package.json"),
    join(tmpdir(), "evon-probe/package.json"),
    join(
      homedir(),
      ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/package.json",
    ),
  ].filter(Boolean);
  for (const file of candidates) {
    if (!existsSync(file)) continue;
    try {
      return createRequire(file)("playwright");
    } catch {}
  }
  throw Error(
    "Install Playwright in an external test environment and set PW_PACKAGE to its package.json.",
  );
}
