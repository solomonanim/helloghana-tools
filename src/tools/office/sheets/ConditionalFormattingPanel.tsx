"use client";

import React, { useState } from "react";
import { Plus, Sparkles, Trash2, X } from "lucide-react";
import { colToLetter, parseRangeRef } from "./formulaEngine";
import { cn } from "@/lib/utils";

export type ConditionalRuleType =
  | "gt"
  | "lt"
  | "between"
  | "eq"
  | "contains"
  | "duplicate"
  | "unique"
  | "blank"
  | "not-blank"
  | "above-avg"
  | "below-avg"
  | "top10"
  | "bottom10"
  | "data-bar"
  | "color-scale";

export interface ConditionalRule {
  id: string;
  range: string; // e.g. B2:D7
  type: ConditionalRuleType;
  value1?: string;
  value2?: string;
  bgColor: string;
  textColor: string;
  enabled: boolean;
}

export interface EvaluatedCellVisual {
  bg?: string;
  color?: string;
  dataBarPct?: number;
  dataBarColor?: string;
}

export function evaluateConditionalStyle(
  ri: number,
  ci: number,
  evaluatedValue: string,
  rules: ConditionalRule[],
  getEvaluatedCell: (r: number, c: number) => string
): EvaluatedCellVisual | null {
  for (const rule of rules) {
    if (!rule.enabled) continue;
    const range = parseRangeRef(rule.range);
    if (!range) continue;
    if (ri < range.r1 || ri > range.r2 || ci < range.c1 || ci > range.c2) continue;

    const num = Number(evaluatedValue);
    const isNum = evaluatedValue.trim() !== "" && !Number.isNaN(num);
    const v1 = Number(rule.value1 ?? 0);
    const v2 = Number(rule.value2 ?? 0);

    // Collect range stats lazily when needed
    const needsRange = ["duplicate", "unique", "above-avg", "below-avg", "top10", "bottom10", "data-bar", "color-scale"].includes(rule.type);
    const rangeValues: string[] = [];
    const rangeNums: number[] = [];
    if (needsRange) {
      for (let r = range.r1; r <= range.r2; r++) {
        for (let c = range.c1; c <= range.c2; c++) {
          const val = getEvaluatedCell(r, c);
          rangeValues.push(val);
          if (val.trim() !== "" && !Number.isNaN(Number(val))) {
            rangeNums.push(Number(val));
          }
        }
      }
    }

    let matched = false;
    if (rule.type === "gt" && isNum) matched = num > v1;
    else if (rule.type === "lt" && isNum) matched = num < v1;
    else if (rule.type === "between" && isNum) matched = num >= Math.min(v1, v2) && num <= Math.max(v1, v2);
    else if (rule.type === "eq") matched = evaluatedValue.toLowerCase() === (rule.value1 || "").toLowerCase();
    else if (rule.type === "contains") matched = evaluatedValue.toLowerCase().includes((rule.value1 || "").toLowerCase());
    else if (rule.type === "blank") matched = evaluatedValue.trim() === "";
    else if (rule.type === "not-blank") matched = evaluatedValue.trim() !== "";
    else if (rule.type === "duplicate" && evaluatedValue.trim() !== "") {
      matched = rangeValues.filter((x) => x.toLowerCase() === evaluatedValue.toLowerCase()).length > 1;
    } else if (rule.type === "unique" && evaluatedValue.trim() !== "") {
      matched = rangeValues.filter((x) => x.toLowerCase() === evaluatedValue.toLowerCase()).length === 1;
    } else if ((rule.type === "above-avg" || rule.type === "below-avg") && isNum && rangeNums.length > 0) {
      const avg = rangeNums.reduce((a, b) => a + b, 0) / rangeNums.length;
      matched = rule.type === "above-avg" ? num > avg : num < avg;
    } else if ((rule.type === "top10" || rule.type === "bottom10") && isNum && rangeNums.length > 0) {
      const sorted = [...rangeNums].sort((a, b) => (rule.type === "top10" ? b - a : a - b));
      const limit = Math.max(1, Math.min(10, Math.round(v1 || 3)));
      const cutoff = sorted[Math.min(limit - 1, sorted.length - 1)];
      matched = rule.type === "top10" ? num >= cutoff : num <= cutoff;
    } else if (rule.type === "data-bar" && isNum && rangeNums.length > 0) {
      const maxVal = Math.max(...rangeNums, 1);
      const minVal = Math.min(...rangeNums, 0);
      const span = Math.max(1, maxVal - minVal);
      const pct = Math.max(4, Math.min(100, Math.round(((num - minVal) / span) * 100)));
      return { dataBarPct: pct, dataBarColor: rule.bgColor || "#bbf7d0" };
    } else if (rule.type === "color-scale" && isNum && rangeNums.length > 1) {
      const maxVal = Math.max(...rangeNums);
      const minVal = Math.min(...rangeNums);
      const t = maxVal === minVal ? 0.5 : (num - minVal) / (maxVal - minVal);
      const bg = t > 0.66 ? "#dcfce7" : t > 0.33 ? "#fef9c3" : "#fee2e2";
      const color = t > 0.66 ? "#166534" : t > 0.33 ? "#854d0e" : "#991b1b";
      return { bg, color };
    }

    if (matched) {
      return { bg: rule.bgColor, color: rule.textColor };
    }
  }
  return null;
}

const PRESET_STYLES = [
  { label: "Green Pass", bg: "#dcfce7", color: "#166534" },
  { label: "Red Alert", bg: "#fee2e2", color: "#991b1b" },
  { label: "Amber Warn", bg: "#fef3c7", color: "#92400e" },
  { label: "Blue Info", bg: "#dbeafe", color: "#1e40af" },
];

interface ConditionalFormattingPanelProps {
  open: boolean;
  onClose: () => void;
  rules: ConditionalRule[];
  onChangeRules: (next: ConditionalRule[]) => void;
  defaultRange: string;
}

export function ConditionalFormattingPanel({
  open,
  onClose,
  rules,
  onChangeRules,
  defaultRange,
}: ConditionalFormattingPanelProps) {
  const [range, setRange] = useState(defaultRange || `A1:${colToLetter(4)}10`);
  const [type, setType] = useState<ConditionalRuleType>("gt");
  const [value1, setValue1] = useState("50");
  const [value2, setValue2] = useState("100");
  const [styleIdx, setStyleIdx] = useState(0);

  if (!open) return null;

  const handleAdd = () => {
    const preset = PRESET_STYLES[styleIdx] || PRESET_STYLES[0];
    const next: ConditionalRule = {
      id: `cf-${Date.now()}`,
      range: range.trim() || defaultRange,
      type,
      value1,
      value2,
      bgColor: preset.bg,
      textColor: preset.color,
      enabled: true,
    };
    onChangeRules([next, ...rules]);
  };

  return (
    <aside className="w-full md:w-[300px] shrink-0 border-t md:border-t-0 md:border-l border-gray-200/80 dark:border-white/10 bg-[#FAFBFD] dark:bg-[#1a1b1c] p-4 flex flex-col gap-4 overflow-y-auto text-xs">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-[#0F9D58]" />
          Conditional Formatting
        </h3>
        <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-200 dark:hover:bg-white/10">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="rounded-2xl bg-white dark:bg-[#252628] border border-gray-200/80 dark:border-white/10 p-3.5 space-y-3">
        <div>
          <label className="text-[11px] font-medium text-gray-500">Apply to Range</label>
          <input
            type="text"
            value={range}
            onChange={(e) => setRange(e.target.value)}
            placeholder="e.g. B2:D7"
            className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-transparent font-mono"
          />
        </div>

        <div>
          <label className="text-[11px] font-medium text-gray-500">Format Rule</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as ConditionalRuleType)}
            className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-white dark:bg-[#1e1f20]"
          >
            <option value="gt">Greater than</option>
            <option value="lt">Less than</option>
            <option value="between">Between</option>
            <option value="eq">Equal to</option>
            <option value="contains">Text contains</option>
            <option value="duplicate">Duplicate values</option>
            <option value="unique">Unique values</option>
            <option value="blank">Is blank</option>
            <option value="not-blank">Is not blank</option>
            <option value="above-avg">Above average</option>
            <option value="below-avg">Below average</option>
            <option value="top10">Top N items</option>
            <option value="bottom10">Bottom N items</option>
            <option value="data-bar">Data Bars (Progress)</option>
            <option value="color-scale">Color Scale (Heatmap)</option>
          </select>
        </div>

        {["gt", "lt", "between", "eq", "contains", "top10", "bottom10"].includes(type) && (
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={value1}
              onChange={(e) => setValue1(e.target.value)}
              placeholder={type === "top10" || type === "bottom10" ? "Count (e.g. 3)" : "Value"}
              className="px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-transparent"
            />
            {type === "between" && (
              <input
                type="text"
                value={value2}
                onChange={(e) => setValue2(e.target.value)}
                placeholder="Max value"
                className="px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-transparent"
              />
            )}
          </div>
        )}

        {type !== "color-scale" && (
          <div>
            <label className="text-[11px] font-medium text-gray-500">Formatting Style</label>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
              {PRESET_STYLES.map((st, idx) => (
                <button
                  key={st.label}
                  type="button"
                  onClick={() => setStyleIdx(idx)}
                  style={{ backgroundColor: st.bg, color: st.color }}
                  className={cn(
                    "px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition-all",
                    styleIdx === idx ? "ring-2 ring-gray-900 dark:ring-white border-transparent" : "border-black/10"
                  )}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={handleAdd}
          className="w-full py-2 rounded-full bg-[#0F9D58] hover:bg-[#0c854a] text-white font-semibold flex items-center justify-center gap-1"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Rule
        </button>
      </div>

      <div className="space-y-2">
        <div className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
          Active Rules ({rules.length})
        </div>
        {rules.length === 0 ? (
          <p className="text-gray-400 text-[11px] py-3 text-center">No conditional rules yet.</p>
        ) : (
          rules.map((r) => (
            <div
              key={r.id}
              className="rounded-xl bg-white dark:bg-[#252628] border border-gray-200/80 dark:border-white/10 p-2.5 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="font-mono font-semibold text-[11px] truncate">{r.range}</div>
                <div className="text-[11px] text-gray-500 truncate">
                  {r.type} {r.value1 ? `(${r.value1})` : ""}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span
                  className="w-4 h-4 rounded border border-black/10"
                  style={{ backgroundColor: r.bgColor }}
                />
                <button
                  type="button"
                  onClick={() => onChangeRules(rules.filter((x) => x.id !== r.id))}
                  className="p-1 text-gray-400 hover:text-red-500"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}
