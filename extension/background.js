
/**
 * BookEZ AI Copilot
 * Manifest V3 Background Service Worker
 *
 * Features:
 * - Chrome Side Panel
 * - FinEZ Login Detection
 * - Active Tab Detection
 * - Page Context
 * - User-Approved Navigation
 * - Secure Account Automation Routing
 *
 * Account Automation:
 * - START_ACCOUNT_CREATION
 * - FILL_ACCOUNT_FORM
 * - SAVE_ACCOUNT_FORM
 *
 * Security:
 * - Approved FinEZ origins only
 * - Authenticated active tab required
 * - Explicit user approval required
 * - Separate Save confirmation required
 * - Additional Live Save confirmation
 * - No direct API/database writes
 * - No arbitrary JavaScript execution
 */

// -----------------------------------------
// CONFIGURATION
// -----------------------------------------

const LOCAL_DEV_URL = "http://localhost:5173";

const APPROVED_WEBSITES = {
  finez_uat: {
    name: "FinEZ UAT",
    url: "https://finezuat.nexorax.in/"
  },
  finez_live: {
    name: "FinEZ Live",
    url: "https://finez.nexorax.in/"
  }
};

const STATUS_PREFIX = "FINZ_LOGIN_STATUS_";
const CONTEXT_PREFIX = "FINZ_PAGE_CONTEXT_";

const ALLOWED_EXTERNAL_ORIGINS = [
  "http://localhost:5173",
  "http://127.0.0.1:5173"
];

const ACCOUNT_TYPES = [
  "Cash",
  "Bank",
  "Sale",
  "Purchase",
  "Customer",
  "Vendor",
  "Income",
  "Expense",
  "Asset",
  "Liability",
  "Tds",
  "Equity",
  "Transporter",
  "Customer/Vendor",
  "Taxes"
];

const ACCOUNT_FIELD_LIMITS = {
  accountName: 120,
  accountType: 30,
  accountMobile: 20,
  accountEmail: 254,
  accountCreditLimit: 30,
  accountAddress: 500,
  state: 120,
  city: 120,
  gstNumber: 30,
  linkedProduct: 150
};

const ACCOUNT_AUTOMATION_MESSAGE_TYPE =
  "BOOKEZ_ACCOUNT_AUTOMATION_COMMAND";

const ACCOUNT_AUTOMATION_COMMANDS = [
  "START_ACCOUNT_CREATION",
  "FILL_ACCOUNT_FORM",
  "SAVE_ACCOUNT_FORM"
];

// -----------------------------------------
// STORAGE HELPERS
// -----------------------------------------

function getStatusKey(tabId) {
  return `${STATUS_PREFIX}${tabId}`;
}

function getContextKey(tabId) {
  return `${CONTEXT_PREFIX}${tabId}`;
}

// -----------------------------------------
// APPROVED WEBSITE VALIDATION
// -----------------------------------------

function isApprovedFinEZTab(tab) {
  if (!tab?.url) return false;

  try {
    const url = new URL(tab.url);

    return Object.values(APPROVED_WEBSITES).some(
      website =>
        url.origin === new URL(website.url).origin
    );
  } catch {
    return false;
  }
}

function getWebsiteId(url) {
  try {
    const origin = new URL(url).origin;

    if (
      origin ===
      new URL(APPROVED_WEBSITES.finez_uat.url).origin
    ) {
      return "finez_uat";
    }

    if (
      origin ===
      new URL(APPROVED_WEBSITES.finez_live.url).origin
    ) {
      return "finez_live";
    }
  } catch {
    return null;
  }

  return null;
}

// -----------------------------------------
// TRUSTED DASHBOARD VALIDATION
// -----------------------------------------

function isTrustedDashboardSender(sender) {
  const dashboardUrl =
    sender?.tab?.url || sender?.url;

  if (!dashboardUrl) return false;

  try {
    const origin = new URL(dashboardUrl).origin;

    const extensionOrigin = new URL(
      chrome.runtime.getURL("/")
    ).origin;

    return (
      ALLOWED_EXTERNAL_ORIGINS.includes(origin) ||
      origin === extensionOrigin
    );
  } catch {
    return false;
  }
}

async function getDashboardTabs() {
  return chrome.tabs.query({
    url: [
      "http://localhost:5173/*",
      "http://127.0.0.1:5173/*"
    ]
  });
}

// -----------------------------------------
// DASHBOARD EVENT BROADCAST
// -----------------------------------------

async function sendDashboardEvent(type, payload) {
  try {
    await chrome.runtime.sendMessage({
      type,
      payload
    });
  } catch (error) {
    if (
      !error.message?.includes(
        "Receiving end does not exist"
      )
    ) {
      console.warn(
        "[BookEZ] Side Panel event error:",
        error
      );
    }
  }

  try {
    const dashboardTabs = await getDashboardTabs();

    for (const appTab of dashboardTabs) {
      try {
        await chrome.tabs.sendMessage(appTab.id, {
          type,
          payload
        });
      } catch {
        // Dashboard content script may not be ready.
      }
    }
  } catch (error) {
    console.warn(
      "[BookEZ] Dashboard tab event error:",
      error
    );
  }
}

// -----------------------------------------
// DASHBOARD LAUNCH
// -----------------------------------------

async function probeUrl(url, timeoutMs = 800) {
  return new Promise(resolve => {
    const controller = new AbortController();

    const timeout = setTimeout(() => {
      controller.abort();
      resolve(false);
    }, timeoutMs);

    fetch(url, {
      method: "HEAD",
      signal: controller.signal
    })
      .then(response => {
        clearTimeout(timeout);
        resolve(response.ok || response.status < 500);
      })
      .catch(() => {
        clearTimeout(timeout);
        resolve(false);
      });
  });
}

async function launchBookEZ({
  forceWindow = false,
  forceDev = false
} = {}) {
  const extensionAppUrl =
    chrome.runtime.getURL("dist/index.html");

  let targetUrl = extensionAppUrl;

  if (forceDev) {
    targetUrl = LOCAL_DEV_URL;
  } else if (await probeUrl(LOCAL_DEV_URL)) {
    targetUrl = LOCAL_DEV_URL;
  }

  if (forceWindow) {
    await chrome.windows.create({
      url: targetUrl,
      type: "popup",
      width: 1366,
      height: 860,
      focused: true
    });

    return;
  }

  const tabs = await chrome.tabs.query({});

  const existingTab = tabs.find(tab =>
    tab.url?.startsWith(LOCAL_DEV_URL) ||
    tab.url?.startsWith(extensionAppUrl)
  );

  if (existingTab?.id) {
    await chrome.tabs.update(existingTab.id, {
      active: true
    });

    if (existingTab.windowId) {
      await chrome.windows.update(
        existingTab.windowId,
        { focused: true }
      );
    }

    return;
  }

  await chrome.tabs.create({
    url: targetUrl,
    active: true
  });
}

// -----------------------------------------
// SIDE PANEL
// -----------------------------------------

async function openBookEZSidePanel(tab) {
  if (!chrome.sidePanel || !tab?.id) {
    throw new Error(
      "Chrome Side Panel is not available."
    );
  }

  await chrome.sidePanel.open({
    tabId: tab.id
  });

  console.log(
    "[BookEZ] Side Panel opened for tab:",
    tab.id
  );
}

// -----------------------------------------
// USER-APPROVED NAVIGATION
// -----------------------------------------

async function openApprovedWebsite(websiteId) {
  const website = APPROVED_WEBSITES[websiteId];

  if (!website) {
    throw new Error("Website not approved.");
  }

  const tab = await chrome.tabs.create({
    url: website.url,
    active: true
  });

  if (!tab?.id) {
    throw new Error(
      "Chrome could not create the browser tab."
    );
  }

  return {
    success: true,
    message: `${website.name} opened successfully.`,
    tabId: tab.id,
    websiteId
  };
}

async function executeApprovedBrowserAction(
  message,
  sender
) {
  if (!isTrustedDashboardSender(sender)) {
    throw new Error(
      "Browser action request from an untrusted origin."
    );
  }

  const action = message?.action;

  if (
    !action ||
    action.type !== "OPEN_WEBSITE" ||
    typeof action.websiteId !== "string"
  ) {
    throw new Error(
      "Unsupported or invalid browser action."
    );
  }

  if (!APPROVED_WEBSITES[action.websiteId]) {
    throw new Error(
      "Requested website is not approved."
    );
  }

  console.log(
    `[BookEZ] User-approved navigation: ${action.websiteId}`
  );

  return openApprovedWebsite(action.websiteId);
}

// -----------------------------------------
// ACCOUNT DATA VALIDATION
// -----------------------------------------

function validateAccountRecord(account, index = 0) {
  if (
    !account ||
    typeof account !== "object" ||
    Array.isArray(account)
  ) {
    throw new Error(
      `Account ${index + 1}: Invalid account data.`
    );
  }

  const allowedFields = new Set(
    Object.keys(ACCOUNT_FIELD_LIMITS)
  );

  for (const field of Object.keys(account)) {
    if (!allowedFields.has(field)) {
      throw new Error(
        `Account ${index + 1}: Unsupported field "${field}".`
      );
    }
  }

  if (
    typeof account.accountName !== "string" ||
    !account.accountName.trim()
  ) {
    throw new Error(
      `Account ${index + 1}: Account Name is required.`
    );
  }

  if (account.accountName.trim().length > 120) {
    throw new Error(
      `Account ${index + 1}: Account Name is too long.`
    );
  }

  if (
    typeof account.accountType !== "string" ||
    !ACCOUNT_TYPES.includes(account.accountType.trim())
  ) {
    throw new Error(
      `Account ${index + 1}: Invalid Account Type.`
    );
  }

  const safeRecord = {
    accountName: account.accountName.trim(),
    accountType: account.accountType.trim()
  };

  for (const [field, maxLength] of Object.entries(
    ACCOUNT_FIELD_LIMITS
  )) {
    if (
      field === "accountName" ||
      field === "accountType"
    ) {
      continue;
    }

    if (
      account[field] === undefined ||
      account[field] === null
    ) {
      continue;
    }

    if (typeof account[field] !== "string") {
      throw new Error(
        `Account ${index + 1}: Invalid ${field}.`
      );
    }

    const value = account[field].trim();

    if (value.length > maxLength) {
      throw new Error(
        `Account ${index + 1}: ${field} exceeds ${maxLength} characters.`
      );
    }

    safeRecord[field] = value;
  }

  return safeRecord;
}

function validateAccountList(accounts) {
  if (
    !Array.isArray(accounts) ||
    accounts.length < 1 ||
    accounts.length > 20
  ) {
    throw new Error(
      "Provide between 1 and 20 account records."
    );
  }

  return accounts.map((account, index) =>
    validateAccountRecord(account, index)
  );
}

// -----------------------------------------
// DIAGNOSTIC & ERROR HELPERS
// -----------------------------------------

function createCodedError(code, message) {
  const cleanMessage = String(message || "").replace(/^(\[[A-Z0-9_]+\]\s*)+/, "");
  const err = new Error(`[${code}] ${cleanMessage}`);
  err.code = code;
  return err;
}

function extractErrorCode(error, fallbackCode = "EXTENSION_MESSAGE_FAILED") {
  if (error?.code) return error.code;
  const match = String(error?.message || "").match(/^\[([A-Z0-9_]+)\]/);
  return match ? match[1] : fallbackCode;
}

function logBackground(stage, details = {}) {
  console.log(`[BookEZ][Background] ${stage}:`, details);
}

// -----------------------------------------
// AUTHENTICATED ACTIVE FinEZ TAB
// -----------------------------------------

async function refreshLiveTabState(tabId, websiteId, requestId = null) {
  let liveResponse;

  try {
    liveResponse = await chrome.tabs.sendMessage(tabId, {
      type: "BOOKEZ_GET_LIVE_PAGE_CONTEXT",
      requestId
    });
  } catch (error) {
    throw createCodedError(
      "EXTENSION_MESSAGE_FAILED",
      `Could not reach FinEZ content script (${error.message}). Please refresh the FinEZ tab and try again.`
    );
  }

  if (!liveResponse?.success || !liveResponse.context) {
    throw createCodedError(
      "PAGE_CONTEXT_STALE",
      "FinEZ tab did not return live page context. Please refresh the FinEZ page."
    );
  }

  const savedStatus = await saveLoginStatus(tabId, {
    websiteId,
    status: liveResponse.status || "UNKNOWN"
  });

  const savedContext = await savePageContext(tabId, liveResponse.context);

  logBackground("Refreshed live tab state", {
    requestId,
    tabId,
    websiteId,
    status: savedStatus.status,
    screen: savedContext.screen,
    addAccountAvailable: savedContext.addAccountAvailable,
    detectedAt: savedContext.detectedAt
  });

  await broadcastActiveFinEZTab();

  return {
    loginRecord: savedStatus,
    pageContext: savedContext
  };
}

async function getAuthenticatedActiveFinEZTab({
  tabId,
  websiteId,
  requestId = null
}) {
  if (!Number.isInteger(tabId)) {
    throw createCodedError("ACTIVE_TAB_MISMATCH", "Invalid FinEZ tab ID.");
  }

  if (!APPROVED_WEBSITES[websiteId]) {
    throw createCodedError("AUTHENTICATION_NOT_CONFIRMED", "Unapproved FinEZ environment.");
  }

  const [activeTab] = await chrome.tabs.query({
    active: true,
    lastFocusedWindow: true
  });

  if (!activeTab?.id || activeTab.id !== tabId) {
    throw createCodedError(
      "ACTIVE_TAB_MISMATCH",
      `The approved FinEZ tab (tabId=${tabId}) is no longer active (activeTabId=${activeTab?.id || "none"}). Please select the same FinEZ tab.`
    );
  }

  const tab = await chrome.tabs.get(tabId);

  if (!isApprovedFinEZTab(tab)) {
    throw createCodedError("AUTHENTICATION_NOT_CONFIRMED", "Unapproved FinEZ tab.");
  }

  const actualWebsiteId = getWebsiteId(tab.url);

  if (actualWebsiteId !== websiteId) {
    throw createCodedError("ACTIVE_TAB_MISMATCH", "FinEZ environment mismatch.");
  }

  const stored = await chrome.storage.session.get([
    getStatusKey(tabId),
    getContextKey(tabId)
  ]);

  let loginRecord = stored[getStatusKey(tabId)];
  let pageContext = stored[getContextKey(tabId)];

  let needsLiveRefresh = false;

  if (loginRecord?.status !== "AUTHENTICATED" || !pageContext?.pageUrl) {
    needsLiveRefresh = true;
  } else {
    try {
      const currentUrl = new URL(tab.url);
      const contextUrl = new URL(pageContext.pageUrl);
      const isAgeStale = Date.now() - (pageContext.detectedAt || 0) > 10000;
      if (
        currentUrl.origin !== contextUrl.origin ||
        currentUrl.pathname !== contextUrl.pathname ||
        isAgeStale
      ) {
        needsLiveRefresh = true;
      }
    } catch {
      needsLiveRefresh = true;
    }
  }

  if (needsLiveRefresh) {
    const refreshed = await refreshLiveTabState(tabId, websiteId, requestId);
    loginRecord = refreshed.loginRecord;
    pageContext = refreshed.pageContext;
  }

  if (loginRecord?.status !== "AUTHENTICATED") {
    throw createCodedError(
      "AUTHENTICATION_NOT_CONFIRMED",
      "FinEZ login is not authenticated. Please log in first."
    );
  }

  if (loginRecord.websiteId !== websiteId) {
    throw createCodedError("AUTHENTICATION_NOT_CONFIRMED", "Login environment mismatch.");
  }

  if (!pageContext?.pageUrl) {
    throw createCodedError(
      "PAGE_CONTEXT_STALE",
      "FinEZ page context is not available. Refresh the FinEZ page."
    );
  }

  let currentUrl;
  let contextUrl;

  try {
    currentUrl = new URL(tab.url);
    contextUrl = new URL(pageContext.pageUrl);
  } catch {
    throw createCodedError("PAGE_CONTEXT_STALE", "Invalid FinEZ page context.");
  }

  if (
    currentUrl.origin !== contextUrl.origin ||
    currentUrl.pathname !== contextUrl.pathname
  ) {
    throw createCodedError(
      "PAGE_CONTEXT_STALE",
      "Page context is outdated. Refresh the FinEZ page."
    );
  }

  return {
    tab,
    websiteId,
    pageContext
  };
}

// -----------------------------------------
// SECURE ACCOUNT AUTOMATION ROUTING
// -----------------------------------------

/**
 * Dashboard -> Background:
 * message.type = one of the three fixed commands
 *
 * Background -> Content Script:
 * message.type = BOOKEZ_ACCOUNT_AUTOMATION_COMMAND
 * message.command = one of the three fixed commands
 */

async function executeAccountAutomationCommand(
  message,
  sender
) {
  const requestId = message?.requestId || null;

  // 1. Trusted dashboard validation
  if (!isTrustedDashboardSender(sender)) {
    throw createCodedError(
      "EXTENSION_MESSAGE_FAILED",
      "Account automation request from an untrusted dashboard."
    );
  }

  // 2. Read command from incoming message.type
  const command = message?.type;

  if (
    !ACCOUNT_AUTOMATION_COMMANDS.includes(command)
  ) {
    throw createCodedError(
      "EXTENSION_MESSAGE_FAILED",
      `Unsupported account automation command: ${String(command)}`
    );
  }

  // 3. Explicit user approval
  if (message.userApproved !== true) {
    throw new Error(
      "Explicit user approval is required."
    );
  }

  // 4. Proposal ID validation
  const proposalId = message.proposalId;

  if (
    typeof proposalId !== "string" ||
    !proposalId.trim() ||
    proposalId.length > 100
  ) {
    throw new Error("Invalid account proposal ID.");
  }

  logBackground("Executing automation command", {
    command,
    requestId,
    proposalId,
    tabId: message.tabId,
    websiteId: message.websiteId
  });

  // 5. Authenticated active FinEZ tab
  let {
    tab,
    websiteId,
    pageContext
  } = await getAuthenticatedActiveFinEZTab({
    tabId: message.tabId,
    websiteId: message.websiteId,
    requestId
  });

  let safePayload = {};

  // -----------------------------------------
  // START ACCOUNT CREATION
  // -----------------------------------------

  if (command === "START_ACCOUNT_CREATION") {
    if (pageContext.screen !== "ACCOUNT_LIST" || pageContext.addAccountAvailable !== true) {
      const refreshed = await refreshLiveTabState(tab.id, websiteId, requestId);
      pageContext = refreshed.pageContext;
    }

    if (pageContext.screen !== "ACCOUNT_LIST") {
      logBackground("ACCOUNT_SCREEN_NOT_DETECTED", {
        command,
        requestId,
        proposalId,
        tabId: tab.id,
        websiteId,
        url: tab.url,
        detectedScreen: pageContext.screen,
        detectedAt: pageContext.detectedAt,
        tableHeaders: pageContext.tableHeaders,
        addAccountAvailable: pageContext.addAccountAvailable
      });

      throw createCodedError(
        "ACCOUNT_SCREEN_NOT_DETECTED",
        `Please open BookEZ Master > Account before starting account creation. (Detected screen: ${pageContext.screen})`
      );
    }

    if (pageContext.addAccountAvailable !== true) {
      logBackground("ADD_ACCOUNT_BUTTON_NOT_FOUND", {
        command,
        requestId,
        proposalId,
        tabId: tab.id,
        websiteId,
        url: tab.url,
        detectedScreen: pageContext.screen
      });

      throw createCodedError(
        "ADD_ACCOUNT_BUTTON_NOT_FOUND",
        "Add Account button was not detected on the current page."
      );
    }

    const accounts = validateAccountList(
      message.accounts || [message.account]
    );

    // Current MVP supports exactly one account.
    if (accounts.length !== 1) {
      throw new Error(
        "Currently, one account can be created per approval workflow."
      );
    }

    safePayload = {
      account: accounts[0],
      accountIndex: 0
    };
  }

  // -----------------------------------------
  // FILL ACCOUNT FORM
  // -----------------------------------------

  if (command === "FILL_ACCOUNT_FORM") {
    if (pageContext.screen !== "ACCOUNT_FORM") {
      const refreshed = await refreshLiveTabState(tab.id, websiteId, requestId);
      pageContext = refreshed.pageContext;
    }

    if (pageContext.screen !== "ACCOUNT_FORM") {
      throw createCodedError(
        "ACCOUNT_FORM_NOT_DETECTED",
        `Account form is not open (detected screen: ${pageContext.screen}). Start the account creation workflow first.`
      );
    }

    const account = validateAccountRecord(
      message.account
    );

    safePayload = {
      account,
      accountIndex: 0
    };
  }

  // -----------------------------------------
  // SAVE ACCOUNT FORM
  // -----------------------------------------

  if (command === "SAVE_ACCOUNT_FORM") {
    if (pageContext.screen !== "ACCOUNT_FORM") {
      const refreshed = await refreshLiveTabState(tab.id, websiteId, requestId);
      pageContext = refreshed.pageContext;
    }

    if (pageContext.screen !== "ACCOUNT_FORM") {
      throw createCodedError(
        "ACCOUNT_FORM_NOT_DETECTED",
        `Account form is not open (detected screen: ${pageContext.screen}). Cannot save.`
      );
    }

    if (message.saveConfirmed !== true) {
      throw new Error(
        "Separate Save confirmation is required."
      );
    }

    // Live requires an additional confirmation.
    if (
      websiteId === "finez_live" &&
      message.liveConfirmed !== true
    ) {
      throw new Error(
        "FinEZ Live requires explicit Live Save confirmation."
      );
    }

    safePayload = {
      accountIndex: 0,
      saveConfirmed: true,
      liveConfirmed: websiteId === "finez_live"
    };
  }

  // -----------------------------------------
  // BUILD CONTENT SCRIPT MESSAGE
  // -----------------------------------------

  const commandMessage = {
    type: ACCOUNT_AUTOMATION_MESSAGE_TYPE,
    command,
    requestId,
    websiteId,
    proposalId,
    ...safePayload
  };

  logBackground("Forwarding automation command to FinEZ tab", {
    command: commandMessage.command,
    requestId,
    proposalId,
    tabId: tab.id,
    websiteId,
    url: tab.url,
    detectedScreen: pageContext.screen,
    detectedAt: pageContext.detectedAt
  });

  // -----------------------------------------
  // SEND TO CONTENT SCRIPT
  // -----------------------------------------

  let response;
  try {
    response = await chrome.tabs.sendMessage(
      tab.id,
      commandMessage
    );
  } catch (error) {
    throw createCodedError(
      "EXTENSION_MESSAGE_FAILED",
      `Failed to message FinEZ automation script (${error.message}). Please refresh the FinEZ tab.`
    );
  }

  if (!response || response.success !== true) {
    const code = response?.errorCode || "ACCOUNT_AUTOMATION_FAILED";
    throw createCodedError(
      code,
      response?.message ||
      "Account automation content script did not confirm the command."
    );
  }

  // -----------------------------------------
  // SAVE VERIFICATION
  // -----------------------------------------

  if (
    command === "SAVE_ACCOUNT_FORM" &&
    response.verified !== true
  ) {
    throw new Error(
      "Save verification failed. Please check the Account Master list manually."
    );
  }

  logBackground("Account automation completed", {
    command,
    requestId,
    proposalId,
    tabId: tab.id,
    websiteId,
    verified: command === "SAVE_ACCOUNT_FORM" ? response.verified === true : false
  });

  return {
    success: true,
    command,
    requestId,
    websiteId,
    tabId: tab.id,
    verified:
      command === "SAVE_ACCOUNT_FORM"
        ? response.verified === true
        : false,
    result: response
  };
}

// -----------------------------------------
// LOGIN STATUS STORAGE
// -----------------------------------------

async function saveLoginStatus(tabId, data) {
  const record = {
    ...data,
    tabId,
    updatedAt: Date.now()
  };

  await chrome.storage.session.set({
    [getStatusKey(tabId)]: record
  });

  return record;
}

async function getLoginStatuses() {
  const tabs = await chrome.tabs.query({});
  const stored = await chrome.storage.session.get(null);

  const results = [];

  for (const tab of tabs) {
    if (!isApprovedFinEZTab(tab)) continue;

    const websiteId = getWebsiteId(tab.url);
    const saved = stored[getStatusKey(tab.id)];

    if (!websiteId) continue;

    results.push({
      tabId: tab.id,
      websiteId,
      name: APPROVED_WEBSITES[websiteId].name,
      status: saved?.status || "UNKNOWN",
      updatedAt: saved?.updatedAt || null,
      active: Boolean(tab.active)
    });
  }

  return results;
}

// -----------------------------------------
// PAGE CONTEXT STORAGE
// -----------------------------------------

async function savePageContext(tabId, context) {
  const safeContext = {
    screen: context.screen,
    screenLabel: context.screenLabel,
    heading: context.heading || null,
    pageUrl: context.pageUrl,

    tableHeaders: Array.isArray(context.tableHeaders)
      ? context.tableHeaders.slice(0, 12)
      : [],

    recordCount: Number.isInteger(context.recordCount)
      ? Math.max(0, context.recordCount)
      : 0,

    addAccountAvailable: Boolean(
      context.addAccountAvailable
    ),

    accountFormAvailable: Boolean(
      context.accountFormAvailable
    ),

    detectedAt: Date.now()
  };

  await chrome.storage.session.set({
    [getContextKey(tabId)]: safeContext
  });

  return safeContext;
}

// -----------------------------------------
// ACTIVE FinEZ TAB
// -----------------------------------------

async function getActiveFinEZTab() {
  const [tab] = await chrome.tabs.query({
    active: true,
    lastFocusedWindow: true
  });

  if (!tab?.id || !isApprovedFinEZTab(tab)) {
    return {
      success: true,
      activeTab: null
    };
  }

  const websiteId = getWebsiteId(tab.url);

  const stored = await chrome.storage.session.get([
    getStatusKey(tab.id),
    getContextKey(tab.id)
  ]);

  return {
    success: true,
    activeTab: {
      tabId: tab.id,
      websiteId,
      name: APPROVED_WEBSITES[websiteId].name,
      url: tab.url,
      status:
        stored[getStatusKey(tab.id)]?.status || "UNKNOWN",
      pageContext:
        stored[getContextKey(tab.id)] || null,
      active: true
    }
  };
}

async function broadcastActiveFinEZTab() {
  const result = await getActiveFinEZTab();

  await sendDashboardEvent(
    "BOOKEZ_ACTIVE_TAB_EVENT",
    result.activeTab
  );
}

// -----------------------------------------
// INTERNAL MESSAGE HANDLER
// -----------------------------------------

async function handleMessage(message, sender) {
  // -----------------------------------------
  // APPROVED BROWSER ACTION
  // -----------------------------------------

  if (
    message?.type === "EXECUTE_APPROVED_BROWSER_ACTION"
  ) {
    return executeApprovedBrowserAction(
      message,
      sender
    );
  }

  // -----------------------------------------
  // ACCOUNT AUTOMATION COMMANDS
  // -----------------------------------------

  if (
    ACCOUNT_AUTOMATION_COMMANDS.includes(message?.type)
  ) {
    return executeAccountAutomationCommand(
      message,
      sender
    );
  }

  // -----------------------------------------
  // LOGIN STATUS FROM FinEZ CONTENT SCRIPT
  // -----------------------------------------

  if (message?.type === "FINZ_LOGIN_STATUS_UPDATE") {
    const tabId = sender.tab?.id;

    if (!Number.isInteger(tabId)) {
      throw new Error(
        "Login status must originate from a browser tab."
      );
    }

    const tab = await chrome.tabs.get(tabId);

    if (!isApprovedFinEZTab(tab)) {
      throw new Error("Unapproved FinEZ tab.");
    }

    const websiteId = getWebsiteId(tab.url);

    if (!websiteId || message.websiteId !== websiteId) {
      throw new Error("Website identity mismatch.");
    }

    const allowedStatuses = [
      "LOGIN_REQUIRED",
      "AUTHENTICATED",
      "UNKNOWN"
    ];

    if (!allowedStatuses.includes(message.status)) {
      throw new Error("Invalid login status.");
    }

    const saved = await saveLoginStatus(tabId, {
      websiteId,
      status: message.status
    });

    await sendDashboardEvent(
      "BOOKEZ_LOGIN_STATUS_EVENT",
      {
        tabId,
        websiteId,
        name: APPROVED_WEBSITES[websiteId].name,
        status: saved.status,
        updatedAt: saved.updatedAt,
        active: Boolean(tab.active)
      }
    );

    await broadcastActiveFinEZTab();

    return {
      success: true,
      status: message.status
    };
  }

  // -----------------------------------------
  // PAGE CONTEXT FROM FinEZ CONTENT SCRIPT
  // -----------------------------------------

  if (message?.type === "FINZ_PAGE_CONTEXT_UPDATE") {
    const tabId = sender.tab?.id;

    if (!Number.isInteger(tabId)) {
      throw new Error(
        "Page context must originate from a browser tab."
      );
    }

    const tab = await chrome.tabs.get(tabId);

    if (!isApprovedFinEZTab(tab)) {
      throw new Error("Unapproved FinEZ tab.");
    }

    const websiteId = getWebsiteId(tab.url);

    if (!websiteId || message.websiteId !== websiteId) {
      throw new Error("Website identity mismatch.");
    }

    const context = message.context;

    const allowedScreens = [
      "ACCOUNT_LIST",
      "ACCOUNT_FORM",
      "MASTER",
      "OTHER"
    ];

    if (
      !context ||
      !allowedScreens.includes(context.screen) ||
      typeof context.pageUrl !== "string" ||
      !Array.isArray(context.tableHeaders)
    ) {
      throw new Error("Invalid page context.");
    }

    let pageOrigin;
    let tabOrigin;

    try {
      pageOrigin = new URL(context.pageUrl).origin;
      tabOrigin = new URL(tab.url).origin;
    } catch {
      throw new Error("Invalid page context URL.");
    }

    if (pageOrigin !== tabOrigin) {
      throw new Error("Page context origin mismatch.");
    }

    await savePageContext(tabId, context);
    await broadcastActiveFinEZTab();

    return {
      success: true,
      screen: context.screen
    };
  }

  // -----------------------------------------
  // INITIAL DASHBOARD STATUS REQUEST
  // -----------------------------------------

  if (message?.type === "GET_FINZ_LOGIN_STATUS") {
    if (!isTrustedDashboardSender(sender)) {
      throw new Error("Untrusted dashboard origin.");
    }

    return {
      success: true,
      tabs: await getLoginStatuses()
    };
  }

  // -----------------------------------------
  // INITIAL ACTIVE TAB REQUEST
  // -----------------------------------------

  if (message?.type === "GET_ACTIVE_FINZ_TAB") {
    if (!isTrustedDashboardSender(sender)) {
      throw new Error("Untrusted dashboard origin.");
    }

    return getActiveFinEZTab();
  }

  throw new Error("Unsupported message.");
}

// -----------------------------------------
// INTERNAL MESSAGE LISTENER
// -----------------------------------------

chrome.runtime.onMessage.addListener(
  (message, sender, sendResponse) => {
    handleMessage(message, sender)
      .then(result => {
        sendResponse(result);
      })
      .catch(error => {
        const errorCode = extractErrorCode(error);
        console.error("[BookEZ][Background] Internal message failed:", {
          type: message?.type || null,
          requestId: message?.requestId || null,
          errorCode,
          message: error.message
        });

        sendResponse({
          success: false,
          errorCode,
          requestId: message?.requestId || null,
          message:
            error.message || "Request failed."
        });
      });

    return true;
  }
);

// -----------------------------------------
// EXTERNAL MESSAGE LISTENER
// -----------------------------------------

chrome.runtime.onMessageExternal.addListener(
  (message, sender, sendResponse) => {
    let senderOrigin = "";

    try {
      senderOrigin = new URL(
        sender.url || ""
      ).origin;
    } catch {
      senderOrigin = "";
    }

    if (
      !ALLOWED_EXTERNAL_ORIGINS.includes(senderOrigin)
    ) {
      sendResponse({
        success: false,
        errorCode: "BRIDGE_MESSAGE_REJECTED",
        requestId: message?.requestId || null,
        message: "External origin not allowed."
      });

      return false;
    }

    handleMessage(message, sender)
      .then(result => {
        sendResponse(result);
      })
      .catch(error => {
        const errorCode = extractErrorCode(error);
        console.error(
          "[BookEZ][Background] External message failed:",
          {
            type: message?.type || null,
            requestId: message?.requestId || null,
            senderOrigin,
            errorCode,
            message: error.message
          }
        );

        sendResponse({
          success: false,
          errorCode,
          requestId: message?.requestId || null,
          message:
            error.message || "Request failed."
        });
      });

    return true;
  }
);

// -----------------------------------------
// ACTIVE TAB EVENTS
// -----------------------------------------

chrome.tabs.onActivated.addListener(() => {
  broadcastActiveFinEZTab().catch(console.error);
});

chrome.windows.onFocusChanged.addListener(windowId => {
  if (windowId === chrome.windows.WINDOW_ID_NONE) {
    sendDashboardEvent(
      "BOOKEZ_ACTIVE_TAB_EVENT",
      null
    ).catch(console.error);

    return;
  }

  broadcastActiveFinEZTab().catch(console.error);
});

// -----------------------------------------
// TAB LIFECYCLE
// -----------------------------------------

chrome.tabs.onUpdated.addListener(
  async (tabId, changeInfo, tab) => {
    if (changeInfo.status === "loading") {
      await chrome.storage.session.remove([
        getStatusKey(tabId),
        getContextKey(tabId)
      ]);

      if (tab.active) {
        await broadcastActiveFinEZTab();
      }
      return;
    }

    // SPA route change (history.pushState / replaceState):
    // Clear stale page context without wiping authenticated login status.
    if (changeInfo.url) {
      await chrome.storage.session.remove([getContextKey(tabId)]);

      if (tab.active) {
        await broadcastActiveFinEZTab();
      }
    }
  }
);

chrome.tabs.onRemoved.addListener(async tabId => {
  await chrome.storage.session.remove([
    getStatusKey(tabId),
    getContextKey(tabId)
  ]);

  await broadcastActiveFinEZTab();
});

// -----------------------------------------
// TOOLBAR CLICK -> SIDE PANEL
// -----------------------------------------

chrome.action.onClicked.addListener(async tab => {
  try {
    await openBookEZSidePanel(tab);
  } catch (error) {
    console.error(
      "[BookEZ] Side Panel launch failed:",
      error
    );
  }
});

// -----------------------------------------
// INSTALLATION + CONTEXT MENUS
// -----------------------------------------

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: "bookez-open-tab",
      title: "Open BookEZ Dashboard (Tab)",
      contexts: ["action"]
    });

    chrome.contextMenus.create({
      id: "bookez-open-window",
      title: "Open in Standalone App Window",
      contexts: ["action"]
    });

    if (chrome.sidePanel) {
      chrome.contextMenus.create({
        id: "bookez-open-sidepanel",
        title: "Open in Chrome Side Panel",
        contexts: ["action"]
      });
    }

    chrome.contextMenus.create({
      id: "bookez-open-live",
      title: "Open Live Server (localhost:5173)",
      contexts: ["action"]
    });
  });
});

// -----------------------------------------
// CONTEXT MENU ACTIONS
// -----------------------------------------

chrome.contextMenus.onClicked.addListener(
  async (info, tab) => {
    try {
      if (info.menuItemId === "bookez-open-tab") {
        await launchBookEZ();

      } else if (
        info.menuItemId === "bookez-open-window"
      ) {
        await launchBookEZ({
          forceWindow: true
        });

      } else if (
        info.menuItemId === "bookez-open-sidepanel" &&
        chrome.sidePanel &&
        tab?.id
      ) {
        await openBookEZSidePanel(tab);

      } else if (
        info.menuItemId === "bookez-open-live"
      ) {
        await launchBookEZ({
          forceDev: true
        });
      }

    } catch (error) {
      console.error(
        "[BookEZ] Context menu action failed:",
        error
      );
    }
  }
);
