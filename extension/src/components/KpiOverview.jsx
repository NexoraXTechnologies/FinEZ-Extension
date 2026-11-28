import React from "react";
import {
  PackageCheck,
  ShoppingCart,
  Receipt,
  Users,
  Boxes,
  ArrowUpRight,
  RefreshCw
} from "lucide-react";

export function KpiOverview({ stats, loadingStats, onRefresh, onSelectMetric }) {
  const cards = [
    {
      id: "grns",
      title: "Goods Receipt Notes",
      shortTitle: "Open GRNs",
      count: stats?.grns ?? 0,
      icon: PackageCheck,
      color: "from-amber-500/10 to-amber-500/5 text-amber-700 border-amber-200/70",
      iconBg: "bg-amber-100 text-amber-700",
      query: "Show details of all open GRNs",
      tag: "Procurement"
    },
    {
      id: "purchaseOrders",
      title: "Purchase Orders",
      shortTitle: "Active POs",
      count: stats?.purchaseOrders ?? 0,
      icon: ShoppingCart,
      color: "from-blue-500/10 to-blue-500/5 text-blue-700 border-blue-200/70",
      iconBg: "bg-blue-100 text-blue-700",
      query: "Show details of open Purchase Orders",
      tag: "Orders"
    },
    {
      id: "purchaseInvoices",
      title: "Purchase Invoices",
      shortTitle: "Invoices & Bills",
      count: stats?.purchaseInvoices ?? 0,
      icon: Receipt,
      color: "from-purple-500/10 to-purple-500/5 text-purple-700 border-purple-200/70",
      iconBg: "bg-purple-100 text-purple-700",
      query: "Show all open Purchase Invoices",
      tag: "Billing"
    },
    {
      id: "accounts",
      title: "Account Master",
      shortTitle: "Vendors & Accounts",
      count: stats?.accounts ?? 0,
      icon: Users,
      color: "from-emerald-500/10 to-emerald-500/5 text-emerald-700 border-emerald-200/70",
      iconBg: "bg-emerald-100 text-emerald-700",
      query: "Show all vendor accounts",
      tag: "Masters"
    },
    {
      id: "products",
      title: "Product Master",
      shortTitle: "Products Catalog",
      count: stats?.products ?? 0,
      icon: Boxes,
      color: "from-indigo-500/10 to-indigo-500/5 text-indigo-700 border-indigo-200/70",
      iconBg: "bg-indigo-100 text-indigo-700",
      query: "List all products with price and tax details",
      tag: "Inventory"
    }
  ];

  return (
    <div className="border-b border-slate-200 bg-white/70 backdrop-blur-xs px-4 py-3 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-indigo-600 animate-pulse" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Live ERP Data Overview
            </h2>
          </div>

          <button
            onClick={onRefresh}
            disabled={loadingStats}
            type="button"
            className="group flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 shadow-2xs hover:bg-slate-50 transition"
            title="Refresh database records count"
          >
            <RefreshCw
              className={`h-3 w-3 text-slate-400 transition-transform group-hover:text-indigo-600 ${
                loadingStats ? "animate-spin text-indigo-600" : ""
              }`}
            />
            <span>Refresh Counts</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {cards.map((c) => {
            const Icon = c.icon;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelectMetric(c.query)}
                className={`group relative flex cursor-pointer flex-col justify-between rounded-xl border bg-gradient-to-b p-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${c.color}`}
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-lg shadow-2xs ${c.iconBg}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="flex items-center gap-0.5 text-[10px] font-semibold uppercase tracking-wider opacity-60 group-hover:opacity-100">
                    Query <ArrowUpRight className="h-2.5 w-2.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>

                <div className="mt-2.5">
                  <div className="text-xl font-bold tracking-tight text-slate-900">
                    {loadingStats ? (
                      <span className="inline-block h-6 w-8 animate-pulse rounded bg-slate-200" />
                    ) : (
                      c.count
                    )}
                  </div>
                  <div className="truncate text-xs font-medium text-slate-600">
                    {c.shortTitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

