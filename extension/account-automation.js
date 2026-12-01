
/**
 * BookEZ AI Copilot
 * Account Master Browser Automation
 *
 * Manifest V3 Content Script
 *
 * Commands:
 * START_ACCOUNT_CREATION
 * FILL_ACCOUNT_FORM
 * SAVE_ACCOUNT_FORM
 *
 * Security:
 * - Approved FinEZ origins only
 * - No direct API calls
 * - No database writes
 * - No arbitrary JavaScript execution
 * - No password / OTP access
 * - Explicit approval required
 * - Live Save requires extra confirmation
 */

(() => {
  if (window.__BOOKEZ_ACCOUNT_AUTOMATION__) return;

  window.__BOOKEZ_ACCOUNT_AUTOMATION__ = true;

  // -----------------------------------------
  // CONFIGURATION
  // -----------------------------------------

  const APPROVED_ORIGINS = {
    finez_uat: "https://finezuat.nexorax.in",
    finez_live: "https://finez.nexorax.in"
  };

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

  const FIELD_LIMITS = {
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

  const FIELD_PLACEHOLDERS = {
    accountName: ["Enter Account Name", "Account Name"],
    accountMobile: ["Enter Mobile Number", "Enter Mobile", "Mobile Number"],
    accountEmail: ["Enter Email", "Email"],
    accountCreditLimit: ["Enter Credit Limit", "Credit Limit"],
    accountAddress: ["Enter Address", "Address"],
    gstNumber: ["Enter GST Number", "Enter GSTIN", "GST Number"]
  };

  const FIELD_LABELS = {
    accountName: ["account name", "name"],
    accountType: ["account type", "type"],
    accountMobile: ["mobile", "mobile number", "phone"],
    accountEmail: ["email", "email address"],
    accountCreditLimit: ["credit limit"],
    accountAddress: ["address"],
    state: ["state"],
    city: ["city"],
    gstNumber: ["gst number", "gstin", "gst no", "gst"],
    linkedProduct: ["linked product", "product"]
  };

  // Fallback FinEZ React Select IDs (dynamic label-based resolution runs first).
  const FALLBACK_SELECT_IDS = {
    accountType: "react-select-6-input",
    state: "react-select-7-input",
    city: "react-select-8-input",
    linkedProduct: "react-select-9-input"
  };

  let currentWebsiteId = null;
  let pendingProposal = null;
  let activeAccount = null;
  let automationBusy = false;

  // -----------------------------------------
  // DIAGNOSTIC & ERROR HELPERS
  // -----------------------------------------

  function createCodedError(code, message) {
    const cleanMessage = String(message || "").replace(/^(\[[A-Z0-9_]+\]\s*)+/, "");
    const err = new Error(`[${code}] ${cleanMessage}`);
    err.code = code;
    return err;
  }

  function logAutomation(stage, details = {}) {
    console.log(`[BookEZ][AccountAutomation] ${stage}:`, {
      websiteId: currentWebsiteId || getCurrentWebsiteId(),
      url: location.origin + location.pathname,
      ...details
    });
  }

  // -----------------------------------------
  // GENERAL HELPERS
  // -----------------------------------------

  const sleep = ms =>
    new Promise(resolve => setTimeout(resolve, ms));

  function normalizeText(value) {
    return String(value || "")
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

  function isDisabled(element) {
    if (!element) return true;
    if (
      element.disabled === true ||
      element.readOnly === true ||
      element.getAttribute("aria-disabled") === "true"
    ) {
      return true;
    }
    const controlWrapper = element.closest?.('[class*="-control" i]');
    if (controlWrapper) {
      if (
        controlWrapper.getAttribute("aria-disabled") === "true" ||
        /\bis-disabled\b/i.test(controlWrapper.className || "")
      ) {
        return true;
      }
      const ctrlStyle = getComputedStyle(controlWrapper);
      if (ctrlStyle.pointerEvents === "none") {
        return true;
      }
    }
    return false;
  }

  function getCurrentWebsiteId() {
    const origin = location.origin;

    for (const [websiteId, approvedOrigin] of Object.entries(
      APPROVED_ORIGINS
    )) {
      if (origin === approvedOrigin) {
        return websiteId;
      }
    }

    return null;
  }

  function validateWebsite(expectedWebsiteId) {
    const actualWebsiteId = getCurrentWebsiteId();

    if (!actualWebsiteId) {
      throw new Error(
        "This website is not approved for BookEZ automation."
      );
    }

    if (actualWebsiteId !== expectedWebsiteId) {
      throw new Error("FinEZ website identity mismatch.");
    }

    currentWebsiteId = actualWebsiteId;

    return actualWebsiteId;
  }

  function assertAuthenticatedPage() {
    const passwordInput = document.querySelector(
      'input[type="password"]'
    );

    if (passwordInput && isVisible(passwordInput)) {
      throw createCodedError(
        "AUTHENTICATION_NOT_CONFIRMED",
        "FinEZ login is required. Please log in first."
      );
    }

    const bodyText = normalizeText(
      document.body?.innerText
    );

    if (
      bodyText.includes("sign in to your account") ||
      bodyText.includes("login to continue")
    ) {
      throw createCodedError(
        "AUTHENTICATION_NOT_CONFIRMED",
        "FinEZ login is required. Please log in first."
      );
    }
  }

  function getVisibleElements(selector, root = document) {
    return [...root.querySelectorAll(selector)].filter(isVisible);
  }

  function isFormControlAvailable(element) {
    if (!(element instanceof Element)) return false;
    if (isVisible(element)) return true;

    // React Select sets opacity: 0 on its internal <input> (or uses a 2px DummyInput)
    // when a value is already selected or isSearchable={false}, while the -control is visible.
    const style = getComputedStyle(element);
    if (style.display === "none" || style.visibility === "hidden") {
      return false;
    }

    const isSelectControl =
      element.id?.startsWith("react-select-") ||
      element.getAttribute("role") === "combobox" ||
      Boolean(element.closest('[class*="-control" i], [class*="-container" i]'));

    if (!isSelectControl) return false;

    const controlRoot =
      element.closest('[class*="-control" i]') ||
      element.closest(
        '[class*="-container" i]:not([class*="input-container" i]):not([class*="value-container" i])'
      );

    return Boolean(controlRoot && isVisible(controlRoot));
  }

  function getVisibleFormControls(selector, root = document) {
    return [...root.querySelectorAll(selector)].filter(isFormControlAvailable);
  }

  async function waitFor(
    condition,
    timeout = 10000,
    interval = 200
  ) {
    const start = Date.now();

    while (Date.now() - start < timeout) {
      const result = condition();

      if (result) return result;

      await sleep(interval);
    }

    throw new Error(
      "Timed out while waiting for the FinEZ page."
    );
  }

  function getPageText() {
    return normalizeText(document.body?.innerText);
  }

  function normalizeHeader(value) {
    return String(value || "")
      .replace(/[↑↓▲▼⇅↕]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  // -----------------------------------------
  // ACCOUNT PAGE DETECTION
  // -----------------------------------------

  function findAccountNameInputs(root = document) {
    const placeholders = FIELD_PLACEHOLDERS.accountName.map(normalizeText);

    const byPlaceholder = getVisibleElements("input, textarea", root).filter(el =>
      placeholders.includes(normalizeText(el.getAttribute("placeholder")))
    );

    if (byPlaceholder.length > 0) {
      return byPlaceholder;
    }

    // Fallback: locate via visible "Account Name" label inside form/dialog
    const containers = getVisibleElements('form, [role="dialog"]', root);
    for (const container of containers) {
      const label = getVisibleElements("label, span, p, div", container).find(el => {
        if (el.children.length > 1) return false;
        return normalizeText(el.innerText || el.textContent).replace(/\s*\*$/, "") === "account name";
      });

      if (label) {
        if (label.htmlFor) {
          const target = document.getElementById(label.htmlFor);
          if (target && isVisible(target)) return [target];
        }

        const wrapper = label.parentElement;
        const input = wrapper && getVisibleElements('input:not([type="hidden"]), textarea', wrapper)[0];
        if (input) return [input];
      }
    }

    return [];
  }

  function isAccountFormOpen() {
    return findAccountNameInputs().length === 1;
  }

  function findAddAccountButton() {
    const byId = document.querySelector("#account-add-button");
    if (byId && isVisible(byId)) {
      return [byId];
    }

    return getVisibleElements(
      'button, [role="button"], a'
    ).filter(element => {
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
  }

  function isAccountListOpen() {
    if (isAccountFormOpen()) return false;

    const headers = getVisibleElements(
      "th, [role='columnheader']"
    ).map(element =>
      normalizeHeader(
        element.innerText || element.textContent
      )
    );

    const pageText = getPageText();

    const hasAccountCode =
      headers.some(h => h === "account code" || h.includes("account code")) ||
      pageText.includes("account code");

    const hasAccountType =
      headers.some(h => h === "account type" || h === "type") ||
      /\baccount type\b/.test(pageText);

    const hasNameAndContact =
      headers.some(h => h === "name" || h === "account name") &&
      headers.some(h => h === "mobile" || h === "email" || h === "actions" || h === "action");

    const hasAddButton = findAddAccountButton().length === 1;

    return (
      (hasAccountCode && hasAccountType) ||
      (hasAddButton && (hasNameAndContact || hasAccountCode || hasAccountType))
    );
  }

  // -----------------------------------------
  // PAGE CONTEXT REPORTING
  // -----------------------------------------

  async function reportPageContext(screen) {
    const headings = getVisibleElements(
      'h1, h2, h3, h4, [role="heading"]'
    );

    const tableHeaders = getVisibleElements(
      "th, [role='columnheader']"
    )
      .map(element =>
        (element.innerText || element.textContent).trim()
      )
      .filter(Boolean)
      .slice(0, 12);

    const rows = getVisibleElements(
      "tbody tr, [role='row']"
    );

    const addButtons = findAddAccountButton();
    const formOpen = isAccountFormOpen();

    const context = {
      screen,

      screenLabel:
        screen === "ACCOUNT_FORM"
          ? "Add Account Form"
          : screen === "ACCOUNT_LIST"
            ? "Account List"
            : "Other Screen",

      heading: headings[0]?.innerText?.trim() || null,
      pageUrl: location.origin + location.pathname,
      tableHeaders,
      recordCount: rows.length,

      addAccountAvailable: addButtons.length === 1,

      accountFormAvailable: formOpen,
      detectedAt: Date.now()
    };

    logAutomation("Reporting page context", {
      detectedScreen: context.screen,
      addAccountAvailable: context.addAccountAvailable,
      accountFormAvailable: context.accountFormAvailable,
      tableHeadersCount: context.tableHeaders.length
    });

    try {
      await chrome.runtime.sendMessage({
        type: "FINZ_PAGE_CONTEXT_UPDATE",
        websiteId: currentWebsiteId || getCurrentWebsiteId(),
        context
      });
    } catch (error) {
      console.warn(
        "[BookEZ][AccountAutomation] Page context reporting failed:",
        error
      );
    }

    return context;
  }

  // -----------------------------------------
  // ACCOUNT VALIDATION
  // -----------------------------------------

  function validateAccount(account) {
    if (
      !account ||
      typeof account !== "object" ||
      Array.isArray(account)
    ) {
      throw new Error("Invalid account record.");
    }

    for (const key of Object.keys(account)) {
      if (
        !Object.hasOwn(FIELD_LIMITS, key) &&
        key !== "dynamicFields"
      ) {
        throw new Error(
          `Unsupported account field: ${key}`
        );
      }
    }

    if (
      typeof account.accountName !== "string" ||
      !account.accountName.trim()
    ) {
      throw new Error("Account Name is required.");
    }

    if (
      account.accountName.trim().length >
      FIELD_LIMITS.accountName
    ) {
      throw new Error("Account Name is too long.");
    }

    if (
      typeof account.accountType !== "string" ||
      !ACCOUNT_TYPES.includes(account.accountType.trim())
    ) {
      throw new Error("Invalid Account Type.");
    }

    const safeAccount = {
      accountName: account.accountName.trim(),
      accountType: account.accountType.trim()
    };

    for (const [field, maxLength] of Object.entries(
      FIELD_LIMITS
    )) {
      if (
        field === "accountName" ||
        field === "accountType"
      ) {
        continue;
      }

      const rawValue = account[field];

      if (
        rawValue === undefined ||
        rawValue === null
      ) {
        continue;
      }

      let value = rawValue;

      // State and City may arrive as objects:
      // { code: "27", name: "Maharashtra" }
      if (
        (field === "state" || field === "city") &&
        typeof rawValue === "object" &&
        !Array.isArray(rawValue)
      ) {
        value = rawValue.name;
      }

      if (typeof value !== "string") {
        throw new Error(`Invalid value for ${field}.`);
      }

      value = value.trim();

      if (value.length > maxLength) {
        throw new Error(
          `${field} exceeds ${maxLength} characters.`
        );
      }

      if (value) {
        safeAccount[field] = value;
      }
    }

    // Empty dynamicFields is accepted.
    // Non-empty dynamic fields require explicit UI mapping.
    if (
      account.dynamicFields !== undefined &&
      account.dynamicFields !== null
    ) {
      if (
        typeof account.dynamicFields !== "object" ||
        Array.isArray(account.dynamicFields)
      ) {
        throw new Error("Invalid dynamicFields.");
      }

      if (Object.keys(account.dynamicFields).length > 0) {
        throw new Error(
          "Custom dynamic fields are not supported by this automation yet."
        );
      }
    }

    return safeAccount;
  }

  function accountsMatch(first, second) {
    const a = validateAccount(first);
    const b = validateAccount(second);

    const keys = new Set([
      ...Object.keys(a),
      ...Object.keys(b)
    ]);

    return [...keys].every(
      key => normalizeText(a[key]) === normalizeText(b[key])
    );
  }

  // -----------------------------------------
  // ADD ACCOUNT BUTTON
  // -----------------------------------------

  async function openAddAccountForm() {
    if (isAccountFormOpen()) {
      logAutomation("Add Account form already open");
      await reportPageContext("ACCOUNT_FORM");
      return;
    }

    if (!isAccountListOpen()) {
      throw createCodedError(
        "ACCOUNT_SCREEN_NOT_DETECTED",
        "Account List is not detected. Please open BookEZ Master > Account."
      );
    }

    const buttons = findAddAccountButton();

    logAutomation("Add Account button detection", {
      buttonDetectionCount: buttons.length
    });

    if (buttons.length !== 1) {
      throw createCodedError(
        "ADD_ACCOUNT_BUTTON_NOT_FOUND",
        `Add Account button was not uniquely identified. Found: ${buttons.length}`
      );
    }

    if (isDisabled(buttons[0])) {
      throw createCodedError(
        "ADD_ACCOUNT_BUTTON_NOT_FOUND",
        "Add Account button is disabled."
      );
    }

    buttons[0].click();

    try {
      await waitFor(() => isAccountFormOpen());
    } catch {
      throw createCodedError(
        "ACCOUNT_FORM_NOT_DETECTED",
        "Clicked Add Account, but the Account Form did not appear."
      );
    }

    logAutomation("Add Account form detected after click", {
      formDetectionResult: true
    });

    await reportPageContext("ACCOUNT_FORM");
  }

  // -----------------------------------------
  // FORM SCOPE
  // -----------------------------------------

  function getAccountFormScope() {
    const nameInput = findAccountNameInputs()[0];

    if (!nameInput) {
      throw createCodedError(
        "ACCOUNT_FORM_NOT_DETECTED",
        "Account Name field not found."
      );
    }

    const form = nameInput.closest("form");

    if (form) return form;

    const dialog = nameInput.closest('[role="dialog"]');

    if (dialog) return dialog;

    let current = nameInput.parentElement;

    while (current && current !== document.body) {
      const hasSave = getVisibleElements(
        'button, [role="button"]',
        current
      ).some(element =>
        normalizeText(
          element.innerText || element.textContent
        ) === "save"
      );

      const hasCancel = getVisibleElements(
        'button, [role="button"]',
        current
      ).some(element =>
        normalizeText(
          element.innerText || element.textContent
        ) === "cancel"
      );

      if (hasSave && hasCancel) {
        return current;
      }

      current = current.parentElement;
    }

    throw createCodedError(
      "ACCOUNT_FORM_NOT_DETECTED",
      "Could not safely identify the Add Account form container."
    );
  }

  function findFieldContainerByLabel(scope, labelVariants) {
    const normalizedTargets = labelVariants.map(normalizeText);
    const cleanLabelText = el =>
      normalizeText(el.innerText || el.textContent)
        .replace(/[\s*:]+$/g, "")
        .replace(/\s*\(required\)\s*$/i, "")
        .trim();

    const labelCandidates = getVisibleElements(
      "label, span, p, div, strong",
      scope
    ).filter(el => {
      const isLabelTag = el.tagName === "LABEL";
      if (!isLabelTag && el.children.length > 2) return false;
      const text = cleanLabelText(el);
      if (!text || text.length > 60) return false;
      return normalizedTargets.some(
        target => text === target || text.startsWith(`${target} `)
      );
    });

    // Prefer exact <label> matches over generic div/span matches
    labelCandidates.sort((a, b) => {
      const aExact = normalizedTargets.includes(cleanLabelText(a)) ? 0 : 1;
      const bExact = normalizedTargets.includes(cleanLabelText(b)) ? 0 : 1;
      if (aExact !== bExact) return aExact - bExact;
      return (a.tagName === "LABEL" ? 0 : 1) - (b.tagName === "LABEL" ? 0 : 1);
    });

    const findSingleControlIn = root => {
      if (!root) return null;
      const controls = getVisibleFormControls(
        'input:not([type="hidden"]), textarea, select, [role="combobox"]',
        root
      );
      const leafControls = controls.filter(
        el => !controls.some(other => other !== el && el.contains(other))
      );
      return leafControls.length === 1 ? leafControls[0] : null;
    };

    for (const label of labelCandidates) {
      if (label.tagName === "LABEL" && label.htmlFor) {
        const directTarget = document.getElementById(label.htmlFor);
        if (directTarget && isFormControlAvailable(directTarget)) {
          let common = label.parentElement;
          while (common && common !== document.body && !common.contains(directTarget)) {
            common = common.parentElement;
          }
          return {
            label,
            directTarget,
            container: common || label.parentElement
          };
        }
      }

      // Check adjacent sibling (e.g., <div><label>Account Type</label></div><div><Select /></div>)
      const siblingControl =
        findSingleControlIn(label.nextElementSibling) ||
        findSingleControlIn(label.parentElement?.nextElementSibling);
      if (siblingControl) {
        return {
          label,
          directTarget: siblingControl,
          container: siblingControl.closest("div") || label.parentElement?.parentElement || label.parentElement
        };
      }

      let container = label.parentElement;
      for (let depth = 0; depth < 5 && container && container !== scope.parentElement; depth++) {
        const single = findSingleControlIn(container);
        if (single) {
          return { label, directTarget: single, container };
        }
        container = container.parentElement;
      }
    }

    return null;
  }

  function collectFormFieldDiagnostics(scope) {
    const labels = getVisibleElements("label", scope)
      .map(el => (el.innerText || el.textContent || "").trim())
      .filter(Boolean)
      .slice(0, 15);

    const selectInputs = getVisibleFormControls(
      'input[id^="react-select-"], input[role="combobox"], select',
      scope
    ).map(el => ({
      id: el.id || null,
      tag: el.tagName,
      placeholder:
        el.closest("[class*='-control']")?.querySelector("[class*='placeholder']")?.textContent?.trim() ||
        el.getAttribute("placeholder") ||
        null
    }));

    return { labels, selectInputs };
  }

  // -----------------------------------------
  // INPUT HELPERS
  // -----------------------------------------

  function getNativeSetter(element) {
    if (element instanceof HTMLTextAreaElement) {
      return Object.getOwnPropertyDescriptor(
        HTMLTextAreaElement.prototype,
        "value"
      )?.set;
    }

    if (element instanceof HTMLInputElement) {
      return Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value"
      )?.set;
    }

    return null;
  }

  function setInputValue(element, value) {
    if (!element || !isVisible(element)) {
      throw new Error(
        "Required input field is unavailable."
      );
    }

    if (isDisabled(element)) {
      throw new Error(
        "Input field is disabled or read-only."
      );
    }

    const setter = getNativeSetter(element);

    if (!setter) {
      throw new Error(
        "Could not safely update input field."
      );
    }

    element.focus();
    setter.call(element, value);

    element.dispatchEvent(
      new Event("input", { bubbles: true })
    );

    element.dispatchEvent(
      new Event("change", { bubbles: true })
    );

    element.blur();

    if (element.value !== value) {
      throw new Error(
        `Could not verify entered value for ${element.placeholder || "input"}.`
      );
    }
  }

  function fillTextField(field, value) {
    if (value === undefined) return;

    const placeholders = (FIELD_PLACEHOLDERS[field] || []).map(normalizeText);
    const labelVariants = FIELD_LABELS[field] || [];

    if (placeholders.length === 0 && labelVariants.length === 0) {
      throw new Error(`Unsupported field: ${field}`);
    }

    const scope = getAccountFormScope();

    // Strategy 1: Case-insensitive placeholder match inside the form scope
    let elements = getVisibleElements("input, textarea", scope).filter(el =>
      placeholders.includes(normalizeText(el.getAttribute("placeholder")))
    );

    // Strategy 2: Label-based resolution inside the form scope
    if (elements.length !== 1 && labelVariants.length > 0) {
      const found = findFieldContainerByLabel(scope, labelVariants);
      if (found?.directTarget) {
        elements = [found.directTarget];
      }
    }

    if (elements.length !== 1) {
      const diag = collectFormFieldDiagnostics(scope);
      logAutomation("Text field selector failed", { field, foundCount: elements.length, ...diag });
      throw createCodedError(
        "FIELD_SELECTOR_NOT_FOUND",
        `${field} field was not uniquely identified (found ${elements.length}).`
      );
    }

    setInputValue(elements[0], value);
  }

  // -----------------------------------------
  // REACT SELECT & DROPDOWN HELPERS
  // -----------------------------------------

  function resolveDropdownControlRoot(input, fieldContainer = null) {
    if (!input) return fieldContainer || null;

    const isSingleControl = el =>
      Boolean(el) &&
      el.querySelectorAll('input[id^="react-select-"], [role="combobox"], select').length <= 1;

    // 1. Prefer the React Select "-control" element directly (never stop at input-container / value-container)
    const exactControl = input.closest('[class*="-control" i]');
    if (exactControl && isSingleControl(exactControl)) {
      return exactControl;
    }

    const genericControl = input.closest('[class*="control" i]');
    if (genericControl && isSingleControl(genericControl)) {
      return genericControl;
    }

    // 2. If inside a React Select container, walk to outer container (excluding input-container / value-container)
    const outerSelectContainer = input.closest(
      '[class*="-container" i]:not([class*="input-container" i]):not([class*="value-container" i])'
    );
    if (outerSelectContainer && isSingleControl(outerSelectContainer)) {
      return (
        outerSelectContainer.querySelector('[class*="-control" i]') ||
        outerSelectContainer
      );
    }

    // 3. Fallback to combobox wrapper or the scoped field container
    const combobox = input.closest('[role="combobox"]');
    if (combobox && isSingleControl(combobox)) {
      return combobox;
    }

    if (fieldContainer && isSingleControl(fieldContainer)) {
      return fieldContainer;
    }

    return input.parentElement;
  }

  function resolveOuterSelectContainer(input, control, fieldContainer = null) {
    return (
      input?.closest(
        '[class*="-container" i]:not([class*="input-container" i]):not([class*="value-container" i])'
      ) ||
      control?.parentElement ||
      fieldContainer ||
      control
    );
  }

  function findDropdownControl(field) {
    const scope = getAccountFormScope();
    const labelVariants = FIELD_LABELS[field];

    if (!labelVariants) {
      throw new Error(`Unsupported dropdown: ${field}`);
    }

    const buildControlDescriptor = (el, fieldContainer = null) => {
      if (!el) return null;
      if (el instanceof HTMLSelectElement) {
        return {
          kind: "select",
          input: el,
          control: el,
          container: fieldContainer || el.parentElement,
          fieldContainer: fieldContainer || el.parentElement
        };
      }
      const control = resolveDropdownControlRoot(el, fieldContainer);
      return {
        kind: el.id?.startsWith("react-select-") ? "react-select" : "combobox",
        input: el,
        control,
        container: resolveOuterSelectContainer(el, control, fieldContainer),
        fieldContainer: fieldContainer || control?.parentElement || null
      };
    };

    // Strategy 1: Resolve dynamically via associated <label> inside the active form scope
    const found = findFieldContainerByLabel(scope, labelVariants);
    if (found) {
      if (
        found.directTarget &&
        isFormControlAvailable(found.directTarget) &&
        (found.directTarget instanceof HTMLSelectElement ||
          found.directTarget.id?.startsWith("react-select-") ||
          found.directTarget.getAttribute("role") === "combobox" ||
          Boolean(found.directTarget.closest('[class*="-control" i], [class*="-container" i]')))
      ) {
        return buildControlDescriptor(found.directTarget, found.container);
      }

      if (found.container) {
        const nativeSelect = getVisibleElements("select", found.container)[0];
        if (nativeSelect) {
          return buildControlDescriptor(nativeSelect, found.container);
        }

        const selectInput = getVisibleFormControls(
          'input[id^="react-select-"][id$="-input"], input[role="combobox"], [role="combobox"], [class*="-control" i] input',
          found.container
        )[0];

        if (selectInput) {
          return buildControlDescriptor(selectInput, found.container);
        }
      }
    }

    // Strategy 2: Match React Select placeholder text or aria-label inside the form scope
    const controls = getVisibleElements('[class*="-control" i], [class*="-container" i]', scope);
    for (const candidate of controls) {
      const placeholderEl = candidate.querySelector('[class*="placeholder" i]');
      const placeholderText = normalizeText(placeholderEl?.innerText || placeholderEl?.textContent);
      if (
        placeholderText &&
        labelVariants.some(label => placeholderText.includes(label))
      ) {
        const input = getVisibleFormControls(
          'input[id^="react-select-"][id$="-input"], input[role="combobox"], [role="combobox"]',
          candidate
        )[0];
        if (input) {
          return buildControlDescriptor(input, candidate);
        }
      }
    }

    // Strategy 2B: Match combobox input aria-label / id / name or nearest label text
    const allSelectInputs = getVisibleFormControls(
      'input[id^="react-select-"][id$="-input"], input[role="combobox"], select',
      scope
    );
    for (const candidateInput of allSelectInputs) {
      const aria = normalizeText(
        candidateInput.getAttribute("aria-label") ||
        candidateInput.getAttribute("name") ||
        candidateInput.getAttribute("placeholder")
      );
      if (aria && labelVariants.some(label => aria.includes(label))) {
        return buildControlDescriptor(candidateInput);
      }
    }

    // Strategy 3: Fallback to legacy React Select ID if visible inside dialog or form
    const fallbackId = FALLBACK_SELECT_IDS[field];
    if (fallbackId) {
      const legacyInput = document.getElementById(fallbackId);
      const dialog = scope.closest('[role="dialog"]') || document.querySelector('[role="dialog"]');
      if (
        legacyInput &&
        isFormControlAvailable(legacyInput) &&
        (scope.contains(legacyInput) || (dialog && dialog.contains(legacyInput)))
      ) {
        return buildControlDescriptor(legacyInput);
      }
    }

    return null;
  }

  function findSelectInputInForm(field) {
    return findDropdownControl(field)?.input || null;
  }

  function getSelectControl(field) {
    if (!FIELD_LABELS[field]) {
      throw new Error(`Unsupported dropdown: ${field}`);
    }

    const controlInfo = findDropdownControl(field);

    if (!controlInfo?.input || !isFormControlAvailable(controlInfo.input)) {
      const scope = getAccountFormScope();
      const diag = collectFormFieldDiagnostics(scope);
      logAutomation("Dropdown selector failed", { field, ...diag });
      const labelsList = diag.labels.join(", ") || "none";
      const selectsList =
        diag.selectInputs
          .map(s => `${s.id || s.tag}${s.placeholder ? ` (${s.placeholder})` : ""}`)
          .join(", ") || "none";
      throw createCodedError(
        "FIELD_SELECTOR_NOT_FOUND",
        `${field} dropdown was not found. Labels: [${labelsList}]; Select inputs: [${selectsList}].`
      );
    }

    if (isDisabled(controlInfo.input)) {
      throw new Error(`${field} dropdown is disabled.`);
    }

    return controlInfo;
  }

  function getOpenDropdownOptions() {
    return getVisibleElements('[role="option"]')
      .filter(option => {
        const text = normalizeText(option.innerText || option.textContent);
        return Boolean(text) && !/^loading\b/.test(text);
      });
  }

  async function waitForMatchingOption(controlInfo, requestedValue) {
    const target = normalizeText(requestedValue);
    const { input } = controlInfo;

    const findMatches = () => {
      const options = getOpenDropdownOptions();
      return {
        options,
        matches: options.filter(option =>
          normalizeText(option.innerText || option.textContent) === target
        )
      };
    };

    // Wait up to 2.5s for async API options (e.g. statesMaster / citiesByStateCode) to render
    try {
      return await waitFor(() => {
        const res = findMatches();
        return res.matches.length > 0 ? res : null;
      }, 2500, 100);
    } catch {
      // If not visible yet and input supports typing/filtering (search= API / long list), type to filter
      if (input instanceof HTMLInputElement && !input.readOnly && !input.disabled) {
        const setter = getNativeSetter(input);
        if (setter) {
          logAutomation("Typing filter query into dropdown search input", {
            requestedValue,
            inputId: input.id || null
          });
          input.focus();
          setter.call(input, requestedValue);
          input.dispatchEvent(new Event("input", { bubbles: true }));

          try {
            return await waitFor(() => {
              const res = findMatches();
              return res.matches.length > 0 ? res : null;
            }, 4000, 120);
          } catch {
            return findMatches();
          }
        }
      }

      return findMatches();
    }
  }

  function isDropdownMenuOpen(input) {
    if (getOpenDropdownOptions().length > 0) return true;
    if (input?.getAttribute?.("aria-expanded") === "true") return true;
    return getVisibleElements('[role="listbox"], [class*="-menu" i]').length > 0;
  }

  async function openDropdown(controlInfo) {
    const { input, control } = controlInfo;

    if (isDisabled(input)) {
      throw new Error("Dropdown is disabled.");
    }

    input.focus();
    input.click();

    try {
      await waitFor(() => isDropdownMenuOpen(input), 600, 60);
      return;
    } catch {
      const trigger = control && isVisible(control) ? control : input;
      trigger.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
      input.focus();
      input.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "ArrowDown",
          bubbles: true
        })
      );
    }

    try {
      await waitFor(() => isDropdownMenuOpen(input), 1200, 80);
    } catch {
      // Some AsyncSelect components only render their menu once search text is typed;
      // allow waitForMatchingOption to type & wait for options.
    }
  }

  function extractNonPlaceholderControlText(root, labelVariants = []) {
    if (!root) return "";

    const excludedLabels = new Set(labelVariants.map(normalizeText));
    const clone = root.cloneNode(true);

    // Strip inputs, placeholders, labels, SVGs, indicators, and hidden nodes so only real selected label text remains
    clone
      .querySelectorAll(
        'input, textarea, select, label, svg, [class*="placeholder" i], [class*="indicator" i], [aria-hidden="true"]'
      )
      .forEach(node => node.remove());

    const text = normalizeText(clone.textContent);
    if (!text || excludedLabels.has(text)) {
      return "";
    }
    return text;
  }

  function inspectSelectedDropdownState(field, controlInfo) {
    const liveInfo = findDropdownControl(field) || controlInfo;
    const { kind, input, control, container, fieldContainer } = liveInfo;
    const labelVariants = FIELD_LABELS[field] || [];

    if (kind === "select" && input instanceof HTMLSelectElement) {
      const selectedOpt = input.options[input.selectedIndex];
      const text = normalizeText(selectedOpt?.textContent || input.value);
      return {
        value: text,
        placeholderVisible: false,
        menuOpen: false,
        sources: { selectText: text, selectValue: input.value }
      };
    }

    const searchRoot = control || container || fieldContainer || input?.parentElement;
    const rawControlText = normalizeText(searchRoot?.innerText || searchRoot?.textContent);
    const placeholderEl = searchRoot?.querySelector('[class*="placeholder" i]');
    const placeholderVisibleRaw = Boolean(
      placeholderEl && placeholderEl !== searchRoot && isVisible(placeholderEl)
    );
    const placeholderText = normalizeText(placeholderEl?.innerText || placeholderEl?.textContent);

    // 1. Standard or prefixed React Select singleValue element (case-insensitive class matching)
    let singleValueText = "";
    if (searchRoot) {
      const singleValueEls = [...searchRoot.querySelectorAll('[class*="single" i]')].filter(
        el =>
          isVisible(el) &&
          /single[-_]?value/i.test(el.className || "") &&
          !/placeholder/i.test(el.className || "")
      );
      if (singleValueEls.length > 0) {
        singleValueText = normalizeText(
          singleValueEls[0].innerText || singleValueEls[0].textContent
        );
      }
    }

    // Ignore stale placeholder markers if a real singleValue element is visibly rendered
    const placeholderVisible = placeholderVisibleRaw && !singleValueText;

    // 2. React Select valueContainer text (excluding input and placeholder)
    let valueContainerText = "";
    const valueContainer =
      searchRoot?.querySelector('[class*="valueContainer" i], [class*="value-container" i]') ||
      (searchRoot && /value[-_]?container/i.test(searchRoot.className || "") ? searchRoot : null);

    if (valueContainer && !placeholderVisible) {
      valueContainerText = extractNonPlaceholderControlText(valueContainer, labelVariants);
    }

    // 3. Control visible text excluding input, placeholder, icons, and indicators
    let controlText = "";
    if (control && !placeholderVisible) {
      controlText = extractNonPlaceholderControlText(control, labelVariants);
    }

    // 4. Scoped hidden input value (React Select with `name` prop renders `<input type="hidden">`)
    let hiddenInputValue = "";
    const hiddenRoot = container || fieldContainer || searchRoot;
    if (hiddenRoot) {
      const hiddenInputs = [...hiddenRoot.querySelectorAll('input[type="hidden"]')];
      for (const hidden of hiddenInputs) {
        const val = normalizeText(hidden.value);
        if (val) {
          hiddenInputValue = val;
          break;
        }
      }
    }

    // 5. Direct combobox input value (only for non-React-Select comboboxes when menu is closed,
    // never for React Select where typed search filter text stays in input.value before commit)
    const menuOpen = getOpenDropdownOptions().length > 0;
    const directInputValue = normalizeText(input?.value);
    const selectedOptionAria = [...document.querySelectorAll('[role="option"][aria-selected="true"]')]
      .map(el => normalizeText(el.innerText || el.textContent))
      .find(Boolean) || "";

    const candidates = [
      singleValueText,
      valueContainerText,
      controlText,
      !placeholderVisible ? hiddenInputValue : "",
      kind !== "react-select" && !menuOpen && !placeholderVisible && directInputValue !== placeholderText
        ? directInputValue
        : ""
    ].filter(v => v && (!placeholderVisible || v !== placeholderText));

    return {
      value: candidates[0] || "",
      candidates,
      placeholderVisible,
      menuOpen,
      sources: {
        singleValueText,
        valueContainerText,
        controlText,
        hiddenInputValue,
        directInputValue,
        selectedOptionAria,
        placeholderVisible,
        placeholderText,
        rawControlText,
        inputId: input?.id || null,
        controlClass: typeof control?.className === "string" ? control.className : null
      }
    };
  }

  async function selectReactOption(field, requestedValue) {
    if (!requestedValue) return;

    const controlInfo = getSelectControl(field);
    const target = normalizeText(requestedValue);

    const initialState = inspectSelectedDropdownState(field, controlInfo);
    if (
      !initialState.placeholderVisible &&
      (initialState.candidates?.includes(target) || initialState.value === target)
    ) {
      logAutomation("Dropdown already holds target value", {
        field,
        requestedValue,
        verifiedValue: initialState.value,
        sources: initialState.sources
      });
      return true;
    }

    logAutomation("Opening dropdown", {
      field,
      requestedValue,
      kind: controlInfo.kind,
      inputId: controlInfo.input?.id || null
    });

    if (controlInfo.kind === "select" && controlInfo.input instanceof HTMLSelectElement) {
      const selectEl = controlInfo.input;
      const matchingOption = [...selectEl.options].find(
        opt => normalizeText(opt.textContent) === target || normalizeText(opt.value) === target
      );
      if (!matchingOption) {
        const available = [...selectEl.options].map(o => o.textContent.trim()).filter(Boolean).slice(0, 30);
        throw new Error(
          `Option "${requestedValue}" not found in ${field}. Available options: ${available.join(", ") || "None"}`
        );
      }
      selectEl.value = matchingOption.value;
      selectEl.dispatchEvent(new Event("input", { bubbles: true }));
      selectEl.dispatchEvent(new Event("change", { bubbles: true }));

      const verifiedState = await waitFor(() => {
        const state = inspectSelectedDropdownState(field, controlInfo);
        return state.value === target ? state : null;
      }, 4000, 100);

      logAutomation("Native select verified", { field, selectedValue: verifiedState.value });
      return true;
    }

    await openDropdown(controlInfo);

    const { options, matches } = await waitForMatchingOption(controlInfo, requestedValue);

    if (matches.length !== 1) {
      const available = options
        .slice(0, 30)
        .map(option =>
          (option.innerText || option.textContent).trim()
        );

      controlInfo.input.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Escape",
          bubbles: true
        })
      );

      throw new Error(
        matches.length === 0
          ? `Option "${requestedValue}" not found in ${field}. Available options: ${available.join(", ") || "None"}`
          : `Multiple matching options found for "${requestedValue}" in ${field}.`
      );
    }

    const optionEl = matches[0];
    optionEl.scrollIntoView({ block: "nearest" });
    optionEl.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    if (optionEl.isConnected) {
      optionEl.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
      optionEl.click();
    }

    let lastObservedState = null;

    try {
      const verifiedState = await waitFor(() => {
        const state = inspectSelectedDropdownState(field, controlInfo);
        lastObservedState = state;
        const matched =
          !state.placeholderVisible &&
          (state.candidates?.includes(target) || state.value === target);
        return matched ? state : null;
      }, 5000, 120);

      logAutomation("Dropdown selection verified", {
        field,
        requestedValue,
        verifiedValue: verifiedState.value,
        sources: verifiedState.sources
      });

      return true;
    } catch {
      lastObservedState = lastObservedState || inspectSelectedDropdownState(field, controlInfo);
      logAutomation("Dropdown selection verification failed", {
        field,
        requestedValue,
        observedState: lastObservedState
      });

      const s = lastObservedState.sources || {};
      throw createCodedError(
        "FIELD_SELECTION_VERIFICATION_FAILED",
        `Could not verify selection of "${requestedValue}" for ${field}. Observed: "${lastObservedState.value || "empty"}", placeholderVisible: ${lastObservedState.placeholderVisible} (placeholder: "${s.placeholderText || ""}"), controlClass: "${s.controlClass || ""}", rawText: "${s.rawControlText || ""}".`
      );
    }
  }

  // -----------------------------------------
  // FILL ACCOUNT FORM
  // -----------------------------------------

  async function fillAccountForm(account) {
    if (!isAccountFormOpen()) {
      throw createCodedError(
        "ACCOUNT_FORM_NOT_DETECTED",
        "Add Account form is not open."
      );
    }

    const safeAccount = validateAccount(account);

    // 1. Required fields: Account Name and Account Type (verify both before continuing).
    fillTextField(
      "accountName",
      safeAccount.accountName
    );

    const nameInput = findAccountNameInputs(getAccountFormScope())[0];
    if (!nameInput || normalizeText(nameInput.value) !== normalizeText(safeAccount.accountName)) {
      throw createCodedError(
        "FIELD_SELECTION_VERIFICATION_FAILED",
        "Account Name verification failed before selecting Account Type."
      );
    }

    await selectReactOption(
      "accountType",
      safeAccount.accountType
    );

    const typeState = inspectSelectedDropdownState("accountType", getSelectControl("accountType"));
    if (
      typeState.placeholderVisible ||
      !typeState.candidates?.includes(normalizeText(safeAccount.accountType))
    ) {
      throw createCodedError(
        "FIELD_SELECTION_VERIFICATION_FAILED",
        `Account Type "${safeAccount.accountType}" is not confirmed in UI state.`
      );
    }

    logAutomation("Required fields verified before optional fields", {
      accountNameVerified: true,
      accountTypeVerified: true,
      accountType: safeAccount.accountType
    });

    // 2. Optional text fields.
    fillTextField(
      "accountMobile",
      safeAccount.accountMobile
    );

    fillTextField(
      "accountEmail",
      safeAccount.accountEmail
    );

    fillTextField(
      "accountCreditLimit",
      safeAccount.accountCreditLimit
    );

    fillTextField(
      "accountAddress",
      safeAccount.accountAddress
    );

    fillTextField(
      "gstNumber",
      safeAccount.gstNumber
    );

    // 3. State dropdown (must complete & verify before City).
    if (safeAccount.state) {
      await selectReactOption(
        "state",
        safeAccount.state
      );
    }

    // 4. City dropdown depends on State.
    if (safeAccount.city) {
      await waitFor(() => {
        const cityInfo = findDropdownControl("city");

        return (
          cityInfo?.input &&
          isFormControlAvailable(cityInfo.input) &&
          !isDisabled(cityInfo.input)
        );
      }, 10000, 150);

      await selectReactOption(
        "city",
        safeAccount.city
      );
    }

    // 5. Linked product dropdown.
    if (safeAccount.linkedProduct) {
      await selectReactOption(
        "linkedProduct",
        safeAccount.linkedProduct
      );
    }

    // Store the filled account.
    // Do NOT click Save here.
    activeAccount = safeAccount;

    logAutomation("Account form completely filled and verified (not saved)", {
      accountType: safeAccount.accountType,
      hasState: Boolean(safeAccount.state),
      hasCity: Boolean(safeAccount.city),
      hasLinkedProduct: Boolean(safeAccount.linkedProduct)
    });

    return {
      success: true,
      message:
        "Account details filled. Nothing has been saved yet.",
      accountName: safeAccount.accountName,
      accountType: safeAccount.accountType,
      requiresSaveConfirmation: true
    };
  }

  // -----------------------------------------
  // SAVE BUTTON IDENTIFICATION
  // -----------------------------------------

  function findSaveButton() {
    const scope = getAccountFormScope();

    return getVisibleElements(
      'button, [role="button"]',
      scope
    ).filter(button =>
      normalizeText(
        button.innerText || button.textContent
      ) === "save"
    );
  }

  // -----------------------------------------
  // ACCOUNT LIST ROW VERIFICATION
  // -----------------------------------------

  function getMatchingAccountRows(account) {
    const expectedName = normalizeText(
      account.accountName
    );

    const expectedType = normalizeText(
      account.accountType
    );

    const rows = getVisibleElements(
      "tr, [role='row']"
    );

    return rows.filter(row => {
      const cells = getVisibleElements(
        "td, [role='cell'], [role='gridcell']",
        row
      );

      if (cells.length === 0) return false;

      const cellValues = cells.map(cell =>
        normalizeText(
          cell.innerText || cell.textContent
        )
      );

      return (
        cellValues.includes(expectedName) &&
        cellValues.includes(expectedType)
      );
    });
  }

  // -----------------------------------------
  // SAVE AND VERIFY
  // -----------------------------------------

  async function saveAndVerifyAccount(message) {
    if (!pendingProposal || !activeAccount) {
      throw new Error(
        "No filled account is waiting for Save confirmation."
      );
    }

    if (
      message.proposalId !== pendingProposal.proposalId
    ) {
      throw new Error("Account proposal ID mismatch.");
    }

    if (message.saveConfirmed !== true) {
      throw new Error(
        "Explicit Save confirmation is required."
      );
    }

    if (
      currentWebsiteId === "finez_live" &&
      message.liveConfirmed !== true
    ) {
      throw new Error(
        "FinEZ Live requires additional Save confirmation."
      );
    }

    if (!isAccountFormOpen()) {
      throw new Error(
        "Account form is no longer open."
      );
    }

    const accountToVerify = { ...activeAccount };

    const saveButtons = findSaveButton();

    if (saveButtons.length !== 1) {
      throw new Error(
        "Save button could not be uniquely identified. Nothing was submitted."
      );
    }

    const saveButton = saveButtons[0];

    if (isDisabled(saveButton)) {
      throw new Error("Save button is disabled.");
    }

    const previousMatchCount =
      getMatchingAccountRows(accountToVerify).length;

    // Only after explicit user confirmation.
    saveButton.click();

    await waitFor(
      () => !isAccountFormOpen(),
      15000
    );

    await waitFor(() => {
      return (
        getMatchingAccountRows(accountToVerify).length >
        previousMatchCount
      );
    }, 15000);

    const finalRows =
      getMatchingAccountRows(accountToVerify);

    if (
      finalRows.length !== previousMatchCount + 1
    ) {
      throw new Error(
        "Account submission could not be uniquely verified. Please inspect Account List manually."
      );
    }

    activeAccount = null;
    pendingProposal = null;

    await reportPageContext("ACCOUNT_LIST");

    return {
      success: true,
      verified: true,
      accountName: accountToVerify.accountName,
      accountType: accountToVerify.accountType,
      message:
        "Account creation verified in Account Master."
    };
  }

  // -----------------------------------------
  // START ACCOUNT CREATION
  // -----------------------------------------

  async function startAccountCreation(message) {
    if (
      typeof message.proposalId !== "string" ||
      !message.proposalId.trim()
    ) {
      throw new Error("Invalid proposal ID.");
    }

    const account = validateAccount(message.account);

    if ((pendingProposal || activeAccount) && isAccountFormOpen()) {
      throw new Error(
        "Another account proposal is already active in the open form. Finish or cancel the current form first."
      );
    }

    // Reset abandoned state if the form is not actually open anymore
    if ((pendingProposal || activeAccount) && !isAccountFormOpen()) {
      pendingProposal = null;
      activeAccount = null;
    }

    const listOpen = isAccountListOpen();
    const formOpen = isAccountFormOpen();
    const buttonCount = findAddAccountButton().length;

    logAutomation("START_ACCOUNT_CREATION precheck", {
      requestId: message.requestId || null,
      proposalId: message.proposalId,
      listOpen,
      formOpen,
      buttonCount
    });

    if (!listOpen && !formOpen) {
      throw createCodedError(
        "ACCOUNT_SCREEN_NOT_DETECTED",
        "Account List is not detected. Please open BookEZ Master > Account."
      );
    }

    pendingProposal = {
      proposalId: message.proposalId,
      account
    };

    try {
      await openAddAccountForm();

      return {
        success: true,
        message: "Add Account form opened.",
        proposalId: pendingProposal.proposalId,
        requestId: message.requestId || null,
        accountName: account.accountName,
        accountType: account.accountType,
        requiresFillApproval: true,
        requiresSaveConfirmation: true
      };
    } catch (error) {
      pendingProposal = null;
      throw error;
    }
  }

  // -----------------------------------------
  // FILL ACCOUNT DETAILS
  // -----------------------------------------

  async function fillAccountDetails(message) {
    if (!pendingProposal) {
      throw new Error(
        "No active account proposal. Approve account creation first."
      );
    }

    if (
      message.proposalId !== pendingProposal.proposalId
    ) {
      throw new Error("Account proposal ID mismatch.");
    }

    if (!isAccountFormOpen()) {
      throw new Error("Account form is not open.");
    }

    const suppliedAccount = validateAccount(
      message.account
    );

    if (
      !accountsMatch(
        suppliedAccount,
        pendingProposal.account
      )
    ) {
      throw new Error(
        "Account details do not match the approved proposal."
      );
    }

    const result = await fillAccountForm(
      pendingProposal.account
    );

    return {
      ...result,
      proposalId: pendingProposal.proposalId,
      requiresSaveConfirmation: true
    };
  }

  // -----------------------------------------
  // SAVE ACCOUNT
  // -----------------------------------------

  async function saveAccount(message) {
    return saveAndVerifyAccount(message);
  }

  // -----------------------------------------
  // COMMAND ROUTER
  // -----------------------------------------

  async function handleAutomationCommand(message) {
    validateWebsite(message.websiteId);

    assertAuthenticatedPage();

    if (automationBusy) {
      throw new Error(
        "Another account automation operation is already running."
      );
    }

    automationBusy = true;

    try {
      switch (message.command) {
        case "START_ACCOUNT_CREATION":
          return await startAccountCreation(message);

        case "FILL_ACCOUNT_FORM":
          return await fillAccountDetails(message);

        case "SAVE_ACCOUNT_FORM":
          return await saveAccount(message);

        default:
          throw new Error(
            "Unsupported account automation command."
          );
      }
    } finally {
      automationBusy = false;
    }
  }

  // -----------------------------------------
  // CHROME MESSAGE LISTENER
  // -----------------------------------------

  chrome.runtime.onMessage.addListener(
    (message, sender, sendResponse) => {
      if (
        message?.type !==
        "BOOKEZ_ACCOUNT_AUTOMATION_COMMAND"
      ) {
        return false;
      }

      if (sender.id !== chrome.runtime.id) {
        sendResponse({
          success: false,
          errorCode: "EXTENSION_MESSAGE_FAILED",
          message: "Untrusted automation sender."
        });

        return false;
      }

      logAutomation("Received command", {
        command: message.command,
        requestId: message.requestId || null,
        proposalId: message.proposalId || null
      });

      handleAutomationCommand(message)
        .then(result => {
          logAutomation("Command succeeded", {
            command: message.command,
            requestId: message.requestId || null,
            proposalId: message.proposalId || null
          });

          sendResponse({
            success: true,
            requestId: message.requestId || null,
            websiteId: currentWebsiteId,
            ...result
          });
        })
        .catch(error => {
          const errorCode =
            error.code ||
            (String(error.message || "").match(/^\[([A-Z0-9_]+)\]/)?.[1]) ||
            "ACCOUNT_AUTOMATION_FAILED";

          console.error(
            "[BookEZ][AccountAutomation] Command failed:",
            {
              command: message.command,
              requestId: message.requestId || null,
              proposalId: message.proposalId || null,
              errorCode,
              message: error.message
            }
          );

          sendResponse({
            success: false,
            errorCode,
            requestId: message.requestId || null,
            message:
              error.message ||
              "Account automation failed."
          });
        });

      return true;
    }
  );

  console.log(
    "[BookEZ][AccountAutomation] Initialized:",
    getCurrentWebsiteId()
  );
})();
