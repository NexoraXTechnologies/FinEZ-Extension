
/**
 * BookEZ AI Copilot
 * Localhost Dashboard <-> Extension Bridge
 *
 * Features:
 * - Dashboard request forwarding
 * - Account automation command forwarding
 * - Extension event forwarding
 * - Request ID based response handling
 *
 * Security:
 * - Approved localhost origins only
 * - Fixed request type allowlist
 * - Fixed extension ID
 * - Payload validation
 */

(() => {
  const EXTENSION_ID = "mlcijmgnkdchmjinnboabmifnabgaebd";

  const ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173"
  ];

  if (!ALLOWED_ORIGINS.includes(window.location.origin)) {
    return;
  }

  if (window.__BOOKEZ_LOCALHOST_BRIDGE__) {
    return;
  }

  window.__BOOKEZ_LOCALHOST_BRIDGE__ = true;

  // -----------------------------------------
  // ALLOWED DASHBOARD REQUESTS
  // -----------------------------------------

  const ALLOWED_REQUEST_TYPES = [
    "GET_FINZ_LOGIN_STATUS",
    "GET_ACTIVE_FINZ_TAB",
    "EXECUTE_APPROVED_BROWSER_ACTION",

    // Account automation
    "START_ACCOUNT_CREATION",
    "FILL_ACCOUNT_FORM",
    "SAVE_ACCOUNT_FORM"
  ];

  // -----------------------------------------
  // DASHBOARD -> EXTENSION
  // -----------------------------------------

  window.addEventListener("message", event => {
    if (event.source !== window) return;

    if (event.origin !== window.location.origin) {
      return;
    }

    const message = event.data;

    if (message?.source !== "BOOKEZ_WEB_APP") {
      return;
    }

    if (
      message.extensionId !== EXTENSION_ID ||
      typeof message.requestId !== "string" ||
      !message.requestId.trim() ||
      !ALLOWED_REQUEST_TYPES.includes(message.type)
    ) {
      console.warn("[BookEZ][Bridge] Message rejected:", {
        reason: "BRIDGE_MESSAGE_REJECTED",
        type: message?.type || null,
        requestId: message?.requestId || null,
        extensionIdMatch: message?.extensionId === EXTENSION_ID
      });

      if (typeof message?.requestId === "string" && message.requestId.trim()) {
        window.postMessage(
          {
            source: "BOOKEZ_EXTENSION_BRIDGE",
            requestId: message.requestId,
            response: {
              success: false,
              errorCode: "BRIDGE_MESSAGE_REJECTED",
              requestId: message.requestId,
              message: "Bridge rejected message (invalid extension ID, requestId, or command)."
            }
          },
          window.location.origin
        );
      }
      return;
    }

    const payload = message.payload ?? {};

    if (
      typeof payload !== "object" ||
      payload === null ||
      Array.isArray(payload)
    ) {
      return;
    }

    // Forward the complete payload.
    // Keep the validated request type and requestId authoritative.
    const extensionMessage = {
      ...payload,
      type: message.type,
      requestId: message.requestId
    };

    console.log(
      "[BookEZ][Bridge] Forwarding request:",
      {
        command: extensionMessage.type,
        requestId: message.requestId,
        proposalId: payload.proposalId || null,
        tabId: payload.tabId ?? null,
        websiteId: payload.websiteId || null,
        origin: event.origin
      }
    );

    try {
      chrome.runtime.sendMessage(
        EXTENSION_ID,
        extensionMessage,
        response => {
          const runtimeError = chrome.runtime.lastError;

          const bridgeResponse = runtimeError
            ? {
              success: false,
              errorCode: "EXTENSION_MESSAGE_FAILED",
              requestId: message.requestId,
              message: runtimeError.message
            }
            : response
              ? {
                ...response,
                requestId: response.requestId || message.requestId
              }
              : {
                success: false,
                errorCode: "EXTENSION_MESSAGE_FAILED",
                requestId: message.requestId,
                message: "Extension returned an empty response."
              };

          console.log(
            "[BookEZ][Bridge] Response received:",
            {
              command: message.type,
              requestId: message.requestId,
              success: bridgeResponse.success,
              errorCode: bridgeResponse.errorCode || null,
              message: bridgeResponse.success ? undefined : bridgeResponse.message
            }
          );

          window.postMessage(
            {
              source: "BOOKEZ_EXTENSION_BRIDGE",
              requestId: message.requestId,
              response: bridgeResponse
            },
            window.location.origin
          );
        }
      );
    } catch (error) {
      console.error("[BookEZ][Bridge] Extension sendMessage threw:", {
        command: message.type,
        requestId: message.requestId,
        error: error.message
      });

      window.postMessage(
        {
          source: "BOOKEZ_EXTENSION_BRIDGE",
          requestId: message.requestId,
          response: {
            success: false,
            errorCode: "EXTENSION_MESSAGE_FAILED",
            requestId: message.requestId,
            message: `${error.message || "Extension context invalidated."} Refresh the dashboard page.`
          }
        },
        window.location.origin
      );
    }
  });

  // -----------------------------------------
  // EXTENSION -> DASHBOARD EVENTS
  // -----------------------------------------

  chrome.runtime.onMessage.addListener(message => {
    const allowedEvents = [
      "BOOKEZ_LOGIN_STATUS_EVENT",
      "BOOKEZ_ACTIVE_TAB_EVENT"
    ];

    if (!allowedEvents.includes(message?.type)) {
      return;
    }

    window.postMessage(
      {
        source: "BOOKEZ_EXTENSION_EVENT",
        type: message.type,
        payload: message.payload
      },
      window.location.origin
    );
  });

  console.log(
    "[BookEZ] Localhost bridge initialized successfully."
  );
})();
