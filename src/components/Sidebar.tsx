"use client";

import React, { useState } from "react";
import {
  Home,
  Search,
  LayoutGrid,
  Image as ImageIcon,
  FileText,
  FileStack,
  ShieldCheck,
  Filter,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  Trash2,
  Users,
  Banknote,
  Receipt,
  ChevronDown,
  ChevronRight,
  User as UserIcon,
  Calendar,
  Building2,
  FileBadge2,
  HelpCircle,
} from "lucide-react";
import { BrandMark } from "./BrandMark";
import type { AdminSection } from "./admin/AdminManagementView";
import type { AuthUser } from "./AuthModal";
import type { ToolCategoryId } from "@/tools/types";
import type { SavedProject } from "@/lib/storage";
import { cn } from "@/lib/utils";

interface SidebarProps {
  expanded: boolean;
  onToggleExpand: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  activeToolId: string | null;
  activeCategory: ToolCategoryId | "all" | null;
  projects: SavedProject[];
  onNewWorkspace: () => void;
  onOpenSearch: () => void;
  onSelectCategory: (cat: ToolCategoryId | "all") => void;
  onSelectTool: (toolId: string) => void;
  onSelectProject: (project: SavedProject) => void;
  onDeleteProject: (id: string) => void;
  onOpenSettings: () => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  isAdmin: boolean;
  activeAdminSection: AdminSection | null;
  onSelectAdminSection: (section: AdminSection) => void;
  communityOpen?: boolean;
  onOpenCommunity?: () => void;
  currentUser: AuthUser | null;
  currentUserPlanName: string;
  onProfileClick: () => void;
}

export function Sidebar({
  expanded,
  onToggleExpand,
  mobileOpen,
  onCloseMobile,
  activeToolId,
  activeCategory,
  projects,
  onNewWorkspace,
  onOpenSearch,
  onSelectCategory,
  onSelectTool,
  onSelectProject,
  onDeleteProject,
  onOpenSettings,
  theme,
  onToggleTheme,
  isAdmin,
  activeAdminSection,
  onSelectAdminSection,
  communityOpen,
  onOpenCommunity,
  currentUser,
  currentUserPlanName,
  onProfileClick,
}: SidebarProps) {
  const [filterPinned, setFilterPinned] = useState(false);
  const [mgmtOpen, setMgmtOpen] = useState(true);

  const visibleProjects = filterPinned
    ? projects.filter((project) => project.pinned)
    : projects;

  // Collapsed Desktop Icon Rail
  const collapsedRail = (
    <aside className="hidden md:flex flex-col items-center justify-between w-[60px] h-screen py-3.5 bg-[#fafafa] dark:bg-[#1b1c1e] shrink-0 select-none z-30">
      <div className="flex flex-col items-center gap-3 w-full">
        {/* Top brand mark */}
        <button
          onClick={onToggleExpand}
          title="Open sidebar"
          className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
        >
          <BrandMark size={30} />
        </button>

        <div className="flex flex-col items-center gap-1.5 mt-1">
          <RailButton
            icon={<Home className="w-[18px] h-[18px]" />}
            label="Home"
            active={!activeToolId && !activeCategory && !activeAdminSection && !communityOpen}
            onClick={onNewWorkspace}
          />
          {onOpenCommunity && (
            <RailButton
              icon={<Users className="w-[18px] h-[18px]" />}
              label="Community"
              active={!!communityOpen}
              onClick={onOpenCommunity}
            />
          )}
          <RailButton
            icon={<LayoutGrid className="w-[18px] h-[18px]" />}
            label="Tools"
            active={activeCategory === "all"}
            onClick={() => onSelectCategory("all")}
          />
          <RailButton
            icon={<FileText className="w-[18px] h-[18px]" />}
            label="Document Editor"
            active={activeToolId === "word-editor"}
            onClick={() => onSelectTool("word-editor")}
          />
          <RailButton
            icon={<FileStack className="w-[18px] h-[18px]" />}
            label="PDF Studio"
            active={activeToolId === "pdf-editor-studio"}
            onClick={() => onSelectTool("pdf-editor-studio")}
          />
          <RailButton
            icon={<ImageIcon className="w-[18px] h-[18px]" />}
            label="Image & Design"
            active={activeCategory === "design" || activeToolId === "graphix-studio"}
            onClick={() => onSelectTool("graphix-studio")}
          />
          {isAdmin && (
            <RailButton
              icon={<ShieldCheck className="w-[18px] h-[18px]" />}
              label="Management (Users, Pricing, Payments, Events)"
              active={activeAdminSection === "users" || activeAdminSection === "pricing" || activeAdminSection === "payments" || activeAdminSection === "events"}
              onClick={() => onSelectAdminSection("users")}
            />
          )}
        </div>
      </div>

      {/* Bottom Expand + Theme + Settings + Profile Avatar */}
      <div className="flex flex-col items-center gap-2">
        <RailButton
          icon={<PanelLeftOpen className="w-[18px] h-[18px]" />}
          label="Expand sidebar"
          onClick={onToggleExpand}
        />
        <RailButton
          icon={
            theme === "dark" ? (
              <Sun className="w-[18px] h-[18px]" />
            ) : (
              <Moon className="w-[18px] h-[18px]" />
            )
          }
          label={theme === "dark" ? "Switch to Light mode" : "Switch to Dark mode"}
          onClick={onToggleTheme}
        />
        <RailButton
          icon={<Settings className="w-[18px] h-[18px]" />}
          label="Settings"
          onClick={onOpenSettings}
        />
        <button
          onClick={onProfileClick}
          title={
            currentUser
              ? `${currentUser.name} · ${currentUserPlanName} Plan`
              : "Sign in / Create account"
          }
          className="relative w-9 h-9 rounded-full flex items-center justify-center shadow-sm hover:opacity-90  focus:outline-none"
        >
          {currentUser?.photoURL ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={currentUser.photoURL}
              alt={currentUser.name}
              className="w-9 h-9 rounded-full object-cover border border-gray-200 dark:border-white/15"
            />
          ) : currentUser ? (
            <span className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white text-xs font-bold flex items-center justify-center">
              {currentUser.name.charAt(0).toUpperCase()}
            </span>
          ) : (
            <span className="w-9 h-9 rounded-full bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-white/15 flex items-center justify-center">
              <UserIcon className="w-4 h-4" />
            </span>
          )}
          {currentUser && (
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#131314]" />
          )}
        </button>
      </div>
    </aside>
  );

  // Expanded Sidebar (matches Screenshot #3 & #6)
  const expandedPanel = (
    <aside
      className={cn(
        "flex flex-col justify-between h-screen w-[268px] bg-[#fafafa] dark:bg-[#1b1c1e] shrink-0 select-none z-[60] transition-all",
        mobileOpen
          ? "fixed inset-y-0 left-0 shadow-2xl"
          : "hidden md:flex"
      )}
    >
      {/* Top Header */}
      <div className="flex items-center justify-between px-4 pt-5 pb-2 min-h-8">
        <button
          onClick={onNewWorkspace}
          className="flex items-center gap-2 text-left group"
        >
          <BrandMark size={28} />
          <span className="text-[16px] font-medium tracking-tight text-gray-900 dark:text-gray-100">
            Hello Ghana
          </span>
        </button>
        <div className="flex items-center gap-1">
          <button
            onClick={onOpenSearch}
            title="Search (⌘K)"
            className="p-2 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-200/70 dark:hover:bg-white/10 "
          >
            <Search className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              if (mobileOpen) onCloseMobile();
              else onToggleExpand();
            }}
            title="Close sidebar"
            className="p-2 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-200/70 dark:hover:bg-white/10 "
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Middle */}
      <div className="flex-1 overflow-y-auto px-2.5 py-1 space-y-3">
        {/* Primary Navigation: Home, Ghana Info, National Documents, Tools */}
        <div className="space-y-0.5">
          <button
            onClick={() => {
              onNewWorkspace();
              onCloseMobile();
            }}
            className={cn(
              "w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13.5px] font-medium ",
              !activeToolId && !activeCategory && !activeAdminSection && !communityOpen
                ? "bg-[#eceef1] dark:bg-white/10 text-gray-900 dark:text-white"
                : "text-gray-700 dark:text-gray-300 hover:bg-gray-200/60 dark:hover:bg-white/5"
            )}
          >
            <Home className="w-[17px] h-[17px]" />
            <span>Home</span>
          </button>

          {onOpenCommunity && (
            <button
              onClick={() => {
                onOpenCommunity();
                onCloseMobile();
              }}
              className={cn(
                "w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13.5px] ",
                communityOpen
                  ? "bg-[#eceef1] dark:bg-white/10 text-gray-900 dark:text-white font-medium"
                  : "text-gray-700 dark:text-gray-300 hover:bg-gray-200/60 dark:hover:bg-white/5"
              )}
            >
              <Users className="w-[17px] h-[17px] text-gray-500" />
              <span>Community</span>
            </button>
          )}

          <button
            onClick={() => {
              onSelectCategory("all");
              onCloseMobile();
            }}
            className={cn(
              "w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13.5px] ",
              activeCategory === "all"
                ? "bg-[#eceef1] dark:bg-white/10 text-gray-900 dark:text-white font-medium"
                : "text-gray-700 dark:text-gray-300 hover:bg-gray-200/60 dark:hover:bg-white/5"
            )}
          >
            <LayoutGrid className="w-[17px] h-[17px] text-gray-500" />
            <span>Tools</span>
          </button>
        </div>

        {/* Featured Quick Tools */}
        <div className="pt-1 border-t border-gray-200/60 dark:border-white/5 space-y-0.5">
          <div className="px-3 py-1 text-[11px] font-medium text-gray-400 dark:text-gray-500">
            Quick Tools
          </div>
          <button
            onClick={() => {
              onSelectTool("word-editor");
              onCloseMobile();
            }}
            className={cn(
              "w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13.5px] ",
              activeToolId === "word-editor"
                ? "bg-[#eceef1] dark:bg-white/10 text-gray-900 dark:text-white font-medium"
                : "text-gray-700 dark:text-gray-300 hover:bg-gray-200/60 dark:hover:bg-white/5"
            )}
          >
            <FileText className="w-[17px] h-[17px] text-gray-500" />
            <span>Document Editor</span>
          </button>
          <button
            onClick={() => {
              onSelectTool("pdf-editor-studio");
              onCloseMobile();
            }}
            className={cn(
              "w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13.5px] ",
              activeToolId === "pdf-editor-studio"
                ? "bg-[#eceef1] dark:bg-white/10 text-gray-900 dark:text-white font-medium"
                : "text-gray-700 dark:text-gray-300 hover:bg-gray-200/60 dark:hover:bg-white/5"
            )}
          >
            <FileStack className="w-[17px] h-[17px] text-gray-500" />
            <span>PDF Studio</span>
          </button>
          <button
            onClick={() => {
              onSelectTool("graphix-studio");
              onCloseMobile();
            }}
            className={cn(
              "w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13.5px] ",
              activeToolId === "graphix-studio"
                ? "bg-[#eceef1] dark:bg-white/10 text-gray-900 dark:text-white font-medium"
                : "text-gray-700 dark:text-gray-300 hover:bg-gray-200/60 dark:hover:bg-white/5"
            )}
          >
            <ImageIcon className="w-[17px] h-[17px] text-gray-500" />
            <span>Image &amp; Design</span>
          </button>
        </div>

        {/* Admin-Only Management Section with Users, Pricing, Payments submenu */}
        {isAdmin && (
          <div className="pt-1 space-y-0.5">
            <button
              type="button"
              onClick={() => setMgmtOpen((v) => !v)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-[13.5px] font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-200/60 dark:hover:bg-white/5 transition-colors"
            >
              <span className="flex items-center gap-2.5">
                <ShieldCheck className="w-[17px] h-[17px]" />
                <span>Management</span>
              </span>
              {mgmtOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
            {mgmtOpen && (
              <div className="pl-5 space-y-0.5">
                {(
                  [
                    { id: "users", label: "Users", icon: <Users className="w-4 h-4" /> },
                    { id: "pricing", label: "Pricing", icon: <Banknote className="w-4 h-4" /> },
                    { id: "payments", label: "Payments", icon: <Receipt className="w-4 h-4" /> },
                    { id: "events", label: "Events", icon: <Calendar className="w-4 h-4" /> },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectAdminSection(item.id);
                      onCloseMobile();
                    }}
                    className={cn(
                      "w-full flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-[13px] ",
                      activeAdminSection === item.id
                        ? "bg-[#fde293]/60 dark:bg-amber-400/20 text-amber-950 dark:text-amber-300 font-semibold"
                        : "text-gray-600 dark:text-gray-300 hover:bg-gray-200/60 dark:hover:bg-white/5"
                    )}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Recent / All Activity Section (matches Screenshot #3 & #6) */}
        <div className="space-y-1 pt-1">
          <div className="flex items-center justify-between px-3">
            <span className="text-[11.5px] font-medium text-gray-400 dark:text-gray-500">
              {filterPinned ? "Pinned" : "Recent"}
            </span>
            <button
              onClick={() => setFilterPinned((v) => !v)}
              title={filterPinned ? "Show all recent" : "Filter pinned"}
              className={cn(
                "p-1 rounded-md ",
                filterPinned
                  ? "text-amber-950 bg-[#fde293]/55 dark:bg-amber-400/20 dark:text-amber-300"
                  : "text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              )}
            >
              <Filter className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-0.5">
            {visibleProjects.map((proj) => (
              <div
                key={proj.id}
                className="group flex items-center justify-between gap-1 px-3 py-1.5 rounded-xl text-[13px] text-gray-700 dark:text-gray-300 hover:bg-gray-200/60 dark:hover:bg-white/5 "
              >
                <button
                  onClick={() => {
                    onSelectProject(proj);
                    onCloseMobile();
                  }}
                  className="flex-1 text-left truncate"
                >
                  {proj.title}
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteProject(proj.id);
                  }}
                  title="Remove from recent"
                  className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-gray-400 hover:text-red-500 "
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Theme + Settings + Profile Avatar (very last item) */}
      <div className="px-3 py-3 border-t border-gray-200/60 dark:border-white/5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            onClick={onToggleTheme}
            title="Toggle Light / Dark mode"
            className="p-2 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-200/70 dark:hover:bg-white/10 "
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
          <button
            onClick={onOpenSettings}
            title="Workspace Settings"
            className="p-2 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-200/70 dark:hover:bg-white/10 "
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onProfileClick();
          }}
          className="hidden md:flex items-center gap-2.5 min-w-0 flex-1 text-left px-2 py-1 rounded-xl hover:bg-gray-200/60 dark:hover:bg-white/5 "
          title={
            currentUser
              ? `${currentUser.name} (${currentUserPlanName} Plan) — Click for profile & settings`
              : "Click to sign in or create an account"
          }
        >
          {currentUser?.photoURL ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={currentUser.photoURL}
              alt={currentUser.name}
              className="w-8 h-8 rounded-full object-cover border border-gray-200 dark:border-white/15 shrink-0"
            />
          ) : currentUser ? (
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-sm">
              {currentUser.name.charAt(0).toUpperCase()}
            </div>
          ) : (
            <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-white/10 text-gray-600 dark:text-gray-300 flex items-center justify-center shrink-0">
              <UserIcon className="w-4 h-4" />
            </div>
          )}
          <div className="min-w-0">
            <div className="text-[13px] font-medium text-gray-900 dark:text-gray-100 truncate">
              {currentUser ? currentUser.name : "Sign in"}
            </div>
            <div className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
              {currentUser
                ? `${isAdmin ? "Admin · " : ""}${currentUserPlanName} Plan`
                : "Log in / Sign up"}
            </div>
          </div>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/30 backdrop-blur-[1px] md:hidden"
          onClick={onCloseMobile}
        />
      )}
      {expanded || mobileOpen ? expandedPanel : collapsedRail}
      {!expanded && !mobileOpen && (
        <button
          onClick={onToggleExpand}
          className="hidden"
          aria-label="Open sidebar"
        >
          <PanelLeftOpen className="w-4 h-4" />
        </button>
      )}
    </>
  );
}

function RailButton({
  icon,
  label,
  active,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      className={cn(
        "w-10 h-10 rounded-full flex items-center justify-center ",
        active
          ? "bg-[#fde293]/55 dark:bg-amber-400/20 text-amber-950 dark:text-amber-300"
          : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/10 hover:text-gray-900 dark:hover:text-white"
      )}
    >
      {icon}
    </button>
  );
}
