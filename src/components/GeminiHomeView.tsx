"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  Download,
  Image as ImageIcon,
  LayoutGrid,
  Moon,
  Paperclip,
  Plus,
  Send,
  Settings,
  Sun,
  User as UserIcon,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { BrandMark } from "./BrandMark";
import { TOOL_REGISTRY } from "@/tools/registry";
import type { ToolCategoryId } from "@/tools/types";
import type { AuthUser } from "./AuthModal";
import type { AdminSection } from "./admin/AdminManagementView";
import { cn } from "@/lib/utils";

const TILTED_CARDS: Array<{
  category: ToolCategoryId;
  titleLead: string;
  titleItalic: string;
  desc: string;
  image: string;
  swatches: [string, string, string, string];
  tiltClass: string;
}> = [
  {
    category: "office",
    titleLead: "Office",
    titleItalic: "Suite",
    desc: "Docs, slide decks, spreadsheets & forms in seconds.",
    image: "/doc.jpg",
    swatches: ["#1f2937", "#93c5fd", "#bae6fd", "#fef3c7"],
    tiltClass: "-rotate-3 hover:rotate-0",
  },
  {
    category: "pdf",
    titleLead: "PDF &",
    titleItalic: "Studio",
    desc: "Merge, split, compress, sign & convert any PDF.",
    image: "/pdf.jpg",
    swatches: ["#be185d", "#312e81", "#fbcfe8", "#fed7aa"],
    tiltClass: "rotate-2 translate-y-1 hover:rotate-0",
  },
  {
    category: "design",
    titleLead: "Graphix",
    titleItalic: "Design",
    desc: "Vector artboards, passport photos & OCR scanning.",
    image: "/graphix.jpg",
    swatches: ["#14532d", "#451a03", "#a7f3d0", "#fde68a"],
    tiltClass: "-rotate-2 -translate-y-0.5 hover:rotate-0",
  },
  {
    category: "campus",
    titleLead: "Campus",
    titleItalic: "Tools",
    desc: "Ghana GPA/CWA, WASSCE quizzes & NSS CVs.",
    image: "/campus.jpg",
    swatches: ["#0f172a", "#3f6212", "#6ee7b7", "#fef08a"],
    tiltClass: "rotate-3 translate-y-1 hover:rotate-0",
  },
];

interface GeminiHomeViewProps {
  onPromptSubmit: (query: string, files: File[]) => void;
  onSelectTool: (toolId: string, files?: File[]) => void;
  onSelectCategory: (cat: ToolCategoryId | "all") => void;
  onOpenCommunity: () => void;
  onSelectAdminSection: (section: AdminSection) => void;
  onInstallApp: () => void;
  onToggleTheme: () => void;
  onProfileClick: () => void;
  selectedMode: ToolCategoryId | "all";
  onChangeMode: (mode: ToolCategoryId | "all") => void;
  theme: "light" | "dark";
  currentUser: AuthUser | null;
  currentUserPlanName: string;
  isOffline?: boolean;
}

export function GeminiHomeView({
  onPromptSubmit,
  onSelectTool,
  onSelectCategory,
  onOpenCommunity,
  onSelectAdminSection,
  onInstallApp,
  onToggleTheme,
  onProfileClick,
  theme,
  currentUser,
  currentUserPlanName,
}: GeminiHomeViewProps) {
  const [query, setQuery] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const initials = currentUser?.name
    ? currentUser.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "HG";

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!query.trim() && files.length === 0) return;
    onPromptSubmit(query.trim(), files);
    setQuery("");
    setFiles([]);
  };

  return (
    <div className="relative flex-1 min-h-screen w-full overflow-y-auto bg-transparent text-[#111827] dark:text-[#f1f3f4]">

      {/* Top-Left Floating Mini Navigation Card */}
      <aside className="hidden md:flex fixed top-5 left-5 z-30 flex-col w-[156px] rounded-2xl bg-white/95 dark:bg-[#1e1f20]/95 backdrop-blur-md border border-gray-200/80 dark:border-white/10 shadow-[0_6px_24px_rgba(0,0,0,0.06)] p-3">
        <div className="flex items-center gap-2.5 px-1 pb-2.5 mb-1.5 border-b border-gray-100 dark:border-white/10">
          <BrandMark size={30} />
          <span className="text-[15px] font-bold tracking-tight text-gray-900 dark:text-white">
            Toolx
          </span>
        </div>

        <nav className="flex flex-col gap-0.5">
          <button
            type="button"
            onClick={() => onSelectCategory("all")}
            className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-[12px] font-medium text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100/80 dark:hover:bg-white/10 transition-colors text-left"
          >
            <LayoutGrid className="w-3.5 h-3.5 text-gray-400" />
            <span>All Tools</span>
          </button>
          <button
            type="button"
            onClick={onOpenCommunity}
            className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-[12px] font-medium text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100/80 dark:hover:bg-white/10 transition-colors text-left"
          >
            <Users className="w-3.5 h-3.5 text-gray-400" />
            <span>Community</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectAdminSection("pricing")}
            className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-[12px] font-medium text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100/80 dark:hover:bg-white/10 transition-colors text-left"
          >
            <Wallet className="w-3.5 h-3.5 text-gray-400" />
            <span>Plans</span>
          </button>
          <button
            type="button"
            onClick={onInstallApp}
            className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-[12px] font-medium text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100/80 dark:hover:bg-white/10 transition-colors text-left"
          >
            <Download className="w-3.5 h-3.5 text-gray-400" />
            <span>Get App</span>
          </button>
          <button
            type="button"
            onClick={onProfileClick}
            className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-[12px] font-medium text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100/80 dark:hover:bg-white/10 transition-colors text-left"
          >
            <Settings className="w-3.5 h-3.5 text-gray-400" />
            <span>Settings</span>
          </button>
        </nav>
      </aside>

      {/* Mobile Top-Left Brand Pill + Compact Menu Dropdown */}
      <div className="md:hidden fixed top-4 left-4 z-40">
        <button
          type="button"
          onClick={() => setMobileNavOpen((v) => !v)}
          aria-expanded={mobileNavOpen}
          aria-label="Toggle navigation menu"
          className="h-9 flex items-center gap-2 pl-2 pr-3 rounded-full bg-white/95 dark:bg-[#1e1f20]/95 backdrop-blur-md border border-gray-200/80 dark:border-white/10 shadow-xs text-gray-900 dark:text-white"
        >
          <BrandMark size={24} />
          <span className="text-[13px] font-bold tracking-tight">Toolx</span>
          <ChevronDown className={cn("w-3.5 h-3.5 text-gray-400 transition-transform", mobileNavOpen && "rotate-180")} />
        </button>

        {mobileNavOpen && (
          <div className="mt-2 w-[176px] rounded-2xl bg-white/95 dark:bg-[#1e1f20]/95 backdrop-blur-md border border-gray-200/80 dark:border-white/10 shadow-xl p-2 flex flex-col gap-0.5">
            <button
              type="button"
              onClick={() => {
                setMobileNavOpen(false);
                onSelectCategory("all");
              }}
              className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100/80 dark:hover:bg-white/10 text-left"
            >
              <LayoutGrid className="w-4 h-4 text-gray-400" />
              <span>All Tools</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileNavOpen(false);
                onOpenCommunity();
              }}
              className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100/80 dark:hover:bg-white/10 text-left"
            >
              <Users className="w-4 h-4 text-gray-400" />
              <span>Community</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileNavOpen(false);
                onSelectAdminSection("pricing");
              }}
              className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100/80 dark:hover:bg-white/10 text-left"
            >
              <Wallet className="w-4 h-4 text-gray-400" />
              <span>Plans</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileNavOpen(false);
                onInstallApp();
              }}
              className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100/80 dark:hover:bg-white/10 text-left"
            >
              <Download className="w-4 h-4 text-gray-400" />
              <span>Get App</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileNavOpen(false);
                onProfileClick();
              }}
              className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100/80 dark:hover:bg-white/10 text-left"
            >
              <Settings className="w-4 h-4 text-gray-400" />
              <span>Settings</span>
            </button>
          </div>
        )}
      </div>

      {/* Top-Right Floating Controls */}
      <div className="fixed top-4 right-4 sm:top-5 sm:right-5 z-30 flex items-center gap-2">
        <button
          type="button"
          onClick={() => onSelectCategory("all")}
          title="Browse all tools"
          aria-label="Browse all tools"
          className="w-9 h-9 rounded-full bg-[#0a0a0a] dark:bg-white text-white dark:text-[#0a0a0a] shadow-sm flex items-center justify-center hover:scale-105 transition-transform"
        >
          <Plus className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === "dark" ? "Switch to Light mode" : "Switch to Dark mode"}
          aria-label="Toggle color mode"
          className="w-9 h-9 rounded-full bg-white/95 dark:bg-[#1e1f20]/95 border border-gray-200/80 dark:border-white/10 shadow-xs flex items-center justify-center text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors"
        >
          {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onProfileClick}
          title={currentUser ? `${currentUser.name} · ${currentUserPlanName}` : "Sign in"}
          aria-label={currentUser ? "Account settings" : "Sign in"}
          className="w-9 h-9 rounded-full overflow-hidden shadow-xs flex items-center justify-center hover:opacity-90 transition-opacity focus:outline-none"
        >
          {currentUser?.photoURL ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={currentUser.photoURL}
              alt={currentUser.name}
              className="w-9 h-9 rounded-full object-cover border border-gray-200/80 dark:border-white/15"
            />
          ) : currentUser ? (
            <span className="w-9 h-9 rounded-full bg-gradient-to-br from-slate-700 to-slate-900 dark:from-blue-500 dark:to-indigo-600 text-white text-xs font-semibold border border-white/80 dark:border-white/15 flex items-center justify-center">
              {initials}
            </span>
          ) : (
            <span className="w-9 h-9 rounded-full bg-white/95 dark:bg-[#1e1f20]/95 text-gray-600 dark:text-gray-300 border border-gray-200/80 dark:border-white/15 flex items-center justify-center">
              <UserIcon className="w-4 h-4" />
            </span>
          )}
        </button>
      </div>

      {/* Main Centered Canvas */}
      <main className="relative z-10 min-h-screen flex flex-col items-center justify-center px-4 pt-20 pb-10">
        {/* Headline + Subtitle */}
        <div className="text-center max-w-2xl mx-auto">
          <h1 className="text-[32px] sm:text-[44px] font-semibold tracking-[-0.03em] leading-[1.12] text-[#111827] dark:text-white">
            Describe the task.
            <br />
            We&apos;ll open the tool 🎨
          </h1>
          <p className="mt-2.5 text-[14px] sm:text-[15.5px] text-gray-500 dark:text-gray-400">
            Launch docs, PDFs, designs &amp; campus tools in seconds
          </p>
        </div>

        {/* 4 Overlapping Tilted Showcase Cards */}
        <div className="mt-9 sm:mt-11 flex items-center justify-center flex-wrap sm:flex-nowrap gap-3 sm:gap-0 px-2">
          {TILTED_CARDS.map((card, idx) => (
            <button
              key={card.category}
              type="button"
              onClick={() => onSelectCategory(card.category)}
              className={cn(
                "group relative w-[165px] sm:w-[190px] rounded-[20px] bg-white dark:bg-[#1e1f20] p-2.5 border border-gray-200/80 dark:border-white/10 shadow-[0_10px_28px_rgba(0,0,0,0.08)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.45)] text-left transition-all duration-200 hover:-translate-y-2 hover:z-30 hover:shadow-xl focus:outline-none",
                idx > 0 && "sm:-ml-3.5",
                card.tiltClass
              )}
              style={{ zIndex: idx + 1 }}
            >
              {/* Card Image */}
              <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-gray-100 dark:bg-white/5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={card.image}
                  alt={`${card.titleLead} ${card.titleItalic}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>

              {/* 4 Swatch Dots */}
              <div className="flex items-center gap-1.5 mt-2.5 px-0.5">
                {card.swatches.map((hex) => (
                  <span
                    key={hex}
                    className="w-3.5 h-3.5 rounded-full border border-black/5 dark:border-white/10"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>

              {/* Card Title + Description */}
              <div className="mt-2 px-0.5 pb-1">
                <div className="text-[13.5px] font-semibold text-gray-900 dark:text-white leading-tight">
                  {card.titleLead}{" "}
                  <span className="italic font-medium">{card.titleItalic}</span>
                </div>
                <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400 leading-snug line-clamp-2">
                  {card.desc}
                </p>
              </div>
            </button>
          ))}
        </div>

        {/* Bottom Rounded Prompt Box */}
        <form
          onSubmit={handleSubmit}
          className="mt-10 sm:mt-12 w-full max-w-[540px] rounded-[22px] bg-white dark:bg-[#1e1f20] border border-gray-200/85 dark:border-white/10 shadow-[0_8px_28px_rgba(0,0,0,0.06)] dark:shadow-[0_10px_32px_rgba(0,0,0,0.45)] p-3.5"
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.docx,.doc,.pptx,.xlsx,.xls,.csv,.zip,.txt,.md,image/*,audio/*,video/*"
            onChange={(e) => {
              if (e.target.files?.length) {
                setFiles((prev) => [...prev, ...Array.from(e.target.files!)]);
              }
              e.target.value = "";
            }}
            className="hidden"
          />

          {files.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-2">
              {files.map((f, idx) => (
                <span
                  key={`${f.name}-${idx}`}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-200"
                >
                  <Paperclip className="w-3 h-3 text-blue-500" />
                  <span className="max-w-[140px] truncate">{f.name}</span>
                  <button
                    type="button"
                    onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-gray-400 hover:text-gray-700 dark:hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <textarea
            rows={2}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            placeholder='"Merge lecture PDFs or calculate KNUST CWA"'
            className="w-full resize-none bg-transparent text-[13.5px] text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none px-1"
          />

          <div className="mt-2 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Attach file"
                aria-label="Attach file"
                className="w-8 h-8 rounded-full bg-gray-100/90 dark:bg-white/10 text-gray-500 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white flex items-center justify-center transition-colors"
              >
                <Paperclip className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onSelectTool("graphix-studio")}
                title="Open Graphix Studio"
                aria-label="Open Graphix Studio"
                className="w-8 h-8 rounded-full bg-gray-100/90 dark:bg-white/10 text-gray-500 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white flex items-center justify-center transition-colors"
              >
                <ImageIcon className="w-4 h-4" />
              </button>
            </div>

            <button
              type="submit"
              aria-label="Submit task"
              className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center transition-colors",
                query.trim() || files.length > 0
                  ? "bg-[#0a0a0a] text-white dark:bg-white dark:text-[#0a0a0a]"
                  : "bg-gray-200/90 dark:bg-white/15 text-gray-400 dark:text-gray-500"
              )}
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>

        {/* Subtle Copyright & Legal Footer */}
        <footer className="mt-4 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[11.5px] text-gray-500 dark:text-gray-400">
          <span>© {new Date().getFullYear()} Toolx - Hello Ghana</span>
          <span>·</span>
          <span>{TOOL_REGISTRY.length} local browser tools</span>
          <span>·</span>
          <Link href="/privacy" className="hover:text-gray-900 dark:hover:text-white hover:underline">
            Privacy Policy
          </Link>
          <span>·</span>
          <Link href="/terms" className="hover:text-gray-900 dark:hover:text-white hover:underline">
            Terms of Service
          </Link>
        </footer>
      </main>
    </div>
  );
}
