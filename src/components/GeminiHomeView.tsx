"use client";

import React from "react";
import {
  FileText,
  FileStack,
  Image as ImageIcon,
  PenLine,
  BookOpen,
  GraduationCap,
  Download,
  Sparkles,
  LayoutGrid,
  Sun,
  Moon,
  Users,
} from "lucide-react";
import { BrandMark } from "./BrandMark";
import { PromptBar } from "./PromptBar";
import { TOOL_CATEGORIES, TOOL_REGISTRY } from "@/tools/registry";
import type { ToolCategoryId } from "@/tools/types";
import type { AuthUser } from "./AuthModal";
import type { AdminSection } from "./admin/AdminManagementView";
import { cn } from "@/lib/utils";

const CATEGORY_ICONS: Record<
  ToolCategoryId,
  { icon: React.ComponentType<{ className?: string }>; bg: string; fg: string }
> = {
  office: {
    icon: FileText,
    bg: "bg-blue-50 dark:bg-blue-500/15 border-blue-200/70 dark:border-blue-400/20",
    fg: "text-blue-600 dark:text-blue-400",
  },
  pdf: {
    icon: FileStack,
    bg: "bg-red-50 dark:bg-red-500/15 border-red-200/70 dark:border-red-400/20",
    fg: "text-red-600 dark:text-red-400",
  },
  design: {
    icon: ImageIcon,
    bg: "bg-purple-50 dark:bg-purple-500/15 border-purple-200/70 dark:border-purple-400/20",
    fg: "text-purple-600 dark:text-purple-400",
  },
  writing: {
    icon: PenLine,
    bg: "bg-teal-50 dark:bg-teal-500/15 border-teal-200/70 dark:border-teal-400/20",
    fg: "text-teal-600 dark:text-teal-400",
  },
  study: {
    icon: BookOpen,
    bg: "bg-orange-50 dark:bg-orange-500/15 border-orange-200/70 dark:border-orange-400/20",
    fg: "text-orange-600 dark:text-orange-400",
  },
  campus: {
    icon: GraduationCap,
    bg: "bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200/70 dark:border-emerald-400/20",
    fg: "text-emerald-600 dark:text-emerald-400",
  },
};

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
  selectedMode,
  onChangeMode,
  theme,
  currentUser,
  currentUserPlanName,
  isOffline = false,
}: GeminiHomeViewProps) {
  const initials = currentUser?.name
    ? currentUser.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "";

  return (
    <div className="relative flex-1 flex flex-col min-h-screen w-full overflow-y-auto bg-white dark:bg-[#131314] text-[#1f1f1f] dark:text-[#e3e3e3]">
      {/* Minimal Top Bar (No Sidebar) */}
      <header className="relative z-20 flex items-center justify-between px-4 sm:px-7 py-4 shrink-0">
        <div className="flex items-center gap-2.5">
          <BrandMark size={26} />
          <span className="text-[18px] font-medium tracking-[-0.015em] text-[#1f1f1f] dark:text-[#e3e3e3]">
            Hello Ghana
          </span>
        </div>

        <div className="flex items-center gap-2">
          {isOffline && (
            <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300">
              Offline Ready
            </span>
          )}

          <button
            type="button"
            onClick={() => onSelectCategory("all")}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[13px] font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100/90 dark:hover:bg-white/10 transition-colors"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Tools</span>
          </button>

          <button
            type="button"
            onClick={onInstallApp}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[13px] font-medium text-gray-700 dark:text-gray-200 bg-gray-100/80 hover:bg-gray-200/80 dark:bg-white/10 dark:hover:bg-white/15 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Get app</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectAdminSection("pricing")}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[13px] font-medium bg-[#c2e7ff] hover:bg-[#aedbff] text-[#001d35] dark:bg-sky-500/25 dark:hover:bg-sky-500/35 dark:text-sky-100 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Upgrade</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === "dark" ? "Switch to Light mode" : "Switch to Dark mode"}
            aria-label="Toggle color mode"
            className="w-9 h-9 rounded-full flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
          >
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onProfileClick}
            title={
              currentUser
                ? `${currentUser.name} · ${currentUserPlanName} Plan`
                : "Sign in"
            }
            className={cn(
              "flex items-center justify-center rounded-full transition-colors",
              currentUser
                ? "w-9 h-9 bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
                : "px-3.5 py-1.5 text-[13px] font-medium bg-[#1f1f1f] text-white dark:bg-white dark:text-gray-900 hover:opacity-90"
            )}
          >
            {currentUser ? initials || "HG" : "Sign in"}
          </button>
        </div>
      </header>

      {/* Centered Gemini-style Hero */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 pb-20 pt-4">
        {/* Category App Icons Strip */}
        <div className="flex items-center justify-center gap-2.5 sm:gap-3 mb-5">
          {TOOL_CATEGORIES.map((cat) => {
            const meta = CATEGORY_ICONS[cat.id];
            const Icon = meta.icon;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                title={cat.name}
                aria-label={cat.name}
                className={cn(
                  "w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center shadow-xs hover:scale-105 transition-transform",
                  meta.bg,
                  meta.fg
                )}
              >
                <Icon className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
              </button>
            );
          })}
        </div>

        {/* Main Headline */}
        <h1 className="text-[28px] sm:text-[36px] font-normal tracking-[-0.02em] text-center text-[#1f1f1f] dark:text-[#f1f3f4] max-w-xl leading-tight">
          What are we getting done today?
        </h1>

        {/* Primary "Get started" Pill */}
        <button
          type="button"
          onClick={() => onSelectCategory("all")}
          className="mt-4 px-5 py-2 rounded-full bg-white/90 dark:bg-[#1e1f20]/90 border border-gray-200/80 dark:border-white/10 shadow-xs hover:shadow-sm hover:bg-white dark:hover:bg-[#282a2c] text-[13px] font-medium text-gray-800 dark:text-gray-100 transition-all"
        >
          Get started
        </button>

        {/* Centered Pill Prompt Bar */}
        <div className="mt-6 w-full flex justify-center">
          <PromptBar
            onSubmit={onPromptSubmit}
            onSelectTool={(id, f) => onSelectTool(id, f)}
            onOpenAllTools={() => onSelectCategory("all")}
            selectedMode={selectedMode}
            onChangeMode={onChangeMode}
            placeholder="Ask Hello Ghana or type a tool (e.g., Merge PDFs, KNUST CWA)..."
          />
        </div>

        {/* Segmented Mode / View Pills (matching Chat | Task) */}
        <div className="mt-4 inline-flex items-center gap-1 p-1 rounded-full bg-white/75 dark:bg-[#1e1f20]/85 backdrop-blur-sm border border-gray-200/60 dark:border-white/10 shadow-xs">
          <span className="px-4 py-1 rounded-full text-[13px] font-medium bg-white dark:bg-[#2d2e30] text-gray-900 dark:text-gray-100 shadow-xs">
            Workspace
          </span>
          <button
            type="button"
            onClick={() => onSelectCategory("all")}
            className="px-4 py-1 rounded-full text-[13px] font-medium text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors"
          >
            All Tools ({TOOL_REGISTRY.length})
          </button>
          <button
            type="button"
            onClick={onOpenCommunity}
            className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[13px] font-medium text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Community</span>
          </button>
        </div>
      </div>
    </div>
  );
}
