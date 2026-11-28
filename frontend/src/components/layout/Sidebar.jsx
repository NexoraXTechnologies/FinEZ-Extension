import React from "react";
import {
  Scale,
  ShieldAlert,
  BarChart3,
  Terminal,
  Database,
  Building2,
  Sparkles,
  Layers,
  Cpu
} from "lucide-react";

export function Sidebar({
  activeView,
  onSelectView,
  stats,
  dataSource,
  onToggleDataSource,
  onOpenTrace
}) {
  const navSections = [
    {
      group: "FINANCIAL INTELLIGENCE",
      items: [
        {
          id: "reconciliation",
          label: "3-Way Matching Hub",
          shortCode: "3WM",
          icon: Scale,
          badge: "PRO",
          badgeColor: "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
        },
        {
          id: "vendorRisk",
          label: "Vendor Risk Radar",
          shortCode: "VRR",
          icon: ShieldAlert,
          badge: "AUDIT",
          badgeColor: "bg-rose-500/20 text-rose-300 border border-rose-500/30 animate-pulse"
        },
        {
          id: "analytics",
          label: "Health & Telemetry Matrix",
          shortCode: "HTM",
          icon: BarChart3,
          badge: "KPI",
          badgeColor: "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30"
        }
      ]
    }
  ];

  return (
    <aside className="no-print hidden lg:flex w-64 flex-col border-r border-slate-800 bg-slate-950 text-slate-300 select-none">
      {/* Brand Header */}
      <div className="flex items-center gap-3 border-b border-slate-800/80 px-5 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-500 font-bold text-white shadow-md ring-1 ring-indigo-400/40">
          T
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <h2 className="text-sm font-bold text-white truncate tracking-tight">
              TaxSoln Suite
            </h2>
            <span className="rounded bg-indigo-500/20 px-1.5 py-0.2 text-[9px] font-mono font-bold text-indigo-300 border border-indigo-500/30">
              v2.4
            </span>
          </div>
          <p className="text-[11px] text-slate-400 truncate">
            Financial Intelligence Suite
          </p>
        </div>
      </div>

      {/* Organization & Environment Badge */}
      <div className="border-b border-slate-800/80 bg-slate-900/50 p-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-2.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-400 flex items-center gap-1 font-medium">
              <Building2 className="h-3.5 w-3.5 text-indigo-400" /> Org Workspace:
            </span>
            <span className="font-semibold text-slate-200">TaxSoln India</span>
          </div>

          <div className="mt-2 flex items-center justify-between border-t border-slate-800 pt-1.5 text-[10px]">
            <span className="flex items-center gap-1 text-emerald-400 font-mono">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
              DB: 9579486979
            </span>
            <span className="font-mono text-slate-400">Port 4001/mcp</span>
          </div>
        </div>
      </div>

      {/* Navigation Groups */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
        {navSections.map((sec) => (
          <div key={sec.group}>
            <div className="px-2.5 pb-1.5 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              {sec.group}
            </div>

            <div className="space-y-1">
              {sec.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectView(item.id)}
                    className={`group flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                      isActive
                        ? "bg-indigo-600 text-white shadow-xs font-bold"
                        : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon
                        className={`h-4 w-4 ${
                          isActive
                            ? "text-white"
                            : "text-slate-400 group-hover:text-indigo-400"
                        }`}
                      />
                      <span>{item.label}</span>
                    </div>

                    {item.badge && (
                      <span
                        className={`rounded px-1.5 py-0.2 text-[9px] font-mono font-bold ${
                          isActive
                            ? "bg-white/20 text-white"
                            : item.badgeColor || "bg-slate-800 text-slate-300"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {/* Developer Mode Entry */}
        <div>
          <div className="px-2.5 pb-1.5 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
            DEVELOPER & AUDIT
          </div>
          <button
            type="button"
            onClick={onOpenTrace}
            className="group flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-400 hover:bg-slate-900 hover:text-emerald-400 transition"
          >
            <div className="flex items-center gap-2.5">
              <Terminal className="h-4 w-4 text-emerald-500" />
              <span>Inspect MCP Trace</span>
            </div>
            <span className="rounded bg-emerald-500/20 px-1.5 py-0.2 text-[9px] font-mono font-bold text-emerald-400 border border-emerald-500/30">
              JSON-RPC
            </span>
          </button>
        </div>
      </div>

      {/* Bottom Profile Bar */}
      <div className="border-t border-slate-800/80 bg-slate-900/60 p-3">
        <div className="flex items-center justify-between rounded-xl bg-slate-900 p-2">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600/30 font-bold text-indigo-400 text-xs">
              FC
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-200 truncate leading-none">
                Finance Controller
              </p>
              <p className="text-[10px] text-slate-400 truncate mt-0.5">
                Admin Clearance Level 4
              </p>
            </div>
          </div>
          <div className="h-2 w-2 rounded-full bg-emerald-400" title="Online" />
        </div>
      </div>
    </aside>
  );
}
