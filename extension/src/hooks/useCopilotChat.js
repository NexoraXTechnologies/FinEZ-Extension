
import { useState, useRef, useCallback } from "react";
import { api } from "../services/api.js";
import { HISTORY_LIMIT, REQUEST_TIMEOUT_MS } from "../config/constants.js";

let nextId = 1;
const makeId = () => nextId++;

// Only these browser actions are allowed.
const ALLOWED_WEBSITE_IDS = ["finez_uat", "finez_live"];

/**
 * Sends an approved browser action to Chrome background service worker.
 */
function dispatchBrowserAction(action) {
  return new Promise((resolve, reject) => {
    const chromeApi = globalThis.chrome;

    if (!chromeApi?.runtime?.sendMessage) {
      reject(new Error("Chrome extension runtime is unavailable."));
      return;
    }

    // Validate action before sending it to the background.
    if (
      action?.type !== "OPEN_WEBSITE" ||
      !ALLOWED_WEBSITE_IDS.includes(action?.websiteId)
    ) {
      reject(new Error("Invalid or unauthorized browser action."));
      return;
    }

    chromeApi.runtime.sendMessage(
      {
        type: "BOOKEZ_BROWSER_ACTION",
        action: {
          type: "OPEN_WEBSITE",
          websiteId: action.websiteId
        }
      },
      (response) => {
        const runtimeError = chromeApi.runtime.lastError;

        if (runtimeError) {
          reject(new Error(runtimeError.message));
          return;
        }

        if (!response?.success) {
          reject(
            new Error(
              response?.message || "Browser navigation failed."
            )
          );
          return;
        }

        resolve(response);
      }
    );
  });
}

/**
 * Custom hook to manage AI Copilot conversation,
 * tool tracing, browser navigation and follow-up suggestions.
 */
export function useCopilotChat({
  onTraceUpdate,
  dataSource = "live"
} = {}) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [dynamicFollowUps, setDynamicFollowUps] = useState([]);

  const abortControllerRef = useRef(null);

  const sendMessage = useCallback(
    async (text) => {
      const question = (text ?? input).trim();

      if (!question || loading) return;

      const history = messages
        .filter((message) => !message.error)
        .slice(-HISTORY_LIMIT)
        .map((message) => ({
          role: message.role,
          text: message.text
        }));

      const userMsgId = makeId();
      const assistantMsgId = makeId();
      const startTime = Date.now();

      setMessages((prev) => [
        ...prev,
        {
          id: userMsgId,
          role: "user",
          text: question
        },
        {
          id: assistantMsgId,
          role: "assistant",
          text: "",
          loading: true,
          source: null,
          tools: []
        }
      ]);

      setInput("");
      setLoading(true);

      const controller = new AbortController();
      abortControllerRef.current = controller;

      const timeoutId = setTimeout(
        () => controller.abort(),
        REQUEST_TIMEOUT_MS
      );

      try {
        const data = await api.sendChat({
          question,
          history,
          dataSource,
          signal: controller.signal
        });

        clearTimeout(timeoutId);

        let answer = data.answer || "No response content received.";

        // -----------------------------------------
        // BROWSER NAVIGATION EXECUTION
        // -----------------------------------------

        const browserActions = Array.isArray(data.browserActions)
          ? data.browserActions
          : [];

        for (const action of browserActions) {
          try {
            const result = await dispatchBrowserAction(action);

            answer += `\n\n${result.message || "Browser navigation completed successfully."}`;

          } catch (actionError) {
            console.error(
              "[Copilot] Browser navigation failed:",
              actionError
            );

            answer += `\n\nBrowser navigation failed: ${actionError.message}`;
          }
        }

        // -----------------------------------------
        // UPDATE ASSISTANT MESSAGE
        // -----------------------------------------

        const elapsedSec = (
          (Date.now() - startTime) / 1000
        ).toFixed(1);

        setMessages((prev) =>
          prev.map((message) =>
            message.id === assistantMsgId
              ? {
                  ...message,
                  text: answer,
                  loading: false,
                  source:
                    data.source ||
                    (data.tools?.length > 0
                      ? "groq+mcp"
                      : browserActions.length > 0
                        ? "groq+browser"
                        : "groq"),
                  tools: data.tools || (
                    data.tool ? [data.tool] : []
                  ),
                  elapsed: elapsedSec
                }
              : message
          )
        );

        // -----------------------------------------
        // FOLLOW-UP SUGGESTIONS
        // -----------------------------------------

        if (
          Array.isArray(data.followUps) &&
          data.followUps.length > 0
        ) {
          setDynamicFollowUps(data.followUps);
        }

        // -----------------------------------------
        // TRACE UPDATE
        // -----------------------------------------

        if (
          data.trace &&
          typeof onTraceUpdate === "function"
        ) {
          onTraceUpdate(data.trace);
        }

      } catch (err) {
        clearTimeout(timeoutId);

        const isAbort = err.name === "AbortError";

        const errorText = isAbort
          ? "Request timed out. Please try a simpler question."
          : err.message ||
            "Something went wrong while connecting to the AI Copilot.";

        setMessages((prev) =>
          prev.map((message) =>
            message.id === assistantMsgId
              ? {
                  ...message,
                  text: errorText,
                  loading: false,
                  error: true,
                  source: "error"
                }
              : message
          )
        );

      } finally {
        clearTimeout(timeoutId);
        setLoading(false);
        abortControllerRef.current = null;
      }
    },
    [
      input,
      loading,
      messages,
      dataSource,
      onTraceUpdate
    ]
  );

  const clearMessages = useCallback(() => {
    setMessages([]);
    setDynamicFollowUps([]);
  }, []);

  return {
    messages,
    input,
    setInput,
    loading,
    dynamicFollowUps,
    sendMessage,
    clearMessages
  };
}
