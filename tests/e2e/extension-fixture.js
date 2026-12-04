import { test as base, chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gmailPage } from "./fixtures/gmail.js";

const here = path.dirname(fileURLToPath(import.meta.url));
export const EXTENSION_DIR = process.env.GSI_EXTENSION_DIR || path.resolve(here, "../../extension");
export const SCREEN_DIR = path.resolve(here, "../../test-output/screens");

/** Domains the fake favicon service "knows" (everything else is a 404). */
export const KNOWN_LOGO_DOMAINS = ["acme.example", "globex.example", "initech.example", "umbrella.example"];
const LOGO_PNG = fs.readFileSync(path.resolve(here, "../../extension/icons/icon128.png"));

function logoDomainFromUrl(url) {
  const u = new URL(url);
  const target = u.searchParams.get("url") || u.searchParams.get("domain") || "";
  return target.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
}

export const test = base.extend({
  // eslint-disable-next-line no-empty-pattern
  context: async ({}, use) => {
    const context = await chromium.launchPersistentContext("", {
      channel: "chromium",
      headless: !process.env.HEADED,
      viewport: { width: 1280, height: 800 },
      args: [`--disable-extensions-except=${EXTENSION_DIR}`, `--load-extension=${EXTENSION_DIR}`],
    });

    context.logoRequests = [];
    context.gmailOptions = {};
    await context.route(/gstatic\.com\/faviconV2|google\.com\/s2\/favicons|logo\.clearbit\.com/, (route) => {
      const domain = logoDomainFromUrl(route.request().url());
      context.logoRequests.push(domain);
      if (KNOWN_LOGO_DOMAINS.includes(domain)) {
        return route.fulfill({ status: 200, contentType: "image/png", body: LOGO_PNG });
      }
      return route.fulfill({ status: 404, contentType: "image/png", body: LOGO_PNG.subarray(0, 50) });
    });
    await context.route("https://mail.google.com/**", (route) =>
      route.fulfill({ status: 200, contentType: "text/html", body: gmailPage(context.gmailOptions) })
    );

    await use(context);
    await context.close();
  },

  serviceWorker: async ({ context }, use) => {
    let [sw] = context.serviceWorkers();
    if (!sw) sw = await context.waitForEvent("serviceworker");
    await use(sw);
  },

  /** Opens the fake Gmail with the given layout options. */
  openGmail: async ({ context, serviceWorker }, use) => {
    void serviceWorker; // make sure the extension is up first
    await use(async (options = {}) => {
      context.gmailOptions = options;
      const page = await context.newPage();
      await page.goto("https://mail.google.com/mail/u/0/#inbox");
      return page;
    });
  },
});

export { expect } from "@playwright/test";

/** Bounding boxes of every avatar and its <img>, plus per-row avatar counts. */
export async function measureAvatars(page) {
  return page.evaluate(() => {
    const rows = [...document.querySelectorAll("div[role=main] tr")];
    return rows.map((tr) => {
      const avatars = [...tr.querySelectorAll("[data-gsi-avatar]")];
      const a = avatars[0];
      const sender = tr.querySelector(".yW span[email]");
      const box = (el) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom };
      };
      return {
        email: sender && sender.getAttribute("email"),
        count: avatars.length,
        kind: a ? (a.querySelector("img") ? "image" : "letter") : null,
        text: a ? a.textContent : null,
        avatar: box(a),
        img: box(a && a.querySelector("img")),
        sender: box(sender),
        row: box(tr),
        isFirstChild: a ? a.parentElement.firstElementChild === a : false,
      };
    });
  });
}
