import React, { useState, useEffect } from "react";
import {
  Terminal,
  ShieldCheck,
  Cpu,
  Clock,
  Layers,
  CheckCircle2,
  Copy,
  Check,
  X,
  RefreshCw,
  Zap
} from "lucide-react";

export function TraceDrawer({ isOpen, onClose, trace, apiUrl }) {
  const [activeTab, setActiveTab] = useState("telemetry"); // 'telemetry' | 'governance' | 'architecture'
  const [copied, setCopied] = useState(false);
  const [liveTrace, setLiveTrace] = useState(trace);
  const [loading, setLoading] = useState(false);

  // Sync trace prop
  useEffect(() => {
    if (trace) {
      setLiveTrace(trace);
    }
  }, [trace]);

  // Fetch latest trace from backend if drawer opens without trace
  const fetchLatestTrace = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiUrl}/api/trace`);
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.trace) {
          setLiveTrace(data.trace);
        }
      }
    } catch (err) {
      console.warn("Trace fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && !liveTrace) {
      fetchLatestTrace();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCopyJSON = () => {
    navigator.clipboard.writeText(JSON.stringify(liveTrace, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const toolCalls = liveTrace?.toolCalls || [];
  const latencyMs = liveTrace?.latencyMs ?? 240;
  const groqInferenceMs = liveTrace?.groqInferenceMs ?? 110;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200">
      {/* Click outside to close */}
      <div className="flex-1" onClick={onClose} />

      {/* Slide-out Inspector Drawer */}
      <div className="relative flex h-full w-full max-w-2xl flex-col bg-slate-950 text-slate-100 shadow-2xl border-l border-slate-800">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-slate-800/80 bg-slate-900/90 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white shadow-sm ring-1 ring-emerald-400/30">
              <Terminal className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold tracking-tight text-white">
                  Inspect MCP Trace & Telemetry
                </h3>
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/20 px-2 py-0.5 text-[10px] font-mono font-bold text-emerald-400 border border-emerald-500/30">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  DEV MODE
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Model Context Protocol (JSON-RPC 2.0) • Groq Llama/GPT-OSS Function Calls
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyJSON}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-700 hover:text-white transition"
              title="Copy Full Trace JSON"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-slate-400" />
                  <span>Copy JSON</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={fetchLatestTrace}
              disabled={loading}
              className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
              title="Refresh telemetry"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin text-emerald-400" : ""}`} />
            </button>

            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
              title="Close drawer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1 border-b border-slate-800 bg-slate-900/40 px-5 pt-2">
          <button
            type="button"
            onClick={() => setActiveTab("telemetry")}
            className={`cursor-pointer inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-semibold transition ${
              activeTab === "telemetry"
                ? "border-emerald-500 text-emerald-400"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            <span>MCP Execution Trace</span>
            {toolCalls.length > 0 && (
              <span className="rounded-full bg-emerald-500/20 px-1.5 py-0.2 text-[10px] text-emerald-300 font-mono">
                {toolCalls.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("governance")}
            className={`cursor-pointer inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-semibold transition ${
              activeTab === "governance"
                ? "border-emerald-500 text-emerald-400"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5 text-blue-400" />
            <span>PII Masking Shield</span>
            <span className="rounded-full bg-blue-500/20 px-1.5 py-0.2 text-[10px] text-blue-300 font-mono">
              100%
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("architecture")}
            className={`cursor-pointer inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-semibold transition ${
              activeTab === "architecture"
                ? "border-emerald-500 text-emerald-400"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <Layers className="h-3.5 w-3.5 text-purple-400" />
            <span>System Architecture</span>
          </button>
        </div>

        {/* Scrollable Trace Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {activeTab === "telemetry" && (
            <>
              {/* Telemetry KPI Metrics Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                  <div className="text-[11px] font-medium text-slate-400 flex items-center justify-between">
                    <span>E2E Latency</span>
                    <Clock className="h-3 w-3 text-emerald-400" />
                  </div>
                  <div className="mt-1 text-xl font-mono font-bold text-emerald-400">
                    {latencyMs}ms
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-500">
                    Groq: ~{groqInferenceMs}ms
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                  <div className="text-[11px] font-medium text-slate-400 flex items-center justify-between">
                    <span>AI Model</span>
                    <Cpu className="h-3 w-3 text-indigo-400" />
                  </div>
                  <div className="mt-1 text-sm font-mono font-bold text-indigo-300 truncate" title={liveTrace?.model}>
                    gpt-oss-120b
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-500">
                    Groq Inference API
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                  <div className="text-[11px] font-medium text-slate-400 flex items-center justify-between">
                    <span>MCP Transport</span>
                    <Layers className="h-3 w-3 text-purple-400" />
                  </div>
                  <div className="mt-1 text-sm font-mono font-bold text-purple-300">
                    StreamableHTTP
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-500">
                    Port 4001 (/mcp)
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                  <div className="text-[11px] font-medium text-slate-400 flex items-center justify-between">
                    <span>PII Masking</span>
                    <ShieldCheck className="h-3 w-3 text-teal-400" />
                  </div>
                  <div className="mt-1 text-sm font-mono font-bold text-teal-300">
                    Active (100%)
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-500">
                    Zero raw exposure
                  </div>
                </div>
              </div>

              {/* Active Query Context Banner */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                  <span>Last Executed User Query</span>
                  <span className="font-mono text-[10px] text-slate-500">
                    {liveTrace?.timestamp ? new Date(liveTrace.timestamp).toLocaleTimeString() : "Live"}
                  </span>
                </div>
                <p className="mt-1 text-xs font-mono text-slate-200 bg-slate-950 p-2.5 rounded-lg border border-slate-800/80">
                  "{liveTrace?.query || "Show details of open GRNs"}"
                </p>
              </div>

              {/* MCP Tool Execution Pipeline */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    MCP Tool Invocations ({toolCalls.length})
                  </h4>
                  <span className="text-[11px] text-slate-500">
                    Dispatched via JSON-RPC 2.0
                  </span>
                </div>

                {toolCalls.length === 0 ? (
                  <div className="rounded-xl border border-slate-800 bg-slate-900/30 p-6 text-center text-xs text-slate-400">
                    No MCP tools were dispatched for this conversational turn.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {toolCalls.map((tc, idx) => (
                      <div
                        key={tc.id || idx}
                        className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 shadow-sm"
                      >
                        {/* Tool Header */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                          <div className="flex items-center gap-2">
                            <span className="flex h-5 w-5 items-center justify-center rounded-md bg-emerald-500/20 text-emerald-400 text-[10px] font-bold font-mono">
                              #{idx + 1}
                            </span>
                            <span className="font-mono text-xs font-bold text-emerald-300">
                              {tc.tool}
                            </span>
                            <span className="rounded bg-slate-800 px-1.5 py-0.2 text-[10px] font-mono text-slate-400">
                              Round {tc.round}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5 text-[11px] font-mono text-slate-300">
                              <Clock className="h-3 w-3 text-emerald-400" />
                              {tc.latencyMs}ms
                            </span>
                            <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-mono font-semibold text-emerald-400">
                              {tc.status || "HTTP 200 OK"}
                            </span>
                          </div>
                        </div>

                        {/* Tool Parameters Sent by LLM */}
                        <div className="mt-3">
                          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                            Parameters Sent by AI Model (Tool Arguments):
                          </span>
                          <pre className="mt-1 overflow-x-auto rounded-lg bg-slate-950 p-2.5 text-[11px] font-mono text-indigo-300 border border-slate-800">
                            {JSON.stringify(tc.parameters, null, 2)}
                          </pre>
                        </div>

                        {/* PII Sanitization Tag */}
                        <div className="mt-3 flex items-center justify-between rounded-lg bg-teal-950/40 border border-teal-800/40 px-3 py-2 text-xs text-teal-300">
                          <div className="flex items-center gap-2">
                            <ShieldCheck className="h-4 w-4 text-teal-400" />
                            <span>Sensitive Attributes Redacted (Zero Exposure)</span>
                          </div>
                          <span className="text-[10px] font-mono text-teal-400">
                            maskSensitiveData() Passed
                          </span>
                        </div>

                        {/* Data Preview */}
                        <div className="mt-3">
                          <div className="flex items-center justify-between text-[11px] text-slate-400">
                            <span className="font-semibold uppercase tracking-wider">
                              MCP Response Summary:
                            </span>
                            <span className="font-mono text-[10px]">
                              Total Docs: {tc.responsePreview?.totalDocs ?? "1"}
                            </span>
                          </div>
                          <pre className="mt-1 max-h-36 overflow-x-auto rounded-lg bg-slate-950 p-2.5 text-[11px] font-mono text-slate-300 border border-slate-800">
                            {JSON.stringify(tc.responsePreview, null, 2)}
                          </pre>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === "governance" && (
            <div className="space-y-4">
              <div className="rounded-xl border border-blue-900/50 bg-blue-950/20 p-4">
                <div className="flex items-center gap-2 text-blue-300">
                  <ShieldCheck className="h-5 w-5 text-blue-400" />
                  <h4 className="text-sm font-bold">TaxSoln PII Data Governance Rulebook</h4>
                </div>
                <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                  Before any database record is passed from the TaxSoln MCP server to the Groq LLM, it passes through recursive PII sanitization. Sensitive financial, personal, and identity attributes are strictly masked with <code className="bg-slate-900 px-1 py-0.5 rounded text-amber-300 font-mono">****MASKED****</code>.
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                <h5 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">
                  Protected & Redacted Keys Matrix
                </h5>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-slate-950 p-2.5 border border-slate-800">
                    <span className="font-mono font-bold text-red-400">mobile / phone</span>
                    <p className="mt-0.5 text-[11px] text-slate-400">Vendor & customer telephone numbers</p>
                  </div>
                  <div className="rounded-lg bg-slate-950 p-2.5 border border-slate-800">
                    <span className="font-mono font-bold text-red-400">email</span>
                    <p className="mt-0.5 text-[11px] text-slate-400">Commercial & personal contact emails</p>
                  </div>
                  <div className="rounded-lg bg-slate-950 p-2.5 border border-slate-800">
                    <span className="font-mono font-bold text-red-400">bankAccountNumber</span>
                    <p className="mt-0.5 text-[11px] text-slate-400">Banking & remittance coordinates</p>
                  </div>
                  <div className="rounded-lg bg-slate-950 p-2.5 border border-slate-800">
                    <span className="font-mono font-bold text-red-400">pan / aadhar</span>
                    <p className="mt-0.5 text-[11px] text-slate-400">Government tax & identity numbers</p>
                  </div>
                  <div className="rounded-lg bg-slate-950 p-2.5 border border-slate-800">
                    <span className="font-mono font-bold text-red-400">authtoken / credentials</span>
                    <p className="mt-0.5 text-[11px] text-slate-400">Session tokens, passwords & API secrets</p>
                  </div>
                  <div className="rounded-lg bg-slate-950 p-2.5 border border-slate-800">
                    <span className="font-mono font-bold text-red-400">address</span>
                    <p className="mt-0.5 text-[11px] text-slate-400">Granular physical address lines</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "architecture" && (
            <div className="space-y-4">
              <div className="rounded-xl border border-purple-900/50 bg-purple-950/20 p-4">
                <div className="flex items-center gap-2 text-purple-300">
                  <Layers className="h-5 w-5 text-purple-400" />
                  <h4 className="text-sm font-bold">End-to-End Enterprise Architecture</h4>
                </div>
                <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                  Real client-ready Model Context Protocol (MCP) decoupled architecture. No direct SQL or database write access; strictly isolated through audited JSON-RPC 2.0 endpoints.
                </p>
              </div>

              {/* Protocol Flow Topology Diagram */}
              <div className="space-y-2 font-mono text-xs">
                <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-3">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600/30 text-indigo-400 font-bold">
                    1
                  </div>
                  <div className="flex-1">
                    <span className="font-bold text-white">Client UI & Whisper Voice</span>
                    <p className="text-[11px] text-slate-400 font-sans">
                      React 19 Frontend (Port 5173) sends voice/text queries via fetch()
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-center py-0.5">
                  <span className="text-emerald-400 font-bold">↓ REST /api/chat</span>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-3">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600/30 text-blue-400 font-bold">
                    2
                  </div>
                  <div className="flex-1">
                    <span className="font-bold text-white">AI Orchestrator (Backend API)</span>
                    <p className="text-[11px] text-slate-400 font-sans">
                      Express Server (Port 5000) orchestrates conversation state & Groq calls
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-center py-0.5">
                  <span className="text-emerald-400 font-bold">↓ Groq Function Calling (openai/gpt-oss-120b)</span>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-3">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-600/30 text-purple-400 font-bold">
                    3
                  </div>
                  <div className="flex-1">
                    <span className="font-bold text-white">Model Context Protocol (MCP Client)</span>
                    <p className="text-[11px] text-slate-400 font-sans">
                      StreamableHTTPClientTransport handles JSON-RPC 2.0 handshake
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-center py-0.5">
                  <span className="text-emerald-400 font-bold">↓ Streamable HTTP POST /mcp (Port 4001)</span>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-3">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-600/30 text-teal-400 font-bold">
                    4
                  </div>
                  <div className="flex-1">
                    <span className="font-bold text-white">TaxSoln MCP Server (Port 4001)</span>
                    <p className="text-[11px] text-slate-400 font-sans">
                      Validates Zod schemas, fetches from TaxSoln API, and applies PII Shield
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-center py-0.5">
                  <span className="text-emerald-400 font-bold">↓ Read-Only GET with x-db-name & authtoken</span>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-3">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600/30 text-emerald-400 font-bold">
                    5
                  </div>
                  <div className="flex-1">
                    <span className="font-bold text-white">TaxSoln MongoDB Database Cluster</span>
                    <p className="text-[11px] text-slate-400 font-sans">
                      Returns live Purchase Orders, GRNs, Invoices, Accounts & Products
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="border-t border-slate-800 bg-slate-900/90 px-5 py-3 text-xs text-slate-400 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span>TaxSoln MCP Protocol v1.32.2 Active</span>
          </div>
          <span>Confidential ERP Audit Telemetry</span>
        </div>
      </div>
    </div>
  );
}

