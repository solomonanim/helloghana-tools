"use client";

import React, { useState } from "react";
import { CheckSquare, Plus, Trash2, X } from "lucide-react";
import { parseRangeRef } from "./formulaEngine";

export type ValidationRuleType = "list" | "number" | "text-length" | "checkbox";

export interface DataValidationRule {
  id: string;
  range: string;
  type: ValidationRuleType;
  listItems?: string; // comma-separated OR range like A2:A6
  min?: number;
  max?: number;
  strictReject: boolean;
  hint?: string;
}

export function getValidationForCell(
  ri: number,
  ci: number,
  rules: DataValidationRule[]
): DataValidationRule | null {
  for (const r of rules) {
    const parsed = parseRangeRef(r.range);
    if (!parsed) continue;
    if (ri >= parsed.r1 && ri <= parsed.r2 && ci >= parsed.c1 && ci <= parsed.c2) {
      return r;
    }
  }
  return null;
}

export function resolveValidationListOptions(
  rule: DataValidationRule,
  grid: string[][]
): string[] {
  const raw = (rule.listItems || "").trim();
  if (!raw) return ["Pending", "In Progress", "Completed"];
  const range = parseRangeRef(raw);
  if (range && raw.includes(":")) {
    const out: string[] = [];
    for (let r = range.r1; r <= range.r2; r++) {
      for (let c = range.c1; c <= range.c2; c++) {
        const v = (grid[r]?.[c] || "").trim();
        if (v && !out.includes(v)) out.push(v);
      }
    }
    return out;
  }
  return raw.split(",").map((s) => s.trim()).filter(Boolean);
}

export function validateCellInput(
  value: string,
  rule: DataValidationRule | null,
  grid: string[][]
): { valid: boolean; message?: string } {
  if (!rule || value.trim() === "" || value.startsWith("=")) return { valid: true };
  if (rule.type === "number") {
    const n = Number(value);
    if (Number.isNaN(n)) return { valid: false, message: `Value must be a number (${rule.range}).` };
    if (rule.min !== undefined && n < rule.min) return { valid: false, message: `Value must be >= ${rule.min}.` };
    if (rule.max !== undefined && n > rule.max) return { valid: false, message: `Value must be <= ${rule.max}.` };
  } else if (rule.type === "text-length") {
    const len = value.length;
    if (rule.min !== undefined && len < rule.min) return { valid: false, message: `Text must be at least ${rule.min} characters.` };
    if (rule.max !== undefined && len > rule.max) return { valid: false, message: `Text must be at most ${rule.max} characters.` };
  } else if (rule.type === "list") {
    const opts = resolveValidationListOptions(rule, grid);
    if (opts.length > 0 && !opts.some((o) => o.toLowerCase() === value.trim().toLowerCase())) {
      return { valid: false, message: `Must be one of: ${opts.join(", ")}` };
    }
  }
  return { valid: true };
}

interface DataValidationPanelProps {
  open: boolean;
  onClose: () => void;
  rules: DataValidationRule[];
  onChangeRules: (next: DataValidationRule[]) => void;
  defaultRange: string;
}

export function DataValidationPanel({
  open,
  onClose,
  rules,
  onChangeRules,
  defaultRange,
}: DataValidationPanelProps) {
  const [range, setRange] = useState(defaultRange || "E2:E6");
  const [type, setType] = useState<ValidationRuleType>("list");
  const [listItems, setListItems] = useState("On Track, Over, Pending, Completed");
  const [min, setMin] = useState("0");
  const [max, setMax] = useState("100");
  const [strictReject, setStrictReject] = useState(true);

  if (!open) return null;

  const handleAdd = () => {
    const rule: DataValidationRule = {
      id: `dv-${Date.now()}`,
      range: range.trim() || defaultRange,
      type,
      listItems: type === "list" ? listItems : undefined,
      min: type === "number" || type === "text-length" ? Number(min) : undefined,
      max: type === "number" || type === "text-length" ? Number(max) : undefined,
      strictReject,
    };
    onChangeRules([rule, ...rules]);
  };

  return (
    <aside className="w-full md:w-[300px] shrink-0 border-t md:border-t-0 md:border-l border-gray-200/80 dark:border-white/10 bg-[#FAFBFD] dark:bg-[#1a1b1c] p-4 flex flex-col gap-4 overflow-y-auto text-xs">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold flex items-center gap-1.5">
          <CheckSquare className="w-4 h-4 text-[#0F9D58]" />
          Data Validation
        </h3>
        <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-200 dark:hover:bg-white/10">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="rounded-2xl bg-white dark:bg-[#252628] border border-gray-200/80 dark:border-white/10 p-3.5 space-y-3">
        <div>
          <label className="text-[11px] font-medium text-gray-500">Cell Range</label>
          <input
            type="text"
            value={range}
            onChange={(e) => setRange(e.target.value)}
            className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-transparent font-mono"
          />
        </div>

        <div>
          <label className="text-[11px] font-medium text-gray-500">Criteria</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as ValidationRuleType)}
            className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-white dark:bg-[#1e1f20]"
          >
            <option value="list">Dropdown List (Options or Range)</option>
            <option value="number">Number Range (Min – Max)</option>
            <option value="text-length">Text Length</option>
            <option value="checkbox">Checkbox (TRUE / FALSE)</option>
          </select>
        </div>

        {type === "list" && (
          <div>
            <label className="text-[11px] font-medium text-gray-500">Options (comma-separated or A2:A6)</label>
            <input
              type="text"
              value={listItems}
              onChange={(e) => setListItems(e.target.value)}
              className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-transparent"
            />
          </div>
        )}

        {(type === "number" || type === "text-length") && (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[11px] text-gray-500">Min</label>
              <input
                type="number"
                value={min}
                onChange={(e) => setMin(e.target.value)}
                className="mt-1 w-full px-2 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-transparent"
              />
            </div>
            <div>
              <label className="text-[11px] text-gray-500">Max</label>
              <input
                type="number"
                value={max}
                onChange={(e) => setMax(e.target.value)}
                className="mt-1 w-full px-2 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-transparent"
              />
            </div>
          </div>
        )}

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={strictReject}
            onChange={(e) => setStrictReject(e.target.checked)}
          />
          <span>Reject invalid input</span>
        </label>

        <button
          type="button"
          onClick={handleAdd}
          className="w-full py-2 rounded-full bg-[#0F9D58] hover:bg-[#0c854a] text-white font-semibold flex items-center justify-center gap-1"
        >
          <Plus className="w-3.5 h-3.5" />
          Apply Validation
        </button>
      </div>

      <div className="space-y-2">
        <div className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
          Active Rules ({rules.length})
        </div>
        {rules.map((r) => (
          <div
            key={r.id}
            className="rounded-xl bg-white dark:bg-[#252628] border border-gray-200/80 dark:border-white/10 p-2.5 flex items-center justify-between gap-2"
          >
            <div className="min-w-0">
              <div className="font-mono font-semibold text-[11px] truncate">{r.range}</div>
              <div className="text-[11px] text-gray-500 truncate">{r.type}</div>
            </div>
            <button
              type="button"
              onClick={() => onChangeRules(rules.filter((x) => x.id !== r.id))}
              className="p-1 text-gray-400 hover:text-red-500"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </aside>
  );
}
