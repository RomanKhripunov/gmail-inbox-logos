/**
 * Logo resolution used by the background service worker.
 *
 * Gmail's Content-Security-Policy blocks third-party images, so the worker
 * downloads favicons itself and hands data: URIs to the content script.
 * Exported through `module.exports` for unit tests.
 */
(function (root) {
  "use strict";

  const LOGO_SIZE = 128;
  const FETCH_TIMEOUT_MS = 8000;
  const MAX_BYTES = 256 * 1024;
  // Real favicons from Google's service are larger than this; anything
  // smaller is a blank / placeholder image.
  const MIN_BYTES = 100;

  const POSITIVE_TTL_MS = 14 * 24 * 60 * 60 * 1000;
  const NEGATIVE_TTL_MS = 2 * 24 * 60 * 60 * 1000;
  const CACHE_PREFIX = "logo:";

  // One host only, so the manifest needs a single narrow host permission. The
  // request itself is always https; `scheme` is how Google looks the site up:
  // some old sites have an icon only under http://.
  const faviconUrl = (scheme, domain) =>
    "https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON" +
    "&fallback_opts=TYPE,SIZE,URL&url=" + scheme + "://" + domain + "&size=" + LOGO_SIZE;

  const LOGO_SOURCES = [
    (domain) => faviconUrl("https", domain),
    (domain) => faviconUrl("http", domain),
  ];

  const SLD_SUFFIXES = new Set(["co", "com", "net", "org", "gov", "edu", "ac", "or", "ne", "go", "gv", "ltd", "plc"]);

  function isValidDomain(domain) {
    return (
      typeof domain === "string" &&
      domain.length <= 253 &&
      /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(domain)
    );
  }

  /** "mail.news.example.com" -> ["mail.news.example.com", "news.example.com", "example.com"] */
  function candidateDomains(domain) {
    const parts = domain.split(".");
    const out = [];
    for (let i = 0; i <= parts.length - 2; i++) {
      const candidate = parts.slice(i).join(".");
      // Stop at second-level public suffixes like "co.uk" / "com.pl".
      if (i > 0 && parts.length - i === 2 && parts[i + 1].length === 2 && SLD_SUFFIXES.has(parts[i])) break;
      out.push(candidate);
    }
    return out.slice(0, 3);
  }

  function bytesToBase64(bytes) {
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }

  async function fetchAsDataUri(url, fetchImpl) {
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS) : null;
    try {
      const res = await fetchImpl(url, {
        redirect: "error", // never pass the sender's domain on to another host
        credentials: "omit",
        signal: controller ? controller.signal : undefined,
      });
      if (!res.ok) return null;
      const type = (res.headers.get("content-type") || "image/png").split(";")[0].trim();
      if (!type.startsWith("image/")) return null;
      const bytes = new Uint8Array(await res.arrayBuffer());
      if (bytes.length < MIN_BYTES || bytes.length > MAX_BYTES) return null;
      return "data:" + type + ";base64," + bytesToBase64(bytes);
    } catch {
      return null;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function resolveLogo(domain, fetchImpl) {
    for (const candidate of candidateDomains(domain)) {
      for (const buildUrl of LOGO_SOURCES) {
        const uri = await fetchAsDataUri(buildUrl(candidate), fetchImpl);
        if (uri) return uri;
      }
    }
    return null;
  }

  /**
   * Cache in front of resolveLogo: memory + persistent storage with TTL,
   * and de-duplication of concurrent requests for the same domain.
   *
   * @param {{fetchImpl: Function, storage?: {get: Function, set: Function}, now?: () => number}} deps
   */
  function createLogoService(deps) {
    const fetchImpl = deps.fetchImpl;
    const storage = deps.storage || null;
    const now = deps.now || Date.now;
    const memory = new Map();
    const inflight = new Map();

    function fresh(entry) {
      if (!entry || typeof entry.t !== "number") return false;
      const ttl = entry.v ? POSITIVE_TTL_MS : NEGATIVE_TTL_MS;
      return now() - entry.t < ttl;
    }

    async function readStored(domain) {
      if (!storage) return null;
      try {
        const key = CACHE_PREFIX + domain;
        const got = await storage.get(key);
        return got ? got[key] : null;
      } catch {
        return null;
      }
    }

    async function writeStored(domain, entry) {
      if (!storage) return;
      try {
        await storage.set({ [CACHE_PREFIX + domain]: entry });
      } catch {
        // quota / storage errors only cost us a refetch later
      }
    }

    async function lookup(domain) {
      const cached = memory.get(domain);
      if (fresh(cached)) return cached.v;

      const stored = await readStored(domain);
      if (fresh(stored)) {
        memory.set(domain, stored);
        return stored.v;
      }

      const value = await resolveLogo(domain, fetchImpl);
      const entry = { v: value, t: now() };
      memory.set(domain, entry);
      await writeStored(domain, entry);
      return value;
    }

    function getLogo(domain) {
      if (!isValidDomain(domain)) return Promise.resolve(null);
      if (inflight.has(domain)) return inflight.get(domain);
      const p = lookup(domain).finally(() => inflight.delete(domain));
      inflight.set(domain, p);
      return p;
    }

    return { getLogo };
  }

  const api = {
    LOGO_SOURCES,
    CACHE_PREFIX,
    POSITIVE_TTL_MS,
    NEGATIVE_TTL_MS,
    isValidDomain,
    candidateDomains,
    bytesToBase64,
    fetchAsDataUri,
    resolveLogo,
    createLogoService,
  };

  root.GSILogo = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
