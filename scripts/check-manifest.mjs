// Sanity checks for extension/manifest.json before packaging or publishing.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const extDir = path.join(root, "extension");
const manifest = JSON.parse(fs.readFileSync(path.join(extDir, "manifest.json"), "utf8"));
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));

const errors = [];
const exists = (p) => fs.existsSync(path.join(extDir, p)) || errors.push(`missing file: ${p}`);

if (manifest.manifest_version !== 3) errors.push("manifest_version must be 3");
if (!/^\d+(\.\d+){0,3}$/.test(manifest.version)) errors.push(`bad version: ${manifest.version}`);
if (manifest.version !== pkg.version) {
  errors.push(`version mismatch: manifest ${manifest.version} vs package.json ${pkg.version}`);
}
if (manifest.name.length > 75) errors.push("name longer than 75 chars");
if (manifest.description.length > 132) errors.push("description longer than 132 chars (Web Store limit)");

exists(manifest.background.service_worker);
for (const cs of manifest.content_scripts) [...(cs.js || []), ...(cs.css || [])].forEach(exists);
Object.values(manifest.icons).forEach(exists);

// Every script the worker imports must be inside the package too.
const sw = fs.readFileSync(path.join(extDir, manifest.background.service_worker), "utf8");
for (const m of sw.matchAll(/importScripts\(([^)]*)\)/g)) {
  for (const f of m[1].match(/["'][^"']+["']/g) || []) exists(f.slice(1, -1));
}

if (errors.length) {
  console.error(errors.map((e) => "✗ " + e).join("\n"));
  process.exit(1);
}
console.log(`✓ manifest OK (${manifest.name} ${manifest.version})`);
