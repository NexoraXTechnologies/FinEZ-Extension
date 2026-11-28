/**
 * Normalizes raw MongoDB ERP documents into standardized records
 * for GRNs, Purchase Orders, Purchase Invoices, Accounts, and Products.
 */
export function normalizeRecord(r, type, index = 0) {
  if (type === "purchaseOrders") {
    const netAmt = Number(
      r.pOrdFooter?.totalNetAmount ||
      r.pOrdFooter?.netAmount ||
      r.pOrdFooter?.totalGrossAmount ||
      r.netAmount ||
      r.totalAmount ||
      0
    );
    const qty = Number(r.pOrdFooter?.totalQuantity || r.totalQuantity || 0);

    return {
      ...r,
      voucherNo: r.pOrdVoucherNumber || r.voucherNo || r.poNumber || `PO-${index + 1}`,
      voucherNumber: r.pOrdVoucherNumber || r.voucherNumber || r.poNumber || `PO-${index + 1}`,
      poNumber: r.pOrdVoucherNumber || r.poNumber || `PO-${index + 1}`,
      vendorName: r.pOrdVendorName || r.vendorName || r.partyName || r.pOrdVendorCode || "Vendor",
      vendorCode: r.pOrdVendorCode || r.vendorCode || "—",
      date: r.pOrdVoucherDate || r.poDate || r.date || "—",
      poDate: r.pOrdVoucherDate || r.poDate || r.date || "—",
      netAmount: netAmt,
      totalAmount: netAmt,
      totalQuantity: qty,
      status: r.pOrdStatus || r.status || "Open",
      approvalStatus: r.approvalStatus || "approved",
      remarks: r.pOrdRemark || r.remarks || "—",
      items: r.pOrdBody || r.items || []
    };
  }

  if (type === "purchaseInvoices") {
    const netAmt = Number(
      r.pInvFooter?.totalNetAmount ||
      r.pInvFooter?.netAmount ||
      r.pInvFooter?.totalGrossAmount ||
      r.netAmount ||
      r.totalAmount ||
      0
    );
    const qty = Number(r.pInvFooter?.totalQuantity || r.totalQuantity || 0);

    return {
      ...r,
      voucherNo: r.pInvVoucherNumber || r.voucherNo || r.invoiceNumber || `INV-${index + 1}`,
      voucherNumber: r.pInvVoucherNumber || r.voucherNumber || r.invoiceNumber || `INV-${index + 1}`,
      invoiceNumber: r.pInvVoucherNumber || r.invoiceNumber || `INV-${index + 1}`,
      vendorName: r.pInvVendorName || r.vendorName || r.partyName || r.pInvVendorCode || "Vendor",
      vendorCode: r.pInvVendorCode || r.vendorCode || "—",
      date: r.pInvVoucherDate || r.invoiceDate || r.date || "—",
      invoiceDate: r.pInvVoucherDate || r.invoiceDate || r.date || "—",
      netAmount: netAmt,
      totalAmount: netAmt,
      totalQuantity: qty,
      status: r.pInvStatus || r.status || "Open",
      approvalStatus: r.approvalStatus || "approved",
      linkedGrn: r.grnVoucherNumber || "—",
      remarks: r.pInvRemark || r.remarks || "—",
      items: r.pInvBody || r.items || []
    };
  }

  if (type === "grns") {
    const netAmt = Number(
      r.grnFooter?.totalNetAmount ||
      r.grnFooter?.netAmount ||
      r.grnFooter?.totalGrossAmount ||
      r.netAmount ||
      r.totalAmount ||
      0
    );
    const qty = Number(r.grnFooter?.totalQuantity || r.totalQuantity || 0);

    return {
      ...r,
      voucherNo: r.grnVoucherNumber || r.voucherNo || r.grnNo || `GRN-${index + 1}`,
      voucherNumber: r.grnVoucherNumber || r.voucherNumber || r.grnNo || `GRN-${index + 1}`,
      grnNo: r.grnVoucherNumber || r.grnNo || `GRN-${index + 1}`,
      vendorName: r.grnVendorName || r.vendorName || r.grnVendorCode || "Vendor",
      vendorCode: r.grnVendorCode || r.vendorCode || "—",
      date: r.grnVoucherDate || r.grnDate || r.date || "—",
      grnDate: r.grnVoucherDate || r.grnDate || r.date || "—",
      netAmount: netAmt,
      totalAmount: netAmt,
      totalQuantity: qty,
      status: r.grnStatus || r.status || "Open",
      approvalStatus: r.approvalStatus || "approved",
      linkedPO: r.pOrdVoucherNumber || "—",
      remarks: r.grnRemark || r.remarks || "—",
      items: r.grnBody || r.items || []
    };
  }

  if (type === "accounts") {
    return {
      ...r,
      accountName: r.accountName || r.name || `Account ${index + 1}`,
      name: r.accountName || r.name || `Account ${index + 1}`,
      accountCode: r.accountCode || r.code || `ACT-${index + 1}`,
      code: r.accountCode || r.code || `ACT-${index + 1}`,
      accountType: r.accountType || "Vendor",
      type: r.accountType || "Vendor",
      accountCategory: r.accountCategory || "General",
      category: r.accountCategory || "General",
      gstin: r.gstNumber || r.gstin || "—",
      gstNumber: r.gstNumber || r.gstin || "—",
      isMsme: r.isMsme === "true" || r.isMsme === true,
      status: r.status || "Active"
    };
  }

  if (type === "products") {
    const price = Number(r.sellingPrice || r.purchasePrice || 0);
    return {
      ...r,
      productName: r.productName || r.name || `Product ${index + 1}`,
      name: r.productName || r.name || `Product ${index + 1}`,
      productCode: r.productCode || r.code || `PRD-${index + 1}`,
      code: r.productCode || r.code || `PRD-${index + 1}`,
      sku: r.productCode || r.sku || `PRD-${index + 1}`,
      sellingPrice: price,
      price: price,
      productType: r.productType || "Goods",
      type: r.productType || "Goods",
      hsnCode: r.productHSNCode || r.hsnCode || "—",
      taxRate: r.csgst ? `${Number(r.csgst) * 2}%` : "18%",
      status: r.status || "Active"
    };
  }

  return r;
}

export function normalizeRecordList(records = [], type) {
  return records.map((rec, idx) => normalizeRecord(rec, type, idx));
}

