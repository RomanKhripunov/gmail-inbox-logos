/**
 * Shared logic for the Gmail Inbox Logos content script.
 *
 * Loaded as a classic content script before content.js (both run in the same
 * isolated world, so everything is exposed on `globalThis.GSI`). In Node the
 * same object is exported through `module.exports` for unit tests.
 */
(function (root) {
  "use strict";

  const AVATAR_ATTR = "data-gsi-avatar";
  const AVATAR_SIZE = 20; // px — must match .gsi-avatar--inbox in styles.css

  const PALETTE = [
    "#1A73E8", "#D93025", "#F9AB00", "#1E8E3E",
    "#E8710A", "#9334E6", "#F538A0", "#12B5CB",
    "#3C4043", "#5F6368", "#185ABC", "#B31412",
    "#EA8600", "#137333", "#C26401", "#7627BB",
    "#B80672", "#098591", "#A142F4", "#E37400",
  ];

  const FREEMAIL_DOMAINS = new Set([
    "gmail.com", "googlemail.com", "yahoo.com", "yahoo.co.uk",
    "yahoo.co.jp", "yahoo.fr", "yahoo.de", "outlook.com",
    "hotmail.com", "hotmail.co.uk", "live.com", "msn.com",
    "aol.com", "icloud.com", "me.com", "mac.com", "mail.ru",
    "yandex.ru", "yandex.com", "protonmail.com", "proton.me",
    "zoho.com", "gmx.com", "gmx.de", "web.de", "mail.com",
    "inbox.ru", "list.ru", "bk.ru", "rambler.ru", "qq.com",
    "163.com", "126.com", "naver.com", "daum.net",
    "fastmail.com", "tutanota.com", "tuta.com", "hey.com",
  ]);

  // ── Pure helpers ────────────────────────────────────────────────────

  function hashCode(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
    }
    return Math.abs(hash);
  }

  function avatarColor(email) {
    return PALETTE[hashCode(String(email || "").toLowerCase()) % PALETTE.length];
  }

  /** First letter or digit of the display name, falling back to the e-mail. */
  function initialLetter(name, email) {
    for (const source of [name, email]) {
      const match = String(source || "").match(/[\p{L}\p{N}]/u);
      if (match) return match[0].toLocaleUpperCase();
    }
    return "?";
  }

  function domainOf(email) {
    const value = String(email || "").trim().toLowerCase();
    const at = value.lastIndexOf("@");
    if (at < 0) return null;
    const domain = value.slice(at + 1).replace(/\.$/, "");
    return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain) ? domain : null;
  }

  function isFreemailDomain(domain) {
    return FREEMAIL_DOMAINS.has(domain);
  }

  /** Domain the logo should be looked up for, or null if a letter is enough. */
  function logoDomainFor(email) {
    const domain = domainOf(email);
    if (!domain || isFreemailDomain(domain)) return null;
    return domain;
  }

  // ── DOM helpers ─────────────────────────────────────────────────────

  /**
   * Size is applied inline as well as in styles.css: if the extension
   * stylesheet is missing (extension reloaded/updated while Gmail is open,
   * Gmail rebuilding its <head>, …) the logo must still never render at its
   * natural 128px size.
   */
  function applyBoxSize(el) {
    const px = AVATAR_SIZE + "px";
    el.style.boxSizing = "border-box";
    el.style.display = "inline-flex";
    el.style.alignItems = "center";
    el.style.justifyContent = "center";
    el.style.verticalAlign = "middle";
    el.style.width = px;
    el.style.height = px;
    el.style.minWidth = px;
    el.style.maxWidth = px;
    el.style.maxHeight = px;
    el.style.flex = "0 0 " + px;
    el.style.overflow = "hidden";
    el.style.borderRadius = "50%";
  }

  function createImage(doc, dataUri) {
    const img = doc.createElement("img");
    img.className = "gsi-avatar__img";
    img.alt = "";
    img.width = AVATAR_SIZE;
    img.height = AVATAR_SIZE;
    img.decoding = "async";
    img.draggable = false;
    img.style.width = "100%";
    img.style.height = "100%";
    img.style.maxWidth = "100%";
    img.style.maxHeight = "100%";
    img.style.display = "block";
    img.src = dataUri;
    return img;
  }

  function createAvatarElement(doc, name, email) {
    const el = doc.createElement("div");
    el.className = "gsi-avatar gsi-avatar--inbox";
    el.setAttribute("aria-hidden", "true");
    applyBoxSize(el);
    setLetter(el, name, email);
    return el;
  }

  function setLetter(el, name, email) {
    el.setAttribute(AVATAR_ATTR, email);
    el.title = email;
    el.classList.remove("gsi-avatar--image");
    el.classList.add("gsi-avatar--letter");
    el.style.backgroundColor = avatarColor(email);
    el.textContent = initialLetter(name, email);
  }

  function setImage(el, dataUri) {
    el.classList.remove("gsi-avatar--letter");
    el.classList.add("gsi-avatar--image");
    el.style.backgroundColor = "";
    el.textContent = "";
    el.appendChild(createImage(el.ownerDocument, dataUri));
  }

  // ── Gmail row parsing ───────────────────────────────────────────────

  /** The thread list rows Gmail renders inside the main pane. */
  function findInboxRows(root) {
    return root.querySelectorAll("div[role='main'] tr");
  }

  /** Extracts {email, name, cell} from a thread row, or null if not a sender row. */
  function parseRow(row) {
    if (row.closest("[data-message-id], [data-legacy-message-id]")) return null;

    const senderSpan =
      row.querySelector(".yW span[email]") || row.querySelector("span[email]");
    if (!senderSpan) return null;

    const email = (senderSpan.getAttribute("email") || "").trim();
    if (!email) return null;

    const cell = senderSpan.closest("td");
    if (!cell || !row.contains(cell)) return null;

    const name = senderSpan.getAttribute("name") || senderSpan.textContent || "";
    return { email, name, cell };
  }

  function findOwnAvatar(cell) {
    for (const child of cell.children) {
      if (child.hasAttribute(AVATAR_ATTR)) return child;
    }
    return null;
  }

  // ── Decorator: puts avatars into the thread list ────────────────────

  /**
   * @param {Document} doc
   * @param {(domain: string) => Promise<string|null>} fetchLogo resolves a
   *        data: URI for the domain's logo, or null when there is none.
   */
  function createDecorator(doc, fetchLogo) {
    const logos = new Map(); // domain -> data URI | null (resolved)
    const pending = new Map(); // domain -> Set<HTMLElement> waiting for it

    function applyLogo(el, email, domain, dataUri) {
      if (!dataUri || !el.isConnected) return;
      if (el.getAttribute(AVATAR_ATTR) !== email) return; // row was reused
      if (el.classList.contains("gsi-avatar--image")) return;
      setImage(el, dataUri);
    }

    function requestLogo(el, email, domain) {
      if (logos.has(domain)) {
        applyLogo(el, email, domain, logos.get(domain));
        return;
      }
      let waiters = pending.get(domain);
      if (waiters) {
        waiters.add({ el, email });
        return;
      }
      waiters = new Set([{ el, email }]);
      pending.set(domain, waiters);

      Promise.resolve()
        .then(() => fetchLogo(domain))
        .catch(() => null)
        .then((dataUri) => {
          const uri = typeof dataUri === "string" && dataUri.startsWith("data:image/")
            ? dataUri
            : null;
          logos.set(domain, uri);
          pending.delete(domain);
          for (const w of waiters) applyLogo(w.el, w.email, domain, uri);
        });
    }

    function decorateRow(row) {
      const info = parseRow(row);
      if (!info) return false;
      const { email, name, cell } = info;

      let el = findOwnAvatar(cell);
      if (el && el.getAttribute(AVATAR_ATTR) === email) {
        if (cell.firstElementChild !== el) cell.insertBefore(el, cell.firstChild);
        return false;
      }

      if (el) {
        // Gmail reused the row for another sender: reset to a letter avatar.
        el.textContent = "";
        setLetter(el, name, email);
      } else {
        el = createAvatarElement(doc, name, email);
        cell.insertBefore(el, cell.firstChild);
      }

      const domain = logoDomainFor(email);
      if (domain) requestLogo(el, email, domain);
      return true;
    }

    function scan() {
      let changed = 0;
      for (const row of findInboxRows(doc)) {
        if (decorateRow(row)) changed++;
      }
      return changed;
    }

    function removeAll() {
      for (const el of doc.querySelectorAll(`[${AVATAR_ATTR}]`)) el.remove();
    }

    return { scan, decorateRow, removeAll, _logos: logos };
  }

  const api = {
    createDecorator,
    AVATAR_ATTR,
    AVATAR_SIZE,
    PALETTE,
    FREEMAIL_DOMAINS,
    hashCode,
    avatarColor,
    initialLetter,
    domainOf,
    isFreemailDomain,
    logoDomainFor,
    applyBoxSize,
    createImage,
    createAvatarElement,
    setLetter,
    setImage,
    findInboxRows,
    parseRow,
    findOwnAvatar,
  };

  root.GSI = Object.assign(root.GSI || {}, api);
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
