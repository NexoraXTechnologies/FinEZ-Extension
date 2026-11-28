import React, { useState } from "react";
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from "recharts";
import { BarChart3, PieChart as PieIcon, LineChart as LineIcon } from "lucide-react";

const COLORS = [
  "#6366f1", // indigo
  "#10b981", // emerald
  "#f59e0b", // amber
  "#8b5cf6", // purple
  "#06b6d4", // cyan
  "#ec4899", // pink
  "#3b82f6"  // blue
];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const data = payload[0];
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-lg text-xs">
        <p className="font-bold text-slate-800">{label || data.name}</p>
        <p className="mt-0.5 text-indigo-600 font-semibold">
          {data.name !== label ? `${data.name}: ` : ""}
          {typeof data.value === "number" ? data.value.toLocaleString("en-IN") : data.value}
        </p>
      </div>
    );
  }
  return null;
};

export function DynamicChart({
  type = "bar",
  title = "Data Visualization",
  data = [],
  dataKey = "value",
  categoryKey = "name",
  height = 260
}) {
  const [chartType, setChartType] = useState(type);

  if (!data || data.length === 0) {
    return null;
  }

  // Ensure numeric values
  const sanitizedData = data.map((item) => ({
    ...item,
    [dataKey]: Number(item[dataKey] ?? item.count ?? item.amount ?? 0)
  }));

  return (
    <div className="my-4 overflow-hidden rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition-all">
      {/* Chart Header & Controls */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
        <div>
          <h4 className="text-sm font-bold text-slate-900">{title}</h4>
          <p className="text-[11px] text-slate-400">Interactive live ERP metrics graph</p>
        </div>

        <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-xs">
          <button
            type="button"
            onClick={() => setChartType("bar")}
            className={`cursor-pointer inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition ${
              chartType === "bar"
                ? "bg-white text-indigo-600 shadow-2xs"
                : "text-slate-500 hover:text-slate-900"
            }`}
            title="Bar Chart view"
          >
            <BarChart3 className="h-3 w-3" />
            <span>Bar</span>
          </button>
          <button
            type="button"
            onClick={() => setChartType("donut")}
            className={`cursor-pointer inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition ${
              chartType === "donut"
                ? "bg-white text-indigo-600 shadow-2xs"
                : "text-slate-500 hover:text-slate-900"
            }`}
            title="Donut Chart view"
          >
            <PieIcon className="h-3 w-3" />
            <span>Donut</span>
          </button>
          <button
            type="button"
            onClick={() => setChartType("line")}
            className={`cursor-pointer inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition ${
              chartType === "line"
                ? "bg-white text-indigo-600 shadow-2xs"
                : "text-slate-500 hover:text-slate-900"
            }`}
            title="Line Trend view"
          >
            <LineIcon className="h-3 w-3" />
            <span>Trend</span>
          </button>
        </div>
      </div>

      {/* Responsive Chart Container */}
      <div style={{ width: "100%", height }}>
        <ResponsiveContainer width="100%" height="100%">
          {chartType === "donut" ? (
            <PieChart>
              <Tooltip content={<CustomTooltip />} />
              <Legend
                verticalAlign="bottom"
                height={36}
                formatter={(value) => (
                  <span className="text-[11px] font-medium text-slate-600">{value}</span>
                )}
              />
              <Pie
                data={sanitizedData}
                dataKey={dataKey}
                nameKey={categoryKey}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={4}
                stroke="#fff"
                strokeWidth={2}
              >
                {sanitizedData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
              </Pie>
            </PieChart>
          ) : chartType === "line" ? (
            <LineChart data={sanitizedData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis
                dataKey={categoryKey}
                tick={{ fontSize: 11, fill: "#64748b" }}
                axisLine={{ stroke: "#e2e8f0" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} />
              <Line
                type="monotone"
                dataKey={dataKey}
                stroke="#6366f1"
                strokeWidth={3}
                dot={{ r: 4, fill: "#6366f1", strokeWidth: 2, stroke: "#fff" }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          ) : (
            <BarChart data={sanitizedData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis
                dataKey={categoryKey}
                tick={{ fontSize: 11, fill: "#64748b" }}
                axisLine={{ stroke: "#e2e8f0" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey={dataKey} radius={[6, 6, 0, 0]}>
                {sanitizedData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
              </Bar>
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

