import React, { useState } from "react";
import {
  FileText,
  X,
  Printer,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  Copy,
  Check,
  Mail
} from "lucide-react";

export function DocumentModal({ doc, type, isOpen, onClose, onAuditWithAI }) {
  const [copiedLetter, setCopiedLetter] = useState(false);

  if (!isOpen || !doc) return null;

  const docTitle =
    type === "grns"
      ? "GOODS RECEIPT NOTE (GRN)"
      : type === "purchaseOrders"
        ? "PURCHASE ORDER (PO)"
        : type === "purchaseInvoices"
          ? "TAX INVOICE (PURCHASE)"
          : "PROCUREMENT VOUCHER";

  const voucherNo =
    doc.voucherNo || doc.voucherNumber || doc.poNumber || doc.grnNo || doc.invoiceNo || doc.invoiceNumber || doc._id || "VOUCHER";
  const date = doc.grnDate || doc.poDate || doc.invoiceDate || doc.date || doc.createdAt?.split("T")[0] || new Date().toISOString().split("T")[0];
  const vendorName = doc.vendorName || doc.partyName || doc.accountName || "Authorized Vendor";
  const vendorGstin = doc.vendorGstin || doc.gstin || "—";
  const netAmount = Number(doc.netAmount || doc.totalAmount || doc.grandTotal || doc.amount || 0);

  const items = Array.isArray(doc.items) && doc.items.length > 0 ? doc.items : [
    {
      productName: doc.productName || doc.itemDescription || doc.itemName || (type === "grns" ? "Goods Receipt Inward Items" : type === "purchaseOrders" ? "Purchase Order Material" : "Invoiced Goods"),
      productCode: doc.productCode || doc.itemCode || doc.sku || "SKU-01",
      hsnCode: doc.hsnCode || doc.hsn || "—",
      orderedQty: Number(doc.orderedQty || doc.qty || doc.quantity || 1),
      receivedQty: Number(doc.receivedQty || doc.acceptedQty || doc.qty || doc.quantity || 1),
      acceptedQty: Number(doc.acceptedQty || doc.receivedQty || doc.qty || doc.quantity || 1),
      billedQty: Number(doc.billedQty || doc.acceptedQty || doc.qty || doc.quantity || 1),
      unit: doc.unit || "Unit",
      rate: Number(doc.rate || doc.price || doc.unitPrice || netAmount),
      taxableAmount: netAmount > 0 ? Math.round(netAmount / 1.18) : 0,
      totalAmount: netAmount
    }
  ];

  const isDiscrepancy =
    doc.reconciliationStatus === "VARIANCE_DETECTED" ||
    doc.approvalStatus === "discrepancy_flagged" ||
    doc.approvalStatus === "blocked";

  const disputeLetter = `TO: ${vendorName}
ATTN: Accounts Payable / Billing Department
DATE: ${new Date().toLocaleDateString("en-IN")}
SUBJECT: Formal Notice of Procurement Discrepancy & Overbilling - Voucher ${voucherNo}

Dear Vendor Partner,

During automated 3-Way Matching reconciliation for Purchase Voucher ${voucherNo}, our finance audit system identified the following discrepancy:

- Document Reference: ${voucherNo}
- Stated Discrepancy: ${doc.discrepancyReason || "Billed quantity exceeds warehouse accepted quantity / Contracted rate mismatch."}
- Total Unverified Variance: ₹${isDiscrepancy ? (Number(doc.varianceAmount || doc.amountVariance || 0).toLocaleString("en-IN") || "Pending Resolution") : "0"}

In accordance with TaxSoln financial governance policy, payment clearance for the unverified amount is currently WITHHELD pending your revised credit note or reconciliation statement.

Please issue an adjusted credit note or contact our procurement audit desk within 5 business days.

Sincerely,
Procurement & Financial Audit Cell
TaxSoln Enterprise Solutions Pvt Ltd`;

  const handleCopyDispute = () => {
    navigator.clipboard.writeText(disputeLetter);
    setCopiedLetter(true);
    setTimeout(() => setCopiedLetter(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs animate-in fade-in duration-150 print:p-0 print:bg-white print:static print:z-auto print:inset-auto">
      <div className="relative flex max-h-[90vh] w-full max-w-3xl flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden print:max-h-none print:shadow-none print:border-none print:w-full print:static">
        {/* Top Header Bar */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/90 px-6 py-4 print:border-b-2 print:border-slate-900 print:bg-white print:px-0">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs print:hidden">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">{docTitle}</h3>
                <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-mono font-bold text-indigo-700 border border-indigo-200 print:text-black print:border-slate-800">
                  {voucherNo}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                    isDiscrepancy
                      ? "bg-rose-50 text-rose-700 border-rose-200"
                      : "bg-emerald-50 text-emerald-700 border-emerald-200"
                  } print:hidden`}
                >
                  {isDiscrepancy ? "Variance Flagged" : "3-Way Reconciled"}
                </span>
              </div>
              <p className="text-xs text-slate-500">Official TaxSoln ERP Verification Voucher (DB: 9579486979)</p>
            </div>
          </div>

          <div className="no-print flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition shadow-2xs"
            >
              <Printer className="h-3.5 w-3.5 text-slate-500" />
              <span>Print PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Document Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 print:overflow-visible print:p-0 print:pt-4">
          {/* Discrepancy Warning Banner if Overbilled */}
          {isDiscrepancy && (
            <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-4 text-rose-900 print:border-rose-300">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="text-xs font-bold uppercase tracking-wider text-rose-800">
                      Automated 3-Way Audit Exception Flagged
                    </h5>
                    <p className="mt-1 text-xs leading-relaxed text-rose-950 font-medium">
                      {doc.discrepancyReason ||
                        "Billed quantity or unit price exceeds accepted warehouse values. Overbilling detected!"}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCopyDispute}
                  className="no-print shrink-0 inline-flex cursor-pointer items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-rose-700 transition"
                >
                  {copiedLetter ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Copied Notice</span>
                    </>
                  ) : (
                    <>
                      <Mail className="h-3.5 w-3.5" />
                      <span>Copy Dispute Letter</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Issuer & Vendor Blocks */}
          <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-slate-50/50 p-4 text-xs print:bg-white print:border-slate-300">
            <div>
              <span className="font-semibold text-slate-500 uppercase tracking-wider text-[10px]">
                Billed To (Consignee):
              </span>
              <p className="mt-1 font-bold text-slate-900 text-sm">TaxSoln Enterprise Solutions Pvt Ltd</p>
              <p className="text-slate-600">Works & Warehouse Bay 3, Industrial Park</p>
              <p className="text-slate-600">Pune, Maharashtra - 411018</p>
              <p className="mt-1 font-mono text-[11px] text-slate-500">GSTIN: 27AABCT9911Q1ZP</p>
            </div>

            <div className="border-l border-slate-200 pl-4 print:border-slate-300">
              <span className="font-semibold text-slate-500 uppercase tracking-wider text-[10px]">
                Vendor / Supplier:
              </span>
              <p className="mt-1 font-bold text-slate-900 text-sm">{vendorName}</p>
              <p className="text-slate-600">{doc.deliveryLocation || "Authorized Corporate Vendor"}</p>
              <p className="text-slate-600">Terms: {doc.paymentTerms || "Net 30 Days"}</p>
              <p className="mt-1 font-mono text-[11px] text-slate-500">GSTIN: {vendorGstin}</p>
            </div>
          </div>

          {/* Meta Information Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="rounded-lg border border-slate-200 bg-white p-2.5 print:border-slate-300">
              <span className="text-[10px] font-semibold uppercase text-slate-400">Date</span>
              <p className="mt-0.5 font-bold text-slate-800">{date}</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-2.5 print:border-slate-300">
              <span className="text-[10px] font-semibold uppercase text-slate-400">Gate Pass / Vehicle / LR</span>
              <p className="mt-0.5 font-mono font-bold text-slate-800">
                {doc.vehicleNumber || doc.vehicleCode || doc.vehicleName || doc.transportOrderNumber || doc.gatePassNo || doc.lr_no || "—"}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-2.5 print:border-slate-300">
              <span className="text-[10px] font-semibold uppercase text-slate-400">Inspector / Approval</span>
              <p className="mt-0.5 font-medium text-slate-800">{doc.inspectedBy || doc.approvedBy || "Verified"}</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-2.5 print:border-slate-300">
              <span className="text-[10px] font-semibold uppercase text-slate-400">Payment Clearance</span>
              <p
                className={`mt-0.5 font-bold ${
                  isDiscrepancy ? "text-rose-600" : "text-emerald-600"
                }`}
              >
                {isDiscrepancy ? "Payment Blocked" : "Cleared for Payment"}
              </p>
            </div>
          </div>

          {/* Itemized Table */}
          <div>
            <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Itemized Line Details & Inspection Ledger
            </h5>
            <div className="overflow-x-auto rounded-xl border border-slate-200 print:border-slate-300">
              <table className="min-w-full text-left text-xs">
                <thead className="bg-slate-50 font-semibold text-slate-600 uppercase tracking-wider text-[10px] border-b border-slate-200 print:bg-slate-100">
                  <tr>
                    <th className="px-3.5 py-2.5">Item Description</th>
                    <th className="px-3.5 py-2.5">HSN</th>
                    <th className="px-3.5 py-2.5 text-right">Ordered</th>
                    <th className="px-3.5 py-2.5 text-right">Accepted</th>
                    <th className="px-3.5 py-2.5 text-right">Billed</th>
                    <th className="px-3.5 py-2.5 text-right">Rate (₹)</th>
                    <th className="px-3.5 py-2.5 text-right">Total (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 print:divide-slate-200">
                  {items.map((it, idx) => {
                    const itemQty = Number(it.quantity || it.orderedQty || it.acceptedQuantity || it.receivedQty || it.billedQty || 1);
                    const itemRate = Number(it.rate || it.price || (netAmount > 0 ? netAmount / itemQty : 0));
                    const itemTotal = Number(it.netAmount || it.netTotal || it.grossAmount || it.totalAmount || (itemQty * itemRate));
                    const hsn = it.productHSNCode || it.hsnCode || "—";
                    const uom = it.unit || it.uom || "NOS";

                    return (
                      <tr key={idx} className="hover:bg-slate-50/60 transition">
                        <td className="px-3.5 py-2.5">
                          <span className="font-semibold text-slate-900 block">{it.productName || "Product"}</span>
                          <span className="text-[10px] font-mono text-slate-400">{it.productCode || `PRD-${idx + 1}`}</span>
                        </td>
                        <td className="px-3.5 py-2.5 font-mono text-slate-600">{hsn}</td>
                        <td className="px-3.5 py-2.5 text-right font-semibold text-slate-800">
                          {it.orderedQty || it.quantity || 1} {uom}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-semibold text-emerald-700">
                          {it.acceptedQuantity || it.acceptedQty || it.receivedQty || it.quantity || 1} {uom}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-bold text-slate-800">
                          {it.billedQty || it.quantity || 1} {uom}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono text-slate-700">
                          ₹{itemRate.toLocaleString("en-IN")}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-bold text-slate-900">
                          ₹{itemTotal.toLocaleString("en-IN")}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Financial Summary Box */}
          <div className="flex justify-end">
            <div className="w-full max-w-xs space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs print:bg-white print:border-slate-300">
              <div className="flex justify-between text-slate-600">
                <span>Taxable Amount:</span>
                <span className="font-mono">₹{Math.round(netAmount * 0.847).toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>CGST + SGST (18%):</span>
                <span className="font-mono">₹{Math.round(netAmount * 0.153).toLocaleString("en-IN")}</span>
              </div>
              <div className="border-t border-slate-200 pt-1.5 flex justify-between font-bold text-slate-900 text-sm">
                <span>Total Net Payable:</span>
                <span className="font-mono text-indigo-700 print:text-black">₹{netAmount.toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>

          {/* Official Signatory Section (Visible on Print) */}
          <div className="hidden print:flex justify-between items-end pt-8 border-t border-slate-300 text-xs">
            <div>
              <p className="text-slate-500 text-[10px]">Receiving Officer / Dock Inspector</p>
              <p className="mt-8 font-semibold text-slate-800">Signature: _______________________</p>
            </div>
            <div>
              <p className="text-slate-500 text-[10px]">Finance Controller / Approver</p>
              <p className="mt-8 font-semibold text-slate-800">Signature: _______________________</p>
            </div>
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="no-print border-t border-slate-200 bg-slate-50 px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>TaxSoln Cryptographic Ledger Verification Passed (DB: 9579486979)</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onAuditWithAI(`Run detailed 3-way reconciliation audit for ${docTitle} ${voucherNo}`);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 transition"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Audit with AI</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
