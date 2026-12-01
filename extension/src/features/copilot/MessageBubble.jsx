
import React, { useState, useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { InteractiveTable } from "../../components/common/InteractiveTable";
import { DynamicChart } from "../../components/common/DynamicChart";
import {
  Database,
  Bot,
  User,
  Copy,
  Check,
  Sparkles,
  ArrowRight,
  Zap,
  ShieldCheck,
  ChevronDown,
  Cpu,
  FileText,
  ExternalLink,
  X,
  Loader2,
  Building2,
  AlertTriangle,
  ClipboardCheck,
  Ban
} from "lucide-react";

const TOOL_LABELS = {
  get_all_grns: "GRNs",
  get_all_purchase_orders: "Purchase Orders",
  get_all_purchase_invoices: "Purchase Invoices",
  get_all_accounts: "Accounts",
  get_all_products: "Products",
  reconcile_three_way_matching: "3-Way Matching Engine"
};

const WEBSITE_NAMES = {
  finez_uat: "FinEZ UAT",
  finez_live: "FinEZ Live"
};

const WEBSITE_URLS = {
  finez_uat: "https://finezuat.nexorax.in/",
  finez_live: "https://finez.nexorax.in/"
};

const ACCOUNT_TYPE_LABELS = {
  Cash: "Cash",
  Bank: "Bank",
  Sale: "Sale",
  Purchase: "Purchase",
  Customer: "Customer",
  Vendor: "Vendor",
  Income: "Income",
  Expense: "Expense",
  Asset: "Asset",
  Liability: "Liability",
  Tds: "TDS",
  Equity: "Equity",
  Transporter: "Transporter",
  "Customer/Vendor": "Customer/Vendor",
  Taxes: "Taxes"
};

// =========================================
// MARKDOWN COMPONENTS
// =========================================

const markdownComponents = {
  h1: ({ children }) => (
    <h3 className="mb-2 mt-3 border-b border-slate-200 pb-1 text-base font-bold text-slate-900">
      {children}
    </h3>
  ),

  h2: ({ children }) => (
    <h3 className="mb-2 mt-3 border-b border-slate-200 pb-1 text-base font-bold text-slate-900">
      {children}
    </h3>
  ),

  h3: ({ children }) => (
    <h4 className="mb-1.5 mt-2.5 text-sm font-semibold text-slate-900">
      {children}
    </h4>
  ),

  p: ({ children }) => (
    <p className="my-1.5 text-sm leading-relaxed text-slate-700">
      {children}
    </p>
  ),

  ul: ({ children }) => (
    <ul className="my-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
      {children}
    </ul>
  ),

  ol: ({ children }) => (
    <ol className="my-2 list-decimal space-y-1 pl-5 text-sm text-slate-700">
      {children}
    </ol>
  ),

  li: ({ children }) => (
    <li className="leading-relaxed">{children}</li>
  ),

  strong: ({ children }) => (
    <strong className="font-semibold text-slate-900">
      {children}
    </strong>
  ),

  hr: () => <hr className="my-2.5 border-slate-200" />,

  a: ({ href, children }) => {
    const safeHref =
      typeof href === "string" &&
      /^https?:\/\//i.test(href)
        ? href
        : undefined;

    if (!safeHref) {
      return <span>{children}</span>;
    }

    return (
      <a
        href={safeHref}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-indigo-600 underline hover:text-indigo-800"
      >
        {children}
      </a>
    );
  },

  pre: ({ children }) => (
    <div className="my-2.5 overflow-hidden rounded-lg border border-slate-700 bg-slate-950 font-mono text-xs shadow-inner">
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-3 py-1 text-[11px] text-slate-400">
        <span className="flex items-center gap-1.5 text-emerald-400">
          <FileText className="h-3.5 w-3.5" />
          Plaintext / Notepad Output
        </span>
      </div>

      <div className="overflow-x-auto p-3 text-emerald-300">
        {children}
      </div>
    </div>
  ),

  code: ({ className, children }) => {
    const isChart = className === "language-chart";

    if (isChart) {
      try {
        const config = JSON.parse(String(children).trim());

        return (
          <DynamicChart
            type={config.type || "bar"}
            title={config.title || "Visual Analytics"}
            data={config.data || []}
            dataKey={config.dataKey || "value"}
            categoryKey={config.categoryKey || "name"}
          />
        );
      } catch (error) {
        console.warn("Failed to parse chart code block:", error);
      }
    }

    return (
      <code className="rounded border border-slate-200/80 bg-slate-100 px-1.5 py-0.5 text-[0.85em] font-mono font-medium text-slate-800">
        {children}
      </code>
    );
  },

  table: ({ children }) => (
    <InteractiveTable>{children}</InteractiveTable>
  ),

  thead: ({ children }) => (
    <thead className="border-b-2 border-slate-300 bg-slate-100 text-xs font-mono font-bold uppercase tracking-wider text-slate-800">
      {children}
    </thead>
  ),

  th: ({ children }) => (
    <th className="border-r border-slate-200 px-3 py-2 font-mono font-bold text-slate-800 last:border-r-0">
      {children}
    </th>
  ),

  td: ({ children }) => {
    const raw = String(children).toLowerCase().trim();

    if (raw === "open" || raw === "active") {
      return (
        <td className="border-b border-slate-200 px-3 py-1.5 font-mono text-xs">
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Open
          </span>
        </td>
      );
    }

    if (
      raw === "pending" ||
      raw === "under review" ||
      raw === "notrequired"
    ) {
      return (
        <td className="border-b border-slate-200 px-3 py-1.5 font-mono text-xs">
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            {String(children)}
          </span>
        </td>
      );
    }

    if (
      raw === "rejected" ||
      raw === "cancelled" ||
      raw === "failed" ||
      raw === "variance detected"
    ) {
      return (
        <td className="border-b border-slate-200 px-3 py-1.5 font-mono text-xs">
          <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
            {String(children)}
          </span>
        </td>
      );
    }

    if (
      raw === "closed" ||
      raw === "posted" ||
      raw === "completed" ||
      raw === "3-way matched"
    ) {
      return (
        <td className="border-b border-slate-200 px-3 py-1.5 font-mono text-xs">
          <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
            <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
            {String(children)}
          </span>
        </td>
      );
    }

    return (
      <td className="border-b border-r border-slate-100 px-3 py-1.5 font-mono text-xs text-slate-700 last:border-r-0">
        {children}
      </td>
    );
  }
};

// =========================================
// ACCOUNT FIELD
// =========================================

function AccountField({ label, value }) {
  if (
    value === undefined ||
    value === null ||
    String(value).trim() === ""
  ) {
    return null;
  }

  return (
    <div className="min-w-0">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </p>

      <p className="mt-0.5 break-words text-xs font-medium text-slate-800">
        {String(value)}
      </p>
    </div>
  );
}

// =========================================
// ACCOUNT CREATION CARD
// =========================================

function AccountCreationCard({
  message,
  task,
  onApprove,
  onFill,
  onSave,
  onReject
}) {
  const [showLiveConfirmation, setShowLiveConfirmation] =
    useState(false);

  const [actionLocked, setActionLocked] = useState(false);

  // Immediate lock prevents rapid double-clicks
  // before React completes the next render.
  const actionLockRef = useRef(false);

  // Tracks whether an action entered a processing state.
  const sawBusyStatusRef = useRef(false);

  const status = task.status || "PENDING_APPROVAL";

  const websiteId = task.websiteId;
  const websiteName = WEBSITE_NAMES[websiteId] || "FinEZ";
  const isLive = websiteId === "finez_live";

  const accounts = Array.isArray(task.accounts)
    ? task.accounts
    : [];

  const accountCount = task.accountCount ?? accounts.length;
  const account = accounts[0];

  // Current MVP supports one account only.
  const isSingleAccount = accounts.length === 1;

  const isPending = status === "PENDING_APPROVAL";
  const isFormReady = status === "FORM_READY";
  const isFilled = status === "FILLED";

  const isBusy = [
    "STARTING",
    "EXECUTING",
    "FILLING",
    "SAVING"
  ].includes(status);

  const isActionDisabled = isBusy || actionLocked;

  const isSuccess =
    status === "SUCCESS" &&
    task.verified === true;

  const isRejected = status === "REJECTED";
  const isFailed = status === "FAILED";
  const isVerifyRequired = status === "VERIFY_REQUIRED";

  // -----------------------------------------
  // RELEASE LOCK AFTER PROCESSING COMPLETES
  // -----------------------------------------

  useEffect(() => {
    if (isBusy) {
      sawBusyStatusRef.current = true;
      return;
    }

    // Unlock only after the workflow has actually
    // entered a busy state and then completed.
    if (sawBusyStatusRef.current) {
      sawBusyStatusRef.current = false;
      actionLockRef.current = false;
      setActionLocked(false);
    }
  }, [isBusy]);

  // -----------------------------------------
  // SAFE ACTION HANDLER
  // -----------------------------------------

  const runAccountAction = (callback, ...args) => {
    if (isBusy || actionLockRef.current) {
      return;
    }

    actionLockRef.current = true;
    setActionLocked(true);

    try {
      const result = callback?.(...args);

      // Release lock if callback returns a rejected promise.
      if (result && typeof result.then === "function") {
        result.catch(error => {
          console.error("Account action failed:", error);

          actionLockRef.current = false;
          setActionLocked(false);
        });
      }
    } catch (error) {
      console.error("Account action failed:", error);

      actionLockRef.current = false;
      setActionLocked(false);
    }
  };

  const statusConfig = {
    PENDING_APPROVAL: {
      label: "Awaiting approval",
      className: "border-amber-200 bg-amber-50 text-amber-700"
    },
    STARTING: {
      label: "Opening account form",
      className: "border-indigo-200 bg-indigo-50 text-indigo-700"
    },
    EXECUTING: {
      label: "Opening account form",
      className: "border-indigo-200 bg-indigo-50 text-indigo-700"
    },
    FORM_READY: {
      label: "Form ready",
      className: "border-blue-200 bg-blue-50 text-blue-700"
    },
    FILLING: {
      label: "Filling details",
      className: "border-indigo-200 bg-indigo-50 text-indigo-700"
    },
    FILLED: {
      label: "Details filled",
      className: "border-blue-200 bg-blue-50 text-blue-700"
    },
    SAVING: {
      label: "Saving account",
      className: "border-indigo-200 bg-indigo-50 text-indigo-700"
    },
    SUCCESS: {
      label: "Verified",
      className: "border-emerald-200 bg-emerald-50 text-emerald-700"
    },
    REJECTED: {
      label: "Rejected",
      className: "border-slate-200 bg-slate-100 text-slate-600"
    },
    FAILED: {
      label: "Failed",
      className: "border-rose-200 bg-rose-50 text-rose-700"
    },
    VERIFY_REQUIRED: {
      label: "Verification required",
      className: "border-amber-200 bg-amber-50 text-amber-700"
    }
  };

  const currentStatus = statusConfig[status] || {
    label: status,
    className: "border-slate-200 bg-slate-100 text-slate-600"
  };

  if (!account || !isSingleAccount) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
        <div className="flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />

          <div>
            <p className="font-bold">
              Account proposal cannot be executed
            </p>

            <p className="mt-1">
              The current browser automation supports exactly one account
              per approval. No browser action is available for this proposal.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // -----------------------------------------
  // EXPLICIT LIVE SAVE CONFIRMATION
  // -----------------------------------------

  const confirmLiveSave = () => {
    if (isActionDisabled || actionLockRef.current) {
      return;
    }

    setShowLiveConfirmation(false);

    // The true flag is sent ONLY after explicit confirmation.
    runAccountAction(onSave, message.id, true);
  };

  return (
    <>
      <div className="overflow-hidden rounded-xl border border-indigo-200 bg-white shadow-sm">

        {/* Card Header */}
        <div className="flex items-center justify-between gap-2 border-b border-indigo-100 bg-indigo-50/70 p-3">

          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
              <Building2 className="h-5 w-5" />
            </div>

            <div className="min-w-0">
              <h4 className="text-sm font-bold text-slate-900">
                Account Creation Proposal
              </h4>

              <p className="text-[11px] text-slate-500">
                {websiteName} · {accountCount} account
              </p>
            </div>
          </div>

          <span
            className={`shrink-0 rounded-full border px-2 py-1 text-[10px] font-semibold ${currentStatus.className}`}
          >
            {currentStatus.label}
          </span>
        </div>

        {/* Account Details */}
        <div className="space-y-3 p-3">

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">

            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Account 1
                </p>

                <h5 className="mt-0.5 break-words text-sm font-bold text-slate-900">
                  {account.accountName || "Unnamed account"}
                </h5>
              </div>

              <span className="rounded-md border border-indigo-100 bg-indigo-50 px-2 py-1 text-[10px] font-semibold text-indigo-700">
                {ACCOUNT_TYPE_LABELS[account.accountType] ||
                  account.accountType ||
                  "Type missing"}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-x-3 gap-y-3">
              <AccountField label="Mobile" value={account.accountMobile} />
              <AccountField label="Email" value={account.accountEmail} />
              <AccountField label="Credit Limit" value={account.accountCreditLimit} />
              <AccountField label="Address" value={account.accountAddress} />
              <AccountField label="State" value={account.state} />
              <AccountField label="City" value={account.city} />
              <AccountField label="GST Number" value={account.gstNumber} />
              <AccountField label="Linked Product" value={account.linkedProduct} />
            </div>
          </div>

          {/* Live Environment Warning */}
          {isLive && !isRejected && !isSuccess && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />

              <span>
                <strong>Live environment:</strong> This workflow can affect
                production data. Review the details carefully. Saving
                requires a separate explicit confirmation.
              </span>
            </div>
          )}

          {/* Pending Approval */}
          {isPending && (
            <>
              <p className="text-xs leading-relaxed text-slate-500">
                No account has been created. Review the proposal and approve
                before the extension opens the Account Master form.
              </p>

              <div className="flex gap-2">

                <button
                  type="button"
                  disabled={!isSingleAccount || isActionDisabled}
                  onClick={() =>
                    runAccountAction(onApprove, message.id)
                  }
                  className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {actionLocked ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="h-4 w-4" />
                  )}

                  {actionLocked ? "Processing..." : "Approve & Open Form"}
                </button>

                <button
                  type="button"
                  disabled={isActionDisabled}
                  onClick={() =>
                    runAccountAction(onReject, message.id)
                  }
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-2.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Ban className="h-4 w-4" />
                  Reject
                </button>

              </div>
            </>
          )}

          {/* Opening Form */}
          {(status === "STARTING" || status === "EXECUTING") && (
            <div className="flex items-center gap-2 rounded-lg bg-indigo-50 p-3 text-xs font-medium text-indigo-700">
              <Loader2 className="h-4 w-4 animate-spin" />
              Opening the approved Account Master form...
            </div>
          )}

          {/* Form Ready */}
          {isFormReady && (
            <>
              <p className="text-xs text-slate-600">
                The account form is ready. Click below to fill the reviewed
                details into the visible FinEZ form.
              </p>

              <button
                type="button"
                disabled={isActionDisabled}
                onClick={() =>
                  runAccountAction(onFill, message.id)
                }
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {actionLocked ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ClipboardCheck className="h-4 w-4" />
                )}

                {actionLocked ? "Filling..." : "Fill Account Details"}
              </button>
            </>
          )}

          {/* Filling */}
          {status === "FILLING" && (
            <div className="flex items-center gap-2 rounded-lg bg-indigo-50 p-3 text-xs font-medium text-indigo-700">
              <Loader2 className="h-4 w-4 animate-spin" />
              Filling account details into the form...
            </div>
          )}

          {/* Filled - Save Confirmation */}
          {isFilled && (
            <>
              <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-800">
                <Check className="mt-0.5 h-4 w-4 shrink-0" />

                <span>
                  Account details have been filled. Nothing has been saved
                  yet. Review the visible FinEZ form before continuing.
                </span>
              </div>

              {isLive ? (
                <button
                  type="button"
                  disabled={isActionDisabled}
                  onClick={() => setShowLiveConfirmation(true)}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-rose-600 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Review Live Save Confirmation
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isActionDisabled}
                  onClick={() =>
                    runAccountAction(onSave, message.id, false)
                  }
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {actionLocked ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}

                  {actionLocked ? "Saving..." : "Confirm & Save Account"}
                </button>
              )}

              <p className="text-center text-[10px] text-slate-500">
                Saving is a separate action and requires your confirmation.
              </p>
            </>
          )}

          {/* Saving */}
          {status === "SAVING" && (
            <div className="flex items-center gap-2 rounded-lg bg-indigo-50 p-3 text-xs font-medium text-indigo-700">
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving account and verifying the result...
            </div>
          )}

          {/* Success - Strict Verification */}
          {isSuccess && (
            <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
              <Check className="mt-0.5 h-4 w-4 shrink-0" />

              <div>
                <p className="font-bold">
                  Account creation verified
                </p>

                <p className="mt-1">
                  {task.result ||
                    "The account was saved and verified in Account Master."}
                </p>
              </div>
            </div>
          )}

          {/* Rejected */}
          {isRejected && (
            <div className="flex items-center gap-2 rounded-lg bg-slate-100 p-3 text-xs font-medium text-slate-600">
              <X className="h-4 w-4" />
              Proposal rejected. No account creation was requested.
            </div>
          )}

          {/* Failed */}
          {isFailed && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              <X className="mt-0.5 h-4 w-4 shrink-0" />

              <div>
                <p className="font-bold">
                  Account workflow failed
                </p>

                <p className="mt-1">
                  {task.result ||
                    "The browser automation could not complete the requested step."}
                </p>

                <p className="mt-1">
                  Check the FinEZ form before attempting another operation.
                </p>
              </div>
            </div>
          )}

          {/* Verification Required */}
          {isVerifyRequired && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />

              <div>
                <p className="font-bold">
                  Save result needs verification
                </p>

                <p className="mt-1">
                  {task.result ||
                    "The workflow could not confirm that the account exists in Account Master."}
                </p>

                <p className="mt-1">
                  Do not assume the account was created successfully.
                </p>
              </div>
            </div>
          )}

          {/* Busy State Safety Note */}
          {isBusy && (
            <p className="text-center text-[10px] text-slate-400">
              Please wait. Do not repeat the action while it is processing.
            </p>
          )}

        </div>
      </div>

      {/* =====================================
          LIVE SAVE CONFIRMATION DIALOG
      ====================================== */}

      {showLiveConfirmation && isLive && isFilled && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4"
          role="presentation"
          onMouseDown={event => {
            if (
              event.target === event.currentTarget &&
              !actionLockRef.current
            ) {
              setShowLiveConfirmation(false);
            }
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={`live-confirm-title-${message.id}`}
            aria-describedby={`live-confirm-description-${message.id}`}
            className="w-full max-w-md overflow-hidden rounded-2xl border border-rose-200 bg-white shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-rose-100 bg-rose-50 p-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
                <AlertTriangle className="h-6 w-6" />
              </div>

              <div>
                <h3
                  id={`live-confirm-title-${message.id}`}
                  className="text-base font-bold text-rose-900"
                >
                  Confirm Production Account Creation
                </h3>

                <p className="text-xs text-rose-700">
                  FinEZ Live · Production Environment
                </p>
              </div>
            </div>

            <div className="space-y-3 p-4">

              <p
                id={`live-confirm-description-${message.id}`}
                className="text-sm leading-relaxed text-slate-700"
              >
                You are about to save an account in the production FinEZ
                environment. This action may create a real business record.
              </p>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Account to be created
                </p>

                <p className="mt-1 break-words text-sm font-bold text-slate-900">
                  {account.accountName}
                </p>

                <p className="mt-0.5 text-xs text-slate-600">
                  Type: {account.accountType}
                </p>
              </div>

              <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs leading-relaxed text-rose-800">
                <strong>Important:</strong> Confirm only after checking the
                account details in the visible FinEZ form. The extension
                will perform a separate Save action.
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  disabled={isActionDisabled}
                  onClick={() => setShowLiveConfirmation(false)}
                  className="flex-1 cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={isActionDisabled}
                  onClick={confirmLiveSave}
                  className="flex-1 cursor-pointer rounded-lg bg-rose-600 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="inline-flex items-center justify-center gap-1.5">
                    {actionLocked ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ShieldCheck className="h-4 w-4" />
                    )}

                    {actionLocked ? "Processing..." : "Confirm Live Save"}
                  </span>
                </button>
              </div>

            </div>
          </div>
        </div>
      )}
    </>
  );
}

// =========================================
// MESSAGE BUBBLE
// =========================================

export function MessageBubble({
  message,
  onFollowUp,
  onApproveAction,
  onRejectAction,

  // Account creation callbacks
  onApproveAccountProposal,
  onFillAccountProposal,
  onSaveAccountProposal,
  onRejectAccountProposal
}) {
  const [copied, setCopied] = useState(false);
  const [showTrace, setShowTrace] = useState(false);

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(message.text || "");
      setCopied(true);

      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.warn("Could not copy message:", error);
    }
  };

  // -----------------------------------------
  // USER MESSAGE
  // -----------------------------------------

  if (message.role === "user") {
    return (
      <div className="flex justify-end gap-2.5">
        <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-xs bg-indigo-600 px-4 py-2.5 font-sans text-sm leading-relaxed text-white shadow-sm">
          {message.text}
        </div>

        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700">
          <User className="h-4 w-4" />
        </div>
      </div>
    );
  }

  // -----------------------------------------
  // ERROR MESSAGE
  // -----------------------------------------

  if (message.error) {
    return (
      <div className="flex justify-start gap-2.5">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700">
          <Bot className="h-4 w-4" />
        </div>

        <div className="max-w-[85%] rounded-2xl rounded-bl-xs border border-red-200 bg-red-50/80 px-4 py-2.5 font-sans text-sm text-red-700 shadow-sm">
          {message.text}
        </div>
      </div>
    );
  }

  // -----------------------------------------
  // SMART FOLLOW-UPS
  // -----------------------------------------

  const followUps =
    message.followUps && message.followUps.length > 0
      ? message.followUps
      : message.tools?.includes("get_all_grns")
        ? [
            "Show vendor details for these GRNs",
            "Check matching Purchase Orders"
          ]
        : message.tools?.includes("get_all_purchase_orders")
          ? [
              "Check GRNs for these POs",
              "Show all vendor accounts"
            ]
          : message.tools?.includes("get_all_accounts")
            ? [
                "Show open POs for these accounts",
                "List all products"
              ]
            : message.tools?.includes("get_all_products")
              ? [
                  "Show tax breakdown for products",
                  "Show all vendor accounts"
                ]
              : [];

  return (
    <div className="group flex justify-start gap-2.5">

      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-indigo-600 to-indigo-500 text-white shadow-sm">
        <Bot className="h-4 w-4" />
      </div>

      <div className="min-w-0 max-w-[95%] space-y-2">

        {/* Assistant Response */}
        <div className="relative rounded-2xl rounded-bl-xs border border-slate-200/90 bg-white p-3.5 font-sans text-sm text-slate-700 shadow-sm [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">

          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={markdownComponents}
          >
            {message.text || ""}
          </ReactMarkdown>

          <button
            onClick={handleCopyText}
            type="button"
            className="absolute right-2.5 top-2.5 inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-white/90 px-1.5 py-1 text-[11px] font-medium text-slate-500 opacity-0 shadow-sm transition hover:bg-slate-50 group-hover:opacity-100"
            title="Copy response"
            aria-label="Copy response"
          >
            {copied ? (
              <Check className="h-3 w-3 text-emerald-600" />
            ) : (
              <Copy className="h-3 w-3" />
            )}
          </button>
        </div>

        {/* ACCOUNT CREATION PROPOSAL */}

        {message.accountCreationTask && (
          <AccountCreationCard
            message={message}
            task={message.accountCreationTask}
            onApprove={onApproveAccountProposal}
            onFill={onFillAccountProposal}
            onSave={onSaveAccountProposal}
            onReject={onRejectAccountProposal}
          />
        )}

        {/* BROWSER ACTION APPROVAL */}

        {Array.isArray(message.browserActions) &&
          message.browserActions.map(action => {
            const websiteName = WEBSITE_NAMES[action.websiteId];
            const websiteUrl = WEBSITE_URLS[action.websiteId];

            if (
              action.type !== "OPEN_WEBSITE" ||
              !websiteName ||
              !websiteUrl
            ) {
              return null;
            }

            return (
              <div
                key={action.id}
                className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5"
              >
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
                    <ShieldCheck className="h-5 w-5" />
                  </div>

                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      Browser Action Approval
                    </h4>

                    <p className="text-[11px] text-slate-500">
                      Review this action before execution.
                    </p>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-3">
                  <div className="flex items-center gap-2">
                    <ExternalLink className="h-4 w-4 text-indigo-600" />

                    <span className="text-sm font-semibold text-slate-800">
                      Open {websiteName}
                    </span>
                  </div>

                  <p className="mt-1 break-all pl-6 text-xs text-slate-500">
                    {websiteUrl}
                  </p>
                </div>

                {action.status === "PENDING" && (
                  <>
                    <p className="text-xs text-amber-700">
                      This action will only run after your approval.
                    </p>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onApproveAction?.(message.id, action.id)
                        }
                        className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Approve
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onRejectAction?.(message.id, action.id)
                        }
                        className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                      >
                        <X className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    </div>
                  </>
                )}

                {action.status === "EXECUTING" && (
                  <div className="flex items-center gap-2 rounded-lg bg-indigo-100 px-3 py-2 text-xs font-semibold text-indigo-700">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Executing approved browser action...
                  </div>
                )}

                {action.status === "SUCCESS" && (
                  <div className="flex items-start gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                    <Check className="h-4 w-4 shrink-0" />

                    <span>
                      {action.result ||
                        `${websiteName} opened successfully.`}
                    </span>
                  </div>
                )}

                {action.status === "REJECTED" && (
                  <div className="flex items-start gap-2 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600">
                    <X className="h-4 w-4 shrink-0" />

                    <span>
                      Action rejected. No navigation was requested.
                    </span>
                  </div>
                )}

                {action.status === "FAILED" && (
                  <div className="flex items-start gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                    <X className="h-4 w-4 shrink-0" />

                    <span>
                      Navigation failed: {action.result || "Unknown error"}
                    </span>
                  </div>
                )}
              </div>
            );
          })}

        {/* SOURCE & TRACE BADGES */}

        <div className="flex flex-wrap items-center gap-1.5 pl-1">

          {message.tools && message.tools.length > 0 ? (
            message.tools.map(tool => (
              <span
                key={tool}
                className="inline-flex items-center gap-1 rounded-full border border-indigo-100/80 bg-indigo-50/90 px-2 py-0.5 font-sans text-[10px] font-semibold text-indigo-700"
              >
                <Database className="h-3 w-3 text-indigo-500" />
                Live ERP: {TOOL_LABELS[tool] || tool}
              </span>
            ))
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 font-sans text-[10px] font-medium text-slate-500">
              <Sparkles className="h-3 w-3 text-slate-400" />
              Answered from context
            </span>
          )}

          {/* Trace Inspector */}
          {message.trace && (
            <button
              type="button"
              onClick={() => setShowTrace(previous => !previous)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 font-sans text-[10px] font-medium text-slate-600 shadow-sm transition hover:bg-slate-50"
              title="Inspect execution trace"
            >
              <Zap className="h-3 w-3 text-amber-500" />

              <span>{message.trace.latencyMs}ms</span>

              <span className="text-slate-300">•</span>

              <ShieldCheck className="h-3 w-3 text-emerald-600" />

              <ChevronDown
                className={`h-2.5 w-2.5 text-slate-400 transition-transform ${
                  showTrace ? "rotate-180" : ""
                }`}
              />
            </button>
          )}

        </div>

        {/* EXPANDABLE TRACE PANEL */}

        {showTrace && message.trace && (
          <div className="ml-1 space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/90 p-3 font-sans text-xs text-slate-700 shadow-sm">

            <div className="flex items-center justify-between border-b border-slate-200 pb-1 font-semibold text-slate-800">
              <span className="flex items-center gap-1">
                <Cpu className="h-3.5 w-3.5 text-indigo-600" />
                Execution Trace Details
              </span>

              <span className="font-mono text-[10px] text-slate-500">
                Latency: {message.trace.latencyMs}ms
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2 pt-0.5 sm:grid-cols-2">

              <div>
                <span className="text-slate-500">AI Model:</span>{" "}
                <span className="font-mono font-medium text-slate-800">
                  {message.trace.model}
                </span>
              </div>

              <div>
                <span className="text-slate-500">PII Masking:</span>{" "}
                <span className="font-medium text-emerald-700">
                  Active (PAN, Phone, Address protected)
                </span>
              </div>

              <div className="sm:col-span-2">
                <span className="text-slate-500">
                  MCP Tools Executed:
                </span>{" "}

                <span className="font-mono font-medium text-indigo-700">
                  {message.trace.toolsUsed?.join(", ") ||
                    "None (Answered from context)"}
                </span>
              </div>

            </div>
          </div>
        )}

        {/* SMART FOLLOW-UP ACTIONS */}

        {followUps.length > 0 && onFollowUp && (
          <div className="flex flex-wrap items-center gap-1.5 pl-1 pt-0.5">

            <span className="flex items-center gap-1 font-sans text-[11px] font-semibold text-slate-400">
              <Sparkles className="h-3 w-3 text-indigo-500" />
              Next:
            </span>

            {followUps.map(action => (
              <button
                key={action}
                type="button"
                onClick={() => onFollowUp(action)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-0.5 font-sans text-xs font-medium text-slate-700 shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
              >
                <span>{action}</span>

                <ArrowRight className="h-2.5 w-2.5 text-slate-400" />
              </button>
            ))}

          </div>
        )}

      </div>
    </div>
  );
}
