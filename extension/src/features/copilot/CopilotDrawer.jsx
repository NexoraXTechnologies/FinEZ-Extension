
import React, { useRef, useEffect } from "react";
import { MessageBubble } from "./MessageBubble";
import { ChatInput } from "./ChatInput";
import {
  Bot,
  Sparkles,
  Maximize2,
  Minimize2,
  Trash2,
  X,
  Minus
} from "lucide-react";

export function CopilotDrawer({
  isOpen,
  onClose,
  isExpanded,
  onToggleExpand,

  // Chat messages and input
  messages = [],
  loading = false,
  input = "",
  setInput,
  onSend,
  onClearChat,

  // Suggestions and follow-ups
  suggestions = [],
  onSelectSuggestion,
  onFollowUp,

  // Browser navigation approval
  onApproveAction,
  onRejectAction,

  // Account creation workflow
  onApproveAccountProposal,
  onFillAccountProposal,
  onSaveAccountProposal,
  onRejectAccountProposal,

  textareaRef,
  apiUrl
}) {
  const bottomRef = useRef(null);
  const messagesContainerRef = useRef(null);

  // -----------------------------------------
  // AUTO SCROLL
  // -----------------------------------------

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end"
    });
  }, [messages, loading]);

  // -----------------------------------------
  // DRAWER VISIBILITY
  // -----------------------------------------

  if (!isOpen) return null;

  // -----------------------------------------
  // UI
  // -----------------------------------------

  return (
    <div
      role="dialog"
      aria-label="BookEZ AI Assistant"
      aria-modal="false"
      className={`no-print fixed bottom-5 right-5 z-50 flex flex-col overflow-hidden rounded-2xl border border-slate-300 bg-white transition-all duration-300 ${
        isExpanded
          ? "h-[86vh] max-h-[860px] w-[95vw] sm:w-[740px] md:w-[840px]"
          : "h-[640px] max-h-[85vh] w-[94vw] sm:w-[480px] md:w-[520px]"
      }`}
      style={{
        boxShadow:
          "0 24px 50px -12px rgba(15, 23, 42, 0.28), 0 0 0 1px rgba(15, 23, 42, 0.08)"
      }}
    >
      {/* =====================================
          HEADER
      ====================================== */}

      <div className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-slate-900 px-4 py-3 text-white">

        {/* Brand */}
        <div className="flex items-center gap-2.5">

          <div className="relative flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-500 to-indigo-600 text-white shadow-sm ring-1 ring-white/20">
            <Bot className="h-4 w-4" />

            <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 animate-pulse rounded-full bg-emerald-400 ring-2 ring-slate-900" />
          </div>

          <div>
            <div className="flex items-center gap-2">

              <h3 className="text-sm font-bold tracking-wide text-white">
                BookEZ AI Copilot
              </h3>

              <span className="inline-flex items-center rounded border border-indigo-400/30 bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-indigo-300">
                Groq 120B
              </span>

            </div>

            <p className="text-[11px] text-slate-400">
              Procurement & Master Data Assistant
            </p>
          </div>

        </div>

        {/* Window Controls */}
        <div className="flex items-center gap-1">

          {/* Clear Chat */}
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => onClearChat?.()}
              disabled={loading}
              className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-40"
              title="Clear chat history"
              aria-label="Clear chat history"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}

          {/* Expand / Restore */}
          <button
            type="button"
            onClick={() => onToggleExpand?.()}
            className="hidden cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white sm:inline-flex"
            title={
              isExpanded
                ? "Restore compact window size"
                : "Expand popup width"
            }
            aria-label={
              isExpanded
                ? "Restore window"
                : "Expand window"
            }
          >
            {isExpanded ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>

          {/* Minimize */}
          <button
            type="button"
            onClick={() => onClose?.()}
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
            title="Minimize to launcher"
            aria-label="Minimize BookEZ Copilot"
          >
            <Minus className="h-4 w-4" />
          </button>

          {/* Close */}
          <button
            type="button"
            onClick={() => onClose?.()}
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/20 hover:text-rose-300"
            title="Close AI popup"
            aria-label="Close BookEZ Copilot"
          >
            <X className="h-4 w-4" />
          </button>

        </div>
      </div>

      {/* =====================================
          MESSAGES STREAM
      ====================================== */}

      <div
        ref={messagesContainerRef}
        className="flex-1 space-y-3.5 overflow-y-auto bg-slate-50/70 px-4 py-4"
      >

        {/* Empty State */}
        {messages.length === 0 && !loading && (
          <div className="px-4 pb-2 pt-6 text-center">

            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600 shadow-sm">
              <Sparkles className="h-6 w-6" />
            </div>

            <h4 className="text-sm font-bold text-slate-900">
              How can I assist your ERP workflow today?
            </h4>

            <p className="mx-auto mt-1 max-w-xs font-sans text-xs leading-relaxed text-slate-500">
              Get insights from your ERP records and assistance with procurement and master data workflows.
            </p>

            {/* Suggestions */}
            {suggestions.length > 0 && (
              <div className="mt-4 space-y-2 text-left">

                {suggestions.slice(0, 4).map((sugg, index) => (
                  <button
                    key={`${sugg}-${index}`}
                    type="button"
                    onClick={() => onSelectSuggestion?.(sugg)}
                    disabled={loading}
                    className="w-full cursor-pointer rounded-xl border border-slate-200 bg-white p-2.5 text-left text-xs text-slate-700 shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-700 disabled:cursor-not-allowed"
                  >
                    {sugg}
                  </button>
                ))}

              </div>
            )}

          </div>
        )}

        {/* Message List */}
        {messages.map(message => (
          <MessageBubble
            key={message.id}
            message={message}

            // Follow-up questions
            onFollowUp={onFollowUp}

            // Browser navigation approval
            onApproveAction={onApproveAction}
            onRejectAction={onRejectAction}

            // Account creation proposal workflow
            onApproveAccountProposal={onApproveAccountProposal}
            onFillAccountProposal={onFillAccountProposal}
            onSaveAccountProposal={onSaveAccountProposal}
            onRejectAccountProposal={onRejectAccountProposal}
          />
        ))}

        {/* Loading Indicator */}
        {loading && (
          <div className="flex justify-start gap-2.5">

            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white shadow-sm">
              <Bot className="h-4 w-4" />
            </div>

            <div className="flex items-center gap-2 rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-3.5 py-2.5 shadow-sm">

              <div className="flex items-center gap-1">
                {[0, 150, 300].map(delay => (
                  <span
                    key={delay}
                    className="h-2 w-2 animate-bounce rounded-full bg-indigo-500"
                    style={{
                      animationDelay: `${delay}ms`
                    }}
                  />
                ))}
              </div>

              <span className="text-xs font-medium text-slate-500">
                Reasoning with BookEZ ERP records...
              </span>

            </div>
          </div>
        )}

        {/* Scroll Anchor */}
        <div ref={bottomRef} />

      </div>

      {/* =====================================
          CHAT INPUT
      ====================================== */}

      <div className="shrink-0">
        <ChatInput
          input={input}
          setInput={setInput}
          loading={loading}
          onSend={onSend}
          suggestions={[]}
          onSelectSuggestion={onSelectSuggestion}
          textareaRef={textareaRef}
          apiUrl={apiUrl}
        />
      </div>

    </div>
  );
}
