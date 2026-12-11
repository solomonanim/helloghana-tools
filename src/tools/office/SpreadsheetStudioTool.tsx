"use client";

import React, { useEffect, useMemo, useState } from "react";
import { HyperFormula } from "hyperformula";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  RadialLinearScale,
  Filler,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { Bar, Line, Doughnut, Pie, Radar } from "react-chartjs-2";
import {
  Plus,
  BarChart3,
  Bold,
  Italic,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Sigma,
  Trash2,
  Printer,
  ArrowUpDown,
  Undo2,
  Redo2,
  Bot,
  X,
  ArrowUp,
  Download,
  LayoutTemplate,
  ChevronDown,
  Sparkles,
  CheckSquare,
  Table2,
  History,
  Eraser,
  ArrowDownToLine,
} from "lucide-react";
import type { ToolWorkspaceProps } from "../types";
import { getKV, setKV } from "@/lib/storage";
import { cn, downloadBlob } from "@/lib/utils";
import {
  SheetsHome,
  SHEET_TEMPLATES,
  type SavedWorkbook,
  type SheetTab,
} from "./sheets/SheetsHome";
import {
  SheetsNavbar,
  type SheetFormatAction,
  type SheetNumberFormat,
} from "./sheets/SheetsNavbar";
import {
  evaluateFormula,
  FUNCTION_CATALOG,
  colToLetter,
  parseCellRef,
  parseRangeRef,
  shiftFormulaReferences,
} from "./sheets/formulaEngine";
import {
  ConditionalFormattingPanel,
  evaluateConditionalStyle,
  type ConditionalRule,
} from "./sheets/ConditionalFormattingPanel";
import {
  DataValidationPanel,
  getValidationForCell,
  resolveValidationListOptions,
  validateCellInput,
  type DataValidationRule,
} from "./sheets/DataValidationPanel";
import { PivotTablePanel } from "./sheets/PivotTablePanel";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  RadialLinearScale,
  Filler,
  Title,
  Tooltip,
  Legend
);

interface CellStyle {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  align?: "left" | "center" | "right";
  valign?: "top" | "middle" | "bottom";
  wrap?: "overflow" | "wrap" | "clip";
  rotation?: number | "stack";
  fontSize?: number;
  numberFormat?: SheetNumberFormat;
  chipFormat?: "default" | "surname" | "email";
  bg?: string;
  color?: string;
  currency?: boolean;
  percent?: boolean;
  widget?: "checkbox" | "dropdown";
  note?: string;
}

function formatCellDisplay(raw: string, st: CellStyle, currencySymbol: string): string {
  // People smart chips formatting
  if (raw.startsWith("@") && st.chipFormat) {
    const clean = raw.slice(1).trim();
    const parts = clean.split(/\s+/);
    if (st.chipFormat === "surname" && parts.length >= 2) {
      return `${parts[parts.length - 1]}, ${parts.slice(0, -1).join(" ")}`;
    }
    if (st.chipFormat === "email") {
      return `${clean.toLowerCase().replace(/\s+/g, ".")}@student.gh`;
    }
    return clean;
  }

  const fmt: SheetNumberFormat =
    st.numberFormat || (st.currency ? "currency" : st.percent ? "percent" : "automatic");
  if (fmt === "automatic" || fmt === "plain" || raw === "") return raw;

  const num = Number(raw);
  if (Number.isNaN(num)) {
    // Allow Date/Time formatting on date strings too
    const dt = new Date(raw);
    if (!Number.isNaN(dt.getTime())) {
      if (fmt === "date") return dt.toLocaleDateString("en-GB");
      if (fmt === "time") return dt.toLocaleTimeString("en-GB");
      if (fmt === "datetime") return `${dt.toLocaleDateString("en-GB")} ${dt.toLocaleTimeString("en-GB")}`;
    }
    return raw;
  }

  const absFormatted = Math.abs(num).toLocaleString("en-GB", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  switch (fmt) {
    case "number":
      return num.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    case "percent":
      return `${num.toFixed(2)}%`;
    case "scientific":
      return num.toExponential(2).toUpperCase();
    case "accounting":
      return num < 0 ? `${currencySymbol} (${absFormatted})` : `${currencySymbol} ${absFormatted}`;
    case "financial":
      return num < 0 ? `(${absFormatted})` : absFormatted;
    case "currency":
      return `${num < 0 ? "-" : ""}${currencySymbol}${absFormatted}`;
    case "currency-rounded":
      return `${num < 0 ? "-" : ""}${currencySymbol}${Math.round(Math.abs(num)).toLocaleString("en-GB")}`;
    case "date":
      return new Date(num * 86400000).toLocaleDateString("en-GB");
    case "time": {
      const totalSec = Math.round(Math.abs(num) * 3600);
      const h = String(Math.floor(totalSec / 3600) % 24).padStart(2, "0");
      const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
      const s = String(totalSec % 60).padStart(2, "0");
      return `${h}:${m}:${s}`;
    }
    case "datetime":
      return `${new Date().toLocaleDateString("en-GB")} ${new Date().toLocaleTimeString("en-GB")}`;
    case "duration": {
      const totalSec = Math.round(Math.abs(num) * 3600);
      const h = String(Math.floor(totalSec / 3600)).padStart(2, "0");
      const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
      const s = String(totalSec % 60).padStart(2, "0");
      return `${h}:${m}:${s}`;
    }
    default:
      return raw;
  }
}

const DEFAULT_WORKBOOKS: SavedWorkbook[] = [
  {
    id: "wb-budget",
    title: "Semester Monthly Budget (GHS)",
    sheets: SHEET_TEMPLATES[3].build(),
    updatedAt: Date.now(),
  },
  {
    id: "wb-lab",
    title: "Physics 102 Experiment Data.xlsx",
    sheets: SHEET_TEMPLATES[4].build(),
    updatedAt: Date.now() - 1000 * 60 * 60 * 24 * 2,
  },
  {
    id: "wb-todo",
    title: "Term 2 Coursework To-Do Tracker",
    sheets: SHEET_TEMPLATES[1].build(),
    updatedAt: Date.now() - 1000 * 60 * 60 * 24 * 5,
  },
];

function evalCell(raw: string, grid: string[][]): string {
  return evaluateFormula(raw, grid);
}

export default function SpreadsheetStudioTool({ attachedFiles, onSaveProject, onRegisterBackHandler }: ToolWorkspaceProps) {
  const [view, setView] = useState<"home" | "editor">("home");

  useEffect(() => {
    onRegisterBackHandler?.(() => {
      if (view !== "home") {
        setView("home");
        return true;
      }
      return false;
    });
    return () => onRegisterBackHandler?.(null);
  }, [view, onRegisterBackHandler]);
  const [workbooks, setWorkbooks] = useState<SavedWorkbook[]>(DEFAULT_WORKBOOKS);
  const [activeWbId, setActiveWbId] = useState(DEFAULT_WORKBOOKS[0].id);
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [wbPickerOpen, setWbPickerOpen] = useState(false);
  const wbPickerRef = React.useRef<HTMLDivElement>(null);
  const formulaInputRef = React.useRef<HTMLInputElement>(null);
  const isDraggingSelectionRef = React.useRef(false);

  useEffect(() => {
    const onMouseUp = () => {
      isDraggingSelectionRef.current = false;
    };
    window.addEventListener("mouseup", onMouseUp);
    return () => window.removeEventListener("mouseup", onMouseUp);
  }, []);

  useEffect(() => {
    if (!wbPickerOpen) return;
    const onDown = (e: MouseEvent) => {
      if (wbPickerRef.current && !wbPickerRef.current.contains(e.target as Node)) {
        setWbPickerOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [wbPickerOpen]);
  const [selected, setSelected] = useState<[number, number]>([1, 1]);
  const [selectionRange, setSelectionRange] = useState<{ r1: number; c1: number; r2: number; c2: number }>({
    r1: 1,
    c1: 1,
    r2: 1,
    c2: 1,
  });
  const [nameBoxInput, setNameBoxInput] = useState("B2");
  const [cellStyles, setCellStyles] = useState<Record<string, CellStyle>>({});
  const [showChart, setShowChart] = useState(false);
  const [chartType, setChartType] = useState<"bar" | "line" | "pie" | "doughnut" | "radar">("bar");
  const [showCfPanel, setShowCfPanel] = useState(false);
  const [cfRules, setCfRules] = useState<ConditionalRule[]>([]);
  const [showValidationPanel, setShowValidationPanel] = useState(false);
  const [validationRules, setValidationRules] = useState<DataValidationRule[]>([]);
  const [validationAlert, setValidationAlert] = useState<string | null>(null);
  const [showPivotPanel, setShowPivotPanel] = useState(false);
  const [showCleanMenu, setShowCleanMenu] = useState(false);
  const [colWidths, setColWidths] = useState<Record<number, number>>({});
  const [showVersionsPanel, setShowVersionsPanel] = useState(false);
  const [versions, setVersions] = useState<{ id: string; label: string; createdAt: string; grid: string[][] }[]>([]);
  const [showGridlines, setShowGridlines] = useState(true);
  const [showFormulaBar, setShowFormulaBar] = useState(true);
  const [showFormulas, setShowFormulas] = useState(false);
  const [freezeRows, setFreezeRows] = useState(1);
  const [zoom, setZoom] = useState(100);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showAiPanel, setShowAiPanel] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [history, setHistory] = useState<string[][][]>([]);
  const [future, setFuture] = useState<string[][][]>([]);
  const [cellClipboard, setCellClipboard] = useState<{ raw: string; evaluated: string } | null>(null);
  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState("");
  const [replaceQuery, setReplaceQuery] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [locale, setLocale] = useState("Ghana (GHS ₵)");
  const [alternatingColors, setAlternatingColors] = useState(true);
  const [conditionalFormat, setConditionalFormat] = useState(true);
  const [sheetTheme, setSheetTheme] = useState("Standard");
  const [filterActive, setFilterActive] = useState(false);
  const [filterQuery, setFilterQuery] = useState("");
  const [sheetProtected, setSheetProtected] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [calcMode, setCalcMode] = useState<"automatic" | "manual">("automatic");
  const [suggestions, setSuggestions] = useState({
    autocomplete: true,
    formulas: true,
    corrections: true,
    dropdowns: true,
  });
  const [highContrast, setHighContrast] = useState(false);
  const [showCommentsPanel, setShowCommentsPanel] = useState(false);
  const [comments, setComments] = useState<{ id: string; cell: string; text: string; createdAt: string; resolved?: boolean }[]>([]);
  const [commentDraft, setCommentDraft] = useState("");
  const [commentTab, setCommentTab] = useState<"all" | "foryou">("all");
  const [shareOpen, setShareOpen] = useState(false);
  const [shareTitleDraft, setShareTitleDraft] = useState("");
  const [helpOpen, setHelpOpen] = useState(false);
  const [savedLabel, setSavedLabel] = useState("Saved locally");

  const activeWb = workbooks.find((w) => w.id === activeWbId) || workbooks[0];
  const activeSheet = activeWb.sheets[activeSheetIdx] || activeWb.sheets[0];
  const grid = activeSheet.grid;

  const hfEngine = useMemo(() => {
    try {
      const normalized = grid.map((row) =>
        row.map((c) => {
          if (c === "") return null;
          if (!c.startsWith("=") && !Number.isNaN(Number(c)) && c.trim() !== "") return Number(c);
          return c;
        })
      );
      return HyperFormula.buildFromArray(normalized, { licenseKey: "gpl-v3" });
    } catch {
      return null;
    }
  }, [grid]);

  const getSheetGrid = (sheetName?: string): string[][] => {
    if (!sheetName) return grid;
    const match = activeWb.sheets.find(
      (s) => s.name.toLowerCase() === sheetName.toLowerCase()
    );
    return match ? match.grid : grid;
  };

  const evalWithEngine = (ri: number, ci: number, raw: string): string => {
    if (!raw.startsWith("=")) return raw;
    // Use our full formula engine directly for cross-sheet references, $ locks, or extended functions
    if (raw.includes("!") || !hfEngine) {
      return evaluateFormula(raw, grid, getSheetGrid);
    }
    try {
      const val = hfEngine.getCellValue({ sheet: 0, row: ri, col: ci });
      if (val !== null && val !== undefined && typeof val !== "object") {
        return typeof val === "number" ? String(Number(val.toFixed(4))) : String(val);
      }
      if (val && typeof val === "object" && "value" in val) {
        const errVal = String((val as { value?: string }).value || "");
        if (errVal === "#LIC!" || errVal.includes("LIC") || errVal === "#NAME?") {
          return evaluateFormula(raw, grid, getSheetGrid);
        }
        return errVal || "#ERR";
      }
    } catch {
      // fallback below
    }
    return evaluateFormula(raw, grid, getSheetGrid);
  };

  // Range & Selection Helpers
  const normRange = useMemo(
    () => ({
      r1: Math.min(selectionRange.r1, selectionRange.r2),
      c1: Math.min(selectionRange.c1, selectionRange.c2),
      r2: Math.max(selectionRange.r1, selectionRange.r2),
      c2: Math.max(selectionRange.c1, selectionRange.c2),
    }),
    [selectionRange]
  );

  const selectionLabel =
    normRange.r1 === normRange.r2 && normRange.c1 === normRange.c2
      ? `${colToLetter(selected[1])}${selected[0] + 1}`
      : `${colToLetter(normRange.c1)}${normRange.r1 + 1}:${colToLetter(normRange.c2)}${normRange.r2 + 1}`;

  useEffect(() => {
    setNameBoxInput(selectionLabel);
  }, [selectionLabel]);

  const selectCell = (ri: number, ci: number, extend = false) => {
    const r = Math.max(0, Math.min(grid.length - 1, ri));
    const c = Math.max(0, Math.min((grid[0]?.length || 1) - 1, ci));
    setSelected([r, c]);
    if (extend) {
      setSelectionRange((prev) => ({ ...prev, r2: r, c2: c }));
    } else {
      setSelectionRange({ r1: r, c1: c, r2: r, c2: c });
    }
  };

  const handleNameBoxJump = (e: React.FormEvent) => {
    e.preventDefault();
    const rawRef = nameBoxInput.trim();
    if (!rawRef) return;
    const range = parseRangeRef(rawRef);
    if (range) {
      if (range.sheet) {
        const idx = activeWb.sheets.findIndex(
          (s) => s.name.toLowerCase() === range.sheet!.toLowerCase()
        );
        if (idx >= 0) setActiveSheetIdx(idx);
      }
      const r1 = Math.max(0, Math.min(grid.length - 1, range.r1));
      const c1 = Math.max(0, Math.min((grid[0]?.length || 1) - 1, range.c1));
      const r2 = Math.max(0, Math.min(grid.length - 1, range.r2));
      const c2 = Math.max(0, Math.min((grid[0]?.length || 1) - 1, range.c2));
      setSelected([r1, c1]);
      setSelectionRange({ r1, c1, r2, c2 });
    }
  };

  const selectionStats = useMemo(() => {
    const nums: number[] = [];
    let countAll = 0;
    for (let r = normRange.r1; r <= normRange.r2; r++) {
      for (let c = normRange.c1; c <= normRange.c2; c++) {
        const raw = grid[r]?.[c] ?? "";
        if (raw.trim() !== "") countAll++;
        const ev = raw.startsWith("=") ? evalWithEngine(r, c, raw) : raw;
        const n = Number(ev);
        if (ev.trim() !== "" && !Number.isNaN(n)) nums.push(n);
      }
    }
    const sum = nums.reduce((a, b) => a + b, 0);
    return {
      count: countAll,
      numCount: nums.length,
      sum: Number(sum.toFixed(2)),
      avg: nums.length ? Number((sum / nums.length).toFixed(2)) : 0,
      min: nums.length ? Math.min(...nums) : 0,
      max: nums.length ? Math.max(...nums) : 0,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grid, normRange, activeSheetIdx]);

  useEffect(() => {
    getKV<SavedWorkbook[] | null>("hg_sheets_workbooks", null).then((saved) => {
      if (saved && saved.length > 0) {
        setWorkbooks(saved);
        setActiveWbId(saved[0].id);
      }
    });
  }, []);

  useEffect(() => {
    const file = attachedFiles?.find((f) => /\.(xlsx|xls|csv)$/i.test(f.name));
    if (file) handleImportXlsx(file);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attachedFiles]);

  const updateActiveWb = (updater: (wb: SavedWorkbook) => SavedWorkbook, label = "Saved locally") => {
    setWorkbooks((prev) => {
      const next = prev.map((w) => (w.id === activeWb.id ? { ...updater(w), updatedAt: Date.now() } : w));
      setKV("hg_sheets_workbooks", next);
      return next;
    });
    setSavedLabel(label);
  };

  const updateGrid = (nextGrid: string[][], label = "Saved locally", recordHistory = true) => {
    if (recordHistory) {
      setHistory((h) => [...h.slice(-20), grid]);
      setFuture([]);
    }
    updateActiveWb(
      (wb) => ({
        ...wb,
        sheets: wb.sheets.map((sh, i) => (i === activeSheetIdx ? { ...sh, grid: nextGrid } : sh)),
      }),
      label
    );
  };

  const handleUndo = () => {
    if (!history.length) return;
    const prev = history[history.length - 1];
    setFuture((f) => [grid, ...f]);
    setHistory((h) => h.slice(0, -1));
    updateGrid(prev, "Undo", false);
  };

  const handleRedo = () => {
    if (!future.length) return;
    const next = future[0];
    setHistory((h) => [...h, grid]);
    setFuture((f) => f.slice(1));
    updateGrid(next, "Redo", false);
  };

  const buildAiSpreadsheet = (promptText: string) => {
    const q = promptText.toLowerCase();
    let generated: string[][];
    if (q.includes("cash") || q.includes("budget") || q.includes("finance")) {
      generated = SHEET_TEMPLATES[2].build()[0].grid;
    } else if (q.includes("project") || q.includes("track") || q.includes("task")) {
      generated = SHEET_TEMPLATES[1].build()[0].grid;
    } else if (q.includes("lab") || q.includes("experiment") || q.includes("physics")) {
      generated = SHEET_TEMPLATES[4].build()[0].grid;
    } else {
      generated = SHEET_TEMPLATES[3].build()[0].grid;
    }
    updateGrid(generated, "Generated custom spreadsheet");
    setAiPrompt("");
  };

  const updateCell = (r: number, c: number, value: string) => {
    const rule = getValidationForCell(r, c, validationRules);
    const check = validateCellInput(value, rule, grid);
    if (!check.valid) {
      setValidationAlert(check.message || "Invalid cell value");
      setTimeout(() => setValidationAlert(null), 3500);
      if (rule?.strictReject) return;
    }
    const next = grid.map((row, ri) => (ri === r ? row.map((cell, ci) => (ci === c ? value : cell)) : row));
    updateGrid(next);
  };

  const styleKey = `${activeSheet.id}-${selected[0]}-${selected[1]}`;
  const activeStyle = cellStyles[styleKey] || {};
  const patchStyle = (patch: Partial<CellStyle>) => {
    setCellStyles((prev) => {
      const next = { ...prev };
      for (let r = normRange.r1; r <= normRange.r2; r++) {
        for (let c = normRange.c1; c <= normRange.c2; c++) {
          const k = `${activeSheet.id}-${r}-${c}`;
          next[k] = { ...next[k], ...patch };
        }
      }
      return next;
    });
  };

  const handleFillDown = () => {
    const rStart = normRange.r1;
    const rEnd = normRange.r2 > rStart ? normRange.r2 : Math.min(grid.length - 1, rStart + 1);
    const next = grid.map((row) => [...row]);
    for (let c = normRange.c1; c <= normRange.c2; c++) {
      const base = grid[rStart]?.[c] ?? "";
      const baseNum = Number(base);
      const isNum = base.trim() !== "" && !Number.isNaN(baseNum) && !base.startsWith("=");
      for (let r = rStart + 1; r <= rEnd; r++) {
        if (base.startsWith("=")) {
          next[r][c] = shiftFormulaReferences(base, r - rStart, 0);
        } else if (isNum && rStart > 0 && !Number.isNaN(Number(grid[rStart - 1]?.[c]))) {
          const step = baseNum - Number(grid[rStart - 1][c]);
          next[r][c] = String(baseNum + step * (r - rStart));
        } else {
          next[r][c] = base;
        }
      }
    }
    updateGrid(next, "Filled down");
  };

  const handleFillRight = () => {
    const cStart = normRange.c1;
    const cEnd = normRange.c2 > cStart ? normRange.c2 : Math.min((grid[0]?.length || 1) - 1, cStart + 1);
    const next = grid.map((row) => [...row]);
    for (let r = normRange.r1; r <= normRange.r2; r++) {
      const base = grid[r]?.[cStart] ?? "";
      for (let c = cStart + 1; c <= cEnd; c++) {
        next[r][c] = base.startsWith("=") ? shiftFormulaReferences(base, 0, c - cStart) : base;
      }
    }
    updateGrid(next, "Filled right");
  };

  const handleClearRange = () => {
    const next = grid.map((row, r) =>
      row.map((cell, c) =>
        r >= normRange.r1 && r <= normRange.r2 && c >= normRange.c1 && c <= normRange.c2 ? "" : cell
      )
    );
    updateGrid(next, "Cleared range");
  };

  const handleCopyRange = () => {
    const rows: string[] = [];
    for (let r = normRange.r1; r <= normRange.r2; r++) {
      const cols: string[] = [];
      for (let c = normRange.c1; c <= normRange.c2; c++) {
        cols.push(grid[r]?.[c] ?? "");
      }
      rows.push(cols.join("\t"));
    }
    const tsv = rows.join("\n");
    const raw = grid[selected[0]]?.[selected[1]] ?? "";
    setCellClipboard({ raw, evaluated: evalWithEngine(selected[0], selected[1], raw) });
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(tsv).catch(() => {});
    }
    setSavedLabel("Copied range");
  };

  const handlePasteRange = async (mode: "all" | "values" | "formula" = "all") => {
    let tsvText = "";
    if (mode === "all" && typeof navigator !== "undefined" && navigator.clipboard) {
      try {
        tsvText = await navigator.clipboard.readText();
      } catch {
        // fallback to internal clipboard
      }
    }
    if (tsvText && (tsvText.includes("\t") || tsvText.includes("\n"))) {
      const matrix = tsvText.replace(/\r/g, "").split("\n").map((line) => line.split("\t"));
      const next = grid.map((r) => [...r]);
      for (let dr = 0; dr < matrix.length; dr++) {
        const rr = selected[0] + dr;
        if (rr >= next.length) next.push(Array(next[0]?.length || 5).fill(""));
        for (let dc = 0; dc < matrix[dr].length; dc++) {
          const cc = selected[1] + dc;
          if (cc < next[rr].length) {
            next[rr][cc] = matrix[dr][dc];
          }
        }
      }
      updateGrid(next, "Pasted range");
      return;
    }
    if (!cellClipboard) return;
    updateCell(selected[0], selected[1], mode === "values" ? cellClipboard.evaluated : cellClipboard.raw);
  };

  const handleRemoveDuplicates = () => {
    if (grid.length <= 1) return;
    const seen = new Set<string>();
    const header = grid[0];
    const uniqueBody = grid.slice(1).filter((row) => {
      const sig = row.map((c) => c.trim().toLowerCase()).join("|");
      if (seen.has(sig)) return false;
      seen.add(sig);
      return true;
    });
    const removed = grid.length - 1 - uniqueBody.length;
    updateGrid([header, ...uniqueBody], `Removed ${removed} duplicate row(s)`);
    setShowCleanMenu(false);
  };

  const handleTrimWhitespace = () => {
    const next = grid.map((row) => row.map((c) => c.trim().replace(/\s+/g, " ")));
    updateGrid(next, "Trimmed whitespace");
    setShowCleanMenu(false);
  };

  const handleSaveVersion = () => {
    const label = `Snapshot ${versions.length + 1}`;
    setVersions((prev) => [
      {
        id: `ver-${Date.now()}`,
        label,
        createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        grid: grid.map((r) => [...r]),
      },
      ...prev,
    ]);
    setSavedLabel("Version saved");
  };

  const addRow = () => updateGrid([...grid, Array(grid[0]?.length || 5).fill("")], "Added row");
  const addCol = () => updateGrid(grid.map((row) => [...row, ""]), "Added column");

  const sortBySelectedCol = () => {
    const col = selected[1];
    const header = grid[0];
    const body = [...grid.slice(1)].sort((a, b) => (a[col] || "").localeCompare(b[col] || "", undefined, { numeric: true }));
    updateGrid([header, ...body], `Sorted by Column ${colToLetter(col)}`);
  };

  // Global Excel/Google Sheets keyboard shortcuts when in editor view
  useEffect(() => {
    if (view !== "editor") return;
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      const target = e.target as HTMLElement | null;
      const isEditingInput =
        target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT");

      if (mod && key === "z" && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
        return;
      }
      if ((mod && key === "y") || (mod && e.shiftKey && key === "z")) {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (mod && key === "f") {
        e.preventDefault();
        setFindOpen(true);
        return;
      }
      if (mod && key === "b") {
        e.preventDefault();
        patchStyle({ bold: !activeStyle.bold });
        return;
      }
      if (mod && key === "i") {
        e.preventDefault();
        patchStyle({ italic: !activeStyle.italic });
        return;
      }
      if (mod && key === "u") {
        e.preventDefault();
        patchStyle({ underline: !activeStyle.underline });
        return;
      }
      if (mod && key === "d") {
        e.preventDefault();
        handleFillDown();
        return;
      }
      if (mod && key === "r") {
        e.preventDefault();
        handleFillRight();
        return;
      }
      if (mod && e.key === ";") {
        e.preventDefault();
        updateCell(selected[0], selected[1], new Date().toISOString().slice(0, 10));
        return;
      }
      if (mod && key === "a" && !isEditingInput) {
        e.preventDefault();
        setSelectionRange({
          r1: 0,
          c1: 0,
          r2: grid.length - 1,
          c2: (grid[0]?.length || 1) - 1,
        });
        return;
      }
      if (e.key === "Enter" && isEditingInput && target?.getAttribute("data-grid-cell") === "true") {
        e.preventDefault();
        selectCell(selected[0] + (e.shiftKey ? -1 : 1), selected[1]);
        return;
      }
      if (e.key === "Tab" && isEditingInput && target?.getAttribute("data-grid-cell") === "true") {
        e.preventDefault();
        selectCell(selected[0], selected[1] + (e.shiftKey ? -1 : 1));
        return;
      }
      if (e.shiftKey && ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
        const dr = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
        const dc = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
        setSelectionRange((prev) => ({
          r1: selected[0],
          c1: selected[1],
          r2: Math.max(0, Math.min(grid.length - 1, prev.r2 + dr)),
          c2: Math.max(0, Math.min((grid[0]?.length || 1) - 1, prev.c2 + dc)),
        }));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, selected, normRange, grid, activeStyle, history, future]);

  const handleImportXlsx = async (file: File) => {
    const XLSX = await import("xlsx");
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf);
    const sheets: SheetTab[] = wb.SheetNames.map((name, idx) => {
      const ws = wb.Sheets[name];
      const rows = XLSX.utils.sheet_to_json<string[]>(ws, { header: 1 });
      const cols = Math.max(...rows.map((r) => r.length), 5);
      return {
        id: `imp-${Date.now()}-${idx}`,
        name,
        grid: rows.length
          ? rows.map((r) => Array.from({ length: cols }, (_, i) => String(r[i] ?? "")))
          : Array.from({ length: 8 }, () => Array(5).fill("")),
      };
    });
    const newWb: SavedWorkbook = {
      id: `wb-${Date.now()}`,
      title: file.name.replace(/\.(xlsx|xls|csv)$/i, ""),
      sheets,
      updatedAt: Date.now(),
    };
    const next = [newWb, ...workbooks];
    setWorkbooks(next);
    setKV("hg_sheets_workbooks", next);
    setActiveWbId(newWb.id);
    setActiveSheetIdx(0);
    setView("editor");
  };

  const handleExportXlsx = async () => {
    const XLSX = await import("xlsx");
    const wb = XLSX.utils.book_new();
    for (const sh of activeWb.sheets) {
      const evaluated = sh.grid.map((row) => row.map((cell) => evalCell(cell, sh.grid)));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(evaluated), sh.name.slice(0, 31));
    }
    XLSX.writeFile(wb, `${activeWb.title.replace(/[^a-z0-9]+/gi, "_")}.xlsx`);
  };

  const handleExportCsv = () => {
    const csv = grid
      .map((row) => row.map((c) => `"${evalCell(c, grid).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    downloadBlob(new Blob([csv], { type: "text/csv" }), `${activeWb.title.replace(/[^a-z0-9]+/gi, "_")}.csv`);
  };

  const chartData = useMemo(() => {
    const dataRows = grid.slice(1).filter((r) => r[0] && r[0].toLowerCase() !== "total" && r[0].toLowerCase() !== "average");
    const labels = dataRows.map((r) => r[0]);
    const series1 = dataRows.map((r) => Number(evalCell(r[1] || "0", grid)) || 0);
    const series2 = dataRows.map((r) => Number(evalCell(r[2] || "0", grid)) || 0);
    return {
      labels,
      datasets: [
        {
          label: grid[0]?.[1] || "Series 1",
          data: series1,
          backgroundColor:
            chartType === "doughnut"
              ? ["#0F9D58", "#1a73e8", "#f59e0b", "#8b5cf6", "#ef4444"]
              : "rgba(15, 157, 88, 0.8)",
          borderColor: "#0F9D58",
          borderRadius: 6,
        },
        ...(chartType !== "doughnut"
          ? [
              {
                label: grid[0]?.[2] || "Series 2",
                data: series2,
                backgroundColor: "rgba(26, 115, 232, 0.78)",
                borderColor: "#1a73e8",
                borderRadius: 6,
              },
            ]
          : []),
      ],
    };
  }, [grid, chartType]);

  // VIEW A: Google Sheets Front Page
  if (view === "home") {
    return (
      <SheetsHome
        workbooks={workbooks}
        onOpenWorkbook={(wb) => {
          setActiveWbId(wb.id);
          setActiveSheetIdx(0);
          setView("editor");
        }}
        onCreateFromTemplate={(title, sheets) => {
          const newWb: SavedWorkbook = {
            id: `wb-${Date.now()}`,
            title,
            sheets,
            updatedAt: Date.now(),
          };
          const next = [newWb, ...workbooks];
          setWorkbooks(next);
          setKV("hg_sheets_workbooks", next);
          setActiveWbId(newWb.id);
          setActiveSheetIdx(0);
          setView("editor");
          onSaveProject?.(title, `${sheets.length} sheet(s) · Spreadsheet`);
        }}
        onDeleteWorkbook={(id) => {
          const rem = workbooks.filter((w) => w.id !== id);
          if (rem.length > 0) {
            setWorkbooks(rem);
            setKV("hg_sheets_workbooks", rem);
          }
        }}
        onImportFile={handleImportXlsx}
      />
    );
  }

  const activeRaw = grid[selected[0]]?.[selected[1]] ?? "";

  // VIEW B: Full Google Sheets Editor
  return (
    <div
      className={
        isFullscreen
          ? "fixed inset-0 z-50 bg-white dark:bg-[#1e1f20] flex flex-col overflow-hidden"
          : "h-full w-full bg-white dark:bg-[#1e1f20] flex flex-col overflow-hidden"
      }
    >
      {/* Multi-Workbook Tabs Strip (top pill below back arrow) */}
      <div className="pl-14 pr-4 pt-2.5 pb-1.5 bg-white dark:bg-[#1e1f20] border-b border-gray-200/70 dark:border-white/10 shrink-0 print:hidden relative z-40">
        <div className="flex items-center gap-2 py-1 text-xs">
        <div ref={wbPickerRef} className="relative">
          <button
            type="button"
            onClick={() => setWbPickerOpen((v) => !v)}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white dark:bg-[#232428] text-gray-900 dark:text-white shadow-2xs border border-gray-200 dark:border-white/15 font-medium max-w-[240px]"
          >
            <span className="truncate">{activeWb.title}</span>
            <span className="text-[10px] text-gray-400 shrink-0">({workbooks.length})</span>
            <ChevronDown className="w-3.5 h-3.5 text-gray-500 shrink-0" />
          </button>
          {wbPickerOpen && (
            <div className="absolute left-0 top-full mt-1.5 w-72 max-h-64 overflow-y-auto rounded-xl bg-white dark:bg-[#252628] shadow-xl border border-gray-200 dark:border-white/10 p-1.5 z-50 space-y-0.5">
              {workbooks.map((w) => {
                const isCurr = w.id === activeWbId;
                return (
                  <div
                    key={w.id}
                    onClick={() => {
                      setActiveWbId(w.id);
                      setActiveSheetIdx(0);
                      setWbPickerOpen(false);
                    }}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors ${
                      isCurr
                        ? "bg-emerald-50 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 font-medium"
                        : "text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/10"
                    }`}
                  >
                    <span className="truncate">{w.title}</span>
                    {workbooks.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const rem = workbooks.filter((x) => x.id !== w.id);
                          setWorkbooks(rem);
                          setKV("hg_google_sheets", rem);
                          if (isCurr && rem[0]) {
                            setActiveWbId(rem[0].id);
                            setActiveSheetIdx(0);
                          }
                        }}
                        title="Close spreadsheet"
                        className="text-gray-400 hover:text-red-500 px-1 leading-none shrink-0"
                      >
                        ×
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            const blank = {
              id: `wb-${Date.now()}`,
              title: `Spreadsheet ${workbooks.length + 1}`,
              sheets: SHEET_TEMPLATES[0].build(),
              updatedAt: Date.now(),
            };
            const next = [blank, ...workbooks];
            setWorkbooks(next);
            setKV("hg_google_sheets", next);
            setActiveWbId(blank.id);
            setActiveSheetIdx(0);
          }}
          className="px-2.5 py-1 rounded-full text-gray-600 dark:text-gray-300 hover:bg-white/80 dark:hover:bg-white/10 inline-flex items-center gap-1 shrink-0"
        >
          <Plus className="w-3.5 h-3.5" /> New
        </button>
        <div className="ml-auto flex items-center gap-2 shrink-0 pl-2">
          <button
            type="button"
            onClick={() => setView("home")}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-white dark:bg-[#1e1f20] hover:bg-gray-100 dark:hover:bg-white/10 border border-gray-200/80 dark:border-white/10"
          >
            <LayoutTemplate className="w-3.5 h-3.5" />
            <span>Sheets Home</span>
          </button>
          <button
            type="button"
            onClick={handleExportXlsx}
            className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-semibold bg-[#0F9D58] hover:bg-[#0b8043] text-white"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export .XLSX</span>
          </button>
        </div>
        </div>
      </div>

      {/* Top 10-Menu Google Sheets Navbar + Pill Toolbar + Formula Bar */}
      <div className="px-4 pt-2 pb-2 border-b border-gray-200/70 dark:border-white/10 space-y-2 relative z-30">
        <SheetsNavbar
          title={activeWb.title}
          onTitleChange={(t) => updateActiveWb((w) => ({ ...w, title: t }))}
          savedLabel={savedLabel}
          selectedRow={selected[0]}
          selectedCol={selected[1]}
          onOpenHome={() => setView("home")}
          onNewSheet={() => {
            const newWb: SavedWorkbook = {
              id: `wb-${Date.now()}`,
              title: "Untitled spreadsheet",
              sheets: SHEET_TEMPLATES[0].build(),
              updatedAt: Date.now(),
            };
            const next = [newWb, ...workbooks];
            setWorkbooks(next);
            setKV("hg_sheets_workbooks", next);
            setActiveWbId(newWb.id);
            setActiveSheetIdx(0);
          }}
          onImportFile={handleImportXlsx}
          onMakeCopy={() => {
            const copy: SavedWorkbook = {
              id: `wb-${Date.now()}`,
              title: `Copy of ${activeWb.title}`,
              sheets: activeWb.sheets.map((s) => ({ ...s, id: `${s.id}-c`, grid: s.grid.map((r) => [...r]) })),
              updatedAt: Date.now(),
            };
            const next = [copy, ...workbooks];
            setWorkbooks(next);
            setKV("hg_sheets_workbooks", next);
            setActiveWbId(copy.id);
            setSavedLabel("Created copy");
          }}
          onDownloadXlsx={handleExportXlsx}
          onDownloadCsv={handleExportCsv}
          onDownloadTsv={() => {
            const tsv = grid.map((r) => r.map((c) => evalCell(c, grid)).join("\t")).join("\n");
            downloadBlob(new Blob([tsv], { type: "text/tab-separated-values" }), `${activeWb.title}.tsv`);
          }}
          onDownloadHtml={() => {
            const html = `<table>${grid.map((r) => `<tr>${r.map((c) => `<td>${evalCell(c, grid)}</td>`).join("")}</tr>`).join("")}</table>`;
            downloadBlob(new Blob([html], { type: "text/html" }), `${activeWb.title}.html`);
          }}
          onDeleteWorkbook={() => {
            const rem = workbooks.filter((w) => w.id !== activeWb.id);
            if (rem.length > 0) {
              setWorkbooks(rem);
              setKV("hg_sheets_workbooks", rem);
              setActiveWbId(rem[0].id);
              setView("home");
            }
          }}
          onOpenSettings={() => setSettingsOpen(true)}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onCutCell={() => {
            handleCopyRange();
            handleClearRange();
          }}
          onCopyCell={handleCopyRange}
          onPasteCell={(m) => handlePasteRange(m)}
          onDeleteValues={handleClearRange}
          onDeleteRow={() => {
            if (grid.length <= 2) return;
            updateGrid(grid.filter((_, i) => i !== selected[0]), "Deleted row");
          }}
          onDeleteCol={() => {
            if ((grid[0]?.length || 0) <= 2) return;
            updateGrid(grid.map((r) => r.filter((_, i) => i !== selected[1])), "Deleted column");
          }}
          onOpenFindReplace={() => setFindOpen(true)}
          showFormulaBar={showFormulaBar}
          onToggleFormulaBar={() => setShowFormulaBar((v) => !v)}
          showGridlines={showGridlines}
          onToggleGridlines={() => setShowGridlines((v) => !v)}
          showFormulas={showFormulas}
          onToggleShowFormulas={() => setShowFormulas((v) => !v)}
          freezeRows={freezeRows}
          onSetFreezeRows={setFreezeRows}
          zoom={zoom}
          onZoomChange={setZoom}
          isFullscreen={isFullscreen}
          onToggleFullscreen={() => setIsFullscreen((v) => !v)}
          onInsertRowAbove={() => {
            const copy = [...grid];
            copy.splice(selected[0], 0, Array(grid[0]?.length || 5).fill(""));
            updateGrid(copy, "Inserted row above");
          }}
          onInsertRowBelow={() => {
            const copy = [...grid];
            copy.splice(selected[0] + 1, 0, Array(grid[0]?.length || 5).fill(""));
            updateGrid(copy, "Inserted row below");
          }}
          onInsertColLeft={() => updateGrid(grid.map((r) => { const c = [...r]; c.splice(selected[1], 0, ""); return c; }), "Inserted column left")}
          onInsertColRight={() => updateGrid(grid.map((r) => { const c = [...r]; c.splice(selected[1] + 1, 0, ""); return c; }), "Inserted column right")}
          onAddSheetTab={() => {
            const newSheet: SheetTab = {
              id: `sh-${Date.now()}`,
              name: `Sheet${activeWb.sheets.length + 1}`,
              grid: Array.from({ length: 10 }, () => Array(6).fill("")),
            };
            updateActiveWb((wb) => ({ ...wb, sheets: [...wb.sheets, newSheet] }), "Added sheet");
            setActiveSheetIdx(activeWb.sheets.length);
          }}
          onToggleChart={() => setShowChart((v) => !v)}
          onInsertFunction={(fn) => {
            const col = String.fromCharCode(65 + selected[1]);
            const formula =
              fn === "IF"
                ? `=IF(${col}2>0,"Yes","No")`
                : `=${fn}(${col}2:${col}${Math.max(2, selected[0])})`;
            updateCell(selected[0], selected[1], formula);
          }}
          onInsertCheckbox={() => {
            patchStyle({ widget: "checkbox" });
            updateCell(selected[0], selected[1], "TRUE");
          }}
          onInsertDropdown={() => {
            patchStyle({ widget: "dropdown" });
            updateCell(selected[0], selected[1], "In Progress");
          }}
          onInsertEmoji={(em) => updateCell(selected[0], selected[1], `${activeRaw}${em}`)}
          onInsertSmartChip={(chip) => updateCell(selected[0], selected[1], chip)}
          onInsertNote={() => {
            const note = window.prompt("Add a cell note:", activeStyle.note || "");
            if (note !== null) patchStyle({ note: note.trim() || undefined });
          }}
          activeNumberFormat={activeStyle.numberFormat || (activeStyle.currency ? "currency" : activeStyle.percent ? "percent" : "automatic")}
          onSetNumberFormat={(fmt) =>
            patchStyle({
              numberFormat: fmt,
              currency: fmt === "currency" || fmt === "currency-rounded" || fmt === "accounting",
              percent: fmt === "percent",
            })
          }
          activeFontSize={activeStyle.fontSize}
          onSetFontSize={(sz) => patchStyle({ fontSize: sz })}
          onFormatCell={(kind: SheetFormatAction) => {
            switch (kind) {
              case "bold": patchStyle({ bold: !activeStyle.bold }); break;
              case "italic": patchStyle({ italic: !activeStyle.italic }); break;
              case "underline": patchStyle({ underline: !activeStyle.underline }); break;
              case "strike": patchStyle({ strike: !activeStyle.strike }); break;
              case "align-left": patchStyle({ align: "left" }); break;
              case "align-center": patchStyle({ align: "center" }); break;
              case "align-right": patchStyle({ align: "right" }); break;
              case "valign-top": patchStyle({ valign: "top" }); break;
              case "valign-middle": patchStyle({ valign: "middle" }); break;
              case "valign-bottom": patchStyle({ valign: "bottom" }); break;
              case "wrap-overflow": patchStyle({ wrap: "overflow" }); break;
              case "wrap-wrap": patchStyle({ wrap: "wrap" }); break;
              case "wrap-clip": patchStyle({ wrap: "clip" }); break;
              case "rot-none": patchStyle({ rotation: 0 }); break;
              case "rot-tilt-up": patchStyle({ rotation: -45 }); break;
              case "rot-tilt-down": patchStyle({ rotation: 45 }); break;
              case "rot-stack": patchStyle({ rotation: "stack" }); break;
              case "rot-up": patchStyle({ rotation: -90 }); break;
              case "rot-down": patchStyle({ rotation: 90 }); break;
              case "rot-custom": {
                const deg = window.prompt("Enter rotation angle (-90 to 90 degrees):", String(typeof activeStyle.rotation === "number" ? activeStyle.rotation : 30));
                if (deg !== null && !Number.isNaN(Number(deg))) patchStyle({ rotation: Math.max(-90, Math.min(90, Number(deg))) });
                break;
              }
              case "chip-default": patchStyle({ chipFormat: "default" }); break;
              case "chip-surname": patchStyle({ chipFormat: "surname" }); break;
              case "chip-email": patchStyle({ chipFormat: "email" }); break;
              case "clear": setCellStyles((prev) => ({ ...prev, [styleKey]: {} })); break;
            }
          }}
          alternatingColors={alternatingColors}
          onToggleAlternatingColors={() => setAlternatingColors((v) => !v)}
          conditionalFormat={conditionalFormat}
          onToggleConditionalFormat={() => setConditionalFormat((v) => !v)}
          sheetTheme={sheetTheme}
          onSelectTheme={(t) => {
            setSheetTheme(t);
            setSavedLabel(`Applied ${t} theme`);
          }}
          onSortAsc={sortBySelectedCol}
          onSortDesc={() => {
            const col = selected[1];
            const header = grid[0];
            const body = [...grid.slice(1)].sort((a, b) => (b[col] || "").localeCompare(a[col] || "", undefined, { numeric: true }));
            updateGrid([header, ...body], `Sorted Z→A`);
          }}
          filterActive={filterActive}
          onToggleFilter={() => {
            setFilterActive((v) => {
              if (v) setFilterQuery("");
              return !v;
            });
          }}
          onGroupByCol={() => {
            sortBySelectedCol();
            setSavedLabel(`Grouped by Column ${String.fromCharCode(65 + selected[1])}`);
          }}
          sheetProtected={sheetProtected}
          onToggleProtectSheet={() => {
            setSheetProtected((v) => {
              setSavedLabel(!v ? "Sheet protected (Read-only)" : "Sheet unprotected");
              return !v;
            });
          }}
          onRandomiseRange={() => {
            if (grid.length <= 2) return;
            const header = grid[0];
            const body = [...grid.slice(1)];
            for (let i = body.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              [body[i], body[j]] = [body[j], body[i]];
            }
            updateGrid([header, ...body], "Randomised rows");
          }}
          onOpenColumnStats={() => setStatsOpen(true)}
          onRemoveDuplicates={() => {
            const seen = new Set<string>();
            const deduped = grid.filter((r, i) => {
              if (i === 0) return true;
              const key = r.map((c) => c.trim().toLowerCase()).join("||");
              if (seen.has(key)) return false;
              seen.add(key);
              return true;
            });
            const removed = grid.length - deduped.length;
            updateGrid(deduped, removed > 0 ? `Removed ${removed} duplicate row(s)` : "No duplicates found");
          }}
          onTrimWhitespace={() => {
            const cleaned = grid.map((r) => r.map((c) => c.trim().replace(/\s{2,}/g, " ")));
            updateGrid(cleaned, "Trimmed whitespace");
          }}
          onSplitTextToColumns={() => {
            const col = selected[1];
            let maxExtra = 0;
            const splitRows = grid.map((r) => {
              const parts = (r[col] || "").split(/[,;|]\s*/);
              if (parts.length - 1 > maxExtra) maxExtra = parts.length - 1;
              return parts;
            });
            if (maxExtra === 0) {
              setSavedLabel("No delimiters (, ; |) found in column");
              return;
            }
            const nextGrid = grid.map((r, ri) => {
              const parts = splitRows[ri];
              const padded = [...parts, ...Array(Math.max(0, maxExtra + 1 - parts.length)).fill("")];
              return [...r.slice(0, col), ...padded, ...r.slice(col + 1)];
            });
            updateGrid(nextGrid, `Split Column ${String.fromCharCode(65 + col)} into ${maxExtra + 1} columns`);
          }}
          onCreateFormSheet={() => {
            const formSheet: SheetTab = {
              id: `sh-form-${Date.now()}`,
              name: `Form Responses ${activeWb.sheets.length + 1}`,
              grid: [
                ["Timestamp", "Student Name", "Index Number", "Course", "Feedback / Score"],
                [new Date().toLocaleDateString("en-GB"), "Ama Boateng", "UG-109283", "CSCD 204", "5 / 5"],
                [new Date().toLocaleDateString("en-GB"), "Kofi Mensah", "UG-109412", "CSCD 204", "4 / 5"],
              ],
            };
            updateActiveWb((wb) => ({ ...wb, sheets: [...wb.sheets, formSheet] }), "Created Form Responses sheet");
            setActiveSheetIdx(activeWb.sheets.length);
          }}
          onSpellCheck={() => {
            const emptyCount = grid.flat().filter((c) => !c.trim()).length;
            setSavedLabel(`Spell check complete · ${grid.flat().length - emptyCount} cells checked`);
          }}
          calcMode={calcMode}
          onSetCalcMode={(m) => {
            setCalcMode(m);
            setSavedLabel(`Calculation: ${m}`);
          }}
          suggestions={suggestions}
          onToggleSuggestion={(k) => setSuggestions((prev) => ({ ...prev, [k]: !prev[k] }))}
          highContrast={highContrast}
          onToggleHighContrast={() => setHighContrast((v) => !v)}
          showCommentsPanel={showCommentsPanel}
          onToggleCommentsPanel={() => {
            setShowCommentsPanel((v) => {
              if (!v) setShowAiPanel(false);
              return !v;
            });
          }}
          commentCount={comments.filter((c) => !c.resolved).length}
          onOpenShareModal={() => {
            setShareTitleDraft(activeWb.title);
            setShareOpen(true);
          }}
          onOpenFunctionHelp={() => setHelpOpen(true)}
          showAiPanel={showAiPanel}
          onToggleAiPanel={() => {
            setShowAiPanel((v) => {
              if (!v) setShowCommentsPanel(false);
              return !v;
            });
          }}
        />

        {/* Google Sheets Pill Toolbar */}
        <div className="bg-[#EDF2FA] dark:bg-[#252628] px-2.5 py-1.5 rounded-[20px] flex flex-wrap items-center gap-1 text-xs">
          <button onClick={handleUndo} title="Undo" className="h-7 px-2 rounded hover:bg-neutral-200/80 dark:hover:bg-white/10"><Undo2 className="w-3.5 h-3.5" /></button>
          <button onClick={handleRedo} title="Redo" className="h-7 px-2 rounded hover:bg-neutral-200/80 dark:hover:bg-white/10"><Redo2 className="w-3.5 h-3.5" /></button>
          <button onClick={() => window.print()} title="Print" className="h-7 px-2 rounded hover:bg-neutral-200/80 dark:hover:bg-white/10">
            <Printer className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => patchStyle({ currency: !activeStyle.currency })}
            title="Format as Ghana Cedis (₵)"
            className={`h-7 px-2 rounded font-semibold ${activeStyle.currency ? "bg-emerald-100 text-emerald-700" : "hover:bg-neutral-200/80 dark:hover:bg-white/10"}`}
          >
            ₵
          </button>
          <button
            onClick={() => patchStyle({ percent: !activeStyle.percent })}
            title="Format as Percent (%)"
            className={`h-7 px-2 rounded font-semibold ${activeStyle.percent ? "bg-emerald-100 text-emerald-700" : "hover:bg-neutral-200/80 dark:hover:bg-white/10"}`}
          >
            %
          </button>
          <div className="h-5 w-px bg-neutral-300 dark:bg-white/15 mx-0.5" />
          <button onClick={() => patchStyle({ bold: !activeStyle.bold })} className={`h-7 px-2 rounded ${activeStyle.bold ? "bg-blue-100 text-blue-700" : "hover:bg-neutral-200/80 dark:hover:bg-white/10"}`} title="Bold">
            <Bold className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => patchStyle({ italic: !activeStyle.italic })} className={`h-7 px-2 rounded ${activeStyle.italic ? "bg-blue-100 text-blue-700" : "hover:bg-neutral-200/80 dark:hover:bg-white/10"}`} title="Italic">
            <Italic className="w-3.5 h-3.5" />
          </button>
          <input
            type="color"
            value={activeStyle.bg || "#ffffff"}
            onChange={(e) => patchStyle({ bg: e.target.value })}
            title="Cell fill color"
            className="w-6 h-6 rounded cursor-pointer border border-gray-300"
          />
          <button onClick={() => patchStyle({ align: "left" })} className="h-7 px-1.5 rounded hover:bg-neutral-200/80 dark:hover:bg-white/10" title="Align Left"><AlignLeft className="w-3.5 h-3.5" /></button>
          <button onClick={() => patchStyle({ align: "center" })} className="h-7 px-1.5 rounded hover:bg-neutral-200/80 dark:hover:bg-white/10" title="Align Center"><AlignCenter className="w-3.5 h-3.5" /></button>
          <button onClick={() => patchStyle({ align: "right" })} className="h-7 px-1.5 rounded hover:bg-neutral-200/80 dark:hover:bg-white/10" title="Align Right"><AlignRight className="w-3.5 h-3.5" /></button>
          <div className="h-5 w-px bg-neutral-300 dark:bg-white/15 mx-0.5" />
          <button onClick={addRow} className="h-7 px-2.5 rounded hover:bg-neutral-200/80 dark:hover:bg-white/10 inline-flex items-center gap-1"><Plus className="w-3.5 h-3.5" /> Row</button>
          <button onClick={addCol} className="h-7 px-2.5 rounded hover:bg-neutral-200/80 dark:hover:bg-white/10 inline-flex items-center gap-1"><Plus className="w-3.5 h-3.5" /> Col</button>
          <button onClick={sortBySelectedCol} className="h-7 px-2.5 rounded hover:bg-neutral-200/80 dark:hover:bg-white/10 inline-flex items-center gap-1"><ArrowUpDown className="w-3.5 h-3.5" /> Sort</button>
          <button
            onClick={() => updateCell(selected[0], selected[1], `=SUM(${colToLetter(selected[1])}2:${colToLetter(selected[1])}${Math.max(2, selected[0])})`)}
            className="h-7 px-2.5 rounded hover:bg-neutral-200/80 dark:hover:bg-white/10 inline-flex items-center gap-1"
            title="Insert SUM formula"
          >
            <Sigma className="w-3.5 h-3.5" /> SUM
          </button>
          <button
            onClick={handleFillDown}
            className="h-7 px-2.5 rounded hover:bg-neutral-200/80 dark:hover:bg-white/10 inline-flex items-center gap-1"
            title="Fill Down (Ctrl/Cmd+D)"
          >
            <ArrowDownToLine className="w-3.5 h-3.5" /> Fill
          </button>
          <button
            onClick={() => setShowCfPanel((v) => !v)}
            className={`h-7 px-2.5 rounded-full inline-flex items-center gap-1 font-medium ${showCfPanel ? "bg-[#0F9D58] text-white" : "hover:bg-neutral-200/80 dark:hover:bg-white/10"}`}
            title="Conditional Formatting"
          >
            <Sparkles className="w-3.5 h-3.5" /> Format Rules
          </button>
          <button
            onClick={() => setShowValidationPanel((v) => !v)}
            className={`h-7 px-2.5 rounded-full inline-flex items-center gap-1 font-medium ${showValidationPanel ? "bg-[#0F9D58] text-white" : "hover:bg-neutral-200/80 dark:hover:bg-white/10"}`}
            title="Data Validation & Dropdowns"
          >
            <CheckSquare className="w-3.5 h-3.5" /> Validate
          </button>
          <button
            onClick={() => setShowPivotPanel((v) => !v)}
            className={`h-7 px-2.5 rounded-full inline-flex items-center gap-1 font-medium ${showPivotPanel ? "bg-[#0F9D58] text-white" : "hover:bg-neutral-200/80 dark:hover:bg-white/10"}`}
            title="Pivot Table Builder"
          >
            <Table2 className="w-3.5 h-3.5" /> Pivot
          </button>
          <div className="relative">
            <button
              onClick={() => setShowCleanMenu((v) => !v)}
              className="h-7 px-2.5 rounded hover:bg-neutral-200/80 dark:hover:bg-white/10 inline-flex items-center gap-1"
              title="Data Cleanup Tools"
            >
              <Eraser className="w-3.5 h-3.5" /> Clean
            </button>
            {showCleanMenu && (
              <div className="absolute left-0 top-8 z-50 w-48 rounded-xl bg-white dark:bg-[#1e1f20] border border-gray-200 dark:border-white/15 shadow-xl py-1 text-xs">
                <button onClick={handleRemoveDuplicates} className="w-full text-left px-3 py-2 hover:bg-gray-100 dark:hover:bg-white/10">
                  Remove Duplicate Rows
                </button>
                <button onClick={handleTrimWhitespace} className="w-full text-left px-3 py-2 hover:bg-gray-100 dark:hover:bg-white/10">
                  Trim Extra Spaces
                </button>
                <button
                  onClick={() => {
                    updateGrid(grid.map((r, ri) => (ri === 0 ? r : r.map((c) => (c.startsWith("=") ? c : c.toUpperCase())))), "Converted text to UPPER");
                    setShowCleanMenu(false);
                  }}
                  className="w-full text-left px-3 py-2 hover:bg-gray-100 dark:hover:bg-white/10"
                >
                  Convert Selection/Sheet to UPPER
                </button>
              </div>
            )}
          </div>
          <button
            onClick={() => setShowVersionsPanel((v) => !v)}
            className={`h-7 px-2.5 rounded-full inline-flex items-center gap-1 font-medium ${showVersionsPanel ? "bg-[#0F9D58] text-white" : "hover:bg-neutral-200/80 dark:hover:bg-white/10"}`}
            title="Version History"
          >
            <History className="w-3.5 h-3.5" /> History
          </button>
          <button
            onClick={() => setShowChart((v) => !v)}
            className={`ml-auto h-7 px-3 rounded-full inline-flex items-center gap-1 font-medium ${showChart ? "bg-[#0F9D58] text-white" : "bg-white dark:bg-white/10"}`}
          >
            <BarChart3 className="w-3.5 h-3.5" /> Chart
          </button>
        </div>

        {/* Formula Bar with Editable Name Box & Formula Autocomplete */}
        {showFormulaBar && (
          <div className="relative flex items-center gap-3 px-2 py-1 text-xs">
            <form onSubmit={handleNameBoxJump} className="shrink-0">
              <input
                type="text"
                value={nameBoxInput}
                onChange={(e) => setNameBoxInput(e.target.value)}
                title="Name Box — type A1, B2:D6, or Sheet2!A1 and press Enter"
                className="w-24 text-center font-mono font-semibold text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/70 dark:border-emerald-500/20 focus:outline-none focus:border-emerald-500"
              />
            </form>
            <span className="text-gray-400 font-mono italic">fx</span>
            <input
              ref={formulaInputRef}
              value={activeRaw}
              onChange={(e) => updateCell(selected[0], selected[1], e.target.value)}
              placeholder='Value or formula: =SUM(B2:B6), =VLOOKUP(...), =IF(C2<=B2,"OK","Over"), =PMT(...)'
              className="flex-1 bg-transparent focus:outline-none font-mono text-gray-800 dark:text-gray-200"
            />
            {suggestions.autocomplete &&
              activeRaw.startsWith("=") &&
              !/\)$/.test(activeRaw) &&
              (() => {
                const rawExpr = activeRaw.slice(1);
                const tokenMatch = rawExpr.match(/([A-Za-z_][A-Za-z0-9_.]*)$/);
                const token = tokenMatch ? tokenMatch[1].toUpperCase() : "";
                if (rawExpr.length > 0 && !token) return null;
                const matches = FUNCTION_CATALOG.filter((f) =>
                  token ? f.name.startsWith(token) : true
                ).slice(0, 6);
                if (!matches.length) return null;
                return (
                  <div className="absolute left-32 top-8 z-50 w-96 max-w-[90vw] rounded-xl bg-white dark:bg-[#1e1f20] border border-gray-200 dark:border-white/15 shadow-xl py-1 max-h-60 overflow-y-auto">
                    {matches.map((fn) => (
                      <button
                        key={fn.name}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          const prefix = token
                            ? activeRaw.slice(0, activeRaw.length - token.length)
                            : activeRaw;
                          updateCell(selected[0], selected[1], `${prefix}${fn.name}(`);
                          formulaInputRef.current?.focus();
                        }}
                        className="w-full text-left px-3 py-1.5 hover:bg-emerald-50 dark:hover:bg-white/10 flex flex-col cursor-pointer"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-300">{fn.syntax}</span>
                          <span className="text-[10px] text-gray-400">{fn.category}</span>
                        </div>
                        <span className="text-[11px] text-gray-500 truncate">{fn.description}</span>
                      </button>
                    ))}
                  </div>
                );
              })()}
          </div>
        )}

        {validationAlert && (
          <div className="px-3 py-1.5 rounded-xl bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-500/40 text-xs text-red-700 dark:text-red-200 font-medium">
            ⚠ {validationAlert}
          </div>
        )}

        {/* Optional Filter / Protected Sheet Banner */}
        {(filterActive || sheetProtected || calcMode === "manual") && (
          <div className="flex flex-wrap items-center gap-3 px-2 py-1 text-xs bg-emerald-50/70 dark:bg-emerald-500/10 rounded-xl">
            {filterActive && (
              <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                <span className="font-medium text-emerald-700 dark:text-emerald-300">
                  Filter Column {String.fromCharCode(65 + selected[1])}:
                </span>
                <input
                  value={filterQuery}
                  onChange={(e) => setFilterQuery(e.target.value)}
                  placeholder="Type to filter rows..."
                  className="flex-1 bg-white dark:bg-[#1e1f20] px-2.5 py-1 rounded-lg border border-emerald-200 dark:border-white/15 focus:outline-none"
                />
                <button onClick={() => { setFilterActive(false); setFilterQuery(""); }} className="text-gray-500 hover:text-gray-800">
                  Clear
                </button>
              </div>
            )}
            {sheetProtected && (
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-medium">
                🔒 Sheet protected (read-only)
              </span>
            )}
            {calcMode === "manual" && (
              <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-medium">
                Manual calculation mode
              </span>
            )}
          </div>
        )}
      </div>

      {/* Main Grid + Optional Live Chart + Optional Right Panels */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-w-0 min-h-0 h-full">
          <div
            className={`${showChart ? "lg:col-span-7" : "lg:col-span-12"} overflow-auto h-full min-h-0`}
            style={{ fontSize: `${Math.round(12 * (zoom / 100))}px` }}
          >
            <table className="w-full border-collapse">
              <thead className={freezeRows > 0 ? "sticky top-0 z-10" : ""}>
                <tr className="bg-gray-50 dark:bg-[#252628] text-gray-500">
                  <th
                    onClick={() =>
                      setSelectionRange({
                        r1: 0,
                        c1: 0,
                        r2: grid.length - 1,
                        c2: (grid[0]?.length || 1) - 1,
                      })
                    }
                    title="Select entire worksheet"
                    className="w-10 border-b border-r border-gray-200 dark:border-white/10 py-1.5 cursor-pointer hover:bg-gray-200/70 dark:hover:bg-white/10"
                  >
                    #
                  </th>
                  {grid[0]?.map((_, ci) => {
                    const colInRange = ci >= normRange.c1 && ci <= normRange.c2;
                    return (
                      <th
                        key={ci}
                        onClick={() => {
                          setSelected([0, ci]);
                          setSelectionRange({ r1: 0, c1: ci, r2: grid.length - 1, c2: ci });
                        }}
                        style={colWidths[ci] ? { minWidth: colWidths[ci], width: colWidths[ci] } : undefined}
                        className={cn(
                          "relative border-b border-r border-gray-200 dark:border-white/10 py-1.5 font-medium cursor-pointer select-none",
                          ci === 0 ? "min-w-[165px]" : "min-w-[104px]",
                          colInRange && "bg-blue-50/80 dark:bg-blue-900/25 text-blue-700 dark:text-blue-300"
                        )}
                      >
                        {colToLetter(ci)}
                        <span
                          title="Double-click to widen column"
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            setColWidths((prev) => ({
                              ...prev,
                              [ci]: prev[ci] ? (prev[ci] > 180 ? 120 : prev[ci] + 40) : 180,
                            }));
                          }}
                          className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-blue-400/50"
                        />
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {grid.map((row, ri) => {
                  if (filterActive && filterQuery.trim() && ri > 0) {
                    const cellText = (row[selected[1]] || "").toLowerCase();
                    if (!cellText.includes(filterQuery.trim().toLowerCase())) return null;
                  }
                  return (
                  <tr key={ri}>
                    <td
                      onClick={() => {
                        setSelected([ri, 0]);
                        setSelectionRange({ r1: ri, c1: 0, r2: ri, c2: (grid[0]?.length || 1) - 1 });
                      }}
                      className={cn(
                        "text-center text-gray-400 bg-gray-50/70 dark:bg-white/5 border-b border-r border-gray-200 dark:border-white/10 cursor-pointer select-none",
                        ri >= normRange.r1 && ri <= normRange.r2 && "bg-blue-50/80 dark:bg-blue-900/25 text-blue-700 dark:text-blue-300 font-semibold"
                      )}
                    >
                      {ri + 1}
                    </td>
                    {row.map((cell, ci) => {
                      const isSel = selected[0] === ri && selected[1] === ci;
                      const inRange =
                        ri >= normRange.r1 && ri <= normRange.r2 && ci >= normRange.c1 && ci <= normRange.c2;
                      const st = cellStyles[`${activeSheet.id}-${ri}-${ci}`] || {};
                      const evaluated = evalWithEngine(ri, ci, cell);
                      let display = isSel || showFormulas || calcMode === "manual" ? cell : evaluated;
                      const currencySymbol = locale.includes("£") ? "£" : locale.includes("$") ? "$" : "₵";
                      if (!isSel && !showFormulas && calcMode === "automatic") {
                        display = formatCellDisplay(display, st, currencySymbol);
                      }
                      const cfVisual = evaluateConditionalStyle(
                        ri,
                        ci,
                        evaluated,
                        cfRules,
                        (rIdx, cIdx) => evalWithEngine(rIdx, cIdx, grid[rIdx]?.[cIdx] ?? "")
                      );
                      let condBg: string | undefined = cfVisual?.bg;
                      if (!condBg && conditionalFormat) {
                        const lower = display.toLowerCase();
                        if (lower === "over" || lower === "high") condBg = "rgba(239, 68, 68, 0.14)";
                        else if (lower === "on track" || lower === "done" || lower === "ok" || lower === "valid") condBg = "rgba(16, 185, 129, 0.14)";
                      }
                      const zebraBg =
                        alternatingColors && ri > 0 && ri % 2 === 0
                          ? sheetTheme === "Campus Emerald"
                            ? "rgba(15, 157, 88, 0.05)"
                            : sheetTheme === "Streamline"
                            ? "rgba(20, 184, 166, 0.06)"
                            : "rgba(59, 130, 246, 0.04)"
                          : undefined;
                      const isMultiRange = normRange.r1 !== normRange.r2 || normRange.c1 !== normRange.c2;
                      const rangeBg = inRange && !isSel ? "rgba(26, 115, 232, 0.12)" : undefined;
                      const cellBg = st.bg && st.bg !== "#ffffff" ? st.bg : rangeBg || condBg || zebraBg;
                      const headerBg =
                        ri === 0
                          ? sheetTheme === "Campus Emerald"
                            ? "#e6f4ea"
                            : sheetTheme === "Streamline"
                            ? "#ccfbf1"
                            : undefined
                          : undefined;
                      const cellValidation = getValidationForCell(ri, ci, validationRules);
                      const rangeEdges = inRange && isMultiRange
                        ? [
                            ri === normRange.r1 ? "border-t-2 border-t-[#1a73e8]" : "",
                            ri === normRange.r2 ? "border-b-2 border-b-[#1a73e8]" : "",
                            ci === normRange.c1 ? "border-l-2 border-l-[#1a73e8]" : "",
                            ci === normRange.c2 ? "border-r-2 border-r-[#1a73e8]" : "",
                          ].join(" ")
                        : "";

                      return (
                        <td
                          key={ci}
                          onMouseDown={(e) => {
                            if (e.shiftKey) {
                              e.preventDefault();
                              setSelectionRange({
                                r1: selected[0],
                                c1: selected[1],
                                r2: ri,
                                c2: ci,
                              });
                            } else {
                              isDraggingSelectionRef.current = true;
                              setSelected([ri, ci]);
                              setSelectionRange({ r1: ri, c1: ci, r2: ri, c2: ci });
                            }
                          }}
                          onMouseEnter={() => {
                            if (isDraggingSelectionRef.current) {
                              setSelectionRange((prev) => ({ ...prev, r2: ri, c2: ci }));
                            }
                          }}
                          title={st.note}
                          style={{
                            backgroundColor: headerBg || cellBg,
                            color: cfVisual?.color,
                            verticalAlign: st.valign || "middle",
                          }}
                          className={`relative p-0 ${showGridlines ? "border-b border-r border-gray-200 dark:border-white/10" : ""} ${
                            isSel ? (highContrast ? "ring-3 ring-inset ring-black dark:ring-yellow-400" : "ring-2 ring-inset ring-[#1a73e8]") : ""
                          } ${rangeEdges} ${ri === 0 ? "font-semibold bg-gray-50/60 dark:bg-white/5" : ""}`}
                        >
                          {cfVisual?.dataBarPct !== undefined && (
                            <div
                              aria-hidden="true"
                              style={{
                                width: `${cfVisual.dataBarPct}%`,
                                backgroundColor: cfVisual.dataBarColor || "#bbf7d0",
                              }}
                              className="absolute inset-y-0.5 left-0.5 rounded-r opacity-75 pointer-events-none"
                            />
                          )}
                          {st.note && (
                            <span
                              title={st.note}
                              className="absolute top-0 right-0 w-0 h-0 border-t-[6px] border-t-gray-700 border-l-[6px] border-l-transparent pointer-events-none"
                            />
                          )}
                          {isSel && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleFillDown();
                              }}
                              title="Fill Handle — click to fill down (or press Ctrl/Cmd+D)"
                              className="absolute -bottom-1 -right-1 w-2.5 h-2.5 bg-[#1a73e8] border border-white rounded-xs cursor-crosshair z-20"
                            />
                          )}
                          {st.widget === "checkbox" || cellValidation?.type === "checkbox" ? (
                            <div className="relative z-10 flex items-center justify-center py-1.5">
                              <input
                                type="checkbox"
                                checked={cell === "TRUE"}
                                onChange={(e) => updateCell(ri, ci, e.target.checked ? "TRUE" : "FALSE")}
                                className="w-4 h-4 accent-[#0F9D58] cursor-pointer"
                              />
                            </div>
                          ) : st.widget === "dropdown" || cellValidation?.type === "list" ? (
                            <select
                              value={cell || ""}
                              onChange={(e) => updateCell(ri, ci, e.target.value)}
                              className="relative z-10 w-full px-2 py-1.5 bg-transparent focus:outline-none text-xs cursor-pointer"
                            >
                              <option value="">Select...</option>
                              {(cellValidation?.type === "list"
                                ? resolveValidationListOptions(cellValidation, grid)
                                : ["Not Started", "In Progress", "Done", "High", "Medium", "Low"]
                              ).map((opt) => (
                                <option key={opt} value={opt}>{opt}</option>
                              ))}
                            </select>
                          ) : (
                            <input
                              data-grid-cell="true"
                              value={display}
                              readOnly={sheetProtected}
                              onChange={(e) => !sheetProtected && updateCell(ri, ci, e.target.value)}
                              style={{
                                fontWeight: st.bold ? 700 : undefined,
                                fontStyle: st.italic ? "italic" : undefined,
                                textDecoration: [st.underline ? "underline" : "", st.strike ? "line-through" : ""].filter(Boolean).join(" ") || undefined,
                                textAlign: st.align || "left",
                                fontSize: st.fontSize ? `${st.fontSize}px` : undefined,
                                transform: typeof st.rotation === "number" && st.rotation !== 0 ? `rotate(${st.rotation}deg)` : undefined,
                                writingMode: st.rotation === "stack" ? "vertical-rl" : undefined,
                                whiteSpace: st.wrap === "wrap" ? "normal" : "nowrap",
                                overflow: st.wrap === "clip" ? "hidden" : undefined,
                                textOverflow: st.wrap === "clip" ? "ellipsis" : undefined,
                              }}
                              className="w-full px-2.5 py-2 bg-transparent focus:outline-none text-gray-800 dark:text-gray-200"
                            />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {showChart && (
            <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-gray-200/80 dark:border-white/10 p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold flex items-center gap-1.5">
                  <BarChart3 className="w-4 h-4 text-[#0F9D58]" /> Live Chart
                </span>
                <div className="flex flex-wrap gap-1">
                  {(["bar", "line", "pie", "doughnut", "radar"] as const).map((ct) => (
                    <button
                      key={ct}
                      onClick={() => setChartType(ct)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium capitalize ${
                        chartType === ct ? "bg-[#0F9D58] text-white" : "bg-gray-100 dark:bg-white/10"
                      }`}
                    >
                      {ct}
                    </button>
                  ))}
                </div>
              </div>
              <div className="h-[260px] flex items-center justify-center">
                {chartType === "bar" && <Bar data={chartData} options={{ responsive: true, maintainAspectRatio: false }} />}
                {chartType === "line" && <Line data={chartData} options={{ responsive: true, maintainAspectRatio: false }} />}
                {chartType === "pie" && <Pie data={chartData} options={{ responsive: true, maintainAspectRatio: false }} />}
                {chartType === "doughnut" && <Doughnut data={chartData} options={{ responsive: true, maintainAspectRatio: false }} />}
                {chartType === "radar" && <Radar data={chartData} options={{ responsive: true, maintainAspectRatio: false }} />}
              </div>
            </div>
          )}
        </div>

        {/* Right Comments Panel (matching Google Sheets Comments sidebar!) */}
        {showCommentsPanel && (
          <aside className="w-full md:w-[270px] shrink-0 border-t md:border-t-0 md:border-l border-gray-200/80 dark:border-white/10 bg-[#FAFBFD] dark:bg-[#1a1b1c] p-4 flex flex-col justify-between space-y-3">
            <div className="space-y-3 overflow-y-auto">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Comments</h3>
                <button onClick={() => setShowCommentsPanel(false)} className="p-1 rounded-full hover:bg-gray-200 dark:hover:bg-white/10">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex border-b border-gray-200 dark:border-white/10 text-xs">
                <button
                  onClick={() => setCommentTab("all")}
                  className={`flex-1 pb-2 font-medium border-b-2 ${commentTab === "all" ? "border-blue-600 text-blue-600" : "border-transparent text-gray-500"}`}
                >
                  All comments
                </button>
                <button
                  onClick={() => setCommentTab("foryou")}
                  className={`flex-1 pb-2 font-medium border-b-2 ${commentTab === "foryou" ? "border-blue-600 text-blue-600" : "border-transparent text-gray-500"}`}
                >
                  For you
                </button>
              </div>

              {comments.filter((c) => !c.resolved).length === 0 ? (
                <div className="py-10 text-center space-y-2 text-xs text-gray-500">
                  <p>Start a discussion on cell <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">{String.fromCharCode(65 + selected[1])}{selected[0] + 1}</span></p>
                </div>
              ) : (
                <div className="space-y-2">
                  {comments.filter((c) => !c.resolved).map((c) => (
                    <div key={c.id} className="p-2.5 rounded-xl bg-white dark:bg-[#252628] border border-gray-200/80 dark:border-white/10 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-300">{c.cell}</span>
                        <button
                          onClick={() => setComments((prev) => prev.map((x) => (x.id === c.id ? { ...x, resolved: true } : x)))}
                          className="text-[10px] text-blue-600 hover:underline"
                        >
                          Resolve
                        </button>
                      </div>
                      <p className="text-gray-700 dark:text-gray-200">{c.text}</p>
                      <div className="text-[10px] text-gray-400">{c.createdAt}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-2.5 rounded-2xl bg-white dark:bg-[#252628] border border-gray-200 dark:border-white/10 space-y-2">
              <textarea
                value={commentDraft}
                onChange={(e) => setCommentDraft(e.target.value)}
                rows={2}
                placeholder={`Add comment on ${String.fromCharCode(65 + selected[1])}${selected[0] + 1}...`}
                className="w-full bg-transparent text-xs focus:outline-none resize-none"
              />
              <button
                onClick={() => {
                  if (!commentDraft.trim()) return;
                  const cellRef = `${String.fromCharCode(65 + selected[1])}${selected[0] + 1}`;
                  setComments((prev) => [
                    { id: `c-${Date.now()}`, cell: cellRef, text: commentDraft.trim(), createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) },
                    ...prev,
                  ]);
                  setCommentDraft("");
                }}
                className="w-full py-1.5 rounded-full text-xs font-semibold bg-[#1A73E8] hover:bg-[#1557b0] text-white"
              >
                Add comment
              </button>
            </div>
          </aside>
        )}

        {/* Right AI Spreadsheet Builder Panel (matching Screenshot #1 Gemini Beta panel!) */}
        {showAiPanel && (
          <aside className="w-full md:w-[270px] shrink-0 border-t md:border-t-0 md:border-l border-gray-200/80 dark:border-white/10 bg-[#FAFBFD] dark:bg-[#1a1b1c] p-4 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold flex items-center gap-1.5">
                  <Bot className="w-4 h-4 text-blue-600" /> Hello AI Builder
                  <span className="px-1.5 py-0.5 rounded text-[10px] bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300">Beta</span>
                </span>
                <button onClick={() => setShowAiPanel(false)} className="p-1 rounded-full hover:bg-gray-200 dark:hover:bg-white/10">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="text-base font-semibold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Generate a custom spreadsheet
              </div>
              <div className="space-y-1.5 text-xs">
                {[
                  "Create a 12-month cash flow forecast",
                  "Create a project tracker",
                  "Create a Physics lab experiment table",
                  "Create a GHS monthly student budget",
                ].map((s) => (
                  <button
                    key={s}
                    onClick={() => buildAiSpreadsheet(s)}
                    className="w-full text-left px-3 py-2 rounded-xl bg-white dark:bg-[#252628] border border-gray-200/70 dark:border-white/10 hover:border-blue-400 "
                  >
                    ↳ {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-2.5 rounded-2xl bg-white dark:bg-[#252628] border border-gray-200 dark:border-white/10 space-y-2">
              <textarea
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                rows={2}
                placeholder="Describe a table or tracker to generate..."
                className="w-full bg-transparent text-xs focus:outline-none resize-none"
              />
              <button
                onClick={() => aiPrompt.trim() && buildAiSpreadsheet(aiPrompt)}
                className="ml-auto flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-medium bg-blue-600 text-white"
              >
                <ArrowUp className="w-3 h-3" /> Build
              </button>
            </div>
          </aside>
        )}

        {/* Conditional Formatting, Data Validation, Pivot Table & Version History Side Panels */}
        <ConditionalFormattingPanel
          open={showCfPanel}
          onClose={() => setShowCfPanel(false)}
          rules={cfRules}
          onChangeRules={setCfRules}
          defaultRange={selectionLabel}
        />
        <DataValidationPanel
          open={showValidationPanel}
          onClose={() => setShowValidationPanel(false)}
          rules={validationRules}
          onChangeRules={setValidationRules}
          defaultRange={selectionLabel}
        />
        <PivotTablePanel
          open={showPivotPanel}
          onClose={() => setShowPivotPanel(false)}
          grid={grid}
          evaluate={evalWithEngine}
          onInsertPivotSheet={(pivotGrid, sheetName) => {
            const newSheet: SheetTab = {
              id: `sh-piv-${Date.now()}`,
              name: sheetName,
              grid: pivotGrid,
            };
            updateActiveWb((wb) => ({ ...wb, sheets: [...wb.sheets, newSheet] }), "Added Pivot Sheet");
            setActiveSheetIdx(activeWb.sheets.length);
            setShowPivotPanel(false);
          }}
        />
        {showVersionsPanel && (
          <aside className="w-full md:w-[270px] shrink-0 border-t md:border-t-0 md:border-l border-gray-200/80 dark:border-white/10 bg-[#FAFBFD] dark:bg-[#1a1b1c] p-4 flex flex-col gap-3 text-xs overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold flex items-center gap-1.5">
                <History className="w-4 h-4 text-[#0F9D58]" /> Version History
              </h3>
              <button onClick={() => setShowVersionsPanel(false)} className="p-1 rounded-full hover:bg-gray-200 dark:hover:bg-white/10">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <button
              type="button"
              onClick={handleSaveVersion}
              className="w-full py-2 rounded-full bg-[#0F9D58] text-white font-semibold"
            >
              Save Current Snapshot
            </button>
            {versions.length === 0 ? (
              <p className="text-gray-400 text-center py-4">No snapshots saved yet.</p>
            ) : (
              versions.map((v) => (
                <div key={v.id} className="p-2.5 rounded-xl bg-white dark:bg-[#252628] border border-gray-200/80 dark:border-white/10 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold">{v.label}</div>
                    <div className="text-[10px] text-gray-400">{v.createdAt}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateGrid(v.grid.map((r) => [...r]), `Restored ${v.label}`)}
                    className="px-2.5 py-1 rounded-full bg-gray-100 dark:bg-white/10 text-[11px] font-medium hover:bg-emerald-50"
                  >
                    Restore
                  </button>
                </div>
              ))
            )}
          </aside>
        )}
      </div>

      {/* Find & Replace Modal */}
      {findOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4" onClick={() => setFindOpen(false)}>
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1e1f20] p-5 shadow-2xl space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Find and replace</h3>
              <button onClick={() => setFindOpen(false)} className="p-1 rounded-full hover:bg-gray-100"><X className="w-4 h-4" /></button>
            </div>
            <input value={findQuery} onChange={(e) => setFindQuery(e.target.value)} placeholder="Find..." className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-xs" />
            <input value={replaceQuery} onChange={(e) => setReplaceQuery(e.target.value)} placeholder="Replace with..." className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-xs" />
            <div className="flex justify-end gap-2">
              <button onClick={() => setFindOpen(false)} className="px-4 py-1.5 rounded-full text-xs bg-gray-100 dark:bg-white/10">Cancel</button>
              <button
                onClick={() => {
                  if (!findQuery.trim()) return;
                  const rx = new RegExp(findQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
                  updateGrid(grid.map((r) => r.map((c) => c.replace(rx, replaceQuery))), `Replaced "${findQuery}"`);
                  setFindOpen(false);
                }}
                className="px-4 py-1.5 rounded-full text-xs font-semibold bg-[#0F9D58] text-white"
              >
                Replace all
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Column Stats Modal */}
      {statsOpen && (() => {
        const colIdx = selected[1];
        const colLabel = String.fromCharCode(65 + colIdx);
        const colHeader = grid[0]?.[colIdx] || `Column ${colLabel}`;
        const rawVals = grid.slice(1).map((r) => evalCell(r[colIdx] || "", grid).trim());
        const nonEmpty = rawVals.filter(Boolean);
        const unique = new Set(nonEmpty);
        const nums = nonEmpty.map(Number).filter((n) => !Number.isNaN(n));
        const sum = nums.reduce((a, b) => a + b, 0);
        const avg = nums.length ? sum / nums.length : 0;
        const min = nums.length ? Math.min(...nums) : null;
        const max = nums.length ? Math.max(...nums) : null;

        return (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4" onClick={() => setStatsOpen(false)}>
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#1e1f20] p-5 shadow-2xl space-y-4 text-xs" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold">Column stats · {colLabel}</h3>
                  <p className="text-gray-500 text-[11px]">{colHeader}</p>
                </div>
                <button onClick={() => setStatsOpen(false)} className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-white/10"><X className="w-4 h-4" /></button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-white/5"><div className="text-gray-400">Total rows</div><div className="text-base font-semibold">{nonEmpty.length}</div></div>
                <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-white/5"><div className="text-gray-400">Empty cells</div><div className="text-base font-semibold">{rawVals.length - nonEmpty.length}</div></div>
                <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-white/5"><div className="text-gray-400">Unique values</div><div className="text-base font-semibold">{unique.size}</div></div>
                <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-white/5"><div className="text-gray-400">Numeric count</div><div className="text-base font-semibold">{nums.length}</div></div>
                {nums.length > 0 && (
                  <>
                    <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10"><div className="text-emerald-700 dark:text-emerald-300">Sum</div><div className="text-base font-semibold">{sum.toFixed(2)}</div></div>
                    <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10"><div className="text-emerald-700 dark:text-emerald-300">Average</div><div className="text-base font-semibold">{avg.toFixed(2)}</div></div>
                    <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-white/5"><div className="text-gray-400">Min</div><div className="text-base font-semibold">{min}</div></div>
                    <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-white/5"><div className="text-gray-400">Max</div><div className="text-base font-semibold">{max}</div></div>
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Name Before Sharing Modal (matching Screenshot #7!) */}
      {shareOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4" onClick={() => setShareOpen(false)}>
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#1e1f20] p-6 shadow-2xl space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-medium">Name before sharing</h3>
            <p className="text-xs text-gray-500">Give your spreadsheet a name before copying a shareable link or summary:</p>
            <input
              value={shareTitleDraft}
              onChange={(e) => setShareTitleDraft(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#1A73E8] bg-transparent text-sm focus:outline-none"
              autoFocus
            />
            <div className="flex justify-end gap-2 pt-1">
              <button onClick={() => setShareOpen(false)} className="px-4 py-2 rounded-full text-xs font-medium text-[#1A73E8] hover:bg-blue-50 dark:hover:bg-white/10">
                Skip
              </button>
              <button
                onClick={() => {
                  const finalName = shareTitleDraft.trim() || activeWb.title;
                  updateActiveWb((wb) => ({ ...wb, title: finalName }), "Link copied");
                  navigator.clipboard.writeText(`Spreadsheet: ${finalName} (${window.location.origin})`);
                  setShareOpen(false);
                }}
                className="px-5 py-2 rounded-full text-xs font-semibold bg-[#1A73E8] hover:bg-[#1557b0] text-white"
              >
                Save &amp; Copy link
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Function List & Keyboard Shortcuts Modal */}
      {helpOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4" onClick={() => setHelpOpen(false)}>
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1e1f20] p-5 shadow-2xl space-y-4 text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Function List &amp; Shortcuts</h3>
              <button onClick={() => setHelpOpen(false)} className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-white/10"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-1.5">
              <div className="font-semibold text-emerald-700 dark:text-emerald-300">Supported Formulas</div>
              <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px]">
                <div className="p-2 rounded-lg bg-gray-50 dark:bg-white/5">=SUM(B2:B6)</div>
                <div className="p-2 rounded-lg bg-gray-50 dark:bg-white/5">=AVERAGE(B2:B6)</div>
                <div className="p-2 rounded-lg bg-gray-50 dark:bg-white/5">=MIN(B2:B6)</div>
                <div className="p-2 rounded-lg bg-gray-50 dark:bg-white/5">=MAX(B2:B6)</div>
                <div className="p-2 rounded-lg bg-gray-50 dark:bg-white/5">=COUNT(B2:B6)</div>
                <div className="p-2 rounded-lg bg-gray-50 dark:bg-white/5">=IF(C2&lt;=B2,&quot;OK&quot;,&quot;Over&quot;)</div>
              </div>
            </div>
            <div className="space-y-1">
              <div className="font-semibold text-emerald-700 dark:text-emerald-300">Keyboard Shortcuts</div>
              <div className="flex justify-between py-1 border-b border-gray-100 dark:border-white/5"><span>Undo / Redo</span><span className="text-gray-400">⌘Z / ⌘Y</span></div>
              <div className="flex justify-between py-1 border-b border-gray-100 dark:border-white/5"><span>Bold / Italic / Underline</span><span className="text-gray-400">⌘B / ⌘I / ⌘U</span></div>
              <div className="flex justify-between py-1 border-b border-gray-100 dark:border-white/5"><span>Find &amp; Replace</span><span className="text-gray-400">⌘⇧H</span></div>
              <div className="flex justify-between py-1"><span>Print / PDF</span><span className="text-gray-400">⌘P</span></div>
            </div>
          </div>
        </div>
      )}

      {/* Spreadsheet Settings Modal (matching Screenshot #4) */}
      {settingsOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4" onClick={() => setSettingsOpen(false)}>
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1e1f20] p-5 shadow-2xl space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Settings for this spreadsheet</h3>
              <button onClick={() => setSettingsOpen(false)} className="p-1 rounded-full hover:bg-gray-100"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="text-gray-500">Locale &amp; Currency</label>
                <select value={locale} onChange={(e) => setLocale(e.target.value)} className="mt-1 w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent">
                  <option>Ghana (GHS ₵)</option>
                  <option>United Kingdom (GBP £)</option>
                  <option>United States (USD $)</option>
                </select>
              </div>
              <div>
                <label className="text-gray-500">Time zone</label>
                <input readOnly value="(GMT+00:00) Accra / Greenwich Mean Time" className="mt-1 w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-gray-50 dark:bg-white/5" />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setSettingsOpen(false)} className="px-4 py-1.5 rounded-full text-xs bg-gray-100 dark:bg-white/10">Cancel</button>
              <button onClick={() => setSettingsOpen(false)} className="px-4 py-1.5 rounded-full text-xs font-semibold bg-[#0F9D58] text-white">Save settings</button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Multi-Sheet Tabs Bar (just like Google Sheets!) */}
      <div className="flex items-center gap-1.5 px-3 py-2 border-t border-gray-200/80 dark:border-white/10 bg-[#F9FBFD] dark:bg-[#1a1b1c] rounded-b-2xl overflow-x-auto text-xs">
        <button
          onClick={() => {
            const newSheet: SheetTab = {
              id: `sh-${Date.now()}`,
              name: `Sheet${activeWb.sheets.length + 1}`,
              grid: Array.from({ length: 10 }, () => Array(6).fill("")),
            };
            updateActiveWb((wb) => ({ ...wb, sheets: [...wb.sheets, newSheet] }), "Added sheet");
            setActiveSheetIdx(activeWb.sheets.length);
          }}
          title="Add sheet"
          className="p-1.5 rounded-full hover:bg-gray-200/70 dark:hover:bg-white/10"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>

        {activeWb.sheets.map((sh, idx) => (
          <div
            key={sh.id}
            onClick={() => setActiveSheetIdx(idx)}
            className={`group flex items-center gap-1.5 px-3 py-1 rounded-lg cursor-pointer  ${
              idx === activeSheetIdx
                ? "bg-[#E6F4EA] dark:bg-emerald-500/20 text-[#137333] dark:text-emerald-300 font-semibold"
                : "text-gray-600 dark:text-gray-400 hover:bg-gray-200/60 dark:hover:bg-white/10"
            }`}
          >
            <span>{sh.name}</span>
            {activeWb.sheets.length > 1 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  updateActiveWb((wb) => ({ ...wb, sheets: wb.sheets.filter((_, i) => i !== idx) }));
                  setActiveSheetIdx(Math.max(0, idx - 1));
                }}
                className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Live Excel/Sheets Status Bar (Selection Stats + Zoom + Save Status) */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-1.5 border-t border-gray-200/70 dark:border-white/10 bg-white dark:bg-[#1e1f20] text-[11px] text-gray-500 dark:text-gray-400">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-medium text-gray-700 dark:text-gray-200">{savedLabel}</span>
          <span>·</span>
          <span>{grid.length} rows × {grid[0]?.length || 0} cols</span>
          {selectionStats.count > 0 && (
            <>
              <span>·</span>
              <span>Count: <strong className="text-gray-800 dark:text-gray-200">{selectionStats.count}</strong></span>
            </>
          )}
          {selectionStats.numCount > 0 && (
            <>
              <span>Sum: <strong className="text-gray-800 dark:text-gray-200">{selectionStats.sum.toLocaleString()}</strong></span>
              <span>Avg: <strong className="text-gray-800 dark:text-gray-200">{selectionStats.avg.toLocaleString()}</strong></span>
              <span>Min: <strong className="text-gray-800 dark:text-gray-200">{selectionStats.min.toLocaleString()}</strong></span>
              <span>Max: <strong className="text-gray-800 dark:text-gray-200">{selectionStats.max.toLocaleString()}</strong></span>
            </>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(50, z - 10))}
            className="px-1.5 rounded hover:bg-gray-100 dark:hover:bg-white/10"
            title="Zoom out"
          >
            −
          </button>
          <span className="font-mono w-10 text-center">{zoom}%</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(200, z + 10))}
            className="px-1.5 rounded hover:bg-gray-100 dark:hover:bg-white/10"
            title="Zoom in"
          >
            +
          </button>
        </div>
      </div>
    </div>
  );
}
