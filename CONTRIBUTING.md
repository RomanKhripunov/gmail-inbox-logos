# Contributing

Thanks for helping! Bug reports, Gmail layout breakages and pull requests are welcome.

## Reporting a bug

Open an [issue](https://github.com/RomanKhripunov/gmail-inbox-logos/issues/new/choose) and include:

- Chrome version and extension version (`chrome://extensions`);
- Gmail settings: reading pane (no split / right / below), density, theme, inbox type;
- what you expected and what happened.

**Please never post real e-mail addresses, names, subjects or unredacted
screenshots of your inbox.** Blur or crop them, or reproduce the problem with
made-up data. If the bug depends on a specific sender, the sender's *domain*
(e.g. `example.com`) is usually enough.

## Development

Requirements: Node.js 20+ and Chrome/Chromium.

```bash
npm install
npx playwright install chromium   # once, for e2e tests
npm run check                     # lint + unit + e2e — must pass before a PR
```

Load the `extension/` folder via `chrome://extensions` → Developer mode →
**Load unpacked**; after changing files press ↻ on the extension card and reload Gmail.

Guidelines:

- The shipped extension is plain JavaScript in `extension/` — no bundler, no
  dependencies, no remote code.
- Keep `lib.js` / `logo.js` free of `chrome.*` calls so they stay unit-testable.
- Add or update a test for every behaviour change. Tests use **fictional data
  only** (`*.example` domains, made-up people) — never real mailboxes.
- If Gmail changed its markup, update `tests/e2e/fixtures/gmail.js` too.
- Don't add permissions or network requests without updating `PRIVACY.md` and
  `store/LISTING.md`.

## Releasing

1. Bump `version` in both `package.json` and `extension/manifest.json`.
2. Add a changelog entry to `README.md`.
3. `npm run check && npm run package`, upload `dist/gmail-inbox-logos-<version>.zip`
   to the Chrome Web Store developer dashboard.
