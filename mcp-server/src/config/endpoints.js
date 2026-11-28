/**
 * Immutable allowlisted GET endpoints for TaxSoln remote MongoDB ERP API.
 * No arbitrary or user-supplied endpoints are permitted.
 */
export const ENDPOINTS = Object.freeze({
  grns: "/users/bookez/purchaseFlow/grn/getAll",
  purchaseOrders: "/users/bookez/purchaseFlow/purchaseOrder/getAll",
  purchaseInvoices: "/users/bookez/purchaseFlow/purchaseInvoice/getAll",
  accounts: "/accountMaster/getAllAccounts",
  products: "/productMaster/getAllProduct"
});

