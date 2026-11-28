/**
 * Aggregates quantities and amounts across PO, GRN, and Invoice document lists.
 * Supports both standard enterprise schemas and TaxSoln MongoDB ERP schemas.
 */
export function aggregateDocList(list = [], qtyKeys = [], amtKeys = []) {
  let totalQty = 0;
  let totalAmt = 0;
  const refs = [];
  const vendors = [];

  for (const item of list) {
    const vNo =
      item.pOrdVoucherNumber ||
      item.pInvVoucherNumber ||
      item.grnVoucherNumber ||
      item.voucherNo ||
      item.lhsPoVrNo ||
      item.voucher_no ||
      item.invoiceNo ||
      item.vrNo ||
      item._id;
    if (vNo && !refs.includes(vNo)) refs.push(vNo);

    const vName =
      item.pOrdVendorName ||
      item.pInvVendorName ||
      item.grnVendorName ||
      item.vendorName ||
      item.accountName ||
      item.partyName;
    if (vName && !vendors.includes(vName)) vendors.push(vName);

    // Amount extraction: prioritize footer amounts, then top-level amount keys
    const footer = item.pOrdFooter || item.pInvFooter || item.grnFooter;
    let itemAmt = 0;
    if (footer) {
      itemAmt = Number(
        footer.totalNetAmount ||
        footer.netAmount ||
        footer.totalGrossAmount ||
        footer.grossAmount ||
        0
      );
    }
    if (!itemAmt || isNaN(itemAmt)) {
      for (const ak of amtKeys) {
        const val = Number(item[ak]);
        if (!isNaN(val) && val > 0) {
          itemAmt = val;
          break;
        }
      }
    }
    if (!isNaN(itemAmt) && itemAmt > 0) totalAmt += itemAmt;

    // Quantity extraction: prioritize footer quantity, then line-item bodies, then top-level qty keys
    let itemQty = 0;
    if (footer && footer.totalQuantity) {
      itemQty = Number(footer.totalQuantity);
    }
    if (!itemQty || isNaN(itemQty)) {
      const body = item.pOrdBody || item.pInvBody || item.grnBody || item.items;
      if (Array.isArray(body) && body.length > 0) {
        for (const row of body) {
          const q = Number(
            row.quantity ||
            row.qty ||
            row.orderedQty ||
            row.acceptedQuantity ||
            row.acceptedQty ||
            row.billedQty ||
            0
          );
          if (!isNaN(q) && q > 0) itemQty += q;
        }
      }
    }
    if (!itemQty || isNaN(itemQty)) {
      for (const qk of qtyKeys) {
        const qVal = Number(item[qk]);
        if (!isNaN(qVal) && qVal > 0) {
          itemQty = qVal;
          break;
        }
      }
    }
    if (!isNaN(itemQty) && itemQty > 0) totalQty += itemQty;
  }

  return { totalQty, totalAmt, refs, vendors, count: list.length };
}

/**
 * Executes a full 3-Way Matching audit between PO, GRN, and Invoice lists.
 */
export function executeThreeWayMatch({ pos, grns, invoices }) {
  const poSummary = aggregateDocList(
    pos,
    ["orderedQty", "qty", "quantity"],
    ["netAmount", "totalAmount", "grandTotal", "total"]
  );
  const grnSummary = aggregateDocList(
    grns,
    ["acceptedQty", "receivedQty", "qty", "quantity"],
    ["netAmount", "totalAmount", "grandTotal", "total"]
  );
  const invSummary = aggregateDocList(
    invoices,
    ["billedQty", "qty", "quantity"],
    ["netAmount", "totalAmount", "grandTotal", "total"]
  );

  const qtyVariance = invSummary.totalQty > 0 ? invSummary.totalQty - grnSummary.totalQty : 0;
  const amountVariance =
    invSummary.totalAmt > 0 && poSummary.totalAmt > 0
      ? invSummary.totalAmt - poSummary.totalAmt
      : 0;

  let verdict = "NO_RECORDS";
  let statusBadge = "No Records";
  let recommendation = "No procurement records found for the search criteria.";

  if (pos.length > 0 && grns.length > 0 && invoices.length > 0) {
    if (qtyVariance === 0 && amountVariance === 0) {
      verdict = "3_WAY_MATCHED";
      statusBadge = "Approved for Payment (3-Way Reconciled)";
      recommendation =
        "Full 3-way match confirmed. Quantities and amounts match within 0% tolerance. Cleared for payment.";
    } else {
      verdict = "VARIANCE_DETECTED";
      statusBadge = "Payment Blocked (Discrepancy Detected)";
      recommendation = `Variance identified: Qty Variance = ${qtyVariance}, Amount Variance = ${amountVariance}. Hold payment until vendor discrepancy is resolved.`;
    }
  } else if (grns.length > 0 && invoices.length === 0) {
    verdict = "PENDING_INVOICE";
    statusBadge = "Unbilled GRN (Awaiting Invoice)";
    recommendation =
      "Goods received and accepted at warehouse, but matching Purchase Invoice has not been submitted yet.";
  } else if (pos.length > 0 && grns.length === 0) {
    verdict = "PENDING_RECEIPT";
    statusBadge = "Awaiting Warehouse Receipt (GRN)";
    recommendation =
      "Purchase order has been issued, awaiting physical goods arrival and GRN generation.";
  } else if (pos.length === 0 && grns.length > 0) {
    verdict = "GRN_WITHOUT_PO";
    statusBadge = "Direct GRN (No PO Linked)";
    recommendation = "GRN recorded without formal Purchase Order reference.";
  }

  const comparison = [
    {
      stage: "1. Purchase Order (Ordered)",
      count: pos.length,
      reference: poSummary.refs.slice(0, 3).join(", ") || "None",
      quantity: poSummary.totalQty,
      amount: poSummary.totalAmt,
      vendor: poSummary.vendors[0] || "N/A"
    },
    {
      stage: "2. Goods Receipt Note (Received)",
      count: grns.length,
      reference: grnSummary.refs.slice(0, 3).join(", ") || "None",
      quantity: grnSummary.totalQty,
      amount: grnSummary.totalAmt,
      vendor: grnSummary.vendors[0] || "N/A"
    },
    {
      stage: "3. Purchase Invoice (Billed)",
      count: invoices.length,
      reference: invSummary.refs.slice(0, 3).join(", ") || "None",
      quantity: invSummary.totalQty,
      amount: invSummary.totalAmt,
      vendor: invSummary.vendors[0] || "N/A"
    }
  ];

  return {
    reconciliationStatus: verdict,
    statusBadge,
    recommendation,
    qtyVariance,
    amountVariance,
    comparison,
    details: {
      purchaseOrders: pos,
      grns,
      purchaseInvoices: invoices
    }
  };
}

