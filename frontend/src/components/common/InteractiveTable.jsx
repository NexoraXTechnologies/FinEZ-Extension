import React, { useState, useRef, useEffect, useMemo } from "react";
import {
  Download,
  Copy,
  Check,
  Search,
  Printer,
  BarChart3,
  Table as TableIcon,
  FileText,
  FileSpreadsheet
} from "lucide-react";
import { DynamicChart } from "./DynamicChart";

export function InteractiveTable({ children, onDrillDown }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [copied, setCopied] = useState(false);
  const [copiedNotepad, setCopiedNotepad] = useState(false);
  const [viewMode, setViewMode] = useState("table"); // 'table' | 'notepad' | 'chart'
  const [chartData, setChartData] = useState([]);
  const [chartMeta, setChartMeta] = useState({ title: "Visual Comparison", valueKey: "value" });
  const [sortConfig, setSortConfig] = useState({ colIndex: null, direction: "asc" });
  const tableRef = useRef(null);

  // In-table search filter
  useEffect(() => {
    if (!tableRef.current) return;
    const bodyRows = tableRef.current.querySelectorAll("tbody tr");
    if (!bodyRows.length) return;

    const query = searchTerm.toLowerCase().trim();
    bodyRows.forEach((row) => {
      const rowText = row.innerText.toLowerCase();
      if (!query || rowText.includes(query)) {
        row.style.display = "";
      } else {
        row.style.display = "none";
      }
    });
  }, [searchTerm]);

  // Extract numeric data from table for Chart view
  useEffect(() => {
    if (!tableRef.current) return;
    const headers = Array.from(tableRef.current.querySelectorAll("thead th")).map((th) =>
      th.innerText.trim()
    );
    const bodyRows = Array.from(tableRef.current.querySelectorAll("tbody tr"));
    if (!bodyRows.length || headers.length < 2) return;

    let nameIdx = 0;
    let numIdx = -1;

    const firstRowCells = Array.from(bodyRows[0].querySelectorAll("td"));
    for (let i = 0; i < firstRowCells.length; i++) {
      const raw = firstRowCells[i].innerText.replace(/[^0-9.-]+/g, "");
      if (raw && !isNaN(Number(raw)) && numIdx === -1) {
        numIdx = i;
      } else if (nameIdx === 0 && isNaN(Number(raw))) {
        nameIdx = i;
      }
    }

    if (numIdx !== -1) {
      const extracted = bodyRows.map((row) => {
        const cells = Array.from(row.querySelectorAll("td"));
        const name = cells[nameIdx]?.innerText?.trim() || "Item";
        const valRaw = cells[numIdx]?.innerText?.replace(/[^0-9.-]+/g, "") || "0";
        return {
          name,
          value: parseFloat(valRaw) || 0
        };
      });

      setChartData(extracted.filter((item) => item.value > 0));
      setChartMeta({
        title: `${headers[numIdx] || "Value"} Comparison by ${headers[nameIdx] || "Item"}`,
        valueKey: "value"
      });
    }
  }, [children]);

  // Clickable Column Header Sorting
  useEffect(() => {
    if (!tableRef.current) return;
    const headerCells = tableRef.current.querySelectorAll("thead th");

    headerCells.forEach((th, index) => {
      th.style.cursor = "pointer";
      th.title = "Click to sort by this column";

      const handleSort = () => {
        const isCurrentCol = sortConfig.colIndex === index;
        const newDirection = isCurrentCol && sortConfig.direction === "asc" ? "desc" : "asc";
        setSortConfig({ colIndex: index, direction: newDirection });

        const tbody = tableRef.current.querySelector("tbody");
        if (!tbody) return;

        const rows = Array.from(tbody.querySelectorAll("tr"));
        rows.sort((a, b) => {
          const aText = a.children[index]?.innerText?.trim() || "";
          const bText = b.children[index]?.innerText?.trim() || "";

          const aNum = parseFloat(aText.replace(/[^0-9.-]+/g, ""));
          const bNum = parseFloat(bText.replace(/[^0-9.-]+/g, ""));
          if (!isNaN(aNum) && !isNaN(bNum)) {
            return newDirection === "asc" ? aNum - bNum : bNum - aNum;
          }
          return newDirection === "asc"
            ? aText.localeCompare(bText)
            : bText.localeCompare(aText);
        });

        rows.forEach((row) => tbody.appendChild(row));
      };

      th.onclick = handleSort;
    });
  }, [sortConfig]);

  // Make codes & voucher numbers clickable for drill-down
  useEffect(() => {
    if (!tableRef.current || !onDrillDown) return;
    const cells = tableRef.current.querySelectorAll("tbody td");

    cells.forEach((td) => {
      const text = td.innerText?.trim();
      const isEntity = /^([A-Z0-9-]{4,15}|GRN-[0-9]+|PO-[0-9]+)$/i.test(text);

      if (isEntity && text.length >= 3 && !td.querySelector("button")) {
        td.style.cursor = "pointer";
        td.title = `Click to drill down on ${text}`;
        td.onclick = (e) => {
          e.stopPropagation();
          onDrillDown(`Show all details and linked records for ${text}`);
        };
      }
    });
  }, [children, onDrillDown]);

  // Generate clean ASCII / Fixed-Width Notepad text table
  const generateNotepadAscii = () => {
    if (!tableRef.current) return "";
    const ths = Array.from(tableRef.current.querySelectorAll("thead th")).map((th) =>
      th.innerText.trim()
    );
    const trs = Array.from(tableRef.current.querySelectorAll("tbody tr"));
    if (!trs.length) return "";

    const rows = trs.map((tr) =>
      Array.from(tr.querySelectorAll("td")).map((td) => td.innerText.trim().replace(/\s+/g, " "))
    );

    // Calculate column widths
    const colWidths = ths.map((th, i) => {
      const maxInCol = rows.reduce(
        (max, row) => Math.max(max, (row[i] || "").length),
        th.length
      );
      return Math.max(maxInCol, 4);
    });

    const borderLine = "+" + colWidths.map((w) => "-".repeat(w + 2)).join("+") + "+";
    const headerLine =
      "|" + ths.map((th, i) => ` ${th.padEnd(colWidths[i])} `).join("|") + "|";
    const dataLines = rows.map(
      (row) =>
        "|" +
        colWidths
          .map((w, i) => ` ${(row[i] || "").padEnd(w)} `)
          .join("|") +
        "|"
    );

    return [
      borderLine,
      headerLine,
      borderLine,
      ...dataLines,
      borderLine
    ].join("\n");
  };

  const handleCopyNotepad = () => {
    const ascii = generateNotepadAscii();
    if (!ascii) return;
    navigator.clipboard.writeText(ascii);
    setCopiedNotepad(true);
    setTimeout(() => setCopiedNotepad(false), 2000);
  };

  const handleDownloadNotepadTxt = () => {
    const ascii = generateNotepadAscii();
    if (!ascii) return;
    const blob = new Blob([ascii], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `TaxSoln-Notepad-Table-${Date.now()}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCopy = () => {
    if (!tableRef.current) return;
    const text = tableRef.current.innerText;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportCSV = () => {
    if (!tableRef.current) return;
    const rows = Array.from(tableRef.current.querySelectorAll("tr"));
    if (!rows.length) return;

    const csvContent = rows
      .map((row) => {
        const cols = Array.from(row.querySelectorAll("th, td"));
        return cols
          .map((col) => `"${col.innerText.replace(/"/g, '""').trim()}"`)
          .join(",");
      })
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `TaxSoln-Report-${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="printable-area my-3 overflow-hidden rounded-xl border border-slate-300 bg-white shadow-xs transition-all font-mono">
      {/* Top Table Control Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/95 px-3 py-2">
        <div className="flex items-center gap-2">
          {/* View Mode Switcher: Table | Notepad | Chart */}
          <div className="flex items-center rounded-lg bg-slate-200/80 p-0.5 text-xs font-sans">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`cursor-pointer inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                viewMode === "table"
                  ? "bg-white text-indigo-700 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
              title="Formatted Grid Table"
            >
              <TableIcon className="h-3 w-3" />
              <span>Table</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode("notepad")}
              className={`cursor-pointer inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                viewMode === "notepad"
                  ? "bg-amber-100 text-amber-900 shadow-2xs font-bold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
              title="Notepad Monospace ASCII Table"
            >
              <FileText className="h-3 w-3 text-amber-700" />
              <span>Notepad View</span>
            </button>

            {chartData.length > 0 && (
              <button
                type="button"
                onClick={() => setViewMode("chart")}
                className={`cursor-pointer inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                  viewMode === "chart"
                    ? "bg-white text-indigo-700 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
                title="Visual Chart View"
              >
                <BarChart3 className="h-3 w-3" />
                <span>Chart</span>
              </button>
            )}
          </div>

          {viewMode === "table" && (
            <div className="relative font-sans">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search rows..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="h-7 w-28 rounded-md border border-slate-200 bg-white pl-8 pr-2 text-xs text-slate-700 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none sm:w-36 font-mono"
              />
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 font-sans">
          {/* Copy as Notepad ASCII button */}
          <button
            onClick={handleCopyNotepad}
            type="button"
            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-900 shadow-2xs hover:bg-amber-100 transition"
            title="Copy as Notepad ASCII text (+---+---+ format)"
          >
            {copiedNotepad ? (
              <>
                <Check className="h-3 w-3 text-emerald-600" />
                <span className="text-emerald-800">Copied!</span>
              </>
            ) : (
              <>
                <FileText className="h-3 w-3 text-amber-700" />
                <span>Copy for Notepad</span>
              </>
            )}
          </button>

          <button
            onClick={handleExportCSV}
            type="button"
            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50/80 px-2 py-1 text-xs font-medium text-indigo-700 shadow-2xs hover:bg-indigo-100 transition"
            title="Export CSV"
          >
            <Download className="h-3 w-3 text-indigo-600" />
            <span>CSV</span>
          </button>

          <button
            onClick={() => window.print()}
            type="button"
            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600 shadow-2xs hover:bg-slate-50 transition"
            title="Print PDF report"
          >
            <Printer className="h-3.5 w-3.5 text-slate-500" />
            <span className="hidden sm:inline">PDF</span>
          </button>
        </div>
      </div>

      {/* View Switcher: Table | Notepad ASCII | Chart */}
      {viewMode === "notepad" ? (
        <div className="bg-slate-900 p-3 text-emerald-400 overflow-x-auto selection:bg-emerald-900 selection:text-white">
          <div className="mb-2 flex items-center justify-between border-b border-slate-800 pb-1.5 text-[11px] text-slate-400 font-sans">
            <span className="flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-amber-400" />
              <span className="font-bold text-slate-200">Notepad Plain-Text Mode</span> (Courier New / Fixed-Width Grid)
            </span>
            <button
              onClick={handleDownloadNotepadTxt}
              type="button"
              className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-200 hover:bg-slate-700 cursor-pointer"
            >
              <Download className="h-2.5 w-2.5" />
              Download .txt
            </button>
          </div>
          <pre className="font-mono text-xs leading-relaxed whitespace-pre font-medium">
            {generateNotepadAscii()}
          </pre>
        </div>
      ) : viewMode === "chart" && chartData.length > 0 ? (
        <div className="p-3">
          <DynamicChart
            type="bar"
            title={chartMeta.title}
            data={chartData}
            dataKey="value"
            categoryKey="name"
            height={240}
          />
        </div>
      ) : (
        /* Formatted Grid Table styled like a clean ledger spreadsheet */
        <div className="overflow-x-auto bg-white">
          <table
            ref={tableRef}
            className="min-w-full text-left text-xs font-mono border-collapse divide-y divide-slate-200 [&_thead]:bg-slate-100 [&_thead_th]:border-b-2 [&_thead_th]:border-slate-300 [&_thead_th]:px-3 [&_thead_th]:py-2 [&_thead_th]:font-bold [&_thead_th]:text-slate-800 [&_thead_th]:border-r [&_thead_th]:border-slate-200 [&_tbody_tr]:even:bg-slate-50/70 [&_tbody_tr:hover]:bg-indigo-50/50 [&_tbody_td]:border-b [&_tbody_td]:border-slate-200 [&_tbody_td]:border-r [&_tbody_td]:border-slate-100 [&_tbody_td]:px-3 [&_tbody_td]:py-1.5"
          >
            {children}
          </table>
        </div>
      )}

      <div className="no-print border-t border-slate-200 bg-slate-50/80 px-3 py-1.5 text-[11px] text-slate-500 font-sans flex items-center justify-between">
        <span className="flex items-center gap-1">
          <FileSpreadsheet className="h-3 w-3 text-indigo-600" />
          Click headers to sort • Click 'Notepad View' for raw monospace text
        </span>
        <span className="font-mono text-[10px] text-slate-400">TaxSoln ERP Report</span>
      </div>
    </div>
  );
}
