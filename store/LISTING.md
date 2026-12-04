# Chrome Web Store listing

Upload: `npm run package` → `dist/gmail-inbox-logos-<version>.zip`.

## Store listing

- **Name:** Gmail Inbox Logos (from manifest)
- **Summary (≤132, from manifest):** See who wrote at a glance: company logos and colored letter avatars next to every email in your Gmail™ inbox.
- **Category:** Productivity → Workflow & Planning (or "Tools")
- **Language:** English
- **Description:**

```
Know who an email is from before you read a word.

Gmail Inbox Logos puts a small round avatar in front of every conversation in your Gmail™ inbox — just like the Gmail mobile app:

• Company logos for mail from businesses and services — your bank, online shops, airlines, delivery services, newsletters
• Colored letter avatars for people and personal addresses (gmail.com, outlook.com, …)

Scan your inbox faster, spot important senders instantly and notice look-alike or unexpected senders before you click.

Works everywhere in Gmail's inbox list
• All layouts: no split, vertical and horizontal reading pane
• All densities: default, comfortable, compact
• Light and dark themes

Private by design
• Only the sender's domain (for example "example.com") is used to look up a logo through Google's public favicon service — never your address, subjects or message content.
• No account, no settings, no analytics, no ads, no tracking.
• Logos are cached locally on your device.

Free and open source: https://github.com/RomanKhripunov/gmail-inbox-logos

Gmail is a trademark of Google LLC. Gmail Inbox Logos is an independent project and is not affiliated with or endorsed by Google.
```

- **Icon:** `extension/icons/icon128.png`
- **Screenshots (1280×800):** `store/screenshot-1-list.png`, `store/screenshot-2-split.png`, `store/screenshot-3-dark.png`
- **Small promo tile (440×280):** `store/promo-small.png`
- **Homepage URL:** https://github.com/RomanKhripunov/gmail-inbox-logos
- **Support URL:** https://github.com/RomanKhripunov/gmail-inbox-logos/issues

## Privacy practices

- **Single purpose:** Display an avatar (sender logo or letter) next to each conversation in the Gmail inbox list so users can recognise senders at a glance.
- **Permission justification — `storage`:** Caches downloaded sender logos per domain on the device so they are not downloaded again on every Gmail load.
- **Permission justification — host `https://*.gstatic.com/faviconV2*`, `https://www.google.com/s2/favicons*`:** Downloads the website icon of the sender's domain from Google's favicon service. Gmail's Content-Security-Policy blocks these images on the page, so the service worker fetches them and passes them as data: URIs.
- **Content script on `mail.google.com`:** Reads the sender address/name of inbox rows to draw the avatar.
- **Remote code:** No, the extension does not use remote code.
- **Data usage:** Collects "Personally identifiable information"? → **No** data is collected (nothing is transmitted to the developer). Sender domains are sent to Google's favicon service only to fetch icons; tick nothing for collection, and certify the three disclosures (no sale, no unrelated use, no creditworthiness).
- **Privacy policy URL:** https://github.com/RomanKhripunov/gmail-inbox-logos/blob/main/PRIVACY.md

## Distribution

- Visibility: Public · Regions: all · Free.
