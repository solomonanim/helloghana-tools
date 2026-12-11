"use client";

import React, { useMemo, useState } from "react";
import { Plus, Table2, X } from "lucide-react";

export type PivotAggregation = "SUM" | "COUNT" | "AVERAGE" | "MIN" | "MAX" | "PCT";

interface PivotTablePanelProps {
  open: boolean;
  onClose: () => void;
  grid: string[][];
  evaluate: (ri: number, ci: number, raw: string) => string;
  onInsertPivotSheet: (pivotGrid: string[][], sheetName: string) => void;
}

export function PivotTablePanel({
  open,
  onClose,
  grid,
  evaluate,
  onInsertPivotSheet,
}: PivotTablePanelProps) {
  const headers = useMemo(
    () => (grid[0] || []).map((h, i) => h.trim() || `Column ${i + 1}`),
    [grid]
  );

  const [rowColIdx, setRowColIdx] = useState(0);
  const [valColIdx, setValColIdx] = useState(Math.min(1, Math.max(0, headers.length - 1)));
  const [agg, setAgg] = useState<PivotAggregation>("SUM");

  const pivotTable = useMemo(() => {
    const groups = new Map<string, number[]>();
    for (let r = 1; r < grid.length; r++) {
      const firstCell = evaluate(r, 0, grid[r]?.[0] ?? "").trim().toLowerCase();
      if (firstCell === "total" || firstCell === "grand total" || firstCell === "average") continue;
      const rowKey = evaluate(r, rowColIdx, grid[r]?.[rowColIdx] ?? "").trim();
      if (!rowKey) continue;
      const valRaw = evaluate(r, valColIdx, grid[r]?.[valColIdx] ?? "");
      const num = Number(valRaw);
      const list = groups.get(rowKey) || [];
      if (!Number.isNaN(num) && valRaw.trim() !== "") {
        list.push(num);
      } else if (agg === "COUNT") {
        list.push(1);
      }
      groups.set(rowKey, list);
    }

    const totalAll = Array.from(groups.values())
      .flat()
      .reduce((a, b) => a + b, 0);

    const rows = Array.from(groups.entries()).map(([key, nums]) => {
      let metric = 0;
      if (agg === "SUM") metric = nums.reduce((a, b) => a + b, 0);
      else if (agg === "COUNT") metric = nums.length;
      else if (agg === "AVERAGE") metric = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
      else if (agg === "MIN") metric = nums.length ? Math.min(...nums) : 0;
      else if (agg === "MAX") metric = nums.length ? Math.max(...nums) : 0;
      else if (agg === "PCT") metric = totalAll ? (nums.reduce((a, b) => a + b, 0) / totalAll) * 100 : 0;
      return { key, value: Number(metric.toFixed(2)), count: nums.length };
    });

    const grandTotal =
      agg === "PCT"
        ? 100
        : agg === "COUNT"
          ? rows.reduce((a, r) => a + r.count, 0)
          : agg === "AVERAGE"
            ? rows.length
              ? Number((rows.reduce((a, r) => a + r.value, 0) / rows.length).toFixed(2))
              : 0
            : agg === "MIN"
              ? rows.length
                ? Math.min(...rows.map((r) => r.value))
                : 0
              : agg === "MAX"
                ? rows.length
                  ? Math.max(...rows.map((r) => r.value))
                  : 0
                : Number(rows.reduce((a, r) => a + r.value, 0).toFixed(2));

    return { rows, grandTotal };
  }, [grid, rowColIdx, valColIdx, agg, evaluate]);

  if (!open) return null;

  const handleInsertSheet = () => {
    const valHeader = `${agg} of ${headers[valColIdx] || "Value"}`;
    const sheetGrid: string[][] = [
      [headers[rowColIdx] || "Row Labels", valHeader, "Count"],
      ...pivotTable.rows.map((r) => [r.key, String(r.value), String(r.count)]),
      ["Grand Total", String(pivotTable.grandTotal), String(pivotTable.rows.reduce((a, r) => a + r.count, 0))],
    ];
    onInsertPivotSheet(sheetGrid, `Pivot - ${headers[rowColIdx]}`);
  };

  return (
    <aside className="w-full md:w-[320px] shrink-0 border-t md:border-t-0 md:border-l border-gray-200/80 dark:border-white/10 bg-[#FAFBFD] dark:bg-[#1a1b1c] p-4 flex flex-col gap-4 overflow-y-auto text-xs">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold flex items-center gap-1.5">
          <Table2 className="w-4 h-4 text-[#0F9D58]" />
          Pivot Table Builder
        </h3>
        <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-200 dark:hover:bg-white/10">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="rounded-2xl bg-white dark:bg-[#252628] border border-gray-200/80 dark:border-white/10 p-3.5 space-y-3">
        <div>
          <label className="text-[11px] font-medium text-gray-500">Rows (Group By)</label>
          <select
            value={rowColIdx}
            onChange={(e) => setRowColIdx(Number(e.target.value))}
            className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-white dark:bg-[#1e1f20]"
          >
            {headers.map((h, i) => (
              <option key={i} value={i}>
                {h}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-[11px] font-medium text-gray-500">Values</label>
          <select
            value={valColIdx}
            onChange={(e) => setValColIdx(Number(e.target.value))}
            className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-white dark:bg-[#1e1f20]"
          >
            {headers.map((h, i) => (
              <option key={i} value={i}>
                {h}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-[11px] font-medium text-gray-500">Summarise By</label>
          <select
            value={agg}
            onChange={(e) => setAgg(e.target.value as PivotAggregation)}
            className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-white dark:bg-[#1e1f20]"
          >
            <option value="SUM">SUM</option>
            <option value="COUNT">COUNT</option>
            <option value="AVERAGE">AVERAGE</option>
            <option value="MIN">MIN</option>
            <option value="MAX">MAX</option>
            <option value="PCT">% of Grand Total</option>
          </select>
        </div>

        <button
          type="button"
          onClick={handleInsertSheet}
          className="w-full py-2 rounded-full bg-[#0F9D58] hover:bg-[#0c854a] text-white font-semibold flex items-center justify-center gap-1"
        >
          <Plus className="w-3.5 h-3.5" />
          Insert Pivot as New Sheet
        </button>
      </div>

      {/* Live Pivot Preview Table */}
      <div className="rounded-2xl bg-white dark:bg-[#252628] border border-gray-200/80 dark:border-white/10 overflow-hidden">
        <div className="px-3 py-2 bg-gray-50 dark:bg-white/5 border-b border-gray-200 dark:border-white/10 font-semibold">
          Live Preview
        </div>
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-gray-200 dark:border-white/10 text-gray-500">
              <th className="py-1.5 px-3">{headers[rowColIdx]}</th>
              <th className="py-1.5 px-3 text-right">{agg}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-white/5">
            {pivotTable.rows.map((r) => (
              <tr key={r.key}>
                <td className="py-1.5 px-3 truncate max-w-[140px]">{r.key}</td>
                <td className="py-1.5 px-3 text-right font-mono">
                  {agg === "PCT" ? `${r.value}%` : r.value.toLocaleString()}
                </td>
              </tr>
            ))}
            <tr className="bg-emerald-50/60 dark:bg-emerald-900/20 font-semibold">
              <td className="py-1.5 px-3">Grand Total</td>
              <td className="py-1.5 px-3 text-right font-mono">
                {agg === "PCT" ? "100%" : pivotTable.grandTotal.toLocaleString()}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </aside>
  );
}
