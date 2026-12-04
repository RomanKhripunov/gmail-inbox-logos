// Renders assets/icon.svg (128px, keeps the 16px transparent padding the Web
// Store asks for) and assets/icon-small.svg (16/48px: toolbar, extensions page —
// cropped, bigger shapes so it stays legible) into extension/icons/icon{16,48,128}.png.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const svg = fs.readFileSync(path.join(root, "assets/icon.svg"), "utf8");
const small = fs.readFileSync(path.join(root, "assets/icon-small.svg"), "utf8");

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const [size, source] of [[128, svg], [48, small], [16, small]]) {
  const src = "data:image/svg+xml;base64," + Buffer.from(source).toString("base64");
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<body style="margin:0;background:transparent"><img src="${src}" width="${size}" height="${size}" style="display:block"></body>`);
  await page.locator("img").screenshot({ path: path.join(root, `extension/icons/icon${size}.png`), omitBackground: true });
}
await browser.close();
console.log("✓ icons rendered");
