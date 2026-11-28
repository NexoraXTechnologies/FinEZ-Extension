import React from "react";
import {
  Sparkles,
  Bot,
  MessageSquare,
  Database,
  Terminal
} from "lucide-react";

export function Navbar({
  online,
  copilotOpen,
  onToggleCopilot,
  traceOpen,
  onToggleTrace
}) {
  const statusStyles =
    online === null
      ? { dot: "bg-slate-400", text: "Checking ERP...", box: "bg-slate-100 text-slate-600" }
      : online
        ? { dot: "bg-emerald-500", text: "ERP & Groq Online", box: "bg-emerald-50 text-emerald-700 border-emerald-200/60" }
        : { dot: "bg-red-500", text: "Backend Offline", box: "bg-red-50 text-red-700 border-red-200/60" };

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex w-full items-center justify-between px-4 py-2.5 sm:px-6">
        {/* Brand & Workspace Details */}
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-500 text-sm font-bold text-white shadow-sm ring-2 ring-indigo-100">
            T
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold tracking-tight text-slate-900">
                TaxSoln Enterprise Suite
              </h1>
              <span className="hidden items-center gap-1 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-mono font-medium text-slate-600 md:inline-flex">
                <Database className="h-2.5 w-2.5 text-slate-500" /> DB: 9579486979
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Financial Intelligence & Procurement Audit Platform
            </p>
          </div>
        </div>

        {/* Status & Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Live ERP Database Indicator */}
          <div className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-slate-100 border border-slate-200/80 px-2.5 py-1 text-xs font-semibold text-slate-700">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <Database className="h-3 w-3 text-slate-500" />
            <span>Live DB: 9579486979</span>
          </div>

          {/* Status Badge */}
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium shadow-2xs ${statusStyles.box}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${statusStyles.dot}`} />
            <span className="hidden sm:inline">{statusStyles.text}</span>
            <span className="sm:hidden">{online ? "Live" : "Offline"}</span>
          </span>

          {/* View API Trace (Developer Mode) Button */}
          <button
            type="button"
            onClick={onToggleTrace}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold shadow-2xs transition ${
              traceOpen
                ? "border-emerald-500 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/30"
                : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
            }`}
            title="Inspect MCP Tool Calls, Latency & PII Masking Shield"
          >
            <Terminal className="h-3.5 w-3.5 text-emerald-600" />
            <span className="hidden md:inline">View API Trace</span>
            <span className="md:hidden">Trace</span>
            <span className="rounded bg-emerald-100 px-1 py-0.2 text-[9px] font-mono font-bold text-emerald-800">
              DEV
            </span>
          </button>

          {/* AI Copilot Popup Toggle Button */}
          <button
            type="button"
            onClick={onToggleCopilot}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-bold transition shadow-xs ${
              copilotOpen
                ? "bg-indigo-600 text-white shadow-indigo-200 hover:bg-indigo-700"
                : "border border-indigo-200 bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100"
            }`}
            title={copilotOpen ? "Minimize AI Assistant" : "Open AI Assistant Popup"}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">AI Copilot</span>
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
          </button>
        </div>
      </div>
    </header>
  );
}
