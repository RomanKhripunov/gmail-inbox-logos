// Builds dist/gmail-inbox-logos-<version>.zip from extension/ for the Chrome Web Store.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
execFileSync(process.execPath, [path.join(root, "scripts/check-manifest.mjs")], { stdio: "inherit" });

const { version } = JSON.parse(fs.readFileSync(path.join(root, "extension/manifest.json"), "utf8"));
const dist = path.join(root, "dist");
fs.mkdirSync(dist, { recursive: true });
const out = path.join(dist, `gmail-inbox-logos-${version}.zip`);
fs.rmSync(out, { force: true });

// -X: no extra file attributes; exclude macOS junk.
execFileSync("zip", ["-r", "-X", out, ".", "-x", "*.DS_Store", "-x", "__MACOSX/*"], {
  cwd: path.join(root, "extension"),
  stdio: "inherit",
});
console.log(`\n✓ ${path.relative(root, out)}`);
