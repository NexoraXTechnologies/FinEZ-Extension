/**
 * TaxSoln AI Copilot & Executive Dashboard Suite
 * Chrome Extension Background Service Worker (Manifest V3)
 */

const LOCAL_DEV_URL = "http://localhost:5173";

/**
 * Checks if a tab is already open with TaxSoln (live dev or extension page),
 * focuses it, or opens a new tab.
 */
async function launchTaxSoln({ forceWindow = false, forceDev = false } = {}) {
  const extensionAppUrl = chrome.runtime.getURL("index.html");

  // If opening in dedicated standalone window
  if (forceWindow) {
    let targetUrl = extensionAppUrl;
    try {
      const isLive = await probeUrl(LOCAL_DEV_URL, 800);
      if (isLive) targetUrl = LOCAL_DEV_URL;
    } catch {}

    await chrome.windows.create({
      url: targetUrl,
      type: "popup",
      width: 1366,
      height: 860,
      focused: true
    });
    return;
  }

  // 1. Check if TaxSoln is already open in any existing tab
  const tabs = await chrome.tabs.query({});
  const existingTab = tabs.find((t) => {
    if (!t.url) return false;
    if (forceDev) return t.url.startsWith(LOCAL_DEV_URL);
    return t.url.startsWith(LOCAL_DEV_URL) || t.url.startsWith(extensionAppUrl);
  });

  if (existingTab && existingTab.id) {
    // Bring existing tab and window to foreground
    await chrome.tabs.update(existingTab.id, { active: true });
    if (existingTab.windowId) {
      await chrome.windows.update(existingTab.windowId, { focused: true });
    }
    return;
  }

  // 2. Determine target URL: live dev server or bundled extension page
  let targetUrl = extensionAppUrl;
  if (forceDev) {
    targetUrl = LOCAL_DEV_URL;
  } else {
    try {
      const isLive = await probeUrl(LOCAL_DEV_URL, 800);
      if (isLive) {
        targetUrl = LOCAL_DEV_URL;
      }
    } catch {
      targetUrl = extensionAppUrl;
    }
  }

  // 3. Open in a new active tab
  await chrome.tabs.create({ url: targetUrl, active: true });
}

/**
 * Fast network probe helper
 */
function probeUrl(url, timeoutMs = 800) {
  return new Promise((resolve) => {
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      controller.abort();
      resolve(false);
    }, timeoutMs);

    fetch(url, { method: "HEAD", signal: controller.signal })
      .then((res) => {
        clearTimeout(timeout);
        resolve(res.ok || res.status < 500);
      })
      .catch(() => {
        clearTimeout(timeout);
        resolve(false);
      });
  });
}

// 1-Click Launch: When user clicks the extension icon in Chrome toolbar
chrome.action.onClicked.addListener(async () => {
  await launchTaxSoln();
});

// Setup Context Menus on right-click
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "taxsoln-open-tab",
    title: "🚀 Open TaxSoln Dashboard (Tab)",
    contexts: ["action"]
  });

  chrome.contextMenus.create({
    id: "taxsoln-open-window",
    title: "🪟 Open in Standalone App Window",
    contexts: ["action"]
  });

  if (chrome.sidePanel) {
    chrome.contextMenus.create({
      id: "taxsoln-open-sidepanel",
      title: "📑 Open in Chrome Side Panel",
      contexts: ["action"]
    });
  }

  chrome.contextMenus.create({
    id: "taxsoln-open-live",
    title: "⚡ Open Live Server (localhost:5173)",
    contexts: ["action"]
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === "taxsoln-open-tab") {
    await launchTaxSoln();
  } else if (info.menuItemId === "taxsoln-open-window") {
    await launchTaxSoln({ forceWindow: true });
  } else if (info.menuItemId === "taxsoln-open-sidepanel" && chrome.sidePanel && tab?.id) {
    await chrome.sidePanel.open({ tabId: tab.id });
  } else if (info.menuItemId === "taxsoln-open-live") {
    await launchTaxSoln({ forceDev: true });
  }
});
