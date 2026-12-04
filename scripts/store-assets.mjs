// Renders Chrome Web Store images into store/ :
//   screenshot-*.png (1280x800) — the real extension running on a fictional,
//                                  Gmail-like inbox (scripts/store-page.mjs),
//   promo-small.png (440x280)  — small promo tile.
// Logos are fetched live from Google's favicon service, so this needs network.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { storePage } from "./store-page.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const extDir = path.join(root, "extension");
const outDir = path.join(root, "store");
fs.mkdirSync(outDir, { recursive: true });

// Fictional mailbox: well-known services (their public favicons are fetched
// live) and made-up people on personal mail providers.
const SENDERS = [
  { name: "GitHub", email: "noreply@github.com", subject: "[acme/website] Pull request #482 merged", snippet: "Your pull request “Update pricing page” was merged into main by octo-reviewer.", date: "10:42 AM", unread: true, important: true },
  {
    name: "Booking.com", email: "noreply@booking.com", subject: "Your booking in Lisbon is confirmed", snippet: "Check-in Fri, 12 Dec · 2 nights · Confirmation number 4127 553 908", date: "9:15 AM", unread: true,
    paneColor: "#003580",
    body: [
      "Hi Alex,",
      "Thanks for booking with us! Your stay at Casa Alfama Suites is confirmed.",
      "Check-in: Friday, 12 December, from 15:00<br>Check-out: Sunday, 14 December, until 11:00",
      "You can manage your booking, contact the property or change your plans at any time in the app.",
    ],
  },
  { name: "Alex Johnson", email: "alex.johnson@gmail.com", subject: "Re: Weekend plans", snippet: "Sounds great! Let's meet at 11 near the station, I'll bring the tickets.", date: "8:03 AM", unread: true, important: true },
  { name: "Spotify", email: "no-reply@spotify.com", subject: "Your 2026 Wrapped is here", snippet: "You listened to 38,412 minutes this year. See your top artists and songs.", date: "Dec 3" },
  { name: "LinkedIn", email: "messages-noreply@linkedin.com", subject: "You appeared in 12 searches this week", snippet: "See who's looking at your profile and what they searched for.", date: "Dec 3" },
  { name: "Maria Garcia", email: "maria.garcia@outlook.com", subject: "Photos from the trip", snippet: "Here are the photos from Sunday — the sunset ones turned out amazing!", date: "Dec 3", important: true },
  { name: "Airbnb", email: "automated@airbnb.com", subject: "Reminder: your trip starts soon", snippet: "Get ready for Porto. Check-in instructions are now available.", date: "Dec 2" },
  { name: "Duolingo", email: "hello@duolingo.com", subject: "Keep your streak alive!", snippet: "You're on a 41-day streak. A quick 5-minute lesson keeps it going.", date: "Dec 2" },
  { name: "Notion", email: "team@makenotion.com", subject: "What's new in Notion", snippet: "Faster databases, new charts and offline mode for every plan.", date: "Dec 2" },
  { name: "Sam Lee", email: "sam.lee@yahoo.com", subject: "Lunch tomorrow?", snippet: "Are you free around 1? There's a new ramen place near the office.", date: "Dec 1" },
  { name: "Dropbox", email: "no-reply@dropbox.com", subject: "Someone shared a folder with you", snippet: "“Q4 design assets” was shared with you. Open it in Dropbox.", date: "Dec 1" },
  { name: "Figma", email: "no-reply@figma.com", subject: "New comment on Landing page v3", snippet: "“Can we try the darker hero background here?” — reply in Figma.", date: "Dec 1" },
  { name: "Zoom", email: "no-reply@zoom.us", subject: "Cloud recording is now available", snippet: "Your recording of “Weekly sync” is ready to view and share.", date: "Nov 30" },
  { name: "Emma Wilson", email: "emma.wilson@icloud.com", subject: "Birthday dinner on Saturday", snippet: "Table for 8 is booked at 7:30. Let me know if you can make it!", date: "Nov 30" },
  { name: "Uber", email: "uber@uber.com", subject: "Your Saturday evening trip", snippet: "Thanks for riding with Daniel. Total €14.20 · 6.3 km · 18 min", date: "Nov 29" },
  { name: "Medium", email: "noreply@medium.com", subject: "Stories picked for you", snippet: "The quiet power of boring technology · 7 min read", date: "Nov 29" },
  { name: "Slack", email: "feedback@slack.com", subject: "3 new messages in #design", snippet: "You have unread messages from your workspace.", date: "Nov 28" },
];

const context = await chromium.launchPersistentContext("", {
  channel: "chromium",
  headless: true,
  viewport: { width: 1280, height: 800 },
  deviceScaleFactor: 1,
  args: [`--disable-extensions-except=${extDir}`, `--load-extension=${extDir}`],
});
if (!context.serviceWorkers().length) await context.waitForEvent("serviceworker");

let options = {};
await context.route("https://mail.google.com/**", (route) =>
  route.fulfill({ contentType: "text/html", body: storePage({ senders: SENDERS, ...options }) })
);

async function shot(name, opts) {
  options = opts;
  const page = await context.newPage();
  await page.goto("https://mail.google.com/mail/u/0/#inbox");
  await page.waitForTimeout(4000); // let logos and the web font arrive
  await page.screenshot({ path: path.join(outDir, name) });
  await page.close();
}

await shot("screenshot-1-list.png", { layout: "nosplit" });
await shot("screenshot-2-split.png", { layout: "vertical", selected: 1 });
await shot("screenshot-3-dark.png", { layout: "nosplit", theme: "dark" });

const tile = await context.newPage();
await tile.setViewportSize({ width: 440, height: 280 });
const icon = fs.readFileSync(path.join(extDir, "icons/icon128.png")).toString("base64");
await tile.setContent(`<!doctype html><body style="margin:0;width:440px;height:280px;display:flex;align-items:center;justify-content:center;gap:24px;background:linear-gradient(135deg,#e8f0fe,#fff);font-family:Arial,sans-serif">
  <img src="data:image/png;base64,${icon}" width="96" height="96">
  <div><div style="font-size:28px;font-weight:700;color:#202124;line-height:1.15">Gmail<br>Inbox Logos</div>
  <div style="font-size:14px;color:#5f6368;margin-top:14px">Sender logos for your inbox</div></div></body>`);
await tile.screenshot({ path: path.join(outDir, "promo-small.png") });

await context.close();
console.log("✓ store assets written to", path.relative(root, outDir));
