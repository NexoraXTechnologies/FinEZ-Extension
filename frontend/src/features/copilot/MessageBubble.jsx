import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { InteractiveTable } from "../../components/common/InteractiveTable";
import { DynamicChart } from "../../components/common/DynamicChart";
import {
  Database,
  Bot,
  User,
  Copy,
  Check,
  Sparkles,
  ArrowRight,
  Zap,
  ShieldCheck,
  ChevronDown,
  Cpu,
  FileText
} from "lucide-react";

const TOOL_LABELS = {
  get_all_grns: "GRNs",
  get_all_purchase_orders: "Purchase Orders",
  get_all_purchase_invoices: "Purchase Invoices",
  get_all_accounts: "Accounts",
  get_all_products: "Products",
  reconcile_three_way_matching: "3-Way Matching Engine"
};

const markdownComponents = {
  h1: ({ children }) => (
    <h3 className="mb-2 mt-3 text-base font-bold text-slate-900 border-b border-slate-200 pb-1">
      {children}
    </h3>
  ),
  h2: ({ children }) => (
    <h3 className="mb-2 mt-3 text-base font-bold text-slate-900 border-b border-slate-200 pb-1">
      {children}
    </h3>
  ),
  h3: ({ children }) => (
    <h4 className="mb-1.5 mt-2.5 text-sm font-semibold text-slate-900">
      {children}
    </h4>
  ),
  p: ({ children }) => <p className="my-1.5 leading-relaxed text-slate-700 text-sm">{children}</p>,
  ul: ({ children }) => (
    <ul className="my-2 list-disc space-y-1 pl-5 text-slate-700 text-sm">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="my-2 list-decimal space-y-1 pl-5 text-slate-700 text-sm">{children}</ol>
  ),
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  strong: ({ children }) => (
    <strong className="font-semibold text-slate-900">{children}</strong>
  ),
  hr: () => <hr className="my-2.5 border-slate-200" />,
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="text-indigo-600 underline font-medium hover:text-indigo-800"
    >
      {children}
    </a>
  ),
  pre: ({ children }) => (
    <div className="my-2.5 overflow-hidden rounded-lg border border-slate-700 bg-slate-950 font-mono text-xs shadow-inner">
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-3 py-1 text-[11px] text-slate-400">
        <span className="flex items-center gap-1.5 text-emerald-400">
          <FileText className="h-3.5 w-3.5" /> Plaintext / Notepad Output
        </span>
      </div>
      <div className="overflow-x-auto p-3 text-emerald-300">
        {children}
      </div>
    </div>
  ),
  code: ({ className, children }) => {
    const isChart = className === "language-chart";
    if (isChart) {
      try {
        const rawJson = String(children).trim();
        const config = JSON.parse(rawJson);
        return (
          <DynamicChart
            type={config.type || "bar"}
            title={config.title || "Visual Analytics"}
            data={config.data || []}
            dataKey={config.dataKey || "value"}
            categoryKey={config.categoryKey || "name"}
          />
        );
      } catch (e) {
        console.warn("Failed to parse chart code block:", e);
      }
    }
    return (
      <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[0.85em] font-mono font-medium text-slate-800 border border-slate-200/80">
        {children}
      </code>
    );
  },
  table: ({ children }) => <InteractiveTable>{children}</InteractiveTable>,
  thead: ({ children }) => (
    <thead className="bg-slate-100 text-xs font-mono font-bold uppercase tracking-wider text-slate-800 border-b-2 border-slate-300">
      {children}
    </thead>
  ),
  th: ({ children }) => (
    <th className="px-3 py-2 font-mono font-bold text-slate-800 border-r border-slate-200 last:border-r-0">
      {children}
    </th>
  ),
  td: ({ children }) => {
    const raw = String(children).toLowerCase().trim();

    // Sleek Status Badges Matrix
    if (raw === "open" || raw === "active") {
      return (
        <td className="border-b border-slate-200 px-3 py-1.5 font-mono text-xs">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.2 text-[10px] font-semibold text-emerald-700 border border-emerald-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Open
          </span>
        </td>
      );
    }
    if (raw === "pending" || raw === "under review" || raw === "notrequired") {
      return (
        <td className="border-b border-slate-200 px-3 py-1.5 font-mono text-xs">
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.2 text-[10px] font-semibold text-amber-700 border border-amber-200">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            {String(children)}
          </span>
        </td>
      );
    }
    if (raw === "rejected" || raw === "cancelled" || raw === "failed" || raw === "variance detected") {
      return (
        <td className="border-b border-slate-200 px-3 py-1.5 font-mono text-xs">
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.2 text-[10px] font-semibold text-rose-700 border border-rose-200">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
            {String(children)}
          </span>
        </td>
      );
    }
    if (raw === "closed" || raw === "posted" || raw === "completed" || raw === "3-way matched") {
      return (
        <td className="border-b border-slate-200 px-3 py-1.5 font-mono text-xs">
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.2 text-[10px] font-semibold text-slate-700 border border-slate-200">
            <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
            {String(children)}
          </span>
        </td>
      );
    }

    return (
      <td className="border-b border-slate-200 border-r border-slate-100 last:border-r-0 px-3 py-1.5 font-mono text-xs text-slate-700">
        {children}
      </td>
    );
  }
};

export function MessageBubble({ message, onFollowUp }) {
  const [copied, setCopied] = useState(false);
  const [showTrace, setShowTrace] = useState(false);

  const handleCopyText = () => {
    navigator.clipboard.writeText(message.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (message.role === "user") {
    return (
      <div className="flex justify-end gap-2.5">
        <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-xs bg-indigo-600 px-4 py-2.5 text-sm leading-relaxed text-white shadow-sm font-sans">
          {message.text}
        </div>
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700">
          <User className="h-4 w-4" />
        </div>
      </div>
    );
  }

  if (message.error) {
    return (
      <div className="flex justify-start gap-2.5">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700">
          <Bot className="h-4 w-4" />
        </div>
        <div className="max-w-[85%] rounded-2xl rounded-bl-xs border border-red-200 bg-red-50/80 px-4 py-2.5 text-sm text-red-700 shadow-2xs font-sans">
          {message.text}
        </div>
      </div>
    );
  }

  // Follow-up suggestions from backend or derived
  const followUps =
    message.followUps && message.followUps.length > 0
      ? message.followUps
      : message.tools?.includes("get_all_grns")
        ? ["Show vendor details for these GRNs", "Check matching Purchase Orders"]
        : message.tools?.includes("get_all_purchase_orders")
          ? ["Check GRNs for these POs", "Show all vendor accounts"]
          : message.tools?.includes("get_all_accounts")
            ? ["Show open POs for these accounts", "List all products"]
            : message.tools?.includes("get_all_products")
              ? ["Show tax breakdown for products", "Show all vendor accounts"]
              : [];

  return (
    <div className="group flex justify-start gap-2.5">
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-indigo-600 to-indigo-500 text-white shadow-2xs">
        <Bot className="h-4 w-4" />
      </div>

      <div className="max-w-[95%] space-y-2">
        <div className="relative rounded-2xl rounded-bl-xs border border-slate-200/90 bg-white p-3.5 text-sm text-slate-700 shadow-xs [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 font-sans">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={markdownComponents}
          >
            {message.text}
          </ReactMarkdown>

          <button
            onClick={handleCopyText}
            type="button"
            className="absolute top-2.5 right-2.5 opacity-0 group-hover:opacity-100 transition inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white/90 px-1.5 py-1 text-[11px] font-medium text-slate-500 shadow-2xs hover:bg-slate-50 cursor-pointer"
            title="Copy response"
          >
            {copied ? (
              <Check className="h-3 w-3 text-emerald-600" />
            ) : (
              <Copy className="h-3 w-3" />
            )}
          </button>
        </div>

        {/* Source & Trace Badges */}
        <div className="flex flex-wrap items-center gap-1.5 pl-1">
          {message.tools && message.tools.length > 0 ? (
            message.tools.map((tool) => (
              <span
                key={tool}
                className="inline-flex items-center gap-1 rounded-full bg-indigo-50/90 border border-indigo-100/80 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 font-sans"
              >
                <Database className="h-3 w-3 text-indigo-500" />
                Live ERP: {TOOL_LABELS[tool] || tool}
              </span>
            ))
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500 font-sans">
              <Sparkles className="h-3 w-3 text-slate-400" />
              Answered from context
            </span>
          )}

          {/* Trace Inspector Button */}
          {message.trace && (
            <button
              type="button"
              onClick={() => setShowTrace(!showTrace)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600 shadow-2xs hover:bg-slate-50 transition font-sans"
              title="Inspect execution trace"
            >
              <Zap className="h-3 w-3 text-amber-500" />
              <span>{message.trace.latencyMs}ms</span>
              <span className="text-slate-300">•</span>
              <ShieldCheck className="h-3 w-3 text-emerald-600" />
              <ChevronDown
                className={`h-2.5 w-2.5 text-slate-400 transition-transform ${
                  showTrace ? "rotate-180" : ""
                }`}
              />
            </button>
          )}
        </div>

        {/* Expandable Trace Panel */}
        {showTrace && message.trace && (
          <div className="ml-1 rounded-xl border border-slate-200 bg-slate-50/90 p-3 text-xs text-slate-700 shadow-2xs space-y-1.5 animate-fadeIn font-sans">
            <div className="flex items-center justify-between font-semibold text-slate-800 border-b border-slate-200 pb-1">
              <span className="flex items-center gap-1">
                <Cpu className="h-3.5 w-3.5 text-indigo-600" /> Execution Trace Details
              </span>
              <span className="font-mono text-[10px] text-slate-500">
                Latency: {message.trace.latencyMs}ms
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
              <div>
                <span className="text-slate-500">AI Model:</span>{" "}
                <span className="font-mono font-medium text-slate-800">
                  {message.trace.model}
                </span>
              </div>
              <div>
                <span className="text-slate-500">PII Masking:</span>{" "}
                <span className="font-medium text-emerald-700">
                  Active (PAN, Phone, Address protected)
                </span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-500">MCP Tools Executed:</span>{" "}
                <span className="font-mono font-medium text-indigo-700">
                  {message.trace.toolsUsed?.join(", ") || "None (Answered from context)"}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Smart Follow-up Action Pills */}
        {followUps.length > 0 && onFollowUp && (
          <div className="flex flex-wrap items-center gap-1.5 pl-1 pt-0.5">
            <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1 font-sans">
              <Sparkles className="h-3 w-3 text-indigo-500" /> Next:
            </span>
            {followUps.map((action) => (
              <button
                key={action}
                type="button"
                onClick={() => onFollowUp(action)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 font-sans"
              >
                <span>{action}</span>
                <ArrowRight className="h-2.5 w-2.5 text-slate-400" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
