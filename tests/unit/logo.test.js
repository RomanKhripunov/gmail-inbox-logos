import { describe, it, expect, vi } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const L = require("../../extension/logo.js");

const PNG = new Uint8Array(600).fill(7);

function response({ status = 200, type = "image/png", body = PNG } = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (h) => (h.toLowerCase() === "content-type" ? type : null) },
    arrayBuffer: async () => body.buffer.slice(body.byteOffset, body.byteOffset + body.byteLength),
  };
}

function memoryStorage() {
  const data = {};
  return {
    data,
    get: async (key) => (key in data ? { [key]: data[key] } : {}),
    set: async (obj) => Object.assign(data, obj),
  };
}

describe("domain helpers", () => {
  it.each([
    ["example.com", true],
    ["mail.example.co.uk", true],
    ["xn--80ak6aa92e.com", true],
    ["localhost", false],
    ["-bad.com", false],
    ["a b.com", false],
    ["example.com/../x", false],
    [42, false],
  ])("isValidDomain(%j) = %s", (d, ok) => expect(L.isValidDomain(d)).toBe(ok));

  it.each([
    ["example.com", ["example.com"]],
    ["mail.news.example.com", ["mail.news.example.com", "news.example.com", "example.com"]],
    ["mail.ibm.com", ["mail.ibm.com", "ibm.com"]],
    ["shop.example.co.uk", ["shop.example.co.uk", "example.co.uk"]],
    ["info.bank.com.pl", ["info.bank.com.pl", "bank.com.pl"]],
    ["a.b.c.d.e.example.com", ["a.b.c.d.e.example.com", "b.c.d.e.example.com", "c.d.e.example.com"]],
  ])("candidateDomains(%s)", (d, expected) => expect(L.candidateDomains(d)).toEqual(expected));

  it("bytesToBase64 handles large buffers", () => {
    const big = new Uint8Array(200000).fill(65);
    expect(Buffer.from(L.bytesToBase64(big), "base64").length).toBe(200000);
  });
});

describe("fetchAsDataUri", () => {
  it("returns a data URI for a good image", async () => {
    const uri = await L.fetchAsDataUri("u", async () => response({ type: "image/png; charset=x" }));
    expect(uri.startsWith("data:image/png;base64,")).toBe(true);
  });

  it.each([
    ["404", { status: 404 }],
    ["html", { type: "text/html" }],
    ["tiny", { body: new Uint8Array(10) }],
    ["huge", { body: new Uint8Array(300 * 1024) }],
  ])("rejects %s responses", async (_n, opts) => {
    expect(await L.fetchAsDataUri("u", async () => response(opts))).toBeNull();
  });

  it("swallows network errors", async () => {
    expect(await L.fetchAsDataUri("u", async () => { throw new TypeError("net"); })).toBeNull();
  });
});

describe("resolveLogo", () => {
  it("falls back to the second source, then to the parent domain", async () => {
    const urls = [];
    const fetchImpl = async (url) => {
      urls.push(url);
      return url.includes("example.com") && !url.includes("mail.example.com")
        ? response()
        : response({ status: 404 });
    };
    const uri = await L.resolveLogo("mail.example.com", fetchImpl);
    expect(uri).toMatch(/^data:image\/png/);
    expect(urls.length).toBe(3);
    expect(urls[0]).toContain("url=https://mail.example.com&");
    expect(urls[1]).toContain("url=http://mail.example.com&");
    expect(urls[2]).toContain("url=https://example.com&");
  });

  it("finds icons of old sites that only answer over http", async () => {
    const fetchImpl = async (url) =>
      url.includes("url=http://old.com&") ? response() : response({ status: 404 });
    expect(await L.resolveLogo("old.com", fetchImpl)).toMatch(/^data:image\/png/);
  });

  it("only contacts the host allowed in the manifest, without cookies or redirects", async () => {
    const { host_permissions } = require("../../extension/manifest.json");
    expect(host_permissions).toEqual(["https://t2.gstatic.com/faviconV2*"]);
    const fetchImpl = vi.fn(async () => response({ status: 404 }));
    await L.resolveLogo("mail.example.com", fetchImpl);
    expect(fetchImpl).toHaveBeenCalledTimes(4);
    for (const [url, init] of fetchImpl.mock.calls) {
      expect(url.startsWith("https://t2.gstatic.com/faviconV2?")).toBe(true);
      expect(init).toMatchObject({ credentials: "omit", redirect: "error" });
    }
  });

  it("returns null when nothing is found", async () => {
    expect(await L.resolveLogo("x.com", async () => response({ status: 404 }))).toBeNull();
  });
});

describe("createLogoService", () => {
  it("dedupes concurrent requests and caches the result", async () => {
    const fetchImpl = vi.fn(async () => response());
    const svc = L.createLogoService({ fetchImpl, storage: memoryStorage() });
    const [a, b] = await Promise.all([svc.getLogo("acme.io"), svc.getLogo("acme.io")]);
    expect(a).toBe(b);
    await svc.getLogo("acme.io");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("persists to storage and reuses it after a worker restart", async () => {
    const storage = memoryStorage();
    const fetchImpl = vi.fn(async () => response());
    await L.createLogoService({ fetchImpl, storage }).getLogo("acme.io");
    expect(storage.data["logo:acme.io"].v).toMatch(/^data:image/);

    const fresh = L.createLogoService({ fetchImpl, storage });
    await fresh.getLogo("acme.io");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("re-fetches negatives after their TTL expires", async () => {
    let t = 1_000_000;
    const fetchImpl = vi.fn(async () => response({ status: 404 }));
    const svc = L.createLogoService({ fetchImpl, storage: memoryStorage(), now: () => t });
    expect(await svc.getLogo("none.com")).toBeNull();
    const callsAfterFirst = fetchImpl.mock.calls.length;
    await svc.getLogo("none.com");
    expect(fetchImpl.mock.calls.length).toBe(callsAfterFirst);
    t += L.NEGATIVE_TTL_MS + 1;
    await svc.getLogo("none.com");
    expect(fetchImpl.mock.calls.length).toBe(callsAfterFirst * 2);
  });

  it("refuses invalid domains without fetching", async () => {
    const fetchImpl = vi.fn();
    const svc = L.createLogoService({ fetchImpl });
    expect(await svc.getLogo("evil.com/../../x")).toBeNull();
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("survives storage failures", async () => {
    const storage = { get: async () => { throw new Error("x"); }, set: async () => { throw new Error("y"); } };
    const svc = L.createLogoService({ fetchImpl: async () => response(), storage });
    expect(await svc.getLogo("acme.io")).toMatch(/^data:image/);
  });
});
