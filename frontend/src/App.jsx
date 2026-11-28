import React, { useState, useEffect, useRef } from "react";
import { Navbar } from "./components/layout/Navbar";
import { Sidebar } from "./components/layout/Sidebar";
import { MainDashboard } from "./features/explorer/MainDashboard";
import { CopilotDrawer } from "./features/copilot/CopilotDrawer";
import { TraceDrawer } from "./components/modals/TraceDrawer";
import { API_URL, SUGGESTIONS, REQUEST_TIMEOUT_MS, HISTORY_LIMIT } from "./config/constants";
import { Sparkles, Bot } from "lucide-react";

let nextId = 1;
const makeId = () => nextId++;

export default function App() {
  const [online, setOnline] = useState(null);
  const [stats, setStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(false);

  // Floating Popup State: Copilot open & expanded state (Defaults to false so dashboard has 100% full width initially, or user can toggle)
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [isCopilotExpanded, setIsCopilotExpanded] = useState(false);

  // Developer Mode: MCP Trace Drawer
  const [traceOpen, setTraceOpen] = useState(false);
  const [currentTrace, setCurrentTrace] = useState(null);

  // Live Enterprise Data Source: directly querying remote MongoDB ERP (DB: 9579486979)
  const [dataSource, setDataSource] = useState("live");

  // Enterprise Module Navigation (Financial Intelligence)
  const [activeView, setActiveView] = useState("reconciliation");

  // Chat State
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const textareaRef = useRef(null);

  // Fetch Live Stats for KPI Cards
  const fetchStats = async () => {
    setLoadingStats(true);
    try {
      const res = await fetch(`${API_URL}/api/stats?dataSource=${dataSource}`);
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

  // Health check & Initial stats
  useEffect(() => {
    let active = true;

    const check = async () => {
      try {
        const res = await fetch(`${API_URL}/health`);
        if (active) {
          setOnline(res.ok);
          if (res.ok && !stats) {
            fetchStats();
          }
        }
      } catch {
        if (active) setOnline(false);
      }
    };

    check();
    const id = setInterval(check, 30000);

    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  // Send Query to AI Copilot
  const sendQuestion = async (text) => {
    const question = (text ?? input).trim();
    if (!question || loading) return;

    // Ensure Copilot popup is open when sending a query
    if (!copilotOpen) {
      setCopilotOpen(true);
    }

    const history = messages
      .filter((m) => !m.error)
      .slice(-HISTORY_LIMIT)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [
      ...prev,
      { id: makeId(), role: "user", text: question }
    ]);
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    setLoading(true);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const res = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, history, dataSource }),
        signal: controller.signal
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.success) {
        throw new Error(data.message || "Request failed. Please try again.");
      }

      setMessages((prev) => [
        ...prev,
        {
          id: makeId(),
          role: "assistant",
          text: data.answer,
          tools:
            data.tools ||
            (data.tool ? data.tool.split(",").map((t) => t.trim()).filter(Boolean) : []),
          followUps: data.followUps || [],
          trace: data.trace || null
        }
      ]);

      if (data.trace) {
        setCurrentTrace(data.trace);
      }

      // Re-sync KPI stats
      fetchStats();
    } catch (err) {
      let message = err.message;
      if (err.name === "AbortError") {
        message = "Request took too long and timed out. Please try again.";
      } else if (err.message === "Failed to fetch") {
        message = "Could not connect to the backend. Check that the server is running.";
      }

      setMessages((prev) => [
        ...prev,
        { id: makeId(), role: "assistant", error: true, text: message }
      ]);
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  };

  // Open Copilot popup and immediately execute a drill-down question
  const handleOpenCopilotWithQuery = (query) => {
    setCopilotOpen(true);
    sendQuestion(query);
  };

  return (
    <div className="flex h-screen flex-col bg-slate-50 text-slate-800">
      {/* Top Suite Navbar */}
      <Navbar
        online={online}
        copilotOpen={copilotOpen}
        onToggleCopilot={() => setCopilotOpen(!copilotOpen)}
        traceOpen={traceOpen}
        onToggleTrace={() => setTraceOpen(!traceOpen)}
        dataSource={dataSource}
        onToggleDataSource={(ds) => setDataSource(ds)}
        activeModule={activeView}
      />

      {/* Developer Mode: Inspect MCP Trace Drawer */}
      <TraceDrawer
        isOpen={traceOpen}
        onClose={() => setTraceOpen(false)}
        trace={currentTrace}
        apiUrl={API_URL}
      />

      {/* Main Full-Width Layout: Dashboard takes 100% space without getting squished */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Left Enterprise Navigation Sidebar */}
        <Sidebar
          activeView={activeView}
          onSelectView={(view) => setActiveView(view)}
          stats={stats}
          dataSource={dataSource}
          onToggleDataSource={(ds) => setDataSource(ds)}
          onOpenTrace={() => setTraceOpen(true)}
        />

        {/* Center / Full Main Area: ERP Executive Dashboard & Explorer */}
        <MainDashboard
          stats={stats}
          loadingStats={loadingStats}
          onRefreshStats={fetchStats}
          onOpenCopilotWithQuery={handleOpenCopilotWithQuery}
          apiUrl={API_URL}
          dataSource={dataSource}
          activeView={activeView}
          onSelectView={(view) => setActiveView(view)}
        />

        {/* Floating Right-Corner AI Popup Dialog (Overlays without shrinking dashboard) */}
        <CopilotDrawer
          isOpen={copilotOpen}
          onClose={() => setCopilotOpen(false)}
          isExpanded={isCopilotExpanded}
          onToggleExpand={() => setIsCopilotExpanded(!isCopilotExpanded)}
          messages={messages}
          loading={loading}
          input={input}
          setInput={setInput}
          onSend={() => sendQuestion()}
          onClearChat={() => setMessages([])}
          suggestions={SUGGESTIONS}
          onSelectSuggestion={(sugg) => sendQuestion(sugg)}
          onFollowUp={(query) => sendQuestion(query)}
          textareaRef={textareaRef}
          apiUrl={API_URL}
        />

        {/* Floating Right-Corner Launcher Button when AI Popup is minimized */}
        {!copilotOpen && (
          <button
            type="button"
            onClick={() => setCopilotOpen(true)}
            className="no-print fixed bottom-6 right-6 z-40 flex cursor-pointer items-center gap-2.5 rounded-full bg-slate-900 px-4 py-3 text-sm font-bold text-white shadow-2xl ring-2 ring-indigo-500/40 hover:bg-slate-800 hover:scale-105 active:scale-95 transition-all group"
            title="Open TaxSoln AI Copilot Assistant"
          >
            <div className="relative flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-white shadow-sm">
              <Bot className="h-4 w-4" />
              <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-slate-900 animate-pulse" />
            </div>
            <span className="tracking-wide">Ask TaxSoln AI</span>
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
