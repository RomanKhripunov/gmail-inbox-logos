// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const GSI = require("../../extension/lib.js");

const LOGO = "data:image/png;base64,iVBORw0KGgo=";

function row({ email = "news@example.com", name = "Example", inThread = false } = {}) {
  return `
    <tr class="zA">
      <td class="xY"><div role="checkbox"></div></td>
      <td class="yX xY">
        <div class="afn"><span class="bA4"><span class="yP" email="${email}" name="${name}">${name}</span></span></div>
        <div class="yW"><span class="bA4"><span class="yP" email="${email}" name="${name}">${name}</span></span></div>
      </td>
      <td class="xY a4W">Subject</td>
    </tr>`.replace("<tr", inThread ? '<tr data-message-id="1"' : "<tr");
}

function mountInbox(rowsHtml) {
  document.body.innerHTML = `<div role="main"><table><tbody>${rowsHtml}</tbody></table></div>`;
  return document.querySelectorAll("tr");
}

const flush = () => new Promise((r) => setTimeout(r, 0));

describe("pure helpers", () => {
  it("hashCode is stable and non-negative", () => {
    expect(GSI.hashCode("abc")).toBe(GSI.hashCode("abc"));
    for (const s of ["", "a", "very-long-string-".repeat(50)]) {
      expect(GSI.hashCode(s)).toBeGreaterThanOrEqual(0);
    }
  });

  it("avatarColor is case-insensitive and from the palette", () => {
    const c = GSI.avatarColor("John@Example.com");
    expect(c).toBe(GSI.avatarColor("john@example.com"));
    expect(GSI.PALETTE).toContain(c);
  });

  it.each([
    ["John Smith", "j@x.com", "J"],
    ["  ёжик", "e@x.example", "Ё"],
    ["Émile", "e@x.example", "É"],
    ["\"Quoted\" Name", "q@x.com", "Q"],
    ["😀 Smile", "s@x.com", "S"],
    ["", "zed@x.com", "Z"],
    ["***", "", "?"],
    [null, undefined, "?"],
  ])("initialLetter(%j, %j) = %s", (name, email, expected) => {
    expect(GSI.initialLetter(name, email)).toBe(expected);
  });

  it.each([
    ["a@Example.COM", "example.com"],
    ["weird@name@sub.example.org", "sub.example.org"],
    ["noreply@example.com.", "example.com"],
    ["no-at-sign", null],
    ["a@localhost", null],
    ["a@bad_domain.com", null],
    ["", null],
  ])("domainOf(%j) = %j", (email, expected) => {
    expect(GSI.domainOf(email)).toBe(expected);
  });

  it("logoDomainFor skips freemail providers", () => {
    expect(GSI.logoDomainFor("me@gmail.com")).toBeNull();
    expect(GSI.logoDomainFor("me@proton.me")).toBeNull();
    expect(GSI.logoDomainFor("billing@acme.example")).toBe("acme.example");
  });
});

describe("avatar elements", () => {
  it("letter avatar has inline 20px size even without the stylesheet", () => {
    const el = GSI.createAvatarElement(document, "Alice", "alice@example.com");
    expect(el.getAttribute(GSI.AVATAR_ATTR)).toBe("alice@example.com");
    expect(el.textContent).toBe("A");
    expect(el.style.width).toBe("20px");
    expect(el.style.height).toBe("20px");
    expect(el.style.maxWidth).toBe("20px");
    expect(el.style.overflow).toBe("hidden");
  });

  it("image avatar constrains the <img> inline", () => {
    const el = GSI.createAvatarElement(document, "Alice", "alice@example.com");
    GSI.setImage(el, LOGO);
    const img = el.querySelector("img");
    expect(el.classList.contains("gsi-avatar--image")).toBe(true);
    expect(el.textContent).toBe("");
    expect(img.getAttribute("width")).toBe("20");
    expect(img.getAttribute("height")).toBe("20");
    expect(img.style.maxWidth).toBe("100%");
  });
});

describe("parseRow", () => {
  beforeEach(() => (document.body.innerHTML = ""));

  it("reads sender from the visible .yW span", () => {
    const [tr] = mountInbox(row({ email: "a@b.com", name: "Bob" }));
    const info = GSI.parseRow(tr);
    expect(info.email).toBe("a@b.com");
    expect(info.name).toBe("Bob");
    expect(info.cell.classList.contains("yX")).toBe(true);
  });

  it("ignores rows inside an opened conversation", () => {
    const [tr] = mountInbox(row({ inThread: true }));
    expect(GSI.parseRow(tr)).toBeNull();
  });

  it("ignores rows without a sender", () => {
    const [tr] = mountInbox("<tr><td>nothing</td></tr>");
    expect(GSI.parseRow(tr)).toBeNull();
  });

  it("only scans tables inside the main pane", () => {
    document.body.innerHTML = `<table><tbody>${row()}</tbody></table>`;
    expect(GSI.findInboxRows(document).length).toBe(0);
  });
});

describe("createDecorator", () => {
  beforeEach(() => (document.body.innerHTML = ""));

  it("inserts exactly one avatar per row, as the first child of the sender cell", async () => {
    mountInbox(row({ email: "a@acme.io" }) + row({ email: "b@gmail.com", name: "Bea" }));
    const d = GSI.createDecorator(document, async () => null);
    expect(d.scan()).toBe(2);
    expect(d.scan()).toBe(0); // idempotent
    const avatars = document.querySelectorAll(`[${GSI.AVATAR_ATTR}]`);
    expect(avatars.length).toBe(2);
    for (const a of avatars) expect(a.parentElement.firstElementChild).toBe(a);
    await flush();
  });

  it("upgrades to a logo and fetches each domain only once", async () => {
    mountInbox(row({ email: "a@acme.io" }) + row({ email: "b@acme.io" }));
    const calls = [];
    const d = GSI.createDecorator(document, async (domain) => {
      calls.push(domain);
      return LOGO;
    });
    d.scan();
    await flush();
    expect(calls).toEqual(["acme.io"]);
    const imgs = document.querySelectorAll(".gsi-avatar--image img");
    expect(imgs.length).toBe(2);
  });

  it("does not request logos for freemail senders", async () => {
    mountInbox(row({ email: "x@gmail.com" }));
    const calls = [];
    GSI.createDecorator(document, async (d) => (calls.push(d), LOGO)).scan();
    await flush();
    expect(calls).toEqual([]);
    expect(document.querySelector(".gsi-avatar--letter")).not.toBeNull();
  });

  it("rejects non-image responses and fetch errors", async () => {
    mountInbox(row({ email: "a@one.com" }) + row({ email: "b@two.com" }));
    const d = GSI.createDecorator(document, async (domain) => {
      if (domain === "one.com") return "javascript:alert(1)";
      throw new Error("boom");
    });
    d.scan();
    await flush();
    await flush();
    expect(document.querySelectorAll(".gsi-avatar--image").length).toBe(0);
    expect(document.querySelectorAll(".gsi-avatar--letter").length).toBe(2);
  });

  it("refreshes the avatar when Gmail reuses a row for another sender", async () => {
    const [tr] = mountInbox(row({ email: "a@acme.io", name: "Acme" }));
    const d = GSI.createDecorator(document, async (domain) => (domain === "acme.io" ? LOGO : null));
    d.scan();
    await flush();
    expect(tr.querySelector(".gsi-avatar--image")).not.toBeNull();

    for (const s of tr.querySelectorAll("span[email]")) {
      s.setAttribute("email", "zoe@gmail.com");
      s.setAttribute("name", "Zoe");
    }
    expect(d.scan()).toBe(1);
    const avatars = tr.querySelectorAll(`[${GSI.AVATAR_ATTR}]`);
    expect(avatars.length).toBe(1);
    expect(avatars[0].textContent).toBe("Z");
    expect(avatars[0].querySelector("img")).toBeNull();
  });

  it("does not apply a late logo to a row that now shows someone else", async () => {
    const [tr] = mountInbox(row({ email: "a@slow.com" }));
    let release;
    const d = GSI.createDecorator(document, () => new Promise((r) => (release = r)));
    d.scan();
    await flush();
    for (const s of tr.querySelectorAll("span[email]")) s.setAttribute("email", "b@gmail.com");
    d.scan();
    release(LOGO);
    await flush();
    expect(tr.querySelector("img")).toBeNull();
  });

  it("uses the cached logo immediately for rows rendered later", async () => {
    mountInbox(row({ email: "a@acme.io" }));
    const d = GSI.createDecorator(document, async () => LOGO);
    d.scan();
    await flush();
    document.querySelector("tbody").insertAdjacentHTML("beforeend", row({ email: "c@acme.io" }));
    d.scan();
    expect(document.querySelectorAll(".gsi-avatar--image").length).toBe(2);
  });

  it("removeAll cleans up every avatar", () => {
    mountInbox(row() + row({ email: "z@z.com" }));
    const d = GSI.createDecorator(document, async () => null);
    d.scan();
    d.removeAll();
    expect(document.querySelectorAll(`[${GSI.AVATAR_ATTR}]`).length).toBe(0);
  });
});
