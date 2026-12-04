/**
 * Service worker: fetches sender logos on behalf of the content script and
 * returns them as data: URIs (Gmail's CSP blocks third-party images).
 */
importScripts("logo.js");

const logoService = self.GSILogo.createLogoService({
  fetchImpl: (url, init) => fetch(url, init),
  storage: chrome.storage.local,
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id) return false;
  if (!msg || msg.type !== "get-logo") return false;

  logoService
    .getLogo(String(msg.domain || "").toLowerCase())
    .then((dataUri) => sendResponse({ dataUri }))
    .catch(() => sendResponse({ dataUri: null }));

  return true; // keep the message channel open for the async response
});
