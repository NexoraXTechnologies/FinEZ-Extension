import { useState, useRef, useCallback } from "react";
import { api } from "../services/api.js";
import { HISTORY_LIMIT, REQUEST_TIMEOUT_MS } from "../config/constants.js";

let nextId = 1;
const makeId = () => nextId++;

/**
 * Custom hook to manage AI Copilot conversation, tool tracing, and dynamic follow-up suggestions.
 */
export function useCopilotChat({ onTraceUpdate, dataSource = "live" } = {}) {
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
        .filter((m) => !m.error)
        .slice(-HISTORY_LIMIT)
        .map((m) => ({ role: m.role, text: m.text }));

      const userMsgId = makeId();
      setMessages((prev) => [...prev, { id: userMsgId, role: "user", text: question }]);
      setInput("");
      setLoading(true);

      const assistantMsgId = makeId();
      const startTime = Date.now();

      setMessages((prev) => [
        ...prev,
        {
          id: assistantMsgId,
          role: "assistant",
          text: "",
          loading: true,
          source: null,
          tools: []
        }
      ]);

      const controller = new AbortController();
      abortControllerRef.current = controller;
      const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

      try {
        const data = await api.sendChat({
          question,
          history,
          dataSource,
          signal: controller.signal
        });

        clearTimeout(timeoutId);
        const elapsedSec = ((Date.now() - startTime) / 1000).toFixed(1);

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  text: data.answer || "No response content received.",
                  loading: false,
                  source: data.source || (data.tools?.length > 0 ? "groq+mcp" : "groq"),
                  tools: data.tools || (data.tool ? [data.tool] : []),
                  elapsed: elapsedSec
                }
              : m
          )
        );

        if (Array.isArray(data.followUps) && data.followUps.length > 0) {
          setDynamicFollowUps(data.followUps);
        }

        if (data.trace && typeof onTraceUpdate === "function") {
          onTraceUpdate(data.trace);
        }
      } catch (err) {
        clearTimeout(timeoutId);
        const isAbort = err.name === "AbortError";
        const errorText = isAbort
          ? "Request timed out after 3 minutes. Please try a simpler question."
          : err.message || "Something went wrong while connecting to the AI Copilot.";

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  text: errorText,
                  loading: false,
                  error: true,
                  source: "error"
                }
              : m
          )
        );
      } finally {
        setLoading(false);
        abortControllerRef.current = null;
      }
    },
    [input, loading, messages, dataSource, onTraceUpdate]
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

