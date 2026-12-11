"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { TOOL_CATEGORIES } from "@/tools/registry";
import type { ToolCategoryId } from "@/tools/types";
import { cn } from "@/lib/utils";

export interface ToolsFilterState {
  quickFilters: string[];
  categories: ToolCategoryId[];
  badges: string[];
  audiences: string[];
}

export const EMPTY_TOOLS_FILTER: ToolsFilterState = {
  quickFilters: [],
  categories: [],
  badges: [],
  audiences: [],
};

export const QUICK_FILTER_OPTIONS = [
  "Popular",
  "Offline-Ready",
  "Educators & Marking",
  "Business & MoMo",
  "Documents & PDF",
  "Creative & Design",
];

export const BADGE_FILTER_OPTIONS = [
  "DOCX",
  "PDF",
  "PPTX",
  "XLSX",
  "GHS",
  "MARK",
  "EXAM",
  "GES",
  "OCR",
  "PHOTO",
  "FORMS",
  "VIDS",
];

export const AUDIENCE_FILTER_OPTIONS = [
  "Citizens & Everyday",
  "Teachers & Lecturers",
  "Businesses & SMEs",
  "University & SHS",
];

interface ToolsFilterModalProps {
  open: boolean;
  value: ToolsFilterState;
  onClose: () => void;
  onApply: (next: ToolsFilterState) => void;
}

type FilterSectionKey = "quick" | "categories" | "badges" | "audiences";

export function ToolsFilterModal({
  open,
  value,
  onClose,
  onApply,
}: ToolsFilterModalProps) {
  const [draft, setDraft] = useState<ToolsFilterState>(value);
  const [activeTab, setActiveTab] = useState<FilterSectionKey>("quick");

  const quickRef = useRef<HTMLDivElement>(null);
  const catRef = useRef<HTMLDivElement>(null);
  const badgeRef = useRef<HTMLDivElement>(null);
  const audienceRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) setDraft(value);
  }, [open, value]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const toggleItem = <T extends string>(list: T[], item: T): T[] =>
    list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

  const scrollToSection = (key: FilterSectionKey) => {
    setActiveTab(key);
    const map: Record<FilterSectionKey, React.RefObject<HTMLDivElement | null>> = {
      quick: quickRef,
      categories: catRef,
      badges: badgeRef,
      audiences: audienceRef,
    };
    map[key].current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const navItems: { key: FilterSectionKey; label: string; count: number }[] = [
    { key: "quick", label: "Quick Filters", count: draft.quickFilters.length },
    { key: "categories", label: "Categories", count: draft.categories.length },
    { key: "badges", label: "Formats", count: draft.badges.length },
    { key: "audiences", label: "Use Cases", count: draft.audiences.length },
  ];

  const allCategoriesSelected = draft.categories.length === TOOL_CATEGORIES.length;
  const allBadgesSelected = draft.badges.length === BADGE_FILTER_OPTIONS.length;
  const allAudiencesSelected = draft.audiences.length === AUDIENCE_FILTER_OPTIONS.length;

  return (
    <div
      className="fixed inset-0 z-[95] bg-black/35 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[680px] h-[82vh] max-h-[680px] rounded-2xl bg-white dark:bg-[#1e1f20] shadow-2xl border border-gray-200/80 dark:border-white/10 flex flex-col overflow-hidden"
      >
        {/* Top Header */}
        <div className="px-5 py-3.5 border-b border-gray-200/80 dark:border-white/10 flex items-center justify-between shrink-0">
          <h2 className="text-[15px] font-semibold text-gray-800 dark:text-white">
            Filters
          </h2>
          <button
            type="button"
            onClick={() => setDraft(EMPTY_TOOLS_FILTER)}
            className="text-[12px] font-semibold tracking-wide uppercase text-gray-700 dark:text-gray-300 hover:text-rose-600 dark:hover:text-rose-400"
          >
            CLEAR ALL
          </button>
        </div>

        {/* Split Two-Column Body */}
        <div className="flex-1 min-h-0 flex">
          {/* Left Filter Group Rail */}
          <aside className="w-[145px] sm:w-[190px] border-r border-gray-200/80 dark:border-white/10 bg-white dark:bg-[#1e1f20] overflow-y-auto shrink-0">
            {navItems.map((item) => {
              const isActive = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => scrollToSection(item.key)}
                  className={cn(
                    "w-full px-4 py-3.5 text-left text-[13px] flex items-center justify-between gap-2 border-b border-gray-100 dark:border-white/5 transition-colors",
                    isActive
                      ? "bg-[#FCE8EE] dark:bg-rose-950/40 text-gray-900 dark:text-white font-semibold"
                      : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 font-medium"
                  )}
                >
                  <span className="truncate">{item.label}</span>
                  {item.count > 0 && (
                    <span className="text-[11px] font-bold text-[#E11D48] dark:text-rose-400">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </aside>

          {/* Right Filter Options Pane */}
          <div className="flex-1 min-w-0 bg-[#F4F5F7] dark:bg-[#161718] p-3.5 space-y-3 overflow-y-auto">
            {/* Quick Filters Card */}
            <div
              ref={quickRef}
              className="rounded-2xl bg-white dark:bg-[#1e1f20] border border-gray-200/70 dark:border-white/10 p-4 space-y-3"
            >
              <div className="text-[14px] font-semibold text-gray-900 dark:text-white">
                Quick Filters
              </div>
              <div className="flex flex-wrap gap-2">
                {QUICK_FILTER_OPTIONS.map((opt) => {
                  const selected = draft.quickFilters.includes(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() =>
                        setDraft((d) => ({
                          ...d,
                          quickFilters: toggleItem(d.quickFilters, opt),
                        }))
                      }
                      className={cn(
                        "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] border transition-colors",
                        selected
                          ? "border-[#E11D48] bg-[#FCE8EE]/70 dark:bg-rose-950/40 text-[#9F1239] dark:text-rose-200 font-semibold"
                          : "border-gray-200 dark:border-white/15 bg-white dark:bg-[#252628] text-gray-700 dark:text-gray-300 hover:border-gray-300"
                      )}
                    >
                      <Check
                        className={cn(
                          "w-3 h-3",
                          selected ? "text-[#E11D48]" : "text-gray-400"
                        )}
                      />
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Categories Card */}
            <div
              ref={catRef}
              className="rounded-2xl bg-white dark:bg-[#1e1f20] border border-gray-200/70 dark:border-white/10 p-4 space-y-3"
            >
              <div className="text-[14px] font-semibold text-gray-900 dark:text-white">
                Categories
              </div>
              <label className="inline-flex items-center gap-2 text-[12.5px] text-gray-600 dark:text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allCategoriesSelected}
                  onChange={() =>
                    setDraft((d) => ({
                      ...d,
                      categories: allCategoriesSelected
                        ? []
                        : TOOL_CATEGORIES.map((c) => c.id),
                    }))
                  }
                  className="rounded border-gray-300"
                />
                <span>Select All ({TOOL_CATEGORIES.length})</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {TOOL_CATEGORIES.map((cat) => {
                  const selected = draft.categories.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() =>
                        setDraft((d) => ({
                          ...d,
                          categories: toggleItem(d.categories, cat.id),
                        }))
                      }
                      className={cn(
                        "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] border transition-colors",
                        selected
                          ? "border-[#E11D48] bg-[#FCE8EE]/70 dark:bg-rose-950/40 text-[#9F1239] dark:text-rose-200 font-semibold"
                          : "border-gray-200 dark:border-white/15 bg-white dark:bg-[#252628] text-gray-700 dark:text-gray-300 hover:border-gray-300"
                      )}
                    >
                      <Check
                        className={cn(
                          "w-3 h-3",
                          selected ? "text-[#E11D48]" : "text-gray-400"
                        )}
                      />
                      <span>{cat.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Formats / Badges Card */}
            <div
              ref={badgeRef}
              className="rounded-2xl bg-white dark:bg-[#1e1f20] border border-gray-200/70 dark:border-white/10 p-4 space-y-3"
            >
              <div className="text-[14px] font-semibold text-gray-900 dark:text-white">
                Formats &amp; Badges
              </div>
              <label className="inline-flex items-center gap-2 text-[12.5px] text-gray-600 dark:text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allBadgesSelected}
                  onChange={() =>
                    setDraft((d) => ({
                      ...d,
                      badges: allBadgesSelected ? [] : [...BADGE_FILTER_OPTIONS],
                    }))
                  }
                  className="rounded border-gray-300"
                />
                <span>Select All ({BADGE_FILTER_OPTIONS.length})</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {BADGE_FILTER_OPTIONS.map((b) => {
                  const selected = draft.badges.includes(b);
                  return (
                    <button
                      key={b}
                      type="button"
                      onClick={() =>
                        setDraft((d) => ({
                          ...d,
                          badges: toggleItem(d.badges, b),
                        }))
                      }
                      className={cn(
                        "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] border transition-colors",
                        selected
                          ? "border-[#E11D48] bg-[#FCE8EE]/70 dark:bg-rose-950/40 text-[#9F1239] dark:text-rose-200 font-semibold"
                          : "border-gray-200 dark:border-white/15 bg-white dark:bg-[#252628] text-gray-700 dark:text-gray-300 hover:border-gray-300"
                      )}
                    >
                      <Check
                        className={cn(
                          "w-3 h-3",
                          selected ? "text-[#E11D48]" : "text-gray-400"
                        )}
                      />
                      <span>{b}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Use Cases / Audience Card */}
            <div
              ref={audienceRef}
              className="rounded-2xl bg-white dark:bg-[#1e1f20] border border-gray-200/70 dark:border-white/10 p-4 space-y-3"
            >
              <div className="text-[14px] font-semibold text-gray-900 dark:text-white">
                Use Cases
              </div>
              <label className="inline-flex items-center gap-2 text-[12.5px] text-gray-600 dark:text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allAudiencesSelected}
                  onChange={() =>
                    setDraft((d) => ({
                      ...d,
                      audiences: allAudiencesSelected ? [] : [...AUDIENCE_FILTER_OPTIONS],
                    }))
                  }
                  className="rounded border-gray-300"
                />
                <span>Select All ({AUDIENCE_FILTER_OPTIONS.length})</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {AUDIENCE_FILTER_OPTIONS.map((aud) => {
                  const selected = draft.audiences.includes(aud);
                  return (
                    <button
                      key={aud}
                      type="button"
                      onClick={() =>
                        setDraft((d) => ({
                          ...d,
                          audiences: toggleItem(d.audiences, aud),
                        }))
                      }
                      className={cn(
                        "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] border transition-colors",
                        selected
                          ? "border-[#E11D48] bg-[#FCE8EE]/70 dark:bg-rose-950/40 text-[#9F1239] dark:text-rose-200 font-semibold"
                          : "border-gray-200 dark:border-white/15 bg-white dark:bg-[#252628] text-gray-700 dark:text-gray-300 hover:border-gray-300"
                      )}
                    >
                      <Check
                        className={cn(
                          "w-3 h-3",
                          selected ? "text-[#E11D48]" : "text-gray-400"
                        )}
                      />
                      <span>{aud}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Action Footer */}
        <div className="border-t border-gray-200/80 dark:border-white/10 grid grid-cols-2 shrink-0 bg-white dark:bg-[#1e1f20]">
          <button
            type="button"
            onClick={onClose}
            className="py-3.5 text-[13px] font-semibold tracking-wide uppercase text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 border-r border-gray-200/80 dark:border-white/10"
          >
            CLOSE
          </button>
          <button
            type="button"
            onClick={() => {
              onApply(draft);
              onClose();
            }}
            className="py-3.5 text-[13px] font-semibold tracking-wide uppercase text-[#E11D48] dark:text-rose-400 hover:bg-[#FCE8EE]/40 dark:hover:bg-rose-950/20"
          >
            APPLY
          </button>
        </div>
      </div>
    </div>
  );
}
