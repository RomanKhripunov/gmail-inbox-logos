/**
 * Content script entry point: wires the decorator from lib.js to Gmail's DOM
 * and to the background service worker that fetches logos.
 */
(() => {
  "use strict";

  const GSI = globalThis.GSI;
  if (!GSI || globalThis.__gsiStarted) return;
  globalThis.__gsiStarted = true;

  /** False once the extension was reloaded/updated/removed under this page. */
  function extensionAlive() {
    try {
      return Boolean(chrome.runtime && chrome.runtime.id);
    } catch {
      return false;
    }
  }

  function fetchLogo(domain) {
    return new Promise((resolve) => {
      if (!extensionAlive()) return resolve(null);
      try {
        chrome.runtime.sendMessage({ type: "get-logo", domain }, (response) => {
          if (chrome.runtime.lastError) return resolve(null);
          resolve(response && response.dataUri ? response.dataUri : null);
        });
      } catch {
        resolve(null);
      }
    });
  }

  const decorator = GSI.createDecorator(document, fetchLogo);

  let observer = null;
  let scheduled = false;

  function shutdown() {
    // The extension context is gone (reload/update/uninstall): its stylesheet
    // has been removed too, so take our elements away and stop observing.
    if (observer) observer.disconnect();
    observer = null;
    document.removeEventListener("visibilitychange", scheduleScan);
    decorator.removeAll();
  }

  function scan() {
    scheduled = false;
    if (!extensionAlive()) return shutdown();
    decorator.scan();
  }

  function scheduleScan() {
    if (scheduled) return;
    scheduled = true;
    // requestAnimationFrame never fires in a background tab, which left rows
    // undecorated until the tab was shown. A timeout runs in both cases.
    setTimeout(scan, 16);
  }

  // MutationObserver callbacks run as a microtask right after Gmail's own
  // task, i.e. before the browser paints. Decorating here (not after a
  // timeout) means a row Gmail redraws — e.g. when another conversation is
  // selected — is never painted without its avatar, so nothing flickers.
  // Mutations are already batched per task, and our own insertions only
  // cause one extra no-op pass.
  function onMutations() {
    if (!extensionAlive()) return shutdown();
    decorator.scan();
  }

  function init() {
    scan();
    observer = new MutationObserver(onMutations);
    observer.observe(document.body, { childList: true, subtree: true });
    document.addEventListener("visibilitychange", scheduleScan);
  }

  if (document.body) init();
  else document.addEventListener("DOMContentLoaded", init, { once: true });
})();
