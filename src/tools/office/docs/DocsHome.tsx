"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ChevronsUpDown,
  MoreVertical,
  LayoutGrid,
  List,
  ArrowDownAZ,
  FolderOpen,
  FileText,
  Users,
  Search,
  ChevronDown,
  Copy,
  Trash2,
  Download,
  Pencil,
  ExternalLink,
} from "lucide-react";
import { DOCS_TEMPLATES, type DocsTemplate } from "./templates";

export interface DocsHomeDocItem {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
  isDocx?: boolean;
  shared?: boolean;
}

interface DocsHomeProps {
  docs: DocsHomeDocItem[];
  selectedDocId?: string;
  onCreateFromTemplate: (tpl: DocsTemplate) => void;
  onOpenDoc: (id: string) => void;
  onDeleteDoc: (id: string) => void;
  onDuplicateDoc: (id: string) => void;
  onRenameDoc: (id: string, title: string) => void;
  onExportDocxById: (id: string) => void;
  onImportDocx: (file: File) => void;
}

function formatShortDate(ts: number): string {
  return new Date(ts).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function TemplatePreview({ tpl }: { tpl: DocsTemplate }) {
  if (tpl.variant === "blank") {
    return (
      <div className="w-full h-full flex items-center justify-center bg-white dark:bg-[#252628]">
        <svg width="42" height="42" viewBox="0 0 36 36">
          <path fill="#F59E0B" d="M16 6h4v10h10v4H20v10h-4V20H6v-4h10z" />
        </svg>
      </div>
    );
  }

  if (tpl.variant === "swiss") {
    return (
      <div className="w-full h-full bg-white p-2.5 text-[5px] text-gray-700 leading-tight flex flex-col gap-1.5 overflow-hidden">
        <div className="grid grid-cols-3 gap-1.5 border-b border-gray-100 pb-1.5">
          <div>
            <div className="font-bold text-[7px] text-gray-900">Your</div>
            <div className="font-bold text-[7px] text-gray-900">Name</div>
            <div className="text-[#EA4335] font-semibold mt-0.5">Creative Director</div>
          </div>
          <div className="col-span-2 space-y-0.5 text-[4.5px] text-gray-400">
            <div className="h-1 bg-gray-200 rounded w-3/4" />
            <div className="h-1 bg-gray-200 rounded w-1/2" />
            <div className="h-1 bg-gray-100 rounded w-5/6 mt-1" />
          </div>
        </div>
        {["Skills", "Experience", "Education", "Awards"].map((sec) => (
          <div key={sec} className="grid grid-cols-3 gap-1.5">
            <div className="font-semibold text-gray-800">{sec}</div>
            <div className="col-span-2 space-y-0.5">
              <div className="h-1 bg-gray-300 rounded w-2/3" />
              <div className="h-1 bg-gray-100 rounded w-full" />
              <div className="h-1 bg-gray-100 rounded w-4/5" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (tpl.variant === "playful") {
    return (
      <div className="w-full h-full bg-white flex flex-col justify-between overflow-hidden">
        <div className="pt-2 px-2">
          <div className="h-11 rounded bg-gradient-to-r from-amber-100 via-sky-100 to-emerald-100 flex items-end justify-around px-2 pb-1">
            <div className="w-3 h-5 rounded-t bg-amber-400" />
            <div className="w-5 h-6 rounded-t bg-sky-400" />
            <div className="w-4 h-7 rounded-t-full bg-emerald-400" />
            <div className="w-3 h-4 rounded-t bg-rose-400" />
          </div>
          <div className="mt-2.5 text-center text-[7px] font-bold text-[#EA4335]">Science Report</div>
          <div className="mt-1 mx-auto w-2/3 h-1 rounded bg-gray-200" />
          <div className="mt-1 mx-auto w-1/2 h-1 rounded bg-gray-100" />
        </div>
        <div className="pb-2.5 text-center space-y-0.5">
          <div className="mx-auto w-8 h-1 rounded bg-sky-300" />
          <div className="mx-auto w-6 h-1 rounded bg-gray-200" />
        </div>
      </div>
    );
  }

  if (tpl.variant === "serif") {
    return (
      <div className="w-full h-full bg-white p-2.5 text-[4.8px] text-gray-700 overflow-hidden space-y-1.5">
        <div className="flex justify-between items-start border-b border-gray-100 pb-1.5">
          <div className="font-serif font-bold text-[7.5px] text-gray-900">Your Name</div>
          <div className="w-8 space-y-0.5">
            <div className="h-1 bg-gray-200 rounded" />
            <div className="h-1 bg-gray-200 rounded" />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          <div className="col-span-2 space-y-1.5">
            <div className="text-[#1A73E8] font-bold">EXPERIENCE</div>
            <div className="h-1 bg-gray-300 rounded w-3/4" />
            <div className="h-1 bg-gray-100 rounded w-full" />
            <div className="h-1 bg-gray-100 rounded w-5/6" />
            <div className="text-[#1A73E8] font-bold pt-0.5">EDUCATION</div>
            <div className="h-1 bg-gray-300 rounded w-2/3" />
            <div className="h-1 bg-gray-100 rounded w-full" />
          </div>
          <div className="space-y-1.5">
            <div className="text-[#1A73E8] font-bold">SKILLS</div>
            <div className="h-1 bg-gray-100 rounded w-full" />
            <div className="h-1 bg-gray-100 rounded w-4/5" />
            <div className="text-[#1A73E8] font-bold pt-0.5">AWARDS</div>
            <div className="h-1 bg-gray-100 rounded w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (tpl.variant === "coral") {
    return (
      <div className="w-full h-full bg-white p-2.5 text-[4.8px] overflow-hidden space-y-1.5">
        <div className="text-[4.5px] font-bold text-[#E06666]">HELLO</div>
        <div className="text-[7px] font-bold text-gray-900">I&apos;m Your Name</div>
        <div className="h-1 bg-gray-200 rounded w-3/4" />
        <div className="pt-1 text-[#E06666] font-bold">SKILLS</div>
        <div className="h-1 bg-gray-100 rounded w-full" />
        <div className="h-1 bg-gray-100 rounded w-5/6" />
        <div className="pt-1 text-[#E06666] font-bold">EXPERIENCE</div>
        <div className="h-1 bg-gray-200 rounded w-2/3" />
        <div className="h-1 bg-gray-100 rounded w-full" />
        <div className="h-1 bg-gray-100 rounded w-4/5" />
        <div className="pt-1 text-[#E06666] font-bold">EDUCATION</div>
        <div className="h-1 bg-gray-100 rounded w-3/4" />
      </div>
    );
  }

  if (tpl.variant === "spearmint") {
    return (
      <div className="w-full h-full bg-white p-2.5 overflow-hidden flex flex-col justify-between">
        <div className="space-y-1">
          <div className="border-t-2 border-[#0F9D58] pt-1">
            <div className="text-[6.5px] font-bold text-[#0F9D58]">Your Name</div>
            <div className="h-1 bg-gray-200 rounded w-1/2 mt-0.5" />
          </div>
          <div className="pt-1.5 space-y-1">
            <div className="h-1 bg-gray-300 rounded w-1/3" />
            <div className="h-1 bg-gray-100 rounded w-full" />
            <div className="h-1 bg-gray-100 rounded w-full" />
            <div className="h-1 bg-gray-100 rounded w-5/6" />
            <div className="h-1 bg-gray-100 rounded w-full" />
            <div className="h-1 bg-gray-100 rounded w-4/5" />
          </div>
        </div>
        <div className="text-[4.5px] font-semibold text-[#0F9D58]">Your Name</div>
      </div>
    );
  }

  if (tpl.variant === "tropic") {
    return (
      <div className="w-full h-full bg-white overflow-hidden flex flex-col justify-between">
        <div className="h-14 relative overflow-hidden bg-[#9AD0CE]">
          <div
            className="absolute -left-4 -top-4 w-20 h-20 rotate-45 bg-[#5BB5B2]"
          />
          <div
            className="absolute right-0 top-0 w-16 h-16 -rotate-12 translate-x-5 -translate-y-4 bg-[#E68A5C]"
          />
          <div
            className="absolute right-1 bottom-0 w-12 h-8 bg-[#6B4F3B] skew-y-12"
          />
        </div>
        <div className="p-2.5 flex-1 flex flex-col justify-between">
          <div>
            <div className="text-[6.5px] font-bold text-gray-800">Project Name</div>
            <div className="h-1 bg-gray-200 rounded w-2/3 mt-1" />
          </div>
          <div className="space-y-0.5">
            <div className="h-1 bg-gray-200 rounded w-1/3" />
            <div className="h-1 bg-gray-100 rounded w-1/2" />
          </div>
        </div>
      </div>
    );
  }

  // Fallback / Software Proposal
  return (
    <div className="w-full h-full bg-white p-2.5 overflow-hidden space-y-1.5">
      <div className="h-2 bg-blue-600 rounded w-2/3" />
      <div className="h-1 bg-gray-200 rounded w-full" />
      <div className="h-1 bg-gray-100 rounded w-5/6" />
      <div className="grid grid-cols-2 gap-1 pt-1">
        <div className="h-4 bg-blue-50 rounded border border-blue-100" />
        <div className="h-4 bg-blue-50 rounded border border-blue-100" />
      </div>
      <div className="h-1 bg-gray-100 rounded w-full" />
      <div className="h-1 bg-gray-100 rounded w-3/4" />
    </div>
  );
}

export function DocsHome({
  docs,
  selectedDocId,
  onCreateFromTemplate,
  onOpenDoc,
  onDeleteDoc,
  onDuplicateDoc,
  onRenameDoc,
  onExportDocxById,
  onImportDocx,
}: DocsHomeProps) {
  const [showAllTemplates, setShowAllTemplates] = useState(false);
  const [templateMenuOpen, setTemplateMenuOpen] = useState(false);
  const [ownerFilter, setOwnerFilter] = useState<"anyone" | "docx" | "docs">("anyone");
  const [ownerMenuOpen, setOwnerMenuOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortAlpha, setSortAlpha] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [cardMenuId, setCardMenuId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onDown = () => {
      setTemplateMenuOpen(false);
      setOwnerMenuOpen(false);
      setCardMenuId(null);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const displayedTemplates = showAllTemplates ? DOCS_TEMPLATES : DOCS_TEMPLATES.slice(0, 7);

  const visibleDocs = docs
    .filter((d) => d.title.toLowerCase().includes(query.toLowerCase()))
    .filter((d) => {
      if (ownerFilter === "docx") return d.isDocx || d.title.toLowerCase().endsWith(".docx");
      if (ownerFilter === "docs") return !d.isDocx && !d.title.toLowerCase().endsWith(".docx");
      return true;
    })
    .sort((a, b) => (sortAlpha ? a.title.localeCompare(b.title) : b.updatedAt - a.updatedAt));

  return (
    <div className="bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 overflow-hidden shadow-xs">
      {/* Hidden .docx import input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".docx"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onImportDocx(f);
          e.target.value = "";
        }}
      />

      {/* TOP BAND: "Start a new document" Gallery (matches screenshot) */}
      <div className="bg-[#fafafa] dark:bg-[#1b1c1e] pl-14 pr-5 sm:pr-8 lg:pr-14 py-5 border-b border-gray-200/60 dark:border-white/10">
        <div className="w-full">
          <div className="flex items-center justify-between gap-3 min-h-8 mb-3.5">
            <h2 className="text-[14px] font-medium text-gray-800 dark:text-gray-200">
              Start a new document
            </h2>
            <div className="flex items-center gap-1 relative" onMouseDown={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setShowAllTemplates((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[13px] font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-200/70 dark:hover:bg-white/10 "
              >
                <span>Template gallery</span>
                <ChevronsUpDown className="w-3.5 h-3.5 text-gray-500" />
              </button>
              <button
                type="button"
                onClick={() => setTemplateMenuOpen((v) => !v)}
                title="Template actions"
                className="p-1.5 rounded-full text-gray-600 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-white/10"
              >
                <MoreVertical className="w-4 h-4" />
              </button>
              {templateMenuOpen && (
                <div className="absolute right-0 top-full mt-1 w-48 rounded-xl bg-white dark:bg-[#2a2b2d] border border-gray-200 dark:border-white/10 shadow-lg py-1 z-30 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setTemplateMenuOpen(false);
                      onCreateFromTemplate(DOCS_TEMPLATES[0]);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-gray-100 dark:hover:bg-white/10"
                  >
                    Create blank document
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTemplateMenuOpen(false);
                      fileInputRef.current?.click();
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-gray-100 dark:hover:bg-white/10"
                  >
                    Import Word (.docx)...
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAllTemplates((v) => !v);
                      setTemplateMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-gray-100 dark:hover:bg-white/10"
                  >
                    {showAllTemplates ? "Collapse templates" : "Show all templates"}
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-4">
            {displayedTemplates.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onCreateFromTemplate(tpl)}
                className="group flex flex-col text-left focus:outline-none"
              >
                <div className="aspect-[3/4] w-full rounded-[4px] border border-gray-200/90 dark:border-white/15 bg-white overflow-hidden group-hover:border-[#1A73E8]">
                  <TemplatePreview tpl={tpl} />
                </div>
                <div className="mt-2 px-0.5">
                  <div className="text-[13px] font-medium text-gray-800 dark:text-gray-200 truncate leading-tight">
                    {tpl.label}
                  </div>
                  {tpl.subtitle && (
                    <div className="text-[12px] text-gray-500 dark:text-gray-400 truncate mt-0.5">
                      {tpl.subtitle}
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* LOWER SECTION: Recent documents (Grid matching screenshot + List toggle) */}
      <div className="px-5 sm:px-8 lg:px-14 py-6">
        <div className="w-full">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <h3 className="text-[14px] font-medium text-gray-900 dark:text-gray-100">
              Recent documents
            </h3>

            <div className="flex items-center gap-2 sm:gap-4" onMouseDown={(e) => e.stopPropagation()}>
              {searchOpen && (
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter by title..."
                  autoFocus
                  className="px-3 py-1 rounded-full bg-gray-100 dark:bg-white/10 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 w-40"
                />
              )}
              <button
                type="button"
                onClick={() => {
                  setSearchOpen((v) => !v);
                  if (searchOpen) setQuery("");
                }}
                title="Search recent documents"
                className={`p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 ${
                  searchOpen ? "text-blue-600 bg-blue-50 dark:bg-blue-500/15" : "text-gray-600 dark:text-gray-300"
                }`}
              >
                <Search className="w-4 h-4" />
              </button>

              {/* Owned by anyone dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOwnerMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[13px] font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/10"
                >
                  <span>
                    {ownerFilter === "anyone"
                      ? "Owned by anyone"
                      : ownerFilter === "docx"
                      ? "Word (.docx) files"
                      : "Docs documents"}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-gray-500" />
                </button>
                {ownerMenuOpen && (
                  <div className="absolute right-0 top-full mt-1 w-44 rounded-xl bg-white dark:bg-[#2a2b2d] border border-gray-200 dark:border-white/10 shadow-lg py-1 z-30 text-xs">
                    {[
                      { id: "anyone" as const, label: "Owned by anyone" },
                      { id: "docs" as const, label: "Docs documents" },
                      { id: "docx" as const, label: "Word (.docx) files" },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setOwnerFilter(opt.id);
                          setOwnerMenuOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 hover:bg-gray-100 dark:hover:bg-white/10 ${
                          ownerFilter === opt.id ? "text-blue-600 font-semibold" : ""
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1 text-gray-600 dark:text-gray-300">
                <button
                  type="button"
                  onClick={() => setViewMode((v) => (v === "grid" ? "list" : "grid"))}
                  title={viewMode === "grid" ? "List view" : "Grid view"}
                  className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-white/10"
                >
                  {viewMode === "grid" ? <List className="w-4 h-4" /> : <LayoutGrid className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setSortAlpha((v) => !v)}
                  title={sortAlpha ? "Sort by last opened" : "Sort A–Z"}
                  className={`p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 ${
                    sortAlpha ? "text-blue-600 bg-blue-50 dark:bg-blue-500/15" : ""
                  }`}
                >
                  <ArrowDownAZ className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Open .docx file picker"
                  className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-white/10"
                >
                  <FolderOpen className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {visibleDocs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-200 dark:border-white/15 py-12 text-center space-y-2">
              <FileText className="w-7 h-7 text-gray-400 mx-auto" />
              <div className="text-sm font-medium text-gray-700 dark:text-gray-200">
                No matching documents
              </div>
              <p className="text-xs text-gray-500">
                Select a template above or import a .docx file to get started.
              </p>
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {visibleDocs.map((doc) => {
                const isSelected = selectedDocId === doc.id;
                const isDocx = doc.isDocx || doc.title.toLowerCase().endsWith(".docx");
                return (
                  <div
                    key={doc.id}
                    onClick={() => {
                      if (renamingId !== doc.id) onOpenDoc(doc.id);
                    }}
                    className={`group relative rounded-[6px] bg-white dark:bg-[#252628] border  cursor-pointer flex flex-col overflow-visible ${
                      isSelected
                        ? "border-[#1A73E8] ring-1 ring-[#1A73E8]/40"
                        : "border-gray-200/90 dark:border-white/10 hover:border-[#1A73E8]"
                    }`}
                  >
                    {/* Live Scaled Document Thumbnail */}
                    <div className="h-52 w-full bg-white overflow-hidden relative rounded-t-[5px] border-b border-gray-100 dark:border-white/10">
                      <div
                        className="origin-top-left pointer-events-none px-8 py-6 text-gray-900 text-[13px] leading-relaxed"
                        style={{
                          width: "620px",
                          transform: "scale(0.31)",
                        }}
                        dangerouslySetInnerHTML={{
                          __html:
                            doc.content && doc.content !== "<p></p>"
                              ? doc.content
                              : "<h1>Untitled Document</h1><p>Start typing your notes, assignment, or essay...</p>",
                        }}
                      />
                    </div>

                    {/* Card Footer */}
                    <div className="px-3 py-2.5 flex items-end justify-between gap-1.5">
                      <div className="min-w-0 flex-1">
                        {renamingId === doc.id ? (
                          <input
                            value={renameDraft}
                            onChange={(e) => setRenameDraft(e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                if (renameDraft.trim()) onRenameDoc(doc.id, renameDraft.trim());
                                setRenamingId(null);
                              } else if (e.key === "Escape") {
                                setRenamingId(null);
                              }
                            }}
                            onBlur={() => {
                              if (renameDraft.trim()) onRenameDoc(doc.id, renameDraft.trim());
                              setRenamingId(null);
                            }}
                            autoFocus
                            className="w-full text-[13px] font-medium px-1 py-0.5 rounded border border-blue-500 bg-white dark:bg-black/30 focus:outline-none"
                          />
                        ) : (
                          <div className="text-[13px] font-medium text-gray-800 dark:text-gray-100 truncate">
                            {doc.title}
                          </div>
                        )}

                        <div className="flex items-center gap-1.5 mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                          <FileText
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isDocx ? "text-[#185ABD]" : "text-[#1A73E8]"
                            }`}
                          />
                          {doc.shared && <Users className="w-3 h-3 shrink-0 text-gray-400" />}
                          <span className="truncate">Opened {formatShortDate(doc.updatedAt)}</span>
                        </div>
                      </div>

                      <div
                        className="relative shrink-0"
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => setCardMenuId(cardMenuId === doc.id ? null : doc.id)}
                          title="More actions"
                          className="p-1 rounded-full text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10"
                        >
                          <MoreVertical className="w-3.5 h-3.5" />
                        </button>
                        {cardMenuId === doc.id && (
                          <div className="absolute right-0 bottom-full mb-1 w-44 rounded-xl bg-white dark:bg-[#2a2b2d] border border-gray-200 dark:border-white/10 shadow-xl py-1 z-40 text-xs">
                            <button
                              type="button"
                              onClick={() => {
                                setCardMenuId(null);
                                onOpenDoc(doc.id);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-2 hover:bg-gray-100 dark:hover:bg-white/10"
                            >
                              <ExternalLink className="w-3.5 h-3.5 text-gray-500" /> Open
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setCardMenuId(null);
                                setRenamingId(doc.id);
                                setRenameDraft(doc.title);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-2 hover:bg-gray-100 dark:hover:bg-white/10"
                            >
                              <Pencil className="w-3.5 h-3.5 text-gray-500" /> Rename
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setCardMenuId(null);
                                onDuplicateDoc(doc.id);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-2 hover:bg-gray-100 dark:hover:bg-white/10"
                            >
                              <Copy className="w-3.5 h-3.5 text-gray-500" /> Make a copy
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setCardMenuId(null);
                                onExportDocxById(doc.id);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-2 hover:bg-gray-100 dark:hover:bg-white/10"
                            >
                              <Download className="w-3.5 h-3.5 text-gray-500" /> Download (.docx)
                            </button>
                            <div className="my-1 border-t border-gray-100 dark:border-white/10" />
                            <button
                              type="button"
                              onClick={() => {
                                setCardMenuId(null);
                                onDeleteDoc(doc.id);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-2 hover:bg-red-50 dark:hover:bg-red-500/15 text-red-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Remove
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-white/10 rounded-xl border border-gray-200/80 dark:border-white/10">
              {visibleDocs.map((doc) => (
                <div
                  key={doc.id}
                  onClick={() => onOpenDoc(doc.id)}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-blue-50/50 dark:hover:bg-white/5 cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <FileText className="w-4 h-4 text-[#1A73E8] shrink-0" />
                    <span className="text-sm font-medium text-gray-800 dark:text-gray-100 truncate">
                      {doc.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="hidden sm:inline text-xs text-gray-400">me</span>
                    <span className="text-xs text-gray-500">
                      Opened {formatShortDate(doc.updatedAt)}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteDoc(doc.id);
                      }}
                      title="Delete document"
                      className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-gray-400 hover:text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
