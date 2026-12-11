"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  FilePlus2,
  FileSpreadsheet,
  Upload,
  Copy,
  Share2,
  Download,
  Pencil,
  Trash2,
  Settings,
  Printer,
  Undo2,
  Redo2,
  Scissors,
  Clipboard,
  Search,
  Eye,
  Maximize2,
  Plus,
  BarChart3,
  Sigma,
  ArrowUpDown,
  Bot,
  ChevronRight,
  Check,
  CheckCircle2,
  HelpCircle,
  MessageSquare,
  Lock,
  ChevronDown,
  Link2,
} from "lucide-react";

export type SheetNumberFormat =
  | "automatic"
  | "plain"
  | "number"
  | "percent"
  | "scientific"
  | "accounting"
  | "financial"
  | "currency"
  | "currency-rounded"
  | "date"
  | "time"
  | "datetime"
  | "duration";

export type SheetFormatAction =
  | "bold"
  | "italic"
  | "underline"
  | "strike"
  | "align-left"
  | "align-center"
  | "align-right"
  | "valign-top"
  | "valign-middle"
  | "valign-bottom"
  | "wrap-overflow"
  | "wrap-wrap"
  | "wrap-clip"
  | "rot-none"
  | "rot-tilt-up"
  | "rot-tilt-down"
  | "rot-stack"
  | "rot-up"
  | "rot-down"
  | "rot-custom"
  | "chip-default"
  | "chip-surname"
  | "chip-email"
  | "clear";

interface SheetsNavbarProps {
  title: string;
  onTitleChange: (t: string) => void;
  savedLabel: string;
  selectedRow: number;
  selectedCol: number;
  onOpenHome: () => void;
  onNewSheet: () => void;
  onImportFile: (f: File) => void;
  onMakeCopy: () => void;
  onDownloadXlsx: () => void;
  onDownloadCsv: () => void;
  onDownloadTsv: () => void;
  onDownloadHtml: () => void;
  onDeleteWorkbook: () => void;
  onOpenSettings: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onCutCell: () => void;
  onCopyCell: () => void;
  onPasteCell: (mode: "all" | "values" | "formula") => void;
  onDeleteValues: () => void;
  onDeleteRow: () => void;
  onDeleteCol: () => void;
  onOpenFindReplace: () => void;
  showFormulaBar: boolean;
  onToggleFormulaBar: () => void;
  showGridlines: boolean;
  onToggleGridlines: () => void;
  showFormulas: boolean;
  onToggleShowFormulas: () => void;
  freezeRows: number;
  onSetFreezeRows: (n: number) => void;
  zoom: number;
  onZoomChange: (z: number) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onInsertRowAbove: () => void;
  onInsertRowBelow: () => void;
  onInsertColLeft: () => void;
  onInsertColRight: () => void;
  onAddSheetTab: () => void;
  onToggleChart: () => void;
  onInsertFunction: (fn: "SUM" | "AVERAGE" | "MIN" | "MAX" | "COUNT" | "IF") => void;
  onInsertCheckbox: () => void;
  onInsertDropdown: () => void;
  onInsertEmoji: (emoji: string) => void;
  onInsertSmartChip: (chip: string) => void;
  onInsertNote: () => void;
  onFormatCell: (kind: SheetFormatAction) => void;
  activeNumberFormat?: SheetNumberFormat;
  onSetNumberFormat: (fmt: SheetNumberFormat) => void;
  activeFontSize?: number;
  onSetFontSize: (size: number) => void;
  alternatingColors: boolean;
  onToggleAlternatingColors: () => void;
  conditionalFormat: boolean;
  onToggleConditionalFormat: () => void;
  sheetTheme: string;
  onSelectTheme: (t: string) => void;
  onSortAsc: () => void;
  onSortDesc: () => void;
  filterActive: boolean;
  onToggleFilter: () => void;
  onGroupByCol: () => void;
  sheetProtected: boolean;
  onToggleProtectSheet: () => void;
  onRandomiseRange: () => void;
  onOpenColumnStats: () => void;
  onRemoveDuplicates: () => void;
  onTrimWhitespace: () => void;
  onSplitTextToColumns: () => void;
  onCreateFormSheet: () => void;
  onSpellCheck: () => void;
  calcMode: "automatic" | "manual";
  onSetCalcMode: (m: "automatic" | "manual") => void;
  suggestions: { autocomplete: boolean; formulas: boolean; corrections: boolean; dropdowns: boolean };
  onToggleSuggestion: (k: "autocomplete" | "formulas" | "corrections" | "dropdowns") => void;
  highContrast: boolean;
  onToggleHighContrast: () => void;
  showCommentsPanel: boolean;
  onToggleCommentsPanel: () => void;
  commentCount: number;
  onOpenShareModal: () => void;
  onOpenFunctionHelp: () => void;
  showAiPanel: boolean;
  onToggleAiPanel: () => void;
}

export function SheetsNavbar(props: SheetsNavbarProps) {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [subMenu, setSubMenu] = useState<string | null>(null);
  const navRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
        setSubMenu(null);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const close = () => {
    setOpenMenu(null);
    setSubMenu(null);
  };

  const colLetter = String.fromCharCode(65 + props.selectedCol);
  const menus = [
    "File",
    "Edit",
    "View",
    "Insert",
    "Format",
    "Data",
    "Tools",
    "Hello AI",
    "Extensions",
    "Help",
  ] as const;

  return (
    <nav ref={navRef} className="relative z-40 flex items-center justify-between gap-3 print:hidden">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex flex-col min-w-0">
          <div className="flex flex-wrap items-center gap-0.5 text-[12.5px]">
            {menus.map((m) => (
              <div key={m} className="relative">
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setOpenMenu(openMenu === m ? null : m);
                    setSubMenu(null);
                  }}
                  className={`py-0.5 px-2 rounded-sm  ${
                    openMenu === m
                      ? "bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300"
                      : "hover:bg-gray-200/70 dark:hover:bg-white/10"
                  }`}
                >
                  {m}
                </button>

                {/* FILE */}
                {openMenu === "File" && m === "File" && (
                  <Panel>
                    <Item icon={<FilePlus2 className="w-3.5 h-3.5" />} label="New spreadsheet" onClick={() => { props.onNewSheet(); close(); }} />
                    <label className="w-full flex items-center justify-between gap-2 px-3 py-1.5 hover:bg-gray-100 dark:hover:bg-white/10 cursor-pointer">
                      <span className="flex items-center gap-2"><Upload className="w-3.5 h-3.5 text-gray-500" /><span>Import (.xlsx / .csv)</span></span>
                      <input type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={(e) => { if (e.target.files?.[0]) props.onImportFile(e.target.files[0]); close(); }} />
                    </label>
                    <Item icon={<Copy className="w-3.5 h-3.5" />} label="Make a copy" onClick={() => { props.onMakeCopy(); close(); }} />
                    <Sep />
                    <div className="relative" onMouseEnter={() => setSubMenu("dl")}>
                      <Item
                        icon={<Download className="w-3.5 h-3.5" />}
                        label="Download"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "dl" ? null : "dl")}
                      />
                      {subMenu === "dl" && (
                        <SubPanel>
                          <Item label="Microsoft Excel (.xlsx)" onClick={() => { props.onDownloadXlsx(); close(); }} />
                          <Item label="PDF (.pdf)" onClick={() => { window.print(); close(); }} />
                          <Item label="Web page (.html)" onClick={() => { props.onDownloadHtml(); close(); }} />
                          <Item label="Comma-separated values (.csv)" onClick={() => { props.onDownloadCsv(); close(); }} />
                          <Item label="Tab-separated values (.tsv)" onClick={() => { props.onDownloadTsv(); close(); }} />
                        </SubPanel>
                      )}
                    </div>
                    <Item
                      icon={<Share2 className="w-3.5 h-3.5" />}
                      label="Share (Copy summary)"
                      onClick={() => {
                        navigator.clipboard.writeText(`Spreadsheet: ${props.title} (Hello Ghana Sheets)`);
                        close();
                      }}
                    />
                    <Sep />
                    <Item icon={<Pencil className="w-3.5 h-3.5" />} label="Rename" onClick={() => { titleRef.current?.focus(); titleRef.current?.select(); close(); }} />
                    <Item icon={<Trash2 className="w-3.5 h-3.5 text-red-500" />} label="Move to bin" onClick={() => { props.onDeleteWorkbook(); close(); }} />
                    <Sep />
                    <Item icon={<Settings className="w-3.5 h-3.5" />} label="Settings" onClick={() => { props.onOpenSettings(); close(); }} />
                    <Item icon={<Printer className="w-3.5 h-3.5" />} label="Print" shortcut="⌘P" onClick={() => { window.print(); close(); }} />
                  </Panel>
                )}

                {/* EDIT */}
                {openMenu === "Edit" && m === "Edit" && (
                  <Panel>
                    <Item icon={<Undo2 className="w-3.5 h-3.5" />} label="Undo" shortcut="⌘Z" onClick={() => { props.onUndo(); close(); }} />
                    <Item icon={<Redo2 className="w-3.5 h-3.5" />} label="Redo" shortcut="⌘Y" onClick={() => { props.onRedo(); close(); }} />
                    <Sep />
                    <Item icon={<Scissors className="w-3.5 h-3.5" />} label="Cut" shortcut="⌘X" onClick={() => { props.onCutCell(); close(); }} />
                    <Item icon={<Copy className="w-3.5 h-3.5" />} label="Copy" shortcut="⌘C" onClick={() => { props.onCopyCell(); close(); }} />
                    <Item icon={<Clipboard className="w-3.5 h-3.5" />} label="Paste" shortcut="⌘V" onClick={() => { props.onPasteCell("all"); close(); }} />
                    <div className="relative" onMouseEnter={() => setSubMenu("ps")}>
                      <Item
                        icon={<Clipboard className="w-3.5 h-3.5" />}
                        label="Paste special"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "ps" ? null : "ps")}
                      />
                      {subMenu === "ps" && (
                        <SubPanel>
                          <Item label="Values only" shortcut="⌘⇧V" onClick={() => { props.onPasteCell("values"); close(); }} />
                          <Item label="Formula only" onClick={() => { props.onPasteCell("formula"); close(); }} />
                        </SubPanel>
                      )}
                    </div>
                    <Sep />
                    <div className="relative" onMouseEnter={() => setSubMenu("del")}>
                      <Item
                        icon={<Trash2 className="w-3.5 h-3.5 text-red-500" />}
                        label="Delete"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "del" ? null : "del")}
                      />
                      {subMenu === "del" && (
                        <SubPanel>
                          <Item label="Values" onClick={() => { props.onDeleteValues(); close(); }} />
                          <Item label={`Row ${props.selectedRow + 1}`} onClick={() => { props.onDeleteRow(); close(); }} />
                          <Item label={`Column ${colLetter}`} onClick={() => { props.onDeleteCol(); close(); }} />
                        </SubPanel>
                      )}
                    </div>
                    <Sep />
                    <Item icon={<Search className="w-3.5 h-3.5" />} label="Find and replace" shortcut="⌘⇧H" onClick={() => { props.onOpenFindReplace(); close(); }} />
                  </Panel>
                )}

                {/* VIEW (matching Freeze, Zoom, Show screenshots!) */}
                {openMenu === "View" && m === "View" && (
                  <Panel>
                    <div className="relative" onMouseEnter={() => setSubMenu("show")}>
                      <Item
                        icon={<Eye className="w-3.5 h-3.5" />}
                        label="Show"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "show" ? null : "show")}
                      />
                      {subMenu === "show" && (
                        <SubPanel>
                          <Item label="Formula bar" checked={props.showFormulaBar} onClick={() => { props.onToggleFormulaBar(); close(); }} />
                          <Item label="Gridlines" checked={props.showGridlines} onClick={() => { props.onToggleGridlines(); close(); }} />
                          <Item label="Formulae (raw)" checked={props.showFormulas} onClick={() => { props.onToggleShowFormulas(); close(); }} />
                        </SubPanel>
                      )}
                    </div>

                    <div className="relative" onMouseEnter={() => setSubMenu("freeze")}>
                      <Item
                        label="Freeze"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "freeze" ? null : "freeze")}
                      />
                      {subMenu === "freeze" && (
                        <SubPanel>
                          <Item label="No rows" checked={props.freezeRows === 0} onClick={() => { props.onSetFreezeRows(0); close(); }} />
                          <Item label="1 row" checked={props.freezeRows === 1} onClick={() => { props.onSetFreezeRows(1); close(); }} />
                          <Item label="2 rows" checked={props.freezeRows === 2} onClick={() => { props.onSetFreezeRows(2); close(); }} />
                        </SubPanel>
                      )}
                    </div>

                    <Sep />

                    <div className="relative" onMouseEnter={() => setSubMenu("zoom")}>
                      <Item
                        label="Zoom"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "zoom" ? null : "zoom")}
                      />
                      {subMenu === "zoom" && (
                        <SubPanel>
                          {[75, 90, 100, 125, 150].map((z) => (
                            <Item key={z} label={`${z}%`} checked={props.zoom === z} onClick={() => { props.onZoomChange(z); close(); }} />
                          ))}
                        </SubPanel>
                      )}
                    </div>

                    <Item icon={<Maximize2 className="w-3.5 h-3.5" />} label={props.isFullscreen ? "Exit full screen" : "Full screen"} onClick={() => { props.onToggleFullscreen(); close(); }} />
                  </Panel>
                )}

                {/* INSERT (matching Rows, Columns, Sheet, Table, Chart, Function, Tick box, Drop-down, Emoji, Smart chips, Note!) */}
                {openMenu === "Insert" && m === "Insert" && (
                  <Panel>
                    <div className="relative" onMouseEnter={() => setSubMenu("ins-rows")}>
                      <Item icon={<Plus className="w-3.5 h-3.5" />} label="Rows" trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />} onClick={() => setSubMenu(subMenu === "ins-rows" ? null : "ins-rows")} />
                      {subMenu === "ins-rows" && (
                        <SubPanel>
                          <Item label="Insert 1 row above" onClick={() => { props.onInsertRowAbove(); close(); }} />
                          <Item label="Insert 1 row below" onClick={() => { props.onInsertRowBelow(); close(); }} />
                        </SubPanel>
                      )}
                    </div>
                    <div className="relative" onMouseEnter={() => setSubMenu("ins-cols")}>
                      <Item icon={<Plus className="w-3.5 h-3.5" />} label="Columns" trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />} onClick={() => setSubMenu(subMenu === "ins-cols" ? null : "ins-cols")} />
                      {subMenu === "ins-cols" && (
                        <SubPanel>
                          <Item label="Insert 1 column left" onClick={() => { props.onInsertColLeft(); close(); }} />
                          <Item label="Insert 1 column right" onClick={() => { props.onInsertColRight(); close(); }} />
                        </SubPanel>
                      )}
                    </div>
                    <Item icon={<FilePlus2 className="w-3.5 h-3.5" />} label="Sheet" shortcut="⇧F11" onClick={() => { props.onAddSheetTab(); close(); }} />
                    <Sep />
                    <Item icon={<Bot className="w-3.5 h-3.5 text-blue-600" />} label="Generate a table (AI)" onClick={() => { props.onToggleAiPanel(); close(); }} />
                    <Item icon={<BarChart3 className="w-3.5 h-3.5" />} label="Chart" onClick={() => { props.onToggleChart(); close(); }} />
                    <div className="relative" onMouseEnter={() => setSubMenu("fn")}>
                      <Item
                        icon={<Sigma className="w-3.5 h-3.5" />}
                        label="Function"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "fn" ? null : "fn")}
                      />
                      {subMenu === "fn" && (
                        <SubPanel>
                          {(["SUM", "AVERAGE", "COUNT", "MAX", "MIN", "IF"] as const).map((fn) => (
                            <Item key={fn} label={fn} onClick={() => { props.onInsertFunction(fn); close(); }} />
                          ))}
                        </SubPanel>
                      )}
                    </div>
                    <Sep />
                    <Item label="☑ Tick box (Checkbox)" onClick={() => { props.onInsertCheckbox(); close(); }} />
                    <Item label="▾ Drop-down (Status)" onClick={() => { props.onInsertDropdown(); close(); }} />
                    <div className="relative" onMouseEnter={() => setSubMenu("emoji")}>
                      <Item label="☺ Emoji" trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />} onClick={() => setSubMenu(subMenu === "emoji" ? null : "emoji")} />
                      {subMenu === "emoji" && (
                        <SubPanel>
                          <div className="flex flex-wrap gap-1 p-2">
                            {["✅", "❌", "⭐", "🔥", "📌", "📊", "🎓", "₵"].map((em) => (
                              <button key={em} onMouseDown={(e) => e.preventDefault()} onClick={() => { props.onInsertEmoji(em); close(); }} className="w-7 h-7 rounded hover:bg-gray-100 dark:hover:bg-white/10 text-base">
                                {em}
                              </button>
                            ))}
                          </div>
                        </SubPanel>
                      )}
                    </div>
                    <div className="relative" onMouseEnter={() => setSubMenu("chips")}>
                      <Item label="Smart chips" trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />} onClick={() => setSubMenu(subMenu === "chips" ? null : "chips")} />
                      {subMenu === "chips" && (
                        <SubPanel>
                          <Item label="👤 People (@Student)" onClick={() => { props.onInsertSmartChip("@Kwame Mensah"); close(); }} />
                          <Item label="📄 File (Lab_Report.docx)" onClick={() => { props.onInsertSmartChip("📄 Lab_Report.docx"); close(); }} />
                          <Item label="📅 Calendar event (Today)" onClick={() => { props.onInsertSmartChip(`📅 ${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`); close(); }} />
                          <Item label="📍 Place (Accra, Ghana)" onClick={() => { props.onInsertSmartChip("📍 Accra, Ghana"); close(); }} />
                          <Item label="💱 Finance (1 USD ≈ ₵15.50)" onClick={() => { props.onInsertSmartChip("GHS/USD: 15.50"); close(); }} />
                          <Item label="⭐ Rating (★★★★☆)" onClick={() => { props.onInsertSmartChip("★★★★☆"); close(); }} />
                        </SubPanel>
                      )}
                    </div>
                    <Sep />
                    <Item label="📝 Note" shortcut="⇧F2" onClick={() => { props.onInsertNote(); close(); }} />
                  </Panel>
                )}

                {/* FORMAT (matching Theme, Number, Text, Alignment, Wrapping, Rotation, Smart chips, Font size, Conditional formatting, Alternating colours!) */}
                {openMenu === "Format" && m === "Format" && (
                  <Panel>
                    <div className="relative" onMouseEnter={() => setSubMenu("sh-theme")}>
                      <Item label="Theme" trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />} onClick={() => setSubMenu(subMenu === "sh-theme" ? null : "sh-theme")} />
                      {subMenu === "sh-theme" && (
                        <SubPanel>
                          {["Standard", "Simple Light", "Streamline", "Campus Emerald"].map((t) => (
                            <Item key={t} label={t} checked={props.sheetTheme === t} onClick={() => { props.onSelectTheme(t); close(); }} />
                          ))}
                        </SubPanel>
                      )}
                    </div>
                    <Sep />

                    <div className="relative" onMouseEnter={() => setSubMenu("sh-num")}>
                      <Item label="Number" trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />} onClick={() => setSubMenu(subMenu === "sh-num" ? null : "sh-num")} />
                      {subMenu === "sh-num" && (
                        <SubPanel>
                          <Item label="Automatic" checked={!props.activeNumberFormat || props.activeNumberFormat === "automatic"} onClick={() => { props.onSetNumberFormat("automatic"); close(); }} />
                          <Item label="Plain text" checked={props.activeNumberFormat === "plain"} onClick={() => { props.onSetNumberFormat("plain"); close(); }} />
                          <Sep />
                          <Item label="Number" shortcut="1,000.12" checked={props.activeNumberFormat === "number"} onClick={() => { props.onSetNumberFormat("number"); close(); }} />
                          <Item label="Percent" shortcut="10.12%" checked={props.activeNumberFormat === "percent"} onClick={() => { props.onSetNumberFormat("percent"); close(); }} />
                          <Item label="Scientific" shortcut="1.01E+03" checked={props.activeNumberFormat === "scientific"} onClick={() => { props.onSetNumberFormat("scientific"); close(); }} />
                          <Sep />
                          <Item label="Accounting" shortcut="₵ (1,000.12)" checked={props.activeNumberFormat === "accounting"} onClick={() => { props.onSetNumberFormat("accounting"); close(); }} />
                          <Item label="Financial" shortcut="(1,000.12)" checked={props.activeNumberFormat === "financial"} onClick={() => { props.onSetNumberFormat("financial"); close(); }} />
                          <Item label="Currency" shortcut="₵1,000.12" checked={props.activeNumberFormat === "currency"} onClick={() => { props.onSetNumberFormat("currency"); close(); }} />
                          <Item label="Currency rounded" shortcut="₵1,000" checked={props.activeNumberFormat === "currency-rounded"} onClick={() => { props.onSetNumberFormat("currency-rounded"); close(); }} />
                          <Sep />
                          <Item label="Date" shortcut="26/09/2026" checked={props.activeNumberFormat === "date"} onClick={() => { props.onSetNumberFormat("date"); close(); }} />
                          <Item label="Time" shortcut="15:59:00" checked={props.activeNumberFormat === "time"} onClick={() => { props.onSetNumberFormat("time"); close(); }} />
                          <Item label="Date time" checked={props.activeNumberFormat === "datetime"} onClick={() => { props.onSetNumberFormat("datetime"); close(); }} />
                          <Item label="Duration" shortcut="24:01:00" checked={props.activeNumberFormat === "duration"} onClick={() => { props.onSetNumberFormat("duration"); close(); }} />
                        </SubPanel>
                      )}
                    </div>

                    <div className="relative" onMouseEnter={() => setSubMenu("sh-text")}>
                      <Item label="Text" trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />} onClick={() => setSubMenu(subMenu === "sh-text" ? null : "sh-text")} />
                      {subMenu === "sh-text" && (
                        <SubPanel>
                          <Item label="Bold" shortcut="⌘B" onClick={() => { props.onFormatCell("bold"); close(); }} />
                          <Item label="Italic" shortcut="⌘I" onClick={() => { props.onFormatCell("italic"); close(); }} />
                          <Item label="Underline" shortcut="⌘U" onClick={() => { props.onFormatCell("underline"); close(); }} />
                          <Item label="Strike-through" shortcut="⌘⇧X" onClick={() => { props.onFormatCell("strike"); close(); }} />
                        </SubPanel>
                      )}
                    </div>

                    <div className="relative" onMouseEnter={() => setSubMenu("sh-align")}>
                      <Item label="Alignment" trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />} onClick={() => setSubMenu(subMenu === "sh-align" ? null : "sh-align")} />
                      {subMenu === "sh-align" && (
                        <SubPanel>
                          <Item label="Left" shortcut="⌘⇧L" onClick={() => { props.onFormatCell("align-left"); close(); }} />
                          <Item label="Centre" shortcut="⌘⇧E" onClick={() => { props.onFormatCell("align-center"); close(); }} />
                          <Item label="Right" shortcut="⌘⇧R" onClick={() => { props.onFormatCell("align-right"); close(); }} />
                          <Sep />
                          <Item label="Top" onClick={() => { props.onFormatCell("valign-top"); close(); }} />
                          <Item label="Middle" onClick={() => { props.onFormatCell("valign-middle"); close(); }} />
                          <Item label="Bottom" onClick={() => { props.onFormatCell("valign-bottom"); close(); }} />
                        </SubPanel>
                      )}
                    </div>

                    <div className="relative" onMouseEnter={() => setSubMenu("sh-wrap")}>
                      <Item label="Wrapping" trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />} onClick={() => setSubMenu(subMenu === "sh-wrap" ? null : "sh-wrap")} />
                      {subMenu === "sh-wrap" && (
                        <SubPanel>
                          <Item label="Overflow" onClick={() => { props.onFormatCell("wrap-overflow"); close(); }} />
                          <Item label="Wrap" onClick={() => { props.onFormatCell("wrap-wrap"); close(); }} />
                          <Item label="Clip" onClick={() => { props.onFormatCell("wrap-clip"); close(); }} />
                        </SubPanel>
                      )}
                    </div>

                    <div className="relative" onMouseEnter={() => setSubMenu("sh-rot")}>
                      <Item label="Rotation" trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />} onClick={() => setSubMenu(subMenu === "sh-rot" ? null : "sh-rot")} />
                      {subMenu === "sh-rot" && (
                        <SubPanel>
                          <Item label="None" onClick={() => { props.onFormatCell("rot-none"); close(); }} />
                          <Item label="Tilt up" onClick={() => { props.onFormatCell("rot-tilt-up"); close(); }} />
                          <Item label="Tilt down" onClick={() => { props.onFormatCell("rot-tilt-down"); close(); }} />
                          <Item label="Stack vertically" onClick={() => { props.onFormatCell("rot-stack"); close(); }} />
                          <Item label="Rotate up" onClick={() => { props.onFormatCell("rot-up"); close(); }} />
                          <Item label="Rotate down" onClick={() => { props.onFormatCell("rot-down"); close(); }} />
                          <Sep />
                          <Item label="Custom angle..." onClick={() => { props.onFormatCell("rot-custom"); close(); }} />
                        </SubPanel>
                      )}
                    </div>

                    <div className="relative" onMouseEnter={() => setSubMenu("sh-chips")}>
                      <Item label="Smart chips" trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />} onClick={() => setSubMenu(subMenu === "sh-chips" ? null : "sh-chips")} />
                      {subMenu === "sh-chips" && (
                        <SubPanel>
                          <div className="px-3 py-1 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">People chips</div>
                          <Item label="Default" onClick={() => { props.onFormatCell("chip-default"); close(); }} />
                          <Item label="Surname, first name" onClick={() => { props.onFormatCell("chip-surname"); close(); }} />
                          <Item label="Email address" onClick={() => { props.onFormatCell("chip-email"); close(); }} />
                        </SubPanel>
                      )}
                    </div>

                    <Sep />
                    <div className="relative" onMouseEnter={() => setSubMenu("sh-fsize")}>
                      <Item label="Font size" trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />} onClick={() => setSubMenu(subMenu === "sh-fsize" ? null : "sh-fsize")} />
                      {subMenu === "sh-fsize" && (
                        <SubPanel>
                          {[6, 7, 8, 9, 10, 11, 12, 14, 18, 24, 36].map((sz) => (
                            <Item key={sz} label={`${sz} pt`} checked={(props.activeFontSize || 12) === sz} onClick={() => { props.onSetFontSize(sz); close(); }} />
                          ))}
                        </SubPanel>
                      )}
                    </div>
                    <Sep />
                    <Item label="Conditional formatting" checked={props.conditionalFormat} onClick={() => { props.onToggleConditionalFormat(); close(); }} />
                    <Item label="Alternating colours" checked={props.alternatingColors} onClick={() => { props.onToggleAlternatingColors(); close(); }} />
                    <Sep />
                    <Item label="Clear formatting" shortcut="⌘\" onClick={() => { props.onFormatCell("clear"); close(); }} />
                  </Panel>
                )}

                {/* DATA (matching Sort, Filter, Group by, Protect, Randomise, Column stats, Data clean-up, Split text!) */}
                {openMenu === "Data" && m === "Data" && (
                  <Panel>
                    <div className="relative" onMouseEnter={() => setSubMenu("data-sort")}>
                      <Item icon={<ArrowUpDown className="w-3.5 h-3.5" />} label="Sort sheet" trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />} onClick={() => setSubMenu(subMenu === "data-sort" ? null : "data-sort")} />
                      {subMenu === "data-sort" && (
                        <SubPanel>
                          <Item label={`Sort sheet by column ${colLetter} (A to Z)`} onClick={() => { props.onSortAsc(); close(); }} />
                          <Item label={`Sort sheet by column ${colLetter} (Z to A)`} onClick={() => { props.onSortDesc(); close(); }} />
                        </SubPanel>
                      )}
                    </div>
                    <Sep />
                    <Item label={props.filterActive ? "Remove filter" : "Create a filter"} checked={props.filterActive} onClick={() => { props.onToggleFilter(); close(); }} />
                    <div className="relative" onMouseEnter={() => setSubMenu("data-group")}>
                      <Item label="Create group by view" trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />} onClick={() => setSubMenu(subMenu === "data-group" ? null : "data-group")} />
                      {subMenu === "data-group" && (
                        <SubPanel>
                          <Item label={`Column ${colLetter}`} onClick={() => { props.onGroupByCol(); close(); }} />
                        </SubPanel>
                      )}
                    </div>
                    <Sep />
                    <Item label="Protect sheet (Read-only)" checked={props.sheetProtected} onClick={() => { props.onToggleProtectSheet(); close(); }} />
                    <Item label="Randomise range" onClick={() => { props.onRandomiseRange(); close(); }} />
                    <Sep />
                    <Item label="Column stats" onClick={() => { props.onOpenColumnStats(); close(); }} />
                    <div className="relative" onMouseEnter={() => setSubMenu("data-clean")}>
                      <Item label="Data clean-up" trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />} onClick={() => setSubMenu(subMenu === "data-clean" ? null : "data-clean")} />
                      {subMenu === "data-clean" && (
                        <SubPanel>
                          <Item label="Remove duplicates" onClick={() => { props.onRemoveDuplicates(); close(); }} />
                          <Item label="Trim whitespace" onClick={() => { props.onTrimWhitespace(); close(); }} />
                        </SubPanel>
                      )}
                    </div>
                    <Item label="Split text to columns" onClick={() => { props.onSplitTextToColumns(); close(); }} />
                  </Panel>
                )}

                {/* TOOLS (matching Create form, Spelling, Suggestion controls, Calculation controls, Notification, Accessibility!) */}
                {openMenu === "Tools" && m === "Tools" && (
                  <Panel>
                    <Item icon={<FilePlus2 className="w-3.5 h-3.5 text-purple-600" />} label="Create a new form" onClick={() => { props.onCreateFormSheet(); close(); }} />
                    <Sep />
                    <div className="relative" onMouseEnter={() => setSubMenu("tools-spell")}>
                      <Item label="Spelling" trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />} onClick={() => setSubMenu(subMenu === "tools-spell" ? null : "tools-spell")} />
                      {subMenu === "tools-spell" && (
                        <SubPanel>
                          <Item label="Spell check" onClick={() => { props.onSpellCheck(); close(); }} />
                          <Item label="Personal dictionary" onClick={() => { window.prompt("Add a term to your personal dictionary (e.g. KNUST, Legon, GHS):"); close(); }} />
                        </SubPanel>
                      )}
                    </div>
                    <div className="relative" onMouseEnter={() => setSubMenu("tools-sugg")}>
                      <Item label="Suggestion controls" trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />} onClick={() => setSubMenu(subMenu === "tools-sugg" ? null : "tools-sugg")} />
                      {subMenu === "tools-sugg" && (
                        <SubPanel>
                          <Item label="Enable autocomplete" checked={props.suggestions.autocomplete} onClick={() => { props.onToggleSuggestion("autocomplete"); close(); }} />
                          <Item label="Enable formula suggestions" checked={props.suggestions.formulas} onClick={() => { props.onToggleSuggestion("formulas"); close(); }} />
                          <Item label="Enable formula corrections" checked={props.suggestions.corrections} onClick={() => { props.onToggleSuggestion("corrections"); close(); }} />
                          <Item label="Enable drop-down suggestions" checked={props.suggestions.dropdowns} onClick={() => { props.onToggleSuggestion("dropdowns"); close(); }} />
                        </SubPanel>
                      )}
                    </div>
                    <div className="relative" onMouseEnter={() => setSubMenu("tools-calc")}>
                      <Item label="Calculation controls" trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />} onClick={() => setSubMenu(subMenu === "tools-calc" ? null : "tools-calc")} />
                      {subMenu === "tools-calc" && (
                        <SubPanel>
                          <Item label="Automatic" checked={props.calcMode === "automatic"} onClick={() => { props.onSetCalcMode("automatic"); close(); }} />
                          <Item label="Manual" checked={props.calcMode === "manual"} onClick={() => { props.onSetCalcMode("manual"); close(); }} />
                        </SubPanel>
                      )}
                    </div>
                    <Sep />
                    <Item label="Accessibility (High contrast)" checked={props.highContrast} onClick={() => { props.onToggleHighContrast(); close(); }} />
                    <Item icon={<Settings className="w-3.5 h-3.5" />} label="Spreadsheet settings" onClick={() => { props.onOpenSettings(); close(); }} />
                  </Panel>
                )}

                {/* HELLO AI (Gemini) */}
                {openMenu === "Hello AI" && m === "Hello AI" && (
                  <Panel>
                    <Item icon={<Bot className="w-3.5 h-3.5 text-blue-600" />} label="Analyse data" onClick={() => { props.onOpenColumnStats(); close(); }} />
                    <Item icon={<BarChart3 className="w-3.5 h-3.5 text-blue-600" />} label="Generate charts" onClick={() => { props.onToggleChart(); close(); }} />
                    <Item icon={<Bot className="w-3.5 h-3.5 text-blue-600" />} label="Generate a table" onClick={() => { props.onToggleAiPanel(); close(); }} />
                    <Item icon={<Sigma className="w-3.5 h-3.5 text-blue-600" />} label="Generate a formula (=SUM)" onClick={() => { props.onInsertFunction("SUM"); close(); }} />
                    <Sep />
                    <Item icon={<Bot className="w-3.5 h-3.5 text-purple-600" />} label={props.showAiPanel ? "Hide Hello AI Builder" : "Ask something else"} onClick={() => { props.onToggleAiPanel(); close(); }} />
                  </Panel>
                )}

                {/* EXTENSIONS & HELP */}
                {openMenu === "Extensions" && m === "Extensions" && (
                  <Panel>
                    <div className="relative" onMouseEnter={() => setSubMenu("ext-addons")}>
                      <Item label="Add-ons" trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />} onClick={() => setSubMenu(subMenu === "ext-addons" ? null : "ext-addons")} />
                      {subMenu === "ext-addons" && (
                        <SubPanel>
                          <Item label="Chart.js Live Visualizer" onClick={() => { props.onToggleChart(); close(); }} />
                          <Item label="SheetJS Excel Exporter" onClick={() => { props.onDownloadXlsx(); close(); }} />
                        </SubPanel>
                      )}
                    </div>
                    <div className="relative" onMouseEnter={() => setSubMenu("ext-macros")}>
                      <Item label="Macros" trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />} onClick={() => setSubMenu(subMenu === "ext-macros" ? null : "ext-macros")} />
                      {subMenu === "ext-macros" && (
                        <SubPanel>
                          <Item label="Clean & Sort Sheet (Quick Macro)" onClick={() => { props.onTrimWhitespace(); props.onSortAsc(); close(); }} />
                        </SubPanel>
                      )}
                    </div>
                  </Panel>
                )}
                {openMenu === "Help" && m === "Help" && (
                  <Panel>
                    <Item icon={<Bot className="w-3.5 h-3.5 text-blue-600" />} label="Ask Hello AI for help" onClick={() => { props.onToggleAiPanel(); close(); }} />
                    <Sep />
                    <Item icon={<Sigma className="w-3.5 h-3.5" />} label="Function list" onClick={() => { props.onOpenFunctionHelp(); close(); }} />
                    <Item icon={<HelpCircle className="w-3.5 h-3.5" />} label="Keyboard shortcuts" shortcut="⌘/" onClick={() => { props.onOpenFunctionHelp(); close(); }} />
                  </Panel>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Comments, Share split pill, AI Builder & Export .XLSX */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={props.onToggleCommentsPanel}
          title="Open comment history"
          className={`relative p-2 rounded-full  ${
            props.showCommentsPanel
              ? "bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300"
              : "hover:bg-gray-200/70 dark:hover:bg-white/10 text-gray-600 dark:text-gray-300"
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          {props.commentCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] px-1 rounded-full bg-blue-600 text-white text-[9px] font-bold flex items-center justify-center">
              {props.commentCount}
            </span>
          )}
        </button>

        <div className="relative inline-flex items-center rounded-full bg-[#C2E7FF] dark:bg-blue-500/25 text-[#001D35] dark:text-blue-100 text-xs font-medium">
          <button
            type="button"
            onClick={props.onOpenShareModal}
            className="inline-flex items-center gap-1.5 pl-3 pr-2 py-1.5 rounded-l-full hover:bg-[#b2dcf7] dark:hover:bg-blue-500/35"
          >
            <Lock className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Share</span>
          </button>
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === "__share" ? null : "__share")}
            className="px-2 py-1.5 rounded-r-full border-l border-blue-900/15 hover:bg-[#b2dcf7] dark:hover:bg-blue-500/35"
            title="Share options"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
          {openMenu === "__share" && (
            <div className="absolute right-0 top-full mt-1 w-48 rounded-xl bg-white dark:bg-[#252628] shadow-xl border border-gray-200 dark:border-white/10 py-1.5 z-[90] text-xs text-gray-800 dark:text-gray-100">
              <Item
                icon={<Link2 className="w-3.5 h-3.5" />}
                label="Copy link"
                onClick={() => {
                  navigator.clipboard.writeText(`${window.location.origin}/?sheet=${encodeURIComponent(props.title)}`);
                  close();
                }}
              />
              <Sep />
              <div className="px-3 py-1 text-[11px] text-gray-400">Private only to me (Offline)</div>
            </div>
          )}
        </div>

        <button
          onClick={props.onToggleAiPanel}
          title="Hello AI Spreadsheet Builder"
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium  ${
            props.showAiPanel
              ? "bg-blue-100 dark:bg-blue-500/25 text-blue-700 dark:text-blue-200"
              : "bg-gray-100 dark:bg-white/10 hover:bg-gray-200"
          }`}
        >
          <Bot className="w-3.5 h-3.5 text-blue-600" />
          <span className="hidden md:inline">AI</span>
        </button>
      </div>
    </nav>
  );
}

function Panel({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute left-0 top-full mt-1 w-60 rounded-xl bg-white dark:bg-[#252628] shadow-xl border border-gray-200 dark:border-white/10 py-1.5 z-[90] text-xs">
      {children}
    </div>
  );
}

function SubPanel({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute left-full top-0 ml-0.5 w-56 rounded-xl bg-white dark:bg-[#252628] shadow-xl border border-gray-200 dark:border-white/10 py-1.5 z-[95] text-xs">
      {children}
    </div>
  );
}

function Sep() {
  return <div className="my-1 border-t border-gray-100 dark:border-white/10" />;
}

function Item({
  icon,
  label,
  shortcut,
  checked,
  trailing,
  onClick,
}: {
  icon?: React.ReactNode;
  label: string;
  shortcut?: string;
  checked?: boolean;
  trailing?: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className="w-full flex items-center justify-between gap-2 px-3 py-1.5 hover:bg-gray-100 dark:hover:bg-white/10 text-left"
    >
      <span className="flex items-center gap-2 min-w-0">
        {icon && <span className="text-gray-500 dark:text-gray-400 shrink-0">{icon}</span>}
        <span className="truncate">{label}</span>
      </span>
      <span className="flex items-center gap-1 shrink-0">
        {checked && <Check className="w-3.5 h-3.5 text-emerald-600" />}
        {shortcut && <span className="text-[11px] text-gray-400">{shortcut}</span>}
        {trailing}
      </span>
    </button>
  );
}
