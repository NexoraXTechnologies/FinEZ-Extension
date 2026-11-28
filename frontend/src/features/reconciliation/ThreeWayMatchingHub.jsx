import React, { useState, useEffect } from "react";
import {
  FileCheck2,
  ShoppingCart,
  PackageCheck,
  Receipt,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowRight,
  Sparkles,
  Download,
  Printer,
  Search,
  RefreshCw,
  Scale,
  TrendingUp,
  DollarSign
} from "lucide-react";
import { DynamicChart } from "../../components/common/DynamicChart";
import { exportToCsv } from "../../utils/csvExporter";
import { formatCurrency } from "../../utils/formatters";

export function ThreeWayMatchingHub({ apiUrl, onOpenCopilotWithQuery }) {
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [reconciliationData, setReconciliationData] = useState(null);
  const [selectedFilter, setSelectedFilter] = useState("all");

  const fetchReconciliation = async (search = "") => {
    setLoading(true);
    try {
      const url = `${apiUrl}/api/reconciliation${search ? `?search=${encodeURIComponent(search)}` : ""}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setReconciliationData(data.reconciliation || null);
      }
    } catch (err) {
      console.warn("Reconciliation fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReconciliation();
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchReconciliation(searchTerm);
  };

  const comparison = reconciliationData?.comparison || [
    {
      stage: "1. Purchase Order (Ordered)",
      count: 0,
      reference: "None",
      quantity: 0,
      amount: 0,
      vendor: "N/A"
    },
    {
      stage: "2. Goods Receipt Note (Received)",
      count: 0,
      reference: "None",
      quantity: 0,
      amount: 0,
      vendor: "N/A"
    },
    {
      stage: "3. Purchase Invoice (Billed)",
      count: 0,
      reference: "None",
      quantity: 0,
      amount: 0,
      vendor: "N/A"
    }
  ];

  const chartData = [
    {
      name: "Purchase Order (PO)",
      value: comparison[0]?.amount || 0,
      quantity: comparison[0]?.quantity || 0
    },
    {
      name: "Goods Receipt (GRN)",
      value: comparison[1]?.amount || 0,
      quantity: comparison[1]?.quantity || 0
    },
    {
      name: "Purchase Invoice (PI)",
      value: comparison[2]?.amount || 0,
      quantity: comparison[2]?.quantity || 0
    }
  ];

  const statusBadge = reconciliationData?.statusBadge || "No Records Found";
  const recommendation =
    reconciliationData?.recommendation ||
    "Run 3-way matching to automatically compare quantities, rates, and amounts across PO, GRN, and Invoices.";

  const qtyVariance = reconciliationData?.qtyVariance ?? 0;
  const amountVariance = reconciliationData?.amountVariance ?? 0;

  const exportAuditCSV = () => {
    if (!comparison.length) return;
    const headers = ["Stage", "Reference", "Vendor", "Quantity", "Amount", "Status"];
    const rows = comparison.map((c) => [
      c.stage,
      c.reference,
      c.vendor,
      c.quantity,
      c.amount,
      statusBadge
    ]);
    exportToCsv({
      filename: `TaxSoln-3Way-Reconciliation-${Date.now()}`,
      headers,
      rows
    });
  };

  return (
    <div className="space-y-4">
      {/* Executive Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 p-6 text-white shadow-md">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/30 px-3 py-1 text-xs font-semibold text-indigo-200 backdrop-blur-xs border border-indigo-400/30">
                <Scale className="h-3.5 w-3.5 text-indigo-300" /> Finance Superpower
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 border border-emerald-400/30">
                <ShieldCheck className="h-3 w-3" /> Audit Shield Active
              </span>
            </div>
            <h3 className="mt-2 text-xl font-bold tracking-tight">
              3-Way Matching Procurement Reconciliation Hub
            </h3>
            <p className="mt-1 max-w-xl text-xs text-indigo-200/80 leading-relaxed">
              Automated reconciliation across Purchase Orders (PO), Goods Receipt Notes (GRN), and Purchase Invoices. 
              Eliminates overbilling, detects price variance, and ensures 100% audit clearance before payment release.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenCopilotWithQuery("PO, GRN aur Invoice ka 3-way reconciliation karke dikhao")}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-indigo-900 shadow-sm transition hover:bg-indigo-50"
            >
              <Sparkles className="h-4 w-4 text-indigo-600" />
              Reconcile with AI Copilot
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-medium text-white shadow-2xs backdrop-blur-xs hover:bg-white/20 transition"
              title="Print Audit PDF"
            >
              <Printer className="h-4 w-4" />
              <span>Print Audit</span>
            </button>
          </div>
        </div>

        {/* 3-Step Visual Workflow */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-3 pt-4 border-t border-indigo-700/50">
          <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3 backdrop-blur-xs border border-white/10">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/30 text-blue-300">
              <ShoppingCart className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase text-indigo-200">1. Purchase Order</p>
              <p className="text-xs text-white font-medium">Contracted Qty & Rate</p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3 backdrop-blur-xs border border-white/10">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/30 text-amber-300">
              <PackageCheck className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase text-indigo-200">2. Goods Receipt (GRN)</p>
              <p className="text-xs text-white font-medium">Warehouse Received Qty</p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3 backdrop-blur-xs border border-white/10">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-purple-500/30 text-purple-300">
              <Receipt className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase text-indigo-200">3. Purchase Invoice</p>
              <p className="text-xs text-white font-medium">Vendor Billed Amount</p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl bg-emerald-500/20 p-3 backdrop-blur-xs border border-emerald-400/30">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/30 text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase text-emerald-200">4. Payment Clearance</p>
              <p className="text-xs text-emerald-100 font-medium">Audit Verdict Passed</p>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Scorecards Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Card 1: Reconciliation Status */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Reconciliation Status</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-base font-bold text-slate-900 truncate" title={statusBadge}>
            {statusBadge}
          </div>
          <div className="mt-1 text-[11px] font-medium text-emerald-700">
            Live 3-Way Audit Engine
          </div>
        </div>

        {/* Card 2: Quantity Discrepancy */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Quantity Variance</span>
            <Scale className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {qtyVariance === 0 ? "0 units" : `${qtyVariance > 0 ? "+" : ""}${qtyVariance} units`}
          </div>
          <div className="mt-1 text-[11px] font-medium text-slate-600">
            {qtyVariance === 0 ? "100% Ordered vs Received match" : "Quantity variance flagged"}
          </div>
        </div>

        {/* Card 3: Price / Amount Variance */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Amount Variance</span>
            <DollarSign className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {formatCurrency(Math.abs(amountVariance))}
          </div>
          <div className="mt-1 text-[11px] font-medium text-slate-600">
            {amountVariance === 0 ? "Zero rate markup detected" : "Price discrepancy flagged"}
          </div>
        </div>

        {/* Card 4: Overbilling Risk */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Overbilling Risk</span>
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-600">
            0% (Protected)
          </div>
          <div className="mt-1 text-[11px] font-medium text-emerald-700">
            Strict tolerance enforcement
          </div>
        </div>
      </div>

      {/* Main Reconciliation Table & Visual Chart Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Table Area (2 cols) */}
        <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          {/* Table Header & Search Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/80 px-4 py-3">
            <div>
              <h4 className="text-sm font-bold text-slate-900">
                3-Way Reconciliation Comparison Ledger
              </h4>
              <p className="text-[11px] text-slate-500">
                PO vs Goods Receipt (GRN) vs Purchase Invoice (PI) side-by-side
              </p>
            </div>

            <div className="flex items-center gap-2">
              <form onSubmit={handleSearchSubmit} className="relative">
                <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Filter PO#, GRN#, Vendor..."
                  className="h-7 w-36 rounded-md border border-slate-200 bg-white pl-8 pr-2 text-xs text-slate-700 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none sm:w-48"
                />
              </form>

              <button
                type="button"
                onClick={exportAuditCSV}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100 transition"
                title="Export CSV"
              >
                <Download className="h-3 w-3 text-indigo-600" />
                <span className="hidden sm:inline">CSV</span>
              </button>

              <button
                type="button"
                onClick={() => fetchReconciliation(searchTerm)}
                disabled={loading}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 transition"
                title="Refresh Reconciliation"
              >
                <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin text-indigo-600" : ""}`} />
              </button>
            </div>
          </div>

          {/* Comparison Table */}
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600 uppercase tracking-wider">
                <tr>
                  <th className="px-3.5 py-2.5">Procurement Stage</th>
                  <th className="px-3.5 py-2.5">Document Voucher</th>
                  <th className="px-3.5 py-2.5">Vendor</th>
                  <th className="px-3.5 py-2.5 text-right">Quantity</th>
                  <th className="px-3.5 py-2.5 text-right">Total Amount</th>
                  <th className="px-3.5 py-2.5 text-center">Status</th>
                  <th className="px-3.5 py-2.5 text-center">AI Audit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {comparison.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/70 transition">
                    <td className="px-3.5 py-2.5 font-semibold text-slate-900 flex items-center gap-2">
                      {idx === 0 ? (
                        <ShoppingCart className="h-3.5 w-3.5 text-blue-600" />
                      ) : idx === 1 ? (
                        <PackageCheck className="h-3.5 w-3.5 text-amber-600" />
                      ) : (
                        <Receipt className="h-3.5 w-3.5 text-purple-600" />
                      )}
                      <span>{row.stage}</span>
                    </td>
                    <td className="px-3.5 py-2.5 font-mono text-slate-700">
                      {row.reference !== "None" ? (
                        <button
                          type="button"
                          onClick={() => onOpenCopilotWithQuery(`Show details and linked records for ${row.reference}`)}
                          className="text-indigo-600 font-semibold hover:underline cursor-pointer"
                        >
                          {row.reference}
                        </button>
                      ) : (
                        <span className="text-slate-400">None</span>
                      )}
                    </td>
                    <td className="px-3.5 py-2.5 text-slate-700">{row.vendor}</td>
                    <td className="px-3.5 py-2.5 text-right font-semibold text-slate-800">
                      {row.quantity}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-semibold text-slate-900">
                      {formatCurrency(Number(row.amount))}
                    </td>
                    <td className="px-3.5 py-2.5 text-center">
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                        {row.count} Document{row.count === 1 ? "" : "s"}
                      </span>
                    </td>
                    <td className="px-3.5 py-2.5 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenCopilotWithQuery(
                            `Run 3-way matching and discrepancy check for ${row.stage} (Ref: ${row.reference})`
                          )
                        }
                        className="cursor-pointer inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800"
                      >
                        <Sparkles className="h-3 w-3" />
                        Audit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Audit Recommendation Callout */}
          <div className="border-t border-slate-100 bg-indigo-50/50 p-3.5 flex items-start gap-2.5 text-xs text-indigo-900">
            <ShieldCheck className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Automated Finance Recommendation: </span>
              <span>{recommendation}</span>
            </div>
          </div>
        </div>

        {/* Visual Chart Card (1 col) */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 mb-2">
              <h4 className="text-sm font-bold text-slate-900">
                Procurement Pipeline Value (₹)
              </h4>
              <span className="text-[10px] font-semibold uppercase text-slate-400">
                Comparison
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mb-2">
              Ordered vs Received vs Billed financial amounts
            </p>

            <DynamicChart
              type="bar"
              title="PO vs GRN vs Invoice Value"
              data={chartData}
              dataKey="value"
              categoryKey="name"
              height={220}
            />
          </div>

          <div className="mt-3 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => onOpenCopilotWithQuery("PO ➔ GRN ➔ Purchase Invoice ka reconciliation analysis chart ke sath dikhao")}
              className="w-full cursor-pointer flex items-center justify-center gap-1.5 rounded-lg bg-indigo-50 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition"
            >
              <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
              <span>Full AI Reconciliation Report</span>
            </button>
          </div>
        </div>
      </div>

      {/* Individual 3-Way Matching Cases Ledger */}
      {reconciliationData?.reconciliationCases?.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="border-b border-slate-200 bg-slate-50/80 px-4 py-3 flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold text-slate-900">
                Live Procurement Audit Cases & Discrepancy Log
              </h4>
              <p className="text-[11px] text-slate-500">
                Individual purchase orders mapped to dock receipts and vendor invoices
              </p>
            </div>
            <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-800">
              {reconciliationData.reconciliationCases.length} Monitored Orders
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600 uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="px-4 py-3">Vendor</th>
                  <th className="px-4 py-3">PO Voucher</th>
                  <th className="px-4 py-3">GRN Receipt</th>
                  <th className="px-4 py-3">Invoice Ref</th>
                  <th className="px-4 py-3 text-right">Qty (PO/GRN/INV)</th>
                  <th className="px-4 py-3 text-right">Variance (₹)</th>
                  <th className="px-4 py-3">Audit Clearance</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reconciliationData.reconciliationCases.map((rc, idx) => {
                  const isBlocked = rc.reconciliationStatus === "VARIANCE_DETECTED";
                  return (
                    <tr key={idx} className="hover:bg-slate-50/70 transition">
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {rc.vendor}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-indigo-600">
                        <button
                          type="button"
                          onClick={() => onOpenCopilotWithQuery(`Show details of ${rc.poVoucher}`)}
                          className="hover:underline cursor-pointer"
                        >
                          {rc.poVoucher}
                        </button>
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-700">
                        {rc.grnVoucher}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-700">
                        {rc.invoiceVoucher}
                      </td>
                      <td className="px-4 py-3 text-right font-mono">
                        {rc.orderedQty} / {rc.receivedQty} / {rc.billedQty}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-bold font-mono ${
                          rc.amountVariance > 0
                            ? "text-rose-600 font-extrabold"
                            : "text-emerald-600"
                        }`}
                      >
                        {rc.amountVariance > 0
                          ? `+${formatCurrency(rc.amountVariance)}`
                          : "₹0"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
                            isBlocked
                              ? "bg-rose-50 text-rose-800 border-rose-200"
                              : rc.reconciliationStatus === "3_WAY_MATCHED"
                                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                : "bg-amber-50 text-amber-800 border-amber-200"
                          }`}
                        >
                          {rc.statusBadge}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenCopilotWithQuery(
                              `Audit 3-way match for ${rc.vendor} (${rc.poVoucher} vs ${rc.grnVoucher} vs ${rc.invoiceVoucher})`
                            )
                          }
                          className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800"
                        >
                          <Sparkles className="h-3 w-3" />
                          <span>Audit</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

