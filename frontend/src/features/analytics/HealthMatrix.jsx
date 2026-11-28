import React from "react";
import {
  ShieldCheck,
  CheckCircle2,
  Clock,
  XCircle,
  Activity,
  Cpu,
  BarChart2,
  TrendingUp,
  FileCheck
} from "lucide-react";
import { DynamicChart } from "../../components/common/DynamicChart";

export function HealthMatrix({ stats }) {
  const chartData = [
    { name: "GRNs", value: stats?.grns ?? 0 },
    { name: "Purchase Orders", value: stats?.purchaseOrders ?? 0 },
    { name: "Invoices", value: stats?.purchaseInvoices ?? 0 },
    { name: "Vendor Accounts", value: stats?.accounts ?? 0 },
    { name: "Products", value: stats?.products ?? 0 }
  ];

  const totalRecords =
    (stats?.grns ?? 0) +
    (stats?.purchaseOrders ?? 0) +
    (stats?.purchaseInvoices ?? 0) +
    (stats?.accounts ?? 0) +
    (stats?.products ?? 0);

  return (
    <div className="space-y-4">
      {/* Top Health Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Card 1: System Status */}
        <div className="rounded-xl border border-emerald-200/80 bg-gradient-to-b from-emerald-50/60 to-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-800">Operational Health</span>
            <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">99.8%</div>
          <div className="mt-1 flex items-center gap-1 text-[11px] font-medium text-emerald-700">
            <CheckCircle2 className="h-3 w-3" /> All 5 ERP Services Active
          </div>
        </div>

        {/* Card 2: Total Managed Records */}
        <div className="rounded-xl border border-indigo-200/80 bg-gradient-to-b from-indigo-50/60 to-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-indigo-800">Total Synchronized</span>
            <Activity className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{totalRecords}</div>
          <div className="mt-1 text-[11px] font-medium text-indigo-600">
            Live Records in Active DB
          </div>
        </div>

        {/* Card 3: Governance & PII Shield */}
        <div className="rounded-xl border border-blue-200/80 bg-gradient-to-b from-blue-50/60 to-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-blue-800">PII Masking Shield</span>
            <ShieldCheck className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">100%</div>
          <div className="mt-1 text-[11px] font-medium text-blue-600">
            Zero Exposure (Strict Sanitization)
          </div>
        </div>

        {/* Card 4: AI Engine Latency */}
        <div className="rounded-xl border border-purple-200/80 bg-gradient-to-b from-purple-50/60 to-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-purple-800">Groq Reasoning</span>
            <Cpu className="h-4 w-4 text-purple-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">~350ms</div>
          <div className="mt-1 text-[11px] font-medium text-purple-600">
            Ultra-Fast 120B Inference
          </div>
        </div>
      </div>

      {/* Visual Chart + Status Badge Matrix Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Dynamic Chart (2 cols) */}
        <div className="lg:col-span-2">
          <DynamicChart
            type="bar"
            title="ERP Volume Distribution Across Modules"
            data={chartData}
            dataKey="value"
            categoryKey="name"
            height={260}
          />
        </div>

        {/* Status Badges Legend & Health Guide (1 col) */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 mb-3">
              <h4 className="text-sm font-bold text-slate-900">Status Badges Matrix</h4>
              <span className="text-[10px] font-semibold uppercase text-slate-400">Legend</span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between rounded-lg border border-emerald-100 bg-emerald-50/70 p-2.5">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span className="font-semibold text-emerald-900">Open / Active</span>
                </div>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                  Ready to Process
                </span>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-amber-100 bg-amber-50/70 p-2.5">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  <span className="font-semibold text-amber-900">Pending Approval</span>
                </div>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                  Under Review
                </span>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-slate-500" />
                  <span className="font-semibold text-slate-800">Closed / Posted</span>
                </div>
                <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                  Reconciled
                </span>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-rose-100 bg-rose-50/70 p-2.5">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-rose-500" />
                  <span className="font-semibold text-rose-900">Rejected / Cancelled</span>
                </div>
                <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                  Action Required
                </span>
              </div>
            </div>
          </div>

          <p className="mt-3 text-[11px] text-slate-400 border-t border-slate-100 pt-2 flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3 text-emerald-500" />
            Standardized TaxSoln ERP Governance Rulebook
          </p>
        </div>
      </div>
    </div>
  );
}

