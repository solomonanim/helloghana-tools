"use client";

import React, { useState } from "react";
import {
  ChevronsUpDown,
  LayoutGrid,
  List,
  ArrowDownAZ,
  Search,
  Trash2,
  FileText,
} from "lucide-react";

export interface StudioTemplateItem {
  id: string;
  title: string;
  subtitle?: string;
  accentColor?: string;
  preview?: React.ReactNode;
}

export interface StudioRecentItem {
  id: string;
  title: string;
  updatedAt: number;
  subtitle?: string;
  preview?: React.ReactNode;
}

interface StudioHomeProps {
  startLabel: string;
  blankLabel: string;
  recentLabel: string;
  templates: StudioTemplateItem[];
  items: StudioRecentItem[];
  onCreateBlank: () => void;
  onSelectTemplate: (templateId: string) => void;
  onOpenItem: (id: string) => void;
  onDeleteItem?: (id: string) => void;
  itemIcon?: React.ReactNode;
  emptyRecentMessage?: string;
}

function formatShortDate(ts: number): string {
  return new Date(ts).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function StudioHome({
  startLabel,
  blankLabel,
  recentLabel,
  templates,
  items,
  onCreateBlank,
  onSelectTemplate,
  onOpenItem,
  onDeleteItem,
  itemIcon,
  emptyRecentMessage = "No recent items yet. Start from Blank or a template above.",
}: StudioHomeProps) {
  const [galleryExpanded, setGalleryExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortAsc, setSortAsc] = useState(false);

  const visibleTemplates = galleryExpanded ? templates : templates.slice(0, 6);

  const filteredItems = items
    .filter((item) =>
      item.title.toLowerCase().includes(searchQuery.trim().toLowerCase())
    )
    .sort((a, b) =>
      sortAsc
        ? a.title.localeCompare(b.title)
        : b.updatedAt - a.updatedAt
    );

  return (
    <div className="h-full w-full overflow-y-auto bg-transparent text-gray-900 dark:text-gray-100">
      {/* Top Template Gallery Band */}
      <div className="w-full bg-white/60 dark:bg-[#1b1c1e]/60 backdrop-blur-xs border-b border-gray-200/70 dark:border-white/5 pl-14 pr-4 sm:pr-8 py-6">
        <div className="w-full">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[15px] font-medium text-gray-800 dark:text-gray-200">
              {startLabel}
            </h2>
            {templates.length > 6 && (
              <button
                type="button"
                onClick={() => setGalleryExpanded((v) => !v)}
                className="flex items-center gap-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-white/10 px-2.5 py-1.5 rounded-md transition-colors"
              >
                <span>{galleryExpanded ? "Show less" : "Template gallery"}</span>
                <ChevronsUpDown className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-4">
            {/* Blank Card */}
            <button
              type="button"
              onClick={onCreateBlank}
              className="group text-left focus:outline-none"
            >
              <div className="aspect-[3/4] w-full rounded-md border border-gray-300/80 dark:border-white/10 bg-white dark:bg-[#252628] group-hover:border-blue-500 flex items-center justify-center overflow-hidden">
                <svg width="40" height="40" viewBox="0 0 36 36">
                  <path fill="#F59E0B" d="M16 6h4v10h10v4H20v10h-4V20H6v-4h10z" />
                </svg>
              </div>
              <div className="mt-2 text-[13px] font-medium text-gray-800 dark:text-gray-200 truncate">
                {blankLabel}
              </div>
            </button>

            {/* Template Cards */}
            {visibleTemplates.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onSelectTemplate(tpl.id)}
                className="group text-left focus:outline-none"
              >
                <div className="aspect-[3/4] w-full rounded-md border border-gray-300/80 dark:border-white/10 bg-white dark:bg-[#252628] group-hover:border-blue-500 overflow-hidden flex flex-col">
                  {tpl.preview ? (
                    tpl.preview
                  ) : (
                    <div className="w-full h-full p-2.5 flex flex-col gap-1.5">
                      <div
                        className="h-3 w-full rounded-xs"
                        style={{ backgroundColor: tpl.accentColor || "#4285F4" }}
                      />
                      <div className="h-2 w-3/4 bg-gray-200 dark:bg-white/15 rounded-xs mt-1" />
                      <div className="h-1.5 w-full bg-gray-100 dark:bg-white/10 rounded-xs" />
                      <div className="h-1.5 w-5/6 bg-gray-100 dark:bg-white/10 rounded-xs" />
                      <div className="h-1.5 w-2/3 bg-gray-100 dark:bg-white/10 rounded-xs" />
                    </div>
                  )}
                </div>
                <div className="mt-2 text-[13px] font-medium text-gray-800 dark:text-gray-200 truncate">
                  {tpl.title}
                </div>
                {tpl.subtitle && (
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                    {tpl.subtitle}
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Recent Items Section */}
      <div className="w-full px-4 sm:px-8 py-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="text-[15px] font-medium text-gray-800 dark:text-gray-200">
            {recentLabel}
          </h3>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-full bg-gray-100 dark:bg-white/10 border border-transparent focus:border-blue-500 focus:bg-white dark:focus:bg-[#1e1f21] outline-none w-36 sm:w-48 transition-colors"
              />
            </div>
            <button
              type="button"
              onClick={() => setViewMode((v) => (v === "grid" ? "list" : "grid"))}
              title={viewMode === "grid" ? "List view" : "Grid view"}
              className="p-1.5 rounded-full text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
            >
              {viewMode === "grid" ? (
                <List className="w-4 h-4" />
              ) : (
                <LayoutGrid className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setSortAsc((v) => !v)}
              title={sortAsc ? "Sort by recent" : "Sort A-Z"}
              className={`p-1.5 rounded-full transition-colors ${
                sortAsc
                  ? "bg-[#fde293]/60 dark:bg-amber-400/20 text-amber-950 dark:text-amber-300"
                  : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10"
              }`}
            >
              <ArrowDownAZ className="w-4 h-4" />
            </button>
          </div>
        </div>

        {filteredItems.length === 0 ? (
          <div className="py-14 text-center text-sm text-gray-500 dark:text-gray-400 border border-dashed border-gray-200 dark:border-white/10 rounded-xl">
            {emptyRecentMessage}
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                onClick={() => onOpenItem(item.id)}
                className="group cursor-pointer rounded-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-[#1e1f21] hover:border-blue-500 overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] w-full bg-gray-50 dark:bg-[#252628] border-b border-gray-100 dark:border-white/5 overflow-hidden flex items-center justify-center">
                  {item.preview ? (
                    item.preview
                  ) : (
                    <div className="text-gray-300 dark:text-gray-600">
                      {itemIcon || <FileText className="w-8 h-8" />}
                    </div>
                  )}
                </div>
                <div className="p-2.5 flex items-start justify-between gap-1.5">
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-medium text-gray-800 dark:text-gray-200 truncate">
                      {item.title}
                    </div>
                    <div className="flex items-center gap-1.5 mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                      {itemIcon && <span className="shrink-0">{itemIcon}</span>}
                      <span className="truncate">
                        {item.subtitle || `Opened ${formatShortDate(item.updatedAt)}`}
                      </span>
                    </div>
                  </div>
                  {onDeleteItem && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteItem(item.id);
                      }}
                      title="Delete"
                      className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-white/5 border border-gray-200 dark:border-white/10 rounded-xl overflow-hidden">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                onClick={() => onOpenItem(item.id)}
                className="group cursor-pointer flex items-center justify-between px-4 py-2.5 bg-white dark:bg-[#1e1f21] hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="shrink-0 text-blue-500">
                    {itemIcon || <FileText className="w-4 h-4" />}
                  </span>
                  <span className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">
                    {item.title}
                  </span>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {formatShortDate(item.updatedAt)}
                  </span>
                  {onDeleteItem && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteItem(item.id);
                      }}
                      title="Delete"
                      className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
