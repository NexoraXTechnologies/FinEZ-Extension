
/**
 * BookEZ AI Copilot
 * FinEZ Login + Account Screen Detector
 * Manifest V3 Content Script
 */

(() => {
  if (window.__BOOKEZ_LOGIN_DETECTOR__) return;
  window.__BOOKEZ_LOGIN_DETECTOR__ = true;

  const WEBSITE_ID =
    location.hostname === "finezuat.nexorax.in"
      ? "finez_uat"
      : location.hostname === "finez.nexorax.in"
        ? "finez_live"
        : null;

  if (!WEBSITE_ID) return;

  let lastStatus = null;
  let lastContextSignature = "";
  let debounceTimer = null;
  let lastUrl = location.href;

  const ACCOUNT_HEADERS = [
    "Account Code",
    "Name",
    "Type",
    "Mobile",
    "Email",
    "Actions"
  ];

  function normalizeText(value) {
    return String(value || "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  function normalizeHeader(value) {
    return String(value || "")
      .replace(/[↑↓▲▼⇅↕]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  function isVisible(element) {
    if (!(element instanceof Element)) return false;

    const style = getComputedStyle(element);
    if (
      style.display === "none" ||
      style.visibility === "hidden" ||
      Number(style.opacity) === 0
    ) {
      return false;
    }

    const rect = element.getBoundingClientRect();
    return (
      rect.width > 0 &&
      rect.height > 0 &&
      element.getClientRects().length > 0
    );
  }

  function getVisibleElements(selector, root = document) {
    return [...root.querySelectorAll(selector)].filter(isVisible);
  }

  function getVisiblePageText() {
    return (document.body?.innerText || "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  function detectLoginStatus() {
    const text = getVisiblePageText();

    if (!text || text.length < 10) return "UNKNOWN";

    const hasLoginHeading =
      text.includes("welcome to finez") ||
      text.includes("sign in to continue finez");

    const hasSendOtp = text.includes("send otp");

    const hasOtpVerification =
      text.includes("enter otp") ||
      text.includes("verify otp") ||
      text.includes("resend otp");

    if (
      (hasLoginHeading && hasSendOtp) ||
      hasOtpVerification
    ) {
      return "LOGIN_REQUIRED";
    }

    const hasLogout =
      /\blogout\b/.test(text) ||
      /\bsign out\b/.test(text) ||
      /\blog off\b/.test(text);

    const hasDashboard = /\bdashboard\b/.test(text);
    const hasBookEZ = /\bbookez\b/.test(text);

    const hasERPModule =
      /\baccounts?\b/.test(text) ||
      /\bgrns?\b/.test(text) ||
      /\bgoods receipt\b/.test(text) ||
      /\bvendors?\b/.test(text) ||
      /\breconciliation\b/.test(text);

    if (hasLogout) return "AUTHENTICATED";

    if (
      hasDashboard &&
      (hasBookEZ || hasERPModule)
    ) {
      return "AUTHENTICATED";
    }

    if (hasBookEZ && hasERPModule) {
      return "AUTHENTICATED";
    }

    return "UNKNOWN";
  }

  function sendExtensionMessage(message) {
    try {
      chrome.runtime.sendMessage(message, () => {
        void chrome.runtime.lastError;
      });
    } catch (error) {
      console.warn("[BookEZ][LoginDetector] Extension messaging failed:", error);
    }
  }

  function findAddAccountButton() {
    const byId = document.querySelector("#account-add-button");
    if (byId && isVisible(byId)) {
      return byId;
    }

    const candidates = getVisibleElements('button, [role="button"], a').filter(element => {
      const text = normalizeText(
        element.innerText ||
        element.textContent ||
        element.getAttribute("aria-label") ||
        element.getAttribute("title")
      ).replace(/^\+\s*/, "");

      return (
        text === "add account" ||
        text === "add new account" ||
        text === "create account"
      );
    });

    return candidates[0] || null;
  }

  function isAccountFormOpen() {
    const visibleInputs = getVisibleElements("input, textarea");
    const hasNameInput = visibleInputs.some(el => {
      const placeholder = normalizeText(el.getAttribute("placeholder"));
      return (
        placeholder === "enter account name" ||
        placeholder === "account name"
      );
    });

    if (hasNameInput) {
      return true;
    }

    // Fallback: check for a visible form/dialog with an "Account Name" label and a "Save" button
    const containers = getVisibleElements('form, [role="dialog"]');
    return containers.some(container => {
      const hasNameLabel = getVisibleElements("label, span, p, div", container).some(el => {
        if (el.children.length > 1) return false;
        const txt = normalizeText(el.innerText || el.textContent).replace(/\s*\*$/, "");
        return txt === "account name";
      });

      const hasSave = getVisibleElements('button, [role="button"]', container).some(btn =>
        normalizeText(btn.innerText || btn.textContent) === "save"
      );

      return hasNameLabel && hasSave;
    });
  }

  function reportStatus(force = false) {
    const status = detectLoginStatus();

    if (!force && status === lastStatus) return status;

    lastStatus = status;

    sendExtensionMessage({
      type: "FINZ_LOGIN_STATUS_UPDATE",
      websiteId: WEBSITE_ID,
      status
    });

    console.log("[BookEZ][LoginDetector] Login status reported:", {
      websiteId: WEBSITE_ID,
      status,
      url: location.origin + location.pathname
    });

    return status;
  }

  /**
   * Detect the current visible FinEZ screen.
   *
   * Only structural information is collected.
   * No account names, mobile numbers, emails,
   * input values, passwords or OTPs are collected.
   */
  function detectPageContext() {
    const headings = [
      ...document.querySelectorAll('h1, h2, h3, h4, [role="heading"]')
    ]
      .filter(el => isVisible(el))
      .map(el => (el.innerText || el.textContent || "").trim())
      .filter(Boolean);

    const normalizedHeadings = headings.map(normalizeText);
    const pageText = getVisiblePageText();

    const tables = getVisibleElements('table, [role="table"], [role="grid"]');

    const accountTable = tables.find(table => {
      const headers = getVisibleElements("th, [role='columnheader']", table).map(th =>
        normalizeHeader(th.innerText || th.textContent)
      );

      if (headers.length === 0) return false;

      const matchesLegacyHeaders = ACCOUNT_HEADERS.every(header =>
        headers.includes(normalizeHeader(header))
      );

      const hasCodeAndType =
        headers.some(h => h === "account code" || h.includes("account code")) &&
        headers.some(h => h === "type" || h === "account type");

      const hasNameAndContact =
        headers.some(h => h === "name" || h === "account name") &&
        headers.some(h => h === "mobile" || h === "email" || h === "actions" || h === "action");

      return matchesLegacyHeaders || hasCodeAndType || hasNameAndContact;
    });

    const visibleHeaders = accountTable
      ? getVisibleElements("th, [role='columnheader']", accountTable)
          .map(th => (th.innerText || th.textContent || "").trim())
          .filter(Boolean)
      : getVisibleElements("th, [role='columnheader']")
          .map(th => (th.innerText || th.textContent || "").trim())
          .filter(Boolean)
          .slice(0, 12);

    const normalizedVisibleHeaders = visibleHeaders.map(normalizeHeader);

    const accountHeading = normalizedHeadings.some(
      h => h === "account" || h === "accounts" || h === "account master"
    );

    const addAccountButton = findAddAccountButton();
    const accountFormAvailable = isAccountFormOpen();

    const hasPageAccountHeaders =
      (normalizedVisibleHeaders.includes("account code") || pageText.includes("account code")) &&
      (normalizedVisibleHeaders.includes("account type") ||
        normalizedVisibleHeaders.includes("type") ||
        /\baccount type\b/.test(pageText));

    let screen = "OTHER";
    let screenLabel = "Other Screen";

    if (accountFormAvailable) {
      screen = "ACCOUNT_FORM";
      screenLabel = "Add Account Form";
    } else if (
      (accountTable && (addAccountButton || accountHeading || hasPageAccountHeaders)) ||
      (accountHeading && Boolean(addAccountButton)) ||
      (hasPageAccountHeaders && Boolean(addAccountButton))
    ) {
      screen = "ACCOUNT_LIST";
      screenLabel = "Account List";
    } else if (
      normalizedHeadings.includes("master") &&
      pageText.includes("manage all bookez master data")
    ) {
      screen = "MASTER";
      screenLabel = "Master";
    }

    const recordCount = accountTable
      ? accountTable.querySelectorAll("tbody tr, [role='row']").length
      : 0;

    return {
      screen,
      screenLabel,
      heading:
        headings.find(h =>
          ["account", "accounts", "account master", "master"].includes(normalizeText(h))
        ) || null,
      pageUrl: location.origin + location.pathname,
      tableHeaders: visibleHeaders.slice(0, 12),
      recordCount,
      addAccountAvailable: Boolean(addAccountButton),
      accountFormAvailable,
      detectedAt: Date.now()
    };
  }

  function reportPageContext(force = false) {
    const context = detectPageContext();

    const signature = JSON.stringify({
      screen: context.screen,
      heading: context.heading,
      pageUrl: context.pageUrl,
      tableHeaders: context.tableHeaders,
      recordCount: context.recordCount,
      addAccountAvailable: context.addAccountAvailable,
      accountFormAvailable: context.accountFormAvailable
    });

    if (!force && signature === lastContextSignature) {
      return context;
    }

    lastContextSignature = signature;

    sendExtensionMessage({
      type: "FINZ_PAGE_CONTEXT_UPDATE",
      websiteId: WEBSITE_ID,
      context
    });

    console.log("[BookEZ][LoginDetector] Page context updated:", {
      websiteId: WEBSITE_ID,
      screen: context.screen,
      pageUrl: context.pageUrl,
      addAccountAvailable: context.addAccountAvailable,
      accountFormAvailable: context.accountFormAvailable,
      detectedAt: context.detectedAt
    });

    return context;
  }

  function runDetection(force = false) {
    reportStatus(force);
    reportPageContext(force);
  }

  function scheduleDetection(force = false) {
    clearTimeout(debounceTimer);

    debounceTimer = setTimeout(() => {
      runDetection(force);
    }, 350);
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message?.type !== "BOOKEZ_GET_LIVE_PAGE_CONTEXT") {
      return false;
    }

    if (sender.id !== chrome.runtime.id) {
      sendResponse({ success: false, message: "Untrusted sender." });
      return false;
    }

    const status = reportStatus(true);
    const context = reportPageContext(true);

    console.log("[BookEZ][LoginDetector] Live context requested by background:", {
      requestId: message.requestId || null,
      websiteId: WEBSITE_ID,
      status,
      screen: context.screen,
      addAccountAvailable: context.addAccountAvailable,
      accountFormAvailable: context.accountFormAvailable,
      detectedAt: context.detectedAt
    });

    sendResponse({
      success: true,
      websiteId: WEBSITE_ID,
      status,
      context
    });

    return false;
  });

  // Initial detection and delayed React rendering.
  runDetection(true);

  setTimeout(() => runDetection(true), 1500);
  setTimeout(() => runDetection(true), 4000);

  // Observe React / SPA DOM updates.
  const observer = new MutationObserver(() => {
    scheduleDetection();
  });

  function startObserver() {
    if (!document.body) {
      setTimeout(startObserver, 300);
      return;
    }

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });

    scheduleDetection(true);
  }

  startObserver();

  window.addEventListener("popstate", () => {
    scheduleDetection(true);
  });

  // Detect client-side URL changes (SPA pushState/replaceState).
  setInterval(() => {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      scheduleDetection(true);
    }
  }, 400);

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      scheduleDetection(true);
    }
  });

  console.log(
    `[BookEZ][LoginDetector] Initialized for ${WEBSITE_ID}`
  );
})();
