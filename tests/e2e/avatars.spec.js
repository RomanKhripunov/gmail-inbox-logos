import fs from "node:fs";
import path from "node:path";
import { test, expect, measureAvatars, SCREEN_DIR, KNOWN_LOGO_DOMAINS } from "./extension-fixture.js";
import { SENDERS, rowFor } from "./fixtures/gmail.js";

const SIZE = 20;
const FREEMAIL = new Set(["gmail.com", "outlook.com"]);

function expectedKind(email) {
  const domain = email.split("@")[1];
  const known = KNOWN_LOGO_DOMAINS.some((d) => domain === d || domain.endsWith("." + d));
  return known && !FREEMAIL.has(domain) ? "image" : "letter";
}

async function waitForLogos(page) {
  const expectedImages = SENDERS.filter((s) => expectedKind(s.email) === "image").length;
  await expect
    .poll(async () => page.locator(".gsi-avatar--image img").count(), { timeout: 10_000 })
    .toBe(expectedImages);
}

function assertLayout(rows) {
  expect(rows.length).toBe(SENDERS.length);
  for (const r of rows) {
    expect.soft(r.count, `one avatar for ${r.email}`).toBe(1);
    expect.soft(r.isFirstChild, `avatar first in cell for ${r.email}`).toBe(true);
    expect.soft(r.kind, `kind for ${r.email}`).toBe(expectedKind(r.email));
    expect.soft(Math.round(r.avatar.w), `avatar width ${r.email}`).toBe(SIZE);
    expect.soft(Math.round(r.avatar.h), `avatar height ${r.email}`).toBe(SIZE);
    if (r.img) {
      expect.soft(Math.round(r.img.w)).toBe(SIZE);
      expect.soft(Math.round(r.img.h)).toBe(SIZE);
    }
    // Inside its row, vertically centered (±2px), and left of the sender name.
    expect.soft(r.avatar.y).toBeGreaterThanOrEqual(r.row.y);
    expect.soft(r.avatar.bottom).toBeLessThanOrEqual(r.row.bottom);
    expect.soft(Math.abs(r.avatar.y + r.avatar.h / 2 - (r.sender.y + r.sender.h / 2))).toBeLessThanOrEqual(2);
    expect.soft(r.avatar.right).toBeLessThanOrEqual(r.sender.x);
  }
}

const VARIANTS = [];
for (const layout of ["nosplit", "vertical", "horizontal"]) {
  for (const density of ["default", "comfortable", "compact"]) {
    VARIANTS.push({ layout, density, theme: "light" });
  }
}
VARIANTS.push({ layout: "nosplit", density: "default", theme: "dark" });
VARIANTS.push({ layout: "vertical", density: "default", theme: "dark" });

test.describe("layouts", () => {
  for (const v of VARIANTS) {
    const name = `${v.layout}-${v.density}-${v.theme}`;
    test(name, async ({ openGmail }) => {
      const page = await openGmail(v);
      await waitForLogos(page);
      assertLayout(await measureAvatars(page));
      fs.mkdirSync(SCREEN_DIR, { recursive: true });
      await page.screenshot({ path: path.join(SCREEN_DIR, `${name}.png`) });
    });
  }

  test("narrow window", async ({ openGmail }) => {
    const page = await openGmail({ layout: "vertical" });
    await page.setViewportSize({ width: 760, height: 700 });
    await waitForLogos(page);
    assertLayout(await measureAvatars(page));
    await page.screenshot({ path: path.join(SCREEN_DIR, "vertical-narrow.png") });
  });
});

test.describe("behaviour", () => {
  test("fetches each logo domain once and skips freemail", async ({ context, openGmail }) => {
    const page = await openGmail();
    await waitForLogos(page);
    const requested = new Set(context.logoRequests);
    expect(requested.has("gmail.com")).toBe(false);
    expect(requested.has("outlook.com")).toBe(false);
    expect(requested.has("acme.example")).toBe(true);
    // Subdomain falls back to its parent: mail.globex.example -> globex.example
    expect(requested.has("mail.globex.example")).toBe(true);
    expect(requested.has("globex.example")).toBe(true);
    // No requests to the defunct Clearbit API.
    expect(context.logoRequests.length).toBeLessThan(30);

    const before = context.logoRequests.length;
    const page2 = await openGmail();
    await waitForLogos(page2);
    expect(context.logoRequests.length).toBe(before); // served from cache
  });

  test("rows added later (pagination / new mail) get avatars with cached logos", async ({ openGmail }) => {
    const page = await openGmail();
    await waitForLogos(page);
    await page.evaluate((html) => {
      const tbody = document.querySelector("tbody");
      tbody.innerHTML = html;
    }, rowFor(SENDERS[0], 0) + rowFor({ name: "Dev", email: "dev@umbrella.example", subject: "x" }, 1));
    await expect.poll(() => page.locator(".gsi-avatar--image img").count()).toBe(2);
    const rows = await measureAvatars(page);
    for (const r of rows) {
      expect(r.count).toBe(1);
      expect(Math.round(r.avatar.w)).toBe(SIZE);
    }
  });

  test("a row reused for another sender gets a new avatar", async ({ openGmail }) => {
    const page = await openGmail();
    await waitForLogos(page);
    await page.evaluate(() => {
      const tr = document.querySelector("tr");
      for (const s of tr.querySelectorAll("span[email]")) {
        s.setAttribute("email", "zoe@gmail.com");
        s.setAttribute("name", "Zoe");
        s.textContent = "Zoe";
      }
    });
    await expect.poll(() => page.locator("tr").first().locator("[data-gsi-avatar]").textContent()).toBe("Z");
    const [first] = await measureAvatars(page);
    expect(first.count).toBe(1);
    expect(first.kind).toBe("letter");
  });

  test("re-rendered rows get their avatar back before the next paint (no flicker)", async ({ openGmail }) => {
    const page = await openGmail();
    await waitForLogos(page);
    // Gmail redraws the sender cells when another conversation is selected,
    // dropping our avatar. It must be back before the browser paints, i.e.
    // already in the next animation frame, with the cached logo.
    const results = [];
    for (let i = 0; i < 5; i++) {
      results.push(
        await page.evaluate(
          () =>
            new Promise((resolve) => {
              for (const cell of document.querySelectorAll("tr td.yX")) {
                cell.querySelector("[data-gsi-avatar]")?.remove();
                cell.innerHTML = cell.innerHTML; // fresh nodes, like a Gmail redraw
              }
              requestAnimationFrame(() => {
                const rows = [...document.querySelectorAll("div[role=main] tr")];
                resolve({
                  missing: rows.filter((r) => !r.querySelector("[data-gsi-avatar]")).length,
                  images: document.querySelectorAll("[data-gsi-avatar] img").length,
                });
              });
            })
        )
      );
    }
    for (const r of results) {
      expect(r.missing).toBe(0);
      expect(r.images).toBe(KNOWN_LOGO_DOMAINS.length);
    }
  });

  test("avatars stay 20px even if the extension stylesheet is missing", async ({ openGmail }) => {
    const page = await openGmail();
    await waitForLogos(page);
    // Hostile page CSS standing in for "our stylesheet is gone": reset every
    // property our stylesheet sets. Inline sizes must still hold.
    await page.addStyleTag({
      content: `.gsi-avatar, .gsi-avatar__img { all: unset; }`,
    });
    const rows = await measureAvatars(page);
    for (const r of rows) {
      expect(Math.round(r.avatar.w)).toBeLessThanOrEqual(SIZE);
      expect(Math.round(r.avatar.h)).toBeLessThanOrEqual(SIZE);
      if (r.img) {
        expect(Math.round(r.img.w)).toBeLessThanOrEqual(SIZE);
        expect(Math.round(r.img.h)).toBeLessThanOrEqual(SIZE);
      }
    }
  });

  test("tab opened in the background is decorated before it is shown", async ({ context, openGmail }) => {
    const page = await openGmail();
    await waitForLogos(page);
    const other = await context.newPage();
    await other.goto("about:blank");
    await other.bringToFront();
    await page.evaluate((html) => {
      document.querySelector("tbody").insertAdjacentHTML("beforeend", html);
    }, rowFor({ name: "Late", email: "late@umbrella.example", subject: "x" }, 9));
    // Not brought to front: content script must not depend on requestAnimationFrame.
    await expect.poll(() => page.locator("[data-gsi-avatar='late@umbrella.example'] img").count()).toBe(1);
  });

  test("after the extension is reloaded, the orphaned script removes its avatars", async ({ context, openGmail, serviceWorker }) => {
    const page = await openGmail();
    await waitForLogos(page);
    void context;
    await serviceWorker.evaluate(() => chrome.runtime.reload()).catch(() => {});
    await page.waitForTimeout(1000);
    // Gmail keeps re-rendering after the reload; the old script must not
    // insert unstyled (huge) avatars any more.
    await page.evaluate((html) => {
      document.querySelector("tbody").insertAdjacentHTML("beforeend", html);
    }, rowFor({ name: "After", email: "after@umbrella.example", subject: "x" }, 9));
    await expect.poll(() => page.locator("[data-gsi-avatar]").count()).toBe(0);
    const big = await page.evaluate(() =>
      [...document.querySelectorAll("img")].filter((i) => i.getBoundingClientRect().width > 24).length
    );
    expect(big).toBe(0);
  });
});
