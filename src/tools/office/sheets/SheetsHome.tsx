"use client";

import React, { useState } from "react";
import { Search, Trash2, Upload, ArrowUpDown, LayoutGrid, List, FileSpreadsheet } from "lucide-react";
import { formatRelativeDate } from "@/lib/utils";

export interface SheetTab {
  id: string;
  name: string;
  grid: string[][];
}

export interface SavedWorkbook {
  id: string;
  title: string;
  sheets: SheetTab[];
  updatedAt: number;
}

export const SHEET_TEMPLATES: {
  id: string;
  label: string;
  accent: string;
  isBlank?: boolean;
  build: () => SheetTab[];
}[] = [
  {
    id: "blank",
    label: "Blank spreadsheet",
    accent: "#0F9D58",
    isBlank: true,
    build: () => [
      {
        id: "sh-1",
        name: "Sheet1",
        grid: Array.from({ length: 12 }, () => Array(6).fill("")),
      },
    ],
  },
  {
    id: "todo",
    label: "To-do list",
    accent: "#0F9D58",
    build: () => [
      {
        id: "sh-1",
        name: "To-Do",
        grid: [
          ["Done", "Task", "Course", "Due Date", "Priority"],
          ["✓", "Submit BIO 102 Osmosis Lab Report", "BIO 102", "5 Dec 2026", "High"],
          ["", "Finish Linear Algebra Problem Set 4", "MATH 253", "7 Dec 2026", "High"],
          ["", "Prepare Renewable Energy Slides", "COE 255", "10 Dec 2026", "Medium"],
          ["", "Revise WASSCE / Past Questions", "Study Group", "12 Dec 2026", "Medium"],
          ["", "Update NSS CV & Cover Letter", "Career", "15 Dec 2026", "Low"],
        ],
      },
    ],
  },
  {
    id: "annual-budget",
    label: "Annual budget",
    accent: "#1a73e8",
    build: () => [
      {
        id: "sh-1",
        name: "Annual Budget",
        grid: [
          ["Category", "Sem 1 (GHS)", "Sem 2 (GHS)", "Total (GHS)", "Status"],
          ["Tuition & Fees", "2400", "2400", "=B2+C2", "Planned"],
          ["Hostel & Rent", "1800", "1800", "=B3+C3", "Planned"],
          ["Meals & Groceries", "1200", "1250", "=B4+C4", '=IF(D4>2500,"High","OK")'],
          ["Books & Printing", "450", "400", "=B5+C5", "OK"],
          ["Data & Transport", "550", "550", "=B6+C6", "OK"],
          ["Annual Total", "=SUM(B2:B6)", "=SUM(C2:C6)", "=SUM(D2:D6)", "=AVERAGE(D2:D6)"],
        ],
      },
    ],
  },
  {
    id: "monthly-budget",
    label: "Monthly budget",
    accent: "#ea580c",
    build: () => [
      {
        id: "sh-1",
        name: "Monthly Budget",
        grid: [
          ["Item", "Planned (GHS)", "Actual (GHS)", "Difference", "Status"],
          ["Hostel & Utilities", "1800", "1750", "=B2-C2", '=IF(C2<=B2,"On Track","Over")'],
          ["Textbooks & Printing", "450", "390", "=B3-C3", '=IF(C3<=B3,"On Track","Over")'],
          ["Campus Meals", "900", "960", "=B4-C4", '=IF(C4<=B4,"On Track","Over")'],
          ["Data & Internet", "250", "220", "=B5-C5", '=IF(C5<=B5,"On Track","Over")'],
          ["Transport (Shuttle)", "300", "280", "=B6-C6", '=IF(C6<=B6,"On Track","Over")'],
          ["Total", "=SUM(B2:B6)", "=SUM(C2:C6)", "=SUM(D2:D6)", "=AVERAGE(C2:C6)"],
        ],
      },
    ],
  },
  {
    id: "lab-data",
    label: "Lab & Finance Data",
    accent: "#2563eb",
    build: () => [
      {
        id: "sh-1",
        name: "Experiment Data",
        grid: [
          ["Trial", "Voltage (V)", "Current (mA)", "Power (mW)", "Check"],
          ["Trial 1", "1.5", "12.0", "=B2*C2", "Valid"],
          ["Trial 2", "3.0", "24.2", "=B3*C3", "Valid"],
          ["Trial 3", "4.5", "35.8", "=B4*C4", "Valid"],
          ["Trial 4", "6.0", "48.1", "=B5*C5", "Valid"],
          ["Average", "=AVERAGE(B2:B5)", "=AVERAGE(C2:C5)", "=AVERAGE(D2:D5)", "=MAX(D2:D5)"],
        ],
      },
    ],
  },
  {
    id: "calendar",
    label: "Annual Calendar",
    accent: "#0f4c5c",
    build: () => [
      {
        id: "sh-1",
        name: "Semester Plan",
        grid: [
          ["Week", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
          ["Week 1", "Registration", "CSM 251", "MATH 253", "COE Lab", "Orientation"],
          ["Week 2", "CSM 251", "STAT 259", "Lab Report 1", "ENG 257", "Study Group"],
          ["Week 3", "Quiz 1", "MATH 253", "COE Lab", "Project Pitch", "SRC Seminar"],
          ["Week 4", "Mid-Sem Prep", "Mid-Sem Exams", "Mid-Sem Exams", "Mid-Sem Exams", "Review"],
        ],
      },
    ],
  },
];

interface SheetsHomeProps {
  workbooks: SavedWorkbook[];
  onOpenWorkbook: (wb: SavedWorkbook) => void;
  onCreateFromTemplate: (title: string, sheets: SheetTab[]) => void;
  onDeleteWorkbook: (id: string) => void;
  onImportFile: (file: File) => void;
}

export function SheetsHome({
  workbooks,
  onOpenWorkbook,
  onCreateFromTemplate,
  onDeleteWorkbook,
  onImportFile,
}: SheetsHomeProps) {
  const [query, setQuery] = useState("");
  const [sortAlpha, setSortAlpha] = useState(false);
  const [asGrid, setAsGrid] = useState(false);

  const visible = workbooks
    .filter((w) => w.title.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => (sortAlpha ? a.title.localeCompare(b.title) : b.updatedAt - a.updatedAt));

  return (
    <div className="bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 overflow-hidden shadow-xs">
      {/* Top Bar matching Google Sheets Front Page */}
      <div className="flex flex-wrap items-center justify-between gap-3 pl-14 pr-5 pt-5 pb-3 border-b border-gray-100 dark:border-white/10">
        <div className="relative flex-1 max-w-lg">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search spreadsheets..."
            className="w-full pl-9 pr-4 py-2 rounded-full bg-[#F0F4F8] dark:bg-white/10 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          />
        </div>

        <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 cursor-pointer">
          <Upload className="w-3.5 h-3.5" />
          <span>Import .XLSX / .CSV</span>
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && onImportFile(e.target.files[0])}
          />
        </label>
      </div>

      {/* Start a new spreadsheet — Template Gallery Strip */}
      <div className="bg-[#fafafa] dark:bg-[#1b1c1e] px-6 py-5">
        <div className="flex items-center justify-between mb-3.5">
          <h3 className="text-sm font-medium text-gray-800 dark:text-gray-200">
            Start a new spreadsheet
          </h3>
          <span className="text-xs text-gray-500">Template gallery</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3.5">
          {SHEET_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              onClick={() =>
                onCreateFromTemplate(
                  tpl.isBlank ? "Untitled spreadsheet" : tpl.label,
                  tpl.build()
                )
              }
              className="group text-left flex flex-col gap-1.5"
            >
              <div className="aspect-[4/3] w-full rounded-md border border-gray-200 dark:border-white/15 bg-white overflow-hidden group-hover:border-[#0F9D58] group-hover:shadow-md  flex items-center justify-center relative">
                {tpl.isBlank ? (
                  <svg width="34" height="34" viewBox="0 0 36 36">
                    <path fill="#F59E0B" d="M16 6h4v10h10v4H20v10h-4V20H6v-4h10z" />
                  </svg>
                ) : (
                  <div className="w-full h-full flex flex-col">
                    <div className="h-5 px-2 flex items-center text-[9px] font-bold text-white" style={{ backgroundColor: tpl.accent }}>
                      {tpl.label}
                    </div>
                    <div className="flex-1 p-2 grid grid-cols-3 gap-1 bg-white">
                      {Array.from({ length: 9 }, (_, i) => (
                        <div key={i} className="rounded-[2px] bg-gray-100 border border-gray-200/70" />
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <span className="text-xs font-medium text-gray-800 dark:text-gray-200 truncate">
                {tpl.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Previous 7 days / Recent Spreadsheets List (exact match of screenshot!) */}
      <div className="px-6 py-5 space-y-3">
        <div className="flex items-center justify-between text-xs text-gray-500 pb-2 border-b border-gray-100 dark:border-white/10">
          <span className="font-semibold text-gray-800 dark:text-gray-200">Previous 7 days</span>
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline">Owned by me</span>
            <button
              onClick={() => setAsGrid((v) => !v)}
              title={asGrid ? "List view" : "Grid view"}
              className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-white/10"
            >
              {asGrid ? <List className="w-3.5 h-3.5" /> : <LayoutGrid className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={() => setSortAlpha((v) => !v)}
              title="Sort"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-gray-100 dark:hover:bg-white/10"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>{sortAlpha ? "A–Z" : "Last opened"}</span>
            </button>
          </div>
        </div>

        {asGrid ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {visible.map((wb) => (
              <div
                key={wb.id}
                onClick={() => onOpenWorkbook(wb)}
                className="group rounded-xl border border-gray-200 dark:border-white/10 hover:border-[#0F9D58] p-3.5 cursor-pointer  hover:shadow-sm space-y-2"
              >
                <div className="flex items-center justify-between">
                  <FileSpreadsheet className="w-4 h-4 text-[#0F9D58] shrink-0" />
                  {workbooks.length > 1 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteWorkbook(wb.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="text-sm font-medium truncate">{wb.title}</div>
                <div className="text-[11px] text-gray-400">
                  {wb.sheets.length} sheet(s) · {formatRelativeDate(wb.updatedAt)}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-white/5">
            {visible.map((wb) => (
              <div
                key={wb.id}
                onClick={() => onOpenWorkbook(wb)}
                className="group flex items-center justify-between gap-4 py-2.5 px-3 rounded-xl hover:bg-emerald-50/50 dark:hover:bg-white/5 cursor-pointer "
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <FileSpreadsheet className="w-4 h-4 text-[#0F9D58] shrink-0" />
                  <span className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">
                    {wb.title}
                  </span>
                </div>
                <span className="hidden sm:inline text-xs text-gray-400 w-16 text-center">me</span>
                <span className="text-xs text-gray-400 w-24 text-right shrink-0">
                  {formatRelativeDate(wb.updatedAt)}
                </span>
                {workbooks.length > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteWorkbook(wb.id);
                    }}
                    title="Delete spreadsheet"
                    className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-gray-400 hover:text-red-500 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
