# Privacy Policy — Gmail Inbox Logos

_Last updated: 4 December 2026_

Gmail Inbox Logos ("the extension") adds sender avatars to the Gmail web
inbox list. It is designed to work with as little data as possible.

## What the extension reads

On `https://mail.google.com` the extension reads, inside your browser, the
sender e-mail address and display name of the conversations shown in the inbox
list. It does **not** read message subjects, bodies, attachments, contacts or
any other content.

## What leaves your browser

To show a company logo, the extension requests the website icon of the
**sender's domain** (for example `github.com`, never the full address) from
Google's public favicon service (`t*.gstatic.com` / `www.google.com/s2/favicons`).
These requests are made without cookies. No request is made for personal mail
providers such as gmail.com or outlook.com.

No other data is sent anywhere. The extension has no servers of its own, no
analytics, no advertising and no tracking.

## What is stored

Downloaded logos (and "no logo" results) are cached per domain in
`chrome.storage.local` on your device for up to 14 days so they are not
downloaded again. The cache is removed when you uninstall the extension.

## Sharing and sale of data

The extension does not sell, transfer or share user data with third parties,
does not use it for any purpose unrelated to showing sender icons, and does not
use it to determine creditworthiness or for lending.

## Contact

Questions: open an issue at
https://github.com/RomanKhripunov/gmail-inbox-logos/issues
