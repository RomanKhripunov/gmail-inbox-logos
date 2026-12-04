# Gmail Inbox Logos

Chrome extension (Manifest V3) that shows a sender avatar in front of every
conversation in the Gmail web inbox list, the way the Gmail mobile app does:

- the sender's **company logo** (favicon of the sender's domain), or
- a **colored letter avatar** for personal addresses (gmail.com, outlook.com, …)
  and domains without a logo.

![screenshot](store/screenshot-1-list.png)

Works in every Gmail inbox layout (no split, vertical split, horizontal split),
in every density (default, comfortable, compact) and in light and dark themes.

## Install

**From source (developer mode):**

1. `git clone https://github.com/RomanKhripunov/gmail-inbox-logos.git`
2. Open `chrome://extensions`, enable **Developer mode**.
3. **Load unpacked** → select the `extension/` folder.

## How it works

| File | Role |
| --- | --- |
| `extension/lib.js` | Row parsing, avatar elements, the decorator that keeps the list decorated (exposed as `globalThis.GSI`). |
| `extension/content.js` | Bootstraps the decorator on `mail.google.com`, observes DOM changes, shuts down cleanly if the extension is reloaded. |
| `extension/logo.js` | Logo lookup with fallbacks (domain → parent domain), size/type checks, memory + `chrome.storage.local` cache with TTL. |
| `extension/background.js` | Service worker that downloads logos and returns them as `data:` URIs (Gmail's CSP blocks third-party images). |

Logos come from Google's public favicon service (`t*.gstatic.com/faviconV2`,
fallback `www.google.com/s2/favicons`). Only the **domain** of the sender is
sent; nothing else leaves the browser. See [PRIVACY.md](PRIVACY.md).

## Development

```bash
npm install
npx playwright install chromium   # once, for e2e tests

npm test             # unit tests (Vitest + jsdom)
npm run test:e2e     # end-to-end: real Chromium + the extension on a mock Gmail
npm run lint         # manifest sanity checks
npm run check        # all of the above
npm run package      # dist/gmail-inbox-logos-<version>.zip for the Web Store
node scripts/store-assets.mjs   # regenerate store/ screenshots (needs network)
node scripts/render-icons.mjs   # assets/icon.svg -> extension/icons/*.png
```

Run a single test: `npx vitest run -t "initialLetter"` or
`npx playwright test -g "vertical-default-light"`. Add `HEADED=1` to watch the
e2e browser.

## Changelog

### 1.0.0 — first public release
- Sender logos (Google favicon service, falls back to the parent domain) and
  colored letter avatars for personal addresses; any script supported.
- Avatar size is enforced inline (not only via the stylesheet), so logos never
  render at their natural 128px size.
- Rows are decorated in background tabs too, avatars follow the sender when
  Gmail reuses a row, and the script shuts down cleanly if the extension is
  reloaded or updated.
- Logos are cached on the device (14 days; misses for 2 days), requests are
  de-duplicated and time out after 8 s.
- Unit and end-to-end tests, CI, packaging script.

## Contributing

Bug reports and pull requests are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).
Please never attach real addresses or unredacted inbox screenshots to issues.

## License

[MIT](LICENSE)
