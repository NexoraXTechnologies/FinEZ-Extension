import React, { useRef, useEffect } from "react";
import { MessageBubble } from "./MessageBubble";
import { ChatInput } from "./ChatInput";
import {
  Bot,
  Sparkles,
  Maximize2,
  Minimize2,
  Trash2,
  Cpu,
  ShieldCheck,
  X,
  Minus,
  MessageSquare
} from "lucide-react";

export function CopilotDrawer({
  isOpen,
  onClose,
  isExpanded,
  onToggleExpand,
  messages,
  loading,
  input,
  setInput,
  onSend,
  onClearChat,
  suggestions,
  onSelectSuggestion,
  onFollowUp,
  textareaRef,
  apiUrl
}) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-label="TaxSoln AI Assistant Popup"
      className={`no-print fixed bottom-5 right-5 z-50 flex flex-col rounded-2xl border border-slate-300 bg-white transition-all duration-300 overflow-hidden ${
        isExpanded
          ? "w-[95vw] sm:w-[740px] md:w-[840px] h-[86vh] max-h-[860px]"
          : "w-[94vw] sm:w-[480px] md:w-[520px] h-[640px] max-h-[85vh]"
      }`}
      style={{
        boxShadow:
          "0 24px 50px -12px rgba(15, 23, 42, 0.28), 0 0 0 1px rgba(15, 23, 42, 0.08)"
      }}
    >
      {/* Floating Popup Header */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-4 py-3 text-white">
        <div className="flex items-center gap-2.5">
          <div className="relative flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-500 to-indigo-600 text-white shadow-sm ring-1 ring-white/20">
            <Bot className="h-4 w-4" />
            <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-slate-900 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-white tracking-wide">
                TaxSoln AI Copilot
              </h3>
              <span className="inline-flex items-center rounded bg-indigo-500/20 px-1.5 py-0.2 text-[10px] font-mono font-semibold text-indigo-300 border border-indigo-400/30">
                Groq 120B
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Procurement & Master Data Assistant (Live DB: 9579486979)
            </p>
          </div>
        </div>

        {/* Action & Window Control Icons */}
        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClearChat}
              className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-red-400 transition"
              title="Clear chat history"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onToggleExpand}
            className="hidden sm:inline-flex cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
            title={isExpanded ? "Restore compact window size" : "Expand popup width"}
          >
            {isExpanded ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>

          {/* Minimize Button */}
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
            title="Minimize to right-corner launcher"
          >
            <Minus className="h-4 w-4" />
          </button>

          {/* Close Button */}
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300 transition"
            title="Close AI popup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Messages Stream */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 bg-slate-50/70">
        {messages.length === 0 && !loading && (
          <div className="pt-6 pb-2 text-center px-4">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600 shadow-2xs">
              <Sparkles className="h-6 w-6" />
            </div>
            <h4 className="text-sm font-bold text-slate-900">
              How can I assist your ERP workflow today?
            </h4>
            <p className="mx-auto mt-1 max-w-xs text-xs text-slate-500 leading-relaxed font-sans">
              All answers are formatted in structured tables and rows with Notepad export. Powered by live MongoDB records.
            </p>

            <div className="mt-4 space-y-2 text-left">
              {suggestions.slice(0, 4).map((sugg) => (
                <button
                  key={sugg}
                  type="button"
                  onClick={() => onSelectSuggestion(sugg)}
                  className="w-full cursor-pointer rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-slate-700 shadow-2xs hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-700 transition text-left"
                >
                  {sugg}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message) => (
          <MessageBubble
            key={message.id}
            message={message}
            onFollowUp={onFollowUp}
          />
        ))}

        {loading && (
          <div className="flex justify-start gap-2.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white shadow-2xs">
              <Bot className="h-4 w-4" />
            </div>
            <div className="flex items-center gap-2 rounded-2xl rounded-bl-xs border border-slate-200 bg-white px-3.5 py-2.5 shadow-xs">
              <div className="flex items-center gap-1">
                {[0, 150, 300].map((delay) => (
                  <span
                    key={delay}
                    className="h-2 w-2 animate-bounce rounded-full bg-indigo-500"
                    style={{ animationDelay: `${delay}ms` }}
                  />
                ))}
              </div>
              <span className="text-xs font-medium text-slate-500">
                Reasoning with TaxSoln ERP records...
              </span>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Footer Chat Input (Voice + Text) */}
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
  );
}
