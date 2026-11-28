import React, { useState, useEffect } from "react";
import {
  Scale,
  ShieldAlert,
  BarChart3,
  RefreshCw,
  Sparkles,
  ShieldCheck,
  TrendingUp,
  Activity,
  Layers
} from "lucide-react";
import { HealthMatrix } from "../analytics/HealthMatrix";
import { ThreeWayMatchingHub } from "../reconciliation/ThreeWayMatchingHub";
import { VendorRiskRadar } from "../vendorRisk/VendorRiskRadar";

export function MainDashboard({
  stats,
  loadingStats,
  onRefreshStats,
  onOpenCopilotWithQuery,
  apiUrl,
  dataSource,
  activeView = "reconciliation",
  onSelectView = () => {}
}) {
  const [internalView, setInternalView] = useState("reconciliation");

  // Keep internal view synchronized with navigation sidebar
  useEffect(() => {
    if (activeView && ["reconciliation", "vendorRisk", "analytics"].includes(activeView)) {
      setInternalView(activeView);
    } else {
      setInternalView("reconciliation");
    }
  }, [activeView]);

  const dashboardView = internalView;

  const setDashboardView = (view) => {
    setInternalView(view);
    onSelectView(view);
  };

  const VIEW_METADATA = {
    reconciliation: {
      category: "Financial Intelligence",
      title: "3-Way Matching Hub",
      description: "Automated real-time cross-verification across PO ➔ GRN ➔ Purchase Invoice to eliminate overbilling",
      icon: Scale,
      badge: "PRO"
    },
    vendorRisk: {
      category: "Financial Intelligence",
      title: "Vendor Risk Radar",
      description: "Supplier delivery reliability, overbilling exposure history, and live audit compliance scorecards",
      icon: ShieldAlert,
      badge: "AUDIT"
    },
    analytics: {
      category: "Financial Intelligence",
      title: "Health & Telemetry Matrix",
      description: "Visual charts, real-time KPI distributions, operational SLAs, and compute observability",
      icon: BarChart3,
      badge: "KPI"
    }
  };

  const currentMeta = VIEW_METADATA[dashboardView] || VIEW_METADATA.reconciliation;

  const tabs = [
    {
      id: "reconciliation",
      label: "3-Way Matching Hub",
      icon: Scale,
      tag: "PRO",
      tagColor: "bg-emerald-100 text-emerald-800"
    },
    {
      id: "vendorRisk",
      label: "Vendor Risk Radar",
      icon: ShieldAlert,
      tag: "AUDIT",
      tagColor: "bg-rose-100 text-rose-800"
    },
    {
      id: "analytics",
      label: "Health & Telemetry Matrix",
      icon: BarChart3,
      tag: "KPI",
      tagColor: "bg-indigo-100 text-indigo-800"
    }
  ];

  return (
    <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
      {/* Executive Clean Header & Breadcrumb */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
              TaxSoln Suite
            </span>
            <span className="text-xs text-slate-400">/</span>
            <span className="text-xs font-medium text-slate-500">
              {currentMeta.category}
            </span>
            <span className="text-xs text-slate-400">/</span>
            <span className="text-xs font-bold text-indigo-700">
              {currentMeta.title}
            </span>
          </div>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl flex items-center gap-2">
            <span>{currentMeta.title}</span>
            <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-mono font-bold text-indigo-700 border border-indigo-200">
              {currentMeta.badge}
            </span>
          </h2>
          <p className="text-xs text-slate-500">
            {currentMeta.description}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefreshStats}
            disabled={loadingStats}
            className="group inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs hover:bg-slate-50 transition"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-slate-400 group-hover:text-indigo-600 ${
                loadingStats ? "animate-spin text-indigo-600" : ""
              }`}
            />
            <span>Refresh Intelligence</span>
          </button>
        </div>
      </div>

      {/* Financial Intelligence Tab Switcher Bar */}
      <div className="no-print mb-5 flex flex-wrap items-center gap-2 border-b border-slate-200/80 pb-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = dashboardView === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setDashboardView(tab.id)}
              className={`cursor-pointer inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition shadow-2xs ${
                isActive
                  ? "bg-indigo-600 text-white shadow-indigo-200"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              <Icon className={`h-4 w-4 ${isActive ? "text-white" : "text-slate-500"}`} />
              <span>{tab.label}</span>
              <span
                className={`rounded px-1.5 py-0.2 text-[9px] font-mono font-bold ${
                  isActive ? "bg-white/20 text-white" : tab.tagColor
                }`}
              >
                {tab.tag}
              </span>
            </button>
          );
        })}
      </div>

      {/* Financial Intelligence Active View Content */}
      {dashboardView === "reconciliation" ? (
        <ThreeWayMatchingHub
          apiUrl={apiUrl}
          onOpenCopilotWithQuery={onOpenCopilotWithQuery}
        />
      ) : dashboardView === "vendorRisk" ? (
        <VendorRiskRadar
          apiUrl={apiUrl}
          onOpenCopilotWithQuery={onOpenCopilotWithQuery}
        />
      ) : (
        <HealthMatrix stats={stats} />
      )}
    </div>
  );
}
