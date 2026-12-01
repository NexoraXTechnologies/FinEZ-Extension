
import React, { useState, useEffect, useRef } from "react";
import { Sidebar } from "./components/layout/Sidebar";
import { MainDashboard } from "./features/explorer/MainDashboard";
import { CopilotDrawer } from "./features/copilot/CopilotDrawer";
import { TraceDrawer } from "./components/modals/TraceDrawer";
import {
  API_URL,
  SUGGESTIONS,
  REQUEST_TIMEOUT_MS,
  HISTORY_LIMIT
} from "./config/constants";
import { Bot } from "lucide-react";

let nextId = 1;
const makeId = () => nextId++;

const BOOKEZ_EXTENSION_ID = "mlcijmgnkdchmjinnboabmifnabgaebd";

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

function createProposalId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `proposal-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2)}`;
}

function isExtensionPage() {
  return (
    typeof window !== "undefined" &&
    window.location.protocol === "chrome-extension:" &&
    typeof chrome !== "undefined" &&
    Boolean(chrome.runtime?.id)
  );
}

function requestExtensionMessage(type, payload = {}) {
  const requestId =
    `bookez-${Date.now()}-${Math.random().toString(36).slice(2)}`;

  if (isExtensionPage()) {
    console.log("[BookEZ][Dashboard] Sending direct extension message:", {
      command: type,
      requestId,
      proposalId: payload.proposalId || null,
      tabId: payload.tabId ?? null,
      websiteId: payload.websiteId || null
    });

    return chrome.runtime.sendMessage({
      type,
      requestId,
      ...payload
    })
      .then(response => {
        const result = response || {
          success: false,
          errorCode: "EXTENSION_MESSAGE_FAILED",
          requestId,
          message: "Empty extension response."
        };
        console.log("[BookEZ][Dashboard] Extension response received:", {
          command: type,
          requestId,
          success: result.success,
          errorCode: result.errorCode || null
        });
        return result;
      })
      .catch(error => {
        console.error("[BookEZ][Dashboard] Extension message failed:", {
          command: type,
          requestId,
          error: error.message
        });
        return {
          success: false,
          errorCode: "EXTENSION_MESSAGE_FAILED",
          requestId,
          message:
            error.message || "Extension communication failed."
        };
      });
  }

  return new Promise(resolve => {
    let completed = false;
    let timeout;

    const cleanup = () => {
      window.removeEventListener("message", handleResponse);
      clearTimeout(timeout);
    };

    const finish = result => {
      if (completed) return;
      completed = true;
      cleanup();
      resolve(result);
    };

    const handleResponse = event => {
      if (event.source !== window) return;
      if (event.origin !== window.location.origin) return;

      const data = event.data;

      if (
        data?.source !== "BOOKEZ_EXTENSION_BRIDGE" ||
        data?.requestId !== requestId
      ) {
        return;
      }

      const response = data.response || {
        success: false,
        errorCode: "EXTENSION_MESSAGE_FAILED",
        requestId,
        message: "Empty extension response."
      };

      console.log("[BookEZ][Dashboard] Bridge response received:", {
        command: type,
        requestId,
        success: response.success,
        errorCode: response.errorCode || null
      });

      finish(response);
    };

    timeout = setTimeout(() => {
      console.error("[BookEZ][Dashboard] Extension bridge timed out:", {
        command: type,
        requestId
      });
      finish({
        success: false,
        errorCode: "EXTENSION_MESSAGE_FAILED",
        requestId,
        message: "Extension bridge timed out. Ensure the extension is enabled and refresh localhost:5173."
      });
    }, 15000);

    window.addEventListener("message", handleResponse);

    console.log("[BookEZ][Dashboard] Posting bridge request:", {
      command: type,
      requestId,
      proposalId: payload.proposalId || null,
      tabId: payload.tabId ?? null,
      websiteId: payload.websiteId || null
    });

    window.postMessage(
      {
        source: "BOOKEZ_WEB_APP",
        extensionId: BOOKEZ_EXTENSION_ID,
        requestId,
        type,
        payload: {
          ...payload,
          requestId
        }
      },
      window.location.origin
    );
  });
}

async function getFinEZLoginStatus() {
  return requestExtensionMessage("GET_FINZ_LOGIN_STATUS");
}

async function getActiveFinEZTab() {
  return requestExtensionMessage("GET_ACTIVE_FINZ_TAB");
}

export default function App() {
  const [finEZStatuses, setFinEZStatuses] = useState([]);
  const [extensionConnected, setExtensionConnected] = useState(false);
  const [activeFinEZTab, setActiveFinEZTab] = useState(null);

  const [online, setOnline] = useState(null);
  const [stats, setStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(false);

  const [copilotOpen, setCopilotOpen] = useState(false);
  const [isCopilotExpanded, setIsCopilotExpanded] = useState(false);

  const [traceOpen, setTraceOpen] = useState(false);
  const [currentTrace, setCurrentTrace] = useState(null);

  const [dataSource, setDataSource] = useState("live");
  const [activeView, setActiveView] = useState("reconciliation");

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const textareaRef = useRef(null);
  const processingActions = useRef(new Set());

  // -----------------------------------------
  // DASHBOARD STATISTICS
  // -----------------------------------------

  const fetchStats = async () => {
    setLoadingStats(true);

    try {
      const res = await fetch(
        `${API_URL}/api/stats?dataSource=${dataSource}`
      );

      if (res.ok) {
        const data = await res.json();

        if (data.success && data.stats) {
          setStats(data.stats);
        }
      }
    } catch (err) {
      console.warn("Failed to fetch live stats:", err);
    } finally {
      setLoadingStats(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [dataSource]);

  // -----------------------------------------
  // FinEZ STATUS
  // -----------------------------------------

  const applyFinEZStatus = incoming => {
    if (
      !incoming ||
      !Number.isInteger(incoming.tabId) ||
      !APPROVED_WEBSITES[incoming.websiteId] ||
      !["AUTHENTICATED", "LOGIN_REQUIRED", "UNKNOWN"].includes(
        incoming.status
      )
    ) {
      return;
    }

    setExtensionConnected(true);

    setFinEZStatuses(previous => {
      const index = previous.findIndex(
        item => item.tabId === incoming.tabId
      );

      if (index === -1) {
        return [...previous, incoming];
      }

      const updated = [...previous];

      updated[index] = {
        ...updated[index],
        ...incoming
      };

      return updated;
    });

    setActiveFinEZTab(previous => {
      if (previous?.tabId !== incoming.tabId) {
        return previous;
      }

      return {
        ...previous,
        status: incoming.status
      };
    });
  };

  const applyActiveFinEZTab = incoming => {
    if (!incoming) {
      setActiveFinEZTab(null);
      return;
    }

    if (
      !Number.isInteger(incoming.tabId) ||
      !APPROVED_WEBSITES[incoming.websiteId]
    ) {
      return;
    }

    setExtensionConnected(true);
    setActiveFinEZTab(incoming);
  };

  // -----------------------------------------
  // EXTENSION EVENTS
  // -----------------------------------------

  useEffect(() => {
    let mounted = true;

    const handleExtensionEvent = event => {
      if (event.source !== window) return;
      if (event.origin !== window.location.origin) return;

      const data = event.data;

      if (data?.source !== "BOOKEZ_EXTENSION_EVENT") {
        return;
      }

      if (!mounted) return;

      if (data.type === "BOOKEZ_LOGIN_STATUS_EVENT") {
        applyFinEZStatus(data.payload);
      }

      if (data.type === "BOOKEZ_ACTIVE_TAB_EVENT") {
        applyActiveFinEZTab(data.payload);
      }
    };

    const handleRuntimeMessage = message => {
      if (!mounted || !message?.type) return;

      if (message.type === "BOOKEZ_LOGIN_STATUS_EVENT") {
        applyFinEZStatus(message.payload);
      }

      if (message.type === "BOOKEZ_ACTIVE_TAB_EVENT") {
        applyActiveFinEZTab(message.payload);
      }
    };

    window.addEventListener("message", handleExtensionEvent);

    if (
      typeof chrome !== "undefined" &&
      chrome.runtime?.onMessage
    ) {
      chrome.runtime.onMessage.addListener(handleRuntimeMessage);
    }

    const loadInitialStatus = async () => {
      try {
        const [loginResult, activeResult] = await Promise.all([
          getFinEZLoginStatus(),
          getActiveFinEZTab()
        ]);

        if (!mounted) return;

        if (loginResult?.success) {
          setExtensionConnected(true);

          setFinEZStatuses(
            Array.isArray(loginResult.tabs)
              ? loginResult.tabs
              : []
          );
        }

        if (activeResult?.success) {
          applyActiveFinEZTab(activeResult.activeTab);
        }

        if (!loginResult?.success && !activeResult?.success) {
          setExtensionConnected(false);
          setFinEZStatuses([]);
          setActiveFinEZTab(null);
        }
      } catch (error) {
        console.warn(
          "[BookEZ] Initial extension status check failed:",
          error
        );

        if (mounted) {
          setExtensionConnected(false);
          setFinEZStatuses([]);
          setActiveFinEZTab(null);
        }
      }
    };

    loadInitialStatus();

    return () => {
      mounted = false;

      window.removeEventListener(
        "message",
        handleExtensionEvent
      );

      if (
        typeof chrome !== "undefined" &&
        chrome.runtime?.onMessage
      ) {
        chrome.runtime.onMessage.removeListener(
          handleRuntimeMessage
        );
      }
    };
  }, []);

  // -----------------------------------------
  // BACKEND HEALTH
  // -----------------------------------------

  useEffect(() => {
    let mounted = true;

    const checkBackend = async () => {
      try {
        const response = await fetch(`${API_URL}/health`);

        if (mounted) {
          setOnline(response.ok);
        }
      } catch {
        if (mounted) {
          setOnline(false);
        }
      }
    };

    checkBackend();

    const interval = setInterval(checkBackend, 30000);

    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  // -----------------------------------------
  // MESSAGE UPDATE HELPERS
  // -----------------------------------------

  const updateMessageAction = (
    messageId,
    actionId,
    updates
  ) => {
    setMessages(previous =>
      previous.map(item => {
        if (item.id !== messageId) return item;

        return {
          ...item,
          browserActions: (item.browserActions || []).map(action =>
            action.id === actionId
              ? { ...action, ...updates }
              : action
          )
        };
      })
    );
  };

  const updateAccountTask = (messageId, updates) => {
    setMessages(previous =>
      previous.map(item =>
        item.id === messageId
          ? {
            ...item,
            accountCreationTask: {
              ...item.accountCreationTask,
              ...updates
            }
          }
          : item
      )
    );
  };

  // -----------------------------------------
  // BROWSER NAVIGATION APPROVAL
  // -----------------------------------------

  const handleApproveAction = async (messageId, actionId) => {
    const message = messages.find(
      item => item.id === messageId
    );

    const action = message?.browserActions?.find(
      item => item.id === actionId
    );

    if (!action || action.status !== "PENDING") return;
    if (processingActions.current.has(actionId)) return;

    if (
      action.type !== "OPEN_WEBSITE" ||
      !APPROVED_WEBSITES[action.websiteId]
    ) {
      return;
    }

    processingActions.current.add(actionId);

    updateMessageAction(messageId, actionId, {
      status: "EXECUTING",
      result: null
    });

    try {
      const result = await requestExtensionMessage(
        "EXECUTE_APPROVED_BROWSER_ACTION",
        {
          action: {
            type: action.type,
            websiteId: action.websiteId
          }
        }
      );

      updateMessageAction(messageId, actionId, {
        status: result?.success ? "SUCCESS" : "FAILED",
        result:
          result?.message ||
          (result?.success
            ? "Navigation completed."
            : "Navigation failed.")
      });
    } catch (error) {
      updateMessageAction(messageId, actionId, {
        status: "FAILED",
        result: error.message
      });
    } finally {
      processingActions.current.delete(actionId);
    }
  };

  const handleRejectAction = (messageId, actionId) => {
    updateMessageAction(messageId, actionId, {
      status: "REJECTED",
      result: "Action rejected by user."
    });
  };

  // -----------------------------------------
  // ACCOUNT AUTOMATION COMMAND
  // -----------------------------------------

  // -----------------------------------------
  // ACCOUNT AUTOMATION COMMAND
  // -----------------------------------------

  const executeAccountCommand = async ({
    type,
    task,
    account,
    liveConfirmed = false
  }) => {
    const websiteId = task.websiteId;

    console.log("[BookEZ][Dashboard] Preparing account command:", {
      command: type,
      proposalId: task.proposalId,
      tabId: task.tabId,
      websiteId,
      activeTabScreen: activeFinEZTab?.pageContext?.screen || null,
      activeTabStatus: activeFinEZTab?.status || null
    });

    if (!APPROVED_WEBSITES[websiteId]) {
      return {
        success: false,
        errorCode: "DASHBOARD_REQUEST_NOT_SENT",
        message: "[DASHBOARD_REQUEST_NOT_SENT] The proposal has no approved FinEZ website."
      };
    }

    if (!Number.isInteger(task.tabId)) {
      return {
        success: false,
        errorCode: "DASHBOARD_REQUEST_NOT_SENT",
        message: "[DASHBOARD_REQUEST_NOT_SENT] The original FinEZ tab could not be identified."
      };
    }

    // Ensure the proposal is still operating on its original tab.
    if (
      !activeFinEZTab ||
      activeFinEZTab.tabId !== task.tabId ||
      activeFinEZTab.websiteId !== websiteId
    ) {
      return {
        success: false,
        errorCode: "ACTIVE_TAB_MISMATCH",
        message:
          "[ACTIVE_TAB_MISMATCH] The active FinEZ tab has changed. Return to the original authenticated tab and try again."
      };
    }

    if (activeFinEZTab.status !== "AUTHENTICATED") {
      return {
        success: false,
        errorCode: "AUTHENTICATION_NOT_CONFIRMED",
        message: "[AUTHENTICATION_NOT_CONFIRMED] Please authenticate in FinEZ before continuing."
      };
    }

    const payload = {
      proposalId: task.proposalId,
      tabId: task.tabId,
      websiteId,
      userApproved: true
    };

    if (type === "START_ACCOUNT_CREATION") {
      if (!Array.isArray(task.accounts) || task.accounts.length !== 1) {
        return {
          success: false,
          message: "Only one account can be processed per approval."
        };
      }

      payload.accounts = task.accounts;
    }

    if (type === "FILL_ACCOUNT_FORM") {
      if (!account) {
        return {
          success: false,
          message: "Account details are missing."
        };
      }

      payload.account = account;
    }

    if (type === "SAVE_ACCOUNT_FORM") {
      payload.saveConfirmed = true;

      // Live save is permitted only after an explicit UI confirmation.
      if (websiteId === "finez_live") {
        if (liveConfirmed !== true) {
          return {
            success: false,
            message:
              "Live account saving requires explicit confirmation."
          };
        }

        payload.liveConfirmed = true;
      }
    }

    return requestExtensionMessage(type, payload);
  };

  // -----------------------------------------
  // ACCOUNT PROPOSAL APPROVAL
  // -----------------------------------------

  const handleApproveAccountProposal = async messageId => {
    const message = messages.find(
      item => item.id === messageId
    );

    const task = message?.accountCreationTask;

    if (!task || task.status !== "PENDING_APPROVAL") return;

    const lockId = `account-${messageId}`;

    if (processingActions.current.has(lockId)) return;

    const accounts = Array.isArray(task.accounts)
      ? task.accounts
      : [];

    // Current browser automation MVP: one account per proposal.
    if (accounts.length !== 1) {
      updateAccountTask(messageId, {
        status: "FAILED",
        result:
          "The current browser automation supports one account per approval. Multi-account processing is not enabled yet."
      });

      return;
    }

    if (
      !activeFinEZTab ||
      activeFinEZTab.status !== "AUTHENTICATED" ||
      !APPROVED_WEBSITES[activeFinEZTab.websiteId]
    ) {
      updateAccountTask(messageId, {
        status: "FAILED",
        result:
          "Open and authenticate an approved FinEZ tab before approving this proposal."
      });

      return;
    }

    const proposalId = createProposalId();

    const proposalTask = {
      ...task,
      proposalId,
      tabId: activeFinEZTab.tabId,
      websiteId: activeFinEZTab.websiteId
    };

    processingActions.current.add(lockId);

    updateAccountTask(messageId, {
      proposalId,
      tabId: proposalTask.tabId,
      websiteId: proposalTask.websiteId,
      status: "STARTING",
      result: "Opening the Account Master form..."
    });

    try {
      const result = await executeAccountCommand({
        type: "START_ACCOUNT_CREATION",
        task: proposalTask
      });

      if (!result?.success) {
        const msg = result?.message || "Could not open the Account Master form.";
        const codedMsg =
          result?.errorCode && !msg.startsWith(`[${result.errorCode}]`)
            ? `[${result.errorCode}] ${msg}`
            : msg;
        throw new Error(codedMsg);
      }

      console.log("[BookEZ][Dashboard] START_ACCOUNT_CREATION succeeded:", {
        proposalId,
        requestId: result.requestId || null,
        tabId: proposalTask.tabId,
        websiteId: proposalTask.websiteId
      });

      updateAccountTask(messageId, {
        status: "FORM_READY",
        result:
          result.result?.message ||
          result.message ||
          "Account form is ready. Review before filling."
      });
    } catch (error) {
      console.error("[BookEZ][Dashboard] START_ACCOUNT_CREATION failed:", {
        proposalId,
        tabId: proposalTask.tabId,
        websiteId: proposalTask.websiteId,
        error: error.message
      });

      updateAccountTask(messageId, {
        status: "FAILED",
        result: error.message
      });
    } finally {
      processingActions.current.delete(lockId);
    }
  };

  // -----------------------------------------
  // ACCOUNT FORM FILL
  // -----------------------------------------

  const handleFillAccountProposal = async messageId => {
    const message = messages.find(
      item => item.id === messageId
    );

    const task = message?.accountCreationTask;

    if (
      !task ||
      task.status !== "FORM_READY" ||
      !task.proposalId
    ) {
      return;
    }

    const account = task.accounts?.[0];

    if (!account) return;

    const lockId = `account-${messageId}`;

    if (processingActions.current.has(lockId)) return;

    processingActions.current.add(lockId);

    updateAccountTask(messageId, {
      status: "FILLING",
      result: "Filling the account form..."
    });

    try {
      const result = await executeAccountCommand({
        type: "FILL_ACCOUNT_FORM",
        task,
        account
      });

      if (!result?.success) {
        const msg = result?.message || "Could not fill account form.";
        const codedMsg =
          result?.errorCode && !msg.startsWith(`[${result.errorCode}]`)
            ? `[${result.errorCode}] ${msg}`
            : msg;
        throw new Error(codedMsg);
      }

      console.log("[BookEZ][Dashboard] FILL_ACCOUNT_FORM succeeded:", {
        proposalId: task.proposalId,
        requestId: result.requestId || null,
        tabId: task.tabId,
        websiteId: task.websiteId
      });

      updateAccountTask(messageId, {
        status: "FILLED",
        result:
          result.result?.message ||
          result.message ||
          "Account details filled. Nothing has been saved yet."
      });
    } catch (error) {
      console.error("[BookEZ][Dashboard] FILL_ACCOUNT_FORM failed:", {
        proposalId: task.proposalId,
        tabId: task.tabId,
        websiteId: task.websiteId,
        error: error.message
      });

      updateAccountTask(messageId, {
        status: "FAILED",
        result: error.message
      });
    } finally {
      processingActions.current.delete(lockId);
    }
  };

  // -----------------------------------------
  // ACCOUNT SAVE CONFIRMATION
  // -----------------------------------------

  // -----------------------------------------
  // ACCOUNT SAVE CONFIRMATION
  // -----------------------------------------

  const handleSaveAccountProposal = async (
    messageId,
    liveConfirmed = false
  ) => {
    const message = messages.find(
      item => item.id === messageId
    );

    const task = message?.accountCreationTask;

    if (
      !task ||
      task.status !== "FILLED" ||
      !task.proposalId
    ) {
      return;
    }

    // Live environment requires a separate explicit confirmation.
    if (
      task.websiteId === "finez_live" &&
      liveConfirmed !== true
    ) {
      updateAccountTask(messageId, {
        result:
          "Live save requires explicit confirmation. No account has been saved."
      });

      return;
    }

    const lockId = `account-${messageId}`;

    if (processingActions.current.has(lockId)) return;

    processingActions.current.add(lockId);

    updateAccountTask(messageId, {
      status: "SAVING",
      result: "Saving account and verifying the result..."
    });

    try {
      const result = await executeAccountCommand({
        type: "SAVE_ACCOUNT_FORM",
        task,
        liveConfirmed
      });

      if (!result?.success) {
        const msg = result?.message || "Account save could not be verified.";
        const codedMsg =
          result?.errorCode && !msg.startsWith(`[${result.errorCode}]`)
            ? `[${result.errorCode}] ${msg}`
            : msg;
        throw new Error(codedMsg);
      }

      const verification = result.result || result;

      if (verification.verified !== true) {
        updateAccountTask(messageId, {
          status: "VERIFY_REQUIRED",
          result:
            verification.message ||
            "The save operation returned, but the account could not be verified in Account Master.",
          verified: false
        });

        return;
      }

      console.log("[BookEZ][Dashboard] SAVE_ACCOUNT_FORM verified:", {
        proposalId: task.proposalId,
        requestId: result.requestId || null,
        tabId: task.tabId,
        websiteId: task.websiteId
      });

      updateAccountTask(messageId, {
        status: "SUCCESS",
        result:
          verification.message ||
          "Account creation verified successfully.",
        verified: true
      });

      fetchStats();
    } catch (error) {
      console.error("[BookEZ][Dashboard] SAVE_ACCOUNT_FORM failed:", {
        proposalId: task.proposalId,
        tabId: task.tabId,
        websiteId: task.websiteId,
        error: error.message
      });

      updateAccountTask(messageId, {
        status: "FAILED",
        result: error.message,
        verified: false
      });
    } finally {
      processingActions.current.delete(lockId);
    }
  };

  // -----------------------------------------
  // REJECT ACCOUNT PROPOSAL
  // -----------------------------------------

  const handleRejectAccountProposal = messageId => {
    const message = messages.find(
      item => item.id === messageId
    );

    const task = message?.accountCreationTask;

    if (!task || task.status !== "PENDING_APPROVAL") {
      return;
    }

    updateAccountTask(messageId, {
      status: "REJECTED",
      result: "Account creation proposal rejected by user."
    });
  };

  // -----------------------------------------
  // SEND CHAT QUESTION
  // -----------------------------------------

  const sendQuestion = async text => {
    const question = (text ?? input).trim();

    if (!question || loading) return;

    if (!copilotOpen) {
      setCopilotOpen(true);
    }

    const history = messages
      .filter(message => !message.error)
      .slice(-HISTORY_LIMIT)
      .map(message => ({
        role: message.role,
        text: message.text
      }));

    setMessages(previous => [
      ...previous,
      {
        id: makeId(),
        role: "user",
        text: question
      }
    ]);

    setInput("");

    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }

    setLoading(true);

    const controller = new AbortController();

    const timer = setTimeout(
      () => controller.abort(),
      REQUEST_TIMEOUT_MS
    );

    try {
      const finEZContext = activeFinEZTab
        ? {
          websiteId: activeFinEZTab.websiteId,
          websiteName: activeFinEZTab.name,
          status: activeFinEZTab.status,
          url: activeFinEZTab.url,
          screen:
            activeFinEZTab.pageContext?.screen || "UNKNOWN",
          screenLabel:
            activeFinEZTab.pageContext?.screenLabel ||
            "Unknown Screen",
          tableHeaders:
            activeFinEZTab.pageContext?.tableHeaders || [],
          recordCount:
            activeFinEZTab.pageContext?.recordCount ?? null
        }
        : null;

      const res = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          question,
          history,
          dataSource,
          finEZContext
        }),
        signal: controller.signal
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.success) {
        throw new Error(
          data.message || "Request failed. Please try again."
        );
      }

      let answer =
        data.answer || "No response content received.";

      const browserActions = (
        Array.isArray(data.browserActions)
          ? data.browserActions
          : []
      )
        .filter(action =>
          action?.type === "OPEN_WEBSITE" &&
          Object.prototype.hasOwnProperty.call(
            APPROVED_WEBSITES,
            action.websiteId
          )
        )
        .map(action => ({
          id: `action-${makeId()}`,
          type: "OPEN_WEBSITE",
          websiteId: action.websiteId,
          status: "PENDING",
          result: null
        }));

      if (browserActions.length > 0) {
        const websiteName =
          APPROVED_WEBSITES[
            browserActions[0].websiteId
          ].name;

        answer =
          `I can open ${websiteName} for you. Please review the browser action below and click Approve to continue.`;
      }

      // Account proposal: no automatic browser interaction.
      let accountCreationTask = null;

      if (data.accountCreationTask) {
        const rawTask = data.accountCreationTask;

        const accounts = Array.isArray(rawTask.accounts)
          ? rawTask.accounts
          : [];

        const validTask =
          rawTask.type === "PREPARE_ACCOUNT_CREATION" &&
          rawTask.status === "PROPOSAL_READY" &&
          accounts.length === 1 &&
          accounts.every(account =>
            typeof account.accountName === "string" &&
            account.accountName.trim() &&
            typeof account.accountType === "string" &&
          account.accountType.trim()
          );

        if (validTask) {
          accountCreationTask = {
            type: "PREPARE_ACCOUNT_CREATION",
            accounts,
            accountCount: accounts.length,

            // UI uses PENDING_APPROVAL, not backend PROPOSAL_READY.
            status: "PENDING_APPROVAL",

            proposalId: null,
            tabId: null,
            websiteId: null,
            result: null,
            verified: false
          };

          answer =
            "I have prepared an account creation proposal. Review the account details and approve before I interact with FinEZ. No account has been created.";
        }
      }

      setMessages(previous => [
        ...previous,
        {
          id: makeId(),
          role: "assistant",
          text: answer,
          browserActions,
          accountCreationTask,
          tools:
            data.tools ||
            (data.tool
              ? data.tool
                .split(",")
                .map(tool => tool.trim())
                .filter(Boolean)
              : []),
          followUps: data.followUps || [],
          trace: data.trace || null
        }
      ]);

      if (data.trace) {
        setCurrentTrace(data.trace);
      }

      fetchStats();
    } catch (err) {
      let message = err.message;

      if (err.name === "AbortError") {
        message =
          "Request took too long and timed out. Please try again.";
      } else if (err.message === "Failed to fetch") {
        message =
          "Could not connect to the backend. Check that the server is running.";
      }

      setMessages(previous => [
        ...previous,
        {
          id: makeId(),
          role: "assistant",
          error: true,
          text: message
        }
      ]);
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  };

  const handleOpenCopilotWithQuery = query => {
    setCopilotOpen(true);
    sendQuestion(query);
  };

  // -----------------------------------------
  // STATUS DISPLAY
  // -----------------------------------------

  const authenticatedTabs = finEZStatuses.filter(
    item => item.status === "AUTHENTICATED"
  );

  const loginRequiredTabs = finEZStatuses.filter(
    item => item.status === "LOGIN_REQUIRED"
  );

  const overallLoginStatus =
    authenticatedTabs.length > 0
      ? "AUTHENTICATED"
      : loginRequiredTabs.length > 0
        ? "LOGIN_REQUIRED"
        : "UNKNOWN";

  const statusLabel = !extensionConnected
    ? "EXTENSION NOT CONNECTED"
    : finEZStatuses.length === 0
      ? "FinEZ NOT DETECTED"
      : overallLoginStatus === "AUTHENTICATED"
        ? "FinEZ: AUTHENTICATED"
        : overallLoginStatus === "LOGIN_REQUIRED"
          ? "FinEZ: LOGIN REQUIRED"
          : "FinEZ: UNKNOWN";

  const statusColor = !extensionConnected
    ? "bg-slate-400"
    : overallLoginStatus === "AUTHENTICATED"
      ? "bg-emerald-500"
      : overallLoginStatus === "LOGIN_REQUIRED"
        ? "bg-amber-500"
        : "bg-slate-400";

  // -----------------------------------------
  // UI
  // -----------------------------------------

  return (
    <div className="flex h-screen flex-col bg-slate-50 text-slate-800">
      <TraceDrawer
        isOpen={traceOpen}
        onClose={() => setTraceOpen(false)}
        trace={currentTrace}
        apiUrl={API_URL}
      />

      <div
        className="fixed right-5 top-3 z-50 flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-semibold shadow-md"
        title={finEZStatuses
          .map(item => `${item.name}: ${item.status}`)
          .join(" | ")}
      >
        <span className={`h-2 w-2 rounded-full ${statusColor}`} />
        {statusLabel}
      </div>

      <div
        className="fixed right-5 top-14 z-50 flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-semibold shadow-md"
        title={activeFinEZTab?.url || "No active FinEZ tab"}
      >
        <span
          className={`h-2 w-2 rounded-full ${activeFinEZTab ? "bg-blue-500" : "bg-slate-400"
            }`}
        />

        {activeFinEZTab
          ? `${activeFinEZTab.name} · ${activeFinEZTab.pageContext?.screenLabel ||
          "Detecting Screen"
          }`
          : "No Active FinEZ Tab"}
      </div>

      <div className="flex flex-1 overflow-hidden relative">
        <Sidebar
          activeView={activeView}
          onSelectView={view => setActiveView(view)}
          stats={stats}
          dataSource={dataSource}
          onToggleDataSource={ds => setDataSource(ds)}
          onOpenTrace={() => setTraceOpen(true)}
          online={online}
        />

        <MainDashboard
          stats={stats}
          loadingStats={loadingStats}
          onRefreshStats={fetchStats}
          onOpenCopilotWithQuery={handleOpenCopilotWithQuery}
          apiUrl={API_URL}
          dataSource={dataSource}
          activeView={activeView}
          onSelectView={view => setActiveView(view)}
        />

        <CopilotDrawer
          isOpen={copilotOpen}
          onClose={() => setCopilotOpen(false)}
          isExpanded={isCopilotExpanded}
          onToggleExpand={() =>
            setIsCopilotExpanded(!isCopilotExpanded)
          }
          messages={messages}
          loading={loading}
          input={input}
          setInput={setInput}
          onSend={() => sendQuestion()}
          onClearChat={() => setMessages([])}
          suggestions={SUGGESTIONS}
          onSelectSuggestion={suggestion =>
            sendQuestion(suggestion)
          }
          onFollowUp={query => sendQuestion(query)}

          // Existing browser action handlers
          onApproveAction={handleApproveAction}
          onRejectAction={handleRejectAction}

          // Account proposal handlers
          onApproveAccountProposal={handleApproveAccountProposal}
          onFillAccountProposal={handleFillAccountProposal}
          onSaveAccountProposal={handleSaveAccountProposal}
          onRejectAccountProposal={handleRejectAccountProposal}

          textareaRef={textareaRef}
          apiUrl={API_URL}
        />

        {!copilotOpen && (
          <button
            type="button"
            onClick={() => setCopilotOpen(true)}
            className="no-print fixed bottom-6 right-6 z-40 flex cursor-pointer items-center gap-2.5 rounded-full bg-slate-900 px-4 py-3 text-sm font-bold text-white shadow-2xl ring-2 ring-indigo-500/40 hover:bg-slate-800 hover:scale-105 active:scale-95 transition-all group"
            title="Open BookEZ AI Copilot Assistant"
          >
            <div className="relative flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-white shadow-sm">
              <Bot className="h-4 w-4" />
              <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-slate-900 animate-pulse" />
            </div>

            <span className="tracking-wide">
              Ask BookEZ AI
            </span>

            {messages.length > 0 && (
              <span className="flex h-5 min-w-[20px] px-1 items-center justify-center rounded-full bg-indigo-500 text-[11px] font-bold text-white">
                {messages.length}
              </span>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
