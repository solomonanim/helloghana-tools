"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import {
  Download,
  Menu,
  ArrowLeft,
  Bot,
  FileStack,
  FileText,
  GraduationCap,
  BookOpen,
  Image as ImageIcon,
  PenLine,
  ShieldCheck,
  Palette,
  Loader2,
  CheckCircle2,
  ArrowUpRight,
  Home,
  Search,
  Plus,
  Sun,
  Moon,
  User as UserIcon,
  SlidersHorizontal,
  X,
  type LucideIcon,
} from "lucide-react";
import { Sidebar } from "./Sidebar";
import { BrandMark } from "./BrandMark";
import { PromptBar } from "./PromptBar";
import { GeminiHomeView } from "./GeminiHomeView";
import {
  ToolsFilterModal,
  EMPTY_TOOLS_FILTER,
  type ToolsFilterState,
} from "./ToolsFilterModal";
import { smartFilterAndRank } from "@/lib/smartSearch";
import { SearchModal } from "./SearchModal";
import { WelcomeModal } from "./WelcomeModal";
import { SettingsModal } from "./SettingsModal";
import { AuthModal, type AuthUser } from "./AuthModal";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import {
  listCloudProjects,
  saveCloudProject,
  deleteCloudProject,
} from "@/lib/cloudStorage";
import {
  AdminManagementView,
  type AdminSection,
} from "./admin/AdminManagementView";
import CommunityHubView from "./CommunityHubView";
import {
  DEFAULT_PRICING_PLANS,
  type PlanId,
  type PricingPlan,
  canAccessTool,
  getManagedUser,
  getPricingPlans,
  getRequiredPlanForTool,
  isAdminUser,
} from "@/lib/admin";
import {
  TOOL_CATEGORIES,
  TOOL_REGISTRY,
  getToolById,
  getToolsByCategory,
  matchToolFromPrompt,
} from "@/tools/registry";
import type { ToolCategoryId } from "@/tools/types";
import {
  listProjects,
  saveProject,
  deleteProject,
  getKV,
  setKV,
  type SavedProject,
} from "@/lib/storage";
import { cn } from "@/lib/utils";

const DIRECTORY_CARD_ICONS: Record<ToolCategoryId, LucideIcon> = {
  office: FileText,
  pdf: FileStack,
  design: ImageIcon,
  writing: PenLine,
  study: BookOpen,
  campus: GraduationCap,
};

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  suggestedToolIds?: string[];
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

class ToolErrorBoundary extends React.Component<
  { toolName: string; children: React.ReactNode },
  { hasError: boolean; isChunkError: boolean }
> {
  constructor(props: { toolName: string; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, isChunkError: false };
  }
  static getDerivedStateFromError(error: Error) {
    const msg = error?.message || "";
    const isChunkError =
      error?.name === "ChunkLoadError" ||
      msg.includes("ChunkLoadError") ||
      msg.includes("Loading chunk");
    return { hasError: true, isChunkError };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center py-24 px-6 text-center gap-3">
          <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
            {this.state.isChunkError
              ? `${this.props.toolName} needs a quick refresh to load the latest version.`
              : `Something went wrong loading ${this.props.toolName}.`}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-full text-xs font-semibold bg-[#fde293] hover:bg-[#fbd56a] text-gray-900 "
          >
            Reload Workspace
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function WorkspaceShell() {
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeToolId, setActiveToolId] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<ToolCategoryId | "all" | null>(null);
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [toolsFilter, setToolsFilter] = useState<ToolsFilterState>(EMPTY_TOOLS_FILTER);
  const [toolsSearchQuery, setToolsSearchQuery] = useState("");
  const [homeTab, setHomeTab] = useState<"workspace" | "tools">("tools");
  const [selectedMode, setSelectedMode] = useState<ToolCategoryId | "all">("all");
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [initialPrompt, setInitialPrompt] = useState<string>("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  const [projects, setProjects] = useState<SavedProject[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [currentUserPlan, setCurrentUserPlan] = useState<PlanId>("free");
  const [plans, setPlans] = useState<PricingPlan[]>(DEFAULT_PRICING_PLANS);
  const [activeAdminSection, setActiveAdminSection] = useState<AdminSection | null>(null);
  const [communityOpen, setCommunityOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<"login" | "signup" | "forgot">("login");
  const [authActionLabel, setAuthActionLabel] = useState<string | undefined>(undefined);
  const urlHydratedRef = useRef(false);
  const sharedFormIdRef = useRef<string | null>(null);
  const [pendingTool, setPendingTool] = useState<{
    toolId: string;
    files: File[];
    prompt: string;
  } | null>(null);
  const [sharedFormMode, setSharedFormMode] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const preGraphixThemeRef = useRef<"light" | "dark" | null>(null);
  const activeToolIdRef = useRef<string | null>(null);
  activeToolIdRef.current = activeToolId;
  const [dataSaver, setDataSaver] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [toolHeaderActions, setToolHeaderActions] = useState<React.ReactNode>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  // Load persisted state + projects + PWA listeners
  useEffect(() => {
    getKV<"light" | "dark">("theme", "light").then((savedTheme) => {
      if (activeToolIdRef.current === "graphix-studio") {
        preGraphixThemeRef.current = savedTheme;
        setTheme("dark");
        document.documentElement.classList.toggle("dark", true);
      } else {
        setTheme(savedTheme);
        document.documentElement.classList.toggle("dark", savedTheme === "dark");
      }
    });

    getKV<boolean>("dataSaver", false).then(setDataSaver);
    getPricingPlans().then(setPlans);

    // Subscribe to Firebase Auth state and sync Cloud Firestore projects when signed in
    let authRequestId = 0;
    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      const requestId = ++authRequestId;
      if (fbUser) {
        const mapped: AuthUser = {
          id: fbUser.uid,
          name: fbUser.displayName || fbUser.email?.split("@")[0] || "User",
          email: fbUser.email || "",
          photoURL: fbUser.photoURL,
        };
        setCurrentUser(mapped);
        setProjects([]);
        if (isAdminUser(fbUser.uid)) {
          setCurrentUserPlan("executive");
        } else {
          const profile = await getManagedUser(fbUser.uid);
          if (requestId !== authRequestId) return;
          setCurrentUserPlan(profile?.plan || "free");
        }
        const local = await listProjects(fbUser.uid);
        const cloud = await listCloudProjects(fbUser.uid);
        if (requestId !== authRequestId) return;
        const mergedMap = new Map<string, SavedProject>();
        local.forEach((p) => mergedMap.set(p.id, p));
        cloud.forEach((p) => {
          const existing = mergedMap.get(p.id);
          if (!existing || p.updatedAt >= existing.updatedAt) {
            mergedMap.set(p.id, p);
          }
        });
        setProjects(Array.from(mergedMap.values()).sort((a, b) => b.updatedAt - a.updatedAt));
      } else {
        setCurrentUser(null);
        setProjects([]);
        setCurrentUserPlan("free");
        setActiveAdminSection(null);
        listProjects().then((local) => {
          if (requestId === authRequestId) setProjects(local);
        });
      }
    });

    setIsOffline(!navigator.onLine);
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);

    // Cmd/Ctrl + K opens Search Modal
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.querySelector('.tiptap[contenteditable="true"]')) return;
      const eventIsInEditor = e.target instanceof HTMLElement && e.target.closest('[contenteditable="true"]');
      const editorHasFocus = document.activeElement instanceof HTMLElement && document.activeElement.closest('[contenteditable="true"]');
      if (eventIsInEditor || editorHasFocus) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);

    // Register Service Worker only in production; unregister stale SW on localhost dev
    if ("serviceWorker" in navigator) {
      const isLocalhost =
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1";
      if (isLocalhost) {
        navigator.serviceWorker.getRegistrations().then((regs) => {
          regs.forEach((r) => r.unregister());
        });
      } else {
        navigator.serviceWorker.register("/sw.js").catch(() => {
          // ignore if unavailable
        });
      }
    }

    // Restore active tool, category, or management section from URL query params on refresh
    const params = new URLSearchParams(window.location.search);
    const qTool = params.get("tool");
    const qCat = params.get("category");
    const qSection = params.get("section");
    if (qTool && getToolById(qTool)) {
      setActiveToolId(qTool);
      setSidebarExpanded(false);
      const qForm = params.get("form");
      const qExam = params.get("exam");
      if (qTool === "forms-studio" && qForm) {
        sharedFormIdRef.current = qForm;
        setSharedFormMode(true);
      } else if (qTool === "exam-scheduler" && qExam) {
        sharedFormIdRef.current = qExam;
        setSharedFormMode(true);
      }
    } else if (qSection === "users" || qSection === "pricing" || qSection === "payments") {
      setActiveAdminSection(qSection);
    } else if (qCat) {
      setActiveCategory(qCat as ToolCategoryId | "all");
      setHomeTab("tools");
    }
    urlHydratedRef.current = true;

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("keydown", onKeyDown);
      authRequestId += 1;
      unsubAuth();
    };
  }, []);

  // Automatically switch to dark mode when in Graphix Studio, and restore previous theme on exit
  useEffect(() => {
    if (activeToolId === "graphix-studio") {
      if (preGraphixThemeRef.current === null) {
        preGraphixThemeRef.current = theme;
      }
      if (theme !== "dark") {
        setTheme("dark");
      }
      document.documentElement.classList.toggle("dark", true);
    } else if (preGraphixThemeRef.current !== null) {
      const prevTheme = preGraphixThemeRef.current;
      preGraphixThemeRef.current = null;
      setTheme(prevTheme);
      document.documentElement.classList.toggle("dark", prevTheme === "dark");
    }
  }, [activeToolId]);

  const handleToggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    if (activeToolId === "graphix-studio") {
      preGraphixThemeRef.current = null;
    }
    setTheme(next);
    document.documentElement.classList.toggle("dark", next === "dark");
    setKV("theme", next);
  };

  const handleToggleDataSaver = () => {
    const next = !dataSaver;
    setDataSaver(next);
    setKV("dataSaver", next);
  };

  const handleInstallApp = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      setInstallPrompt(null);
    } else {
      setWelcomeOpen(true);
    }
  };

  const isAdmin = isAdminUser(currentUser?.id);

  // Sync active tool, category, or management section to URL so page refresh keeps the current view
  useEffect(() => {
    if (!urlHydratedRef.current || typeof window === "undefined") return;
    const params = new URLSearchParams();
    if (activeToolId) {
      params.set("tool", activeToolId);
      const existingForm = sharedFormIdRef.current || new URLSearchParams(window.location.search).get("form");
      const existingExam = sharedFormIdRef.current || new URLSearchParams(window.location.search).get("exam");
      if (activeToolId === "forms-studio" && existingForm) {
        params.set("form", existingForm);
      } else if (activeToolId === "exam-scheduler" && existingExam) {
        params.set("exam", existingExam);
      }
    } else if (activeAdminSection) params.set("section", activeAdminSection);
    else if (activeCategory) params.set("category", activeCategory);
    const qs = params.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState(null, "", nextUrl);
  }, [activeToolId, activeAdminSection, activeCategory]);
  const toolBackHandlerRef = useRef<(() => boolean) | null>(null);
  const lastCategoryRef = useRef<ToolCategoryId | "all" | null>(null);

  const registerToolBackHandler = useCallback((fn: (() => boolean) | null) => {
    toolBackHandlerRef.current = fn;
  }, []);

  const launchToolDirect = useCallback(
    (toolId: string, files: File[] = [], prompt = "", overridePlan?: PlanId, overrideAdmin?: boolean) => {
      const effectiveAdmin = overrideAdmin ?? isAdmin;
      const effectivePlan = overridePlan ?? currentUserPlan;
      if (!canAccessTool(toolId, effectivePlan, effectiveAdmin, plans)) {
        const reqPlan = getRequiredPlanForTool(toolId, plans);
        const tool = getToolById(toolId);
        setActiveToolId(null);
        setActiveCategory(null);
        setChatMessages([]);
        setActiveAdminSection("pricing");
        setMobileMenuOpen(false);
        setSaveToast(`${tool?.name || "This tool"} requires the ${reqPlan.name} plan`);
        setTimeout(() => setSaveToast(null), 3200);
        return;
      }
      toolBackHandlerRef.current = null;
      setActiveAdminSection(null);
      setCommunityOpen(false);
      setActiveToolId(toolId);
      setActiveCategory(null);
      setChatMessages([]);
      setAttachedFiles(files);
      setInitialPrompt(prompt);
      setSidebarExpanded(false);
      setMobileMenuOpen(false);
    },
    [isAdmin, currentUserPlan, plans]
  );

  const openTool = useCallback(
    (toolId: string, files: File[] = [], prompt = "") => {
      if (!currentUser) {
        const t = getToolById(toolId);
        setPendingTool({ toolId, files, prompt });
        setAuthActionLabel(t?.name || "this tool");
        setAuthOpen(true);
        return;
      }
      launchToolDirect(toolId, files, prompt);
    },
    [currentUser, launchToolDirect]
  );

  const handleAuthSuccess = async (user: AuthUser) => {
    setCurrentUser(user);
    const adminFlag = isAdminUser(user.id);
    const profile = adminFlag ? null : await getManagedUser(user.id);
    const plan: PlanId = adminFlag ? "executive" : profile?.plan || "free";
    setCurrentUserPlan(plan);
    setAuthOpen(false);
    setAuthActionLabel(undefined);
    if (pendingTool) {
      const next = pendingTool;
      setPendingTool(null);
      launchToolDirect(next.toolId, next.files, next.prompt, plan, adminFlag);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch {
      // ignore offline signOut errors
    }
    setCurrentUser(null);
    setActiveToolId(null);
    setActiveCategory(null);
    setChatMessages([]);
  };

  const handleNewWorkspace = () => {
    toolBackHandlerRef.current = null;
    lastCategoryRef.current = null;
    setActiveToolId(null);
    setActiveCategory(null);
    setActiveAdminSection(null);
    setCommunityOpen(false);
    setChatMessages([]);
    setAttachedFiles([]);
    setInitialPrompt("");
    setHomeTab("tools");
  };

  const handleSelectCategory = (cat: ToolCategoryId | "all") => {
    toolBackHandlerRef.current = null;
    lastCategoryRef.current = cat;
    setActiveToolId(null);
    setActiveAdminSection(null);
    setCommunityOpen(false);
    setChatMessages([]);
    setActiveCategory(cat);
    setHomeTab("tools");
  };

  const handleToolBack = () => {
    if (toolBackHandlerRef.current?.()) {
      return;
    }
    const currentTool = activeToolId ? getToolById(activeToolId) : null;
    if (currentTool) {
      const targetGroup = lastCategoryRef.current || currentTool.category;
      handleSelectCategory(targetGroup);
    } else {
      handleNewWorkspace();
    }
  };

  const handleSelectAdminSection = (section: AdminSection) => {
    toolBackHandlerRef.current = null;
    setActiveToolId(null);
    setActiveCategory(null);
    setChatMessages([]);
    setCommunityOpen(false);
    setActiveAdminSection(section);
    setMobileMenuOpen(false);
  };

  const handleSelectProject = (project: SavedProject) => {
    openTool(project.toolId);
  };

  const handleDeleteProject = async (id: string) => {
    await deleteProject(id);
    if (currentUser) {
      deleteCloudProject(currentUser.id, id);
    }
    setProjects((prev) => prev.filter((p) => p.id !== id));
  };

  const handleSaveProject = useCallback(
    async (title: string, preview?: string, data?: unknown) => {
      if (!activeToolId) return;
      const tool = getToolById(activeToolId);
      const ownerId = currentUser?.id;
      const proj: SavedProject = {
        id: `${ownerId || "local"}-${activeToolId}-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 32)}`,
        title,
        toolId: activeToolId,
        category: tool?.category || "office",
        updatedAt: Date.now(),
        ...(ownerId ? { ownerId } : {}),
        preview,
        data,
      };
      await saveProject(proj, ownerId);
      if (ownerId) {
        await saveCloudProject(ownerId, proj);
      }
      const local = await listProjects(ownerId);
      if (ownerId) {
        const cloud = await listCloudProjects(ownerId);
        const merged = new Map(local.map((project) => [project.id, project]));
        cloud.forEach((project) => merged.set(project.id, project));
        setProjects(Array.from(merged.values()).sort((a, b) => b.updatedAt - a.updatedAt));
      } else {
        setProjects(local);
      }
      setSaveToast(currentUser ? `Saved "${title}" to cloud & device` : `Saved "${title}" locally`);
      setTimeout(() => setSaveToast(null), 2600);
    },
    [activeToolId, currentUser]
  );

  const handlePromptSubmit = (query: string, files: File[]) => {
    const matched = matchToolFromPrompt(query, files);
    if (matched) {
      openTool(matched.id, files, query);
      return;
    }

    // Conversational fallback view (matching Screenshot #5)
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: query || `Uploaded ${files.map((f) => f.name).join(", ")}`,
    };
    const replyMsg: ChatMessage = {
      id: `a-${Date.now() + 1}`,
      role: "assistant",
      text: `To help you with "${query}" right here in Hello Ghana without installing any software, pick one of these interactive browser tools below — everything runs locally and saves automatically:`,
      suggestedToolIds: [
        "word-editor",
        "pdf-toolkit",
        "gpa-calculator",
        "plagiarism-checker",
        "flashcards-quiz",
        "poster-studio",
      ],
    };
    setActiveToolId(null);
    setActiveCategory(null);
    setChatMessages((prev) => [...prev, userMsg, replyMsg]);
  };

  const handleClearData = () => {
    if (typeof window !== "undefined") {
      localStorage.clear();
      indexedDB.deleteDatabase("hello-ghana-workspace");
      window.location.reload();
    }
  };

  const activeTool = activeToolId ? getToolById(activeToolId) : null;
  const ActiveToolComponent = activeTool?.component;

  const isHomeView = !activeTool && !activeCategory && !activeAdminSection && !communityOpen && chatMessages.length === 0;
  const isDirectoryView = !activeTool && !!activeCategory && !activeAdminSection && !communityOpen && chatMessages.length === 0;
  const isPortalLandingOnly = false;

  const effectiveCategories =
    toolsFilter.categories.length > 0
      ? toolsFilter.categories
      : activeCategory && activeCategory !== "all"
        ? [activeCategory]
        : [];

  const activeFilterCount =
    toolsFilter.quickFilters.length +
    effectiveCategories.length +
    toolsFilter.badges.length +
    toolsFilter.audiences.length;

  const directoryToolsBase = TOOL_REGISTRY.filter((tool) => {
    if (effectiveCategories.length > 0 && !effectiveCategories.includes(tool.category)) {
      return false;
    }

    if (toolsFilter.badges.length > 0) {
      const badge = (tool.badge || "").toUpperCase();
      if (!toolsFilter.badges.includes(badge)) return false;
    }

    if (toolsFilter.quickFilters.length > 0) {
      const matchesQuick = toolsFilter.quickFilters.some((qf) => {
        if (qf === "Popular") {
          return [
            "mark-scripts",
            "docx-editor",
            "pdf-editor-studio",
            "ghana-invoice-momo",
            "pass-checker",
            "waec-gpa-calculator",
          ].includes(tool.id);
        }
        if (qf === "Offline-Ready") {
          return tool.category !== "writing" || tool.id === "word-counter";
        }
        if (qf === "Educators & Marking") {
          return (
            tool.id === "mark-scripts" ||
            tool.id === "ges-lesson-planner" ||
            tool.category === "study" ||
            tool.category === "campus"
          );
        }
        if (qf === "Business & MoMo") {
          return (
            tool.id === "ghana-invoice-momo" ||
            tool.id === "excel-studio" ||
            tool.id === "ghana-forms"
          );
        }
        if (qf === "Documents & PDF") {
          return tool.category === "office" || tool.category === "pdf";
        }
        if (qf === "Creative & Design") {
          return tool.category === "design" || tool.id === "slides-deck";
        }
        if (toolsSearchQuery.trim()) {
      const q = toolsSearchQuery.trim().toLowerCase();
      const matchesSearch =
        tool.name.toLowerCase().includes(q) ||
        tool.shortName.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        (tool.badge && tool.badge.toLowerCase().includes(q)) ||
        tool.keywords.some((kw) => kw.toLowerCase().includes(q));
      if (!matchesSearch) return false;
    }

    return true;
      });
      if (!matchesQuick) return false;
    }

    if (toolsFilter.audiences.length > 0) {
      const matchesAudience = toolsFilter.audiences.some((aud) => {
        if (aud === "Citizens & Everyday") {
          return ["pdf", "design", "office"].includes(tool.category);
        }
        if (aud === "Teachers & Lecturers") {
          return (
            tool.id === "mark-scripts" ||
            tool.id === "ges-lesson-planner" ||
            tool.category === "study" ||
            tool.category === "writing"
          );
        }
        if (aud === "Businesses & SMEs") {
          return (
            tool.id === "ghana-invoice-momo" ||
            tool.id === "excel-studio" ||
            tool.id === "ghana-forms" ||
            tool.category === "pdf"
          );
        }
        if (aud === "University & SHS") {
          return tool.category === "campus" || tool.category === "study" || tool.category === "writing";
        }
        return true;
      });
      if (!matchesAudience) return false;
    }

    return true;
  });

  const directoryTools = smartFilterAndRank(
    directoryToolsBase,
    toolsSearchQuery,
    (tool) => [
      tool.name,
      tool.shortName,
      tool.badge,
      tool.description,
      tool.keywords.join(" "),
    ]
  );

  const quickSuggestions = [
    {
      icon: <Palette className="w-4 h-4 text-gray-500" />,
      label: "Design an SRC campaign poster with a QR code",
      toolId: "poster-studio",
    },
    {
      icon: <GraduationCap className="w-4 h-4 text-gray-500" />,
      label: "Calculate my KNUST CWA or UG 4.0 GPA",
      toolId: "gpa-calculator",
    },
    {
      icon: <FileStack className="w-4 h-4 text-gray-500" />,
      label: "Merge, split, or compress my assignment PDFs",
      toolId: "pdf-toolkit",
    },
    {
      icon: <ShieldCheck className="w-4 h-4 text-gray-500" />,
      label: "Check my essay for plagiarism & generate APA citations",
      toolId: "plagiarism-checker",
    },
  ];

  const activePlanName =
    plans.find((p) => p.id === (isAdmin ? "executive" : currentUserPlan))?.name || "Free";

  const handleProfileClick = () => {
    if (!currentUser) {
      setPendingTool(null);
      setAuthActionLabel(undefined);
      setAuthOpen(true);
    } else {
      setSettingsOpen(true);
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-white dark:bg-[#131314] text-[#1f1f1f] dark:text-[#e3e3e3]">
      {/* Left Collapsible Sidebar (hidden on landing home, about/support, and guest shared form mode) */}
      {!(sharedFormMode && !currentUser) && !isPortalLandingOnly && !isHomeView && (
        <Sidebar
          expanded={sidebarExpanded}
          onToggleExpand={() => setSidebarExpanded((v) => !v)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          activeToolId={activeToolId}
          activeCategory={activeCategory}
          projects={projects}
          onNewWorkspace={handleNewWorkspace}
          onOpenSearch={() => setSearchOpen(true)}
          onSelectCategory={handleSelectCategory}
          onSelectTool={(id) => openTool(id)}
          onSelectProject={handleSelectProject}
          onDeleteProject={handleDeleteProject}
          onOpenSettings={() => setSettingsOpen(true)}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          isAdmin={isAdmin}
          activeAdminSection={activeAdminSection}
          onSelectAdminSection={handleSelectAdminSection}
          communityOpen={communityOpen}
          onOpenCommunity={() => {
            setActiveToolId(null);
            setActiveCategory(null);
            setActiveAdminSection(null);
            setChatMessages([]);
            setCommunityOpen(true);
          }}
          currentUser={currentUser}
          currentUserPlanName={activePlanName}
          onProfileClick={handleProfileClick}
        />
      )}

      {isHomeView && !isPortalLandingOnly && !(sharedFormMode && !currentUser) && (
        <div className="md:hidden fixed inset-x-3 top-3 z-40 flex justify-between pointer-events-none">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="pointer-events-auto w-10 h-10 rounded-full bg-white/95 dark:bg-[#1e1f20]/95 border border-gray-200/70 dark:border-white/10 shadow-sm flex items-center justify-center text-gray-700 dark:text-gray-200"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button
            onClick={handleToggleTheme}
            title={theme === "dark" ? "Switch to Light mode" : "Switch to Dark mode"}
            aria-label="Toggle color mode"
            className="pointer-events-auto w-10 h-10 rounded-full bg-white/95 dark:bg-[#1e1f20]/95 border border-gray-200/70 dark:border-white/10 shadow-sm flex items-center justify-center text-gray-700 dark:text-gray-200 transition-colors"
          >
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      )}

      {/* Main Content Area */}
      <main className={`relative flex-1 flex flex-col h-screen min-w-0 overflow-hidden ${isHomeView || activeTool ? "pt-0 md:pt-0" : "pt-16 md:pt-0"}`}>
        {/* Top Floating Bar (hidden on tool detail pages, home view, portal landing, and guest shared form mode) */}
        {!(sharedFormMode && !currentUser) && !activeTool && !isPortalLandingOnly && !isHomeView && (
          <header className={`${isHomeView ? "hidden md:flex" : "flex"} fixed top-0 inset-x-0 md:sticky bg-transparent ${isHomeView ? "md:bg-transparent md:dark:bg-transparent" : "md:bg-white/95 md:dark:bg-[#131314]/95 md:backdrop-blur-md"} pointer-events-none md:pointer-events-auto items-center justify-between px-4 md:px-6 py-3 z-30 shrink-0`}>
          <div className="flex items-center gap-2 min-w-0 pointer-events-auto">
            {/* Mobile Hamburger */}
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden w-10 h-10 rounded-full bg-white/95 dark:bg-[#1e1f20]/95 border border-gray-200/70 dark:border-white/10 shadow-sm flex items-center justify-center text-gray-700 dark:text-gray-200"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            {activeCategory ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleNewWorkspace}
                  className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 text-gray-500 dark:text-gray-400 "
                  title="Back to Home"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <span className="text-[15px] font-medium text-gray-800 dark:text-gray-200">
                  {activeCategory === "all"
                    ? "All Tools"
                    : TOOL_CATEGORIES.find((c) => c.id === activeCategory)?.name}
                </span>
              </div>
            ) : null}
          </div>

          <div className="flex items-center gap-2 shrink-0 pointer-events-auto">
            {isOffline && (
              <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300">
                Offline Ready
              </span>
            )}
            <button
              onClick={handleToggleTheme}
              title={theme === "dark" ? "Switch to Light mode" : "Switch to Dark mode"}
              aria-label="Toggle color mode"
              className="md:hidden w-10 h-10 rounded-full bg-white/95 dark:bg-[#1e1f20]/95 border border-gray-200/70 dark:border-white/10 shadow-sm flex items-center justify-center text-gray-700 dark:text-gray-200 transition-colors"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>
        )}

        {/* Save confirmation toast */}
        {saveToast && (
          <div className="fixed top-16 right-6 z-50 flex items-center gap-2 px-4 py-2 rounded-full bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-xs font-medium shadow-lg">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 dark:text-emerald-600" />
            <span>{saveToast}</span>
          </div>
        )}

        {/* VIEW 1B (LEGACY): kept unreachable unless needed */}
        {false && isHomeView && !isDirectoryView && (
          <div className="relative flex-1 flex flex-col items-center justify-start px-4 pt-8 pb-16 overflow-y-auto bg-white dark:bg-[#131314]">
            <div className="w-full flex flex-col items-center">
              {/* Hero Banner Card */}
              <div className="relative w-full rounded-3xl bg-white dark:bg-[#1e1f20] px-5 py-8 sm:px-10 sm:py-10 overflow-hidden flex flex-col items-center">
                {/* Warm Greeting matching "Where should we start?" */}
                <h1 className="relative z-10 text-[26px] sm:text-[32px] font-normal tracking-[-0.02em] text-center text-[#1f1f1f] dark:text-[#f1f3f4] mb-7">
                  Hello — What are we getting done today?
                </h1>

                {/* Centered Pill Prompt Bar */}
                <div className="relative z-10 w-full flex justify-center">
                  <PromptBar
                    onSubmit={handlePromptSubmit}
                    onSelectTool={(id, f) => openTool(id, f)}
                    onOpenAllTools={() => handleSelectCategory("all")}
                    selectedMode={selectedMode}
                    onChangeMode={setSelectedMode}
                  />
                </div>

                {/* Segmented Toggle matching `Chat | Task` */}
                <div className="relative z-10 mt-4 inline-flex items-center gap-1 p-1 rounded-full bg-white/80 dark:bg-[#252628]/90 backdrop-blur-sm border border-gray-200/60 dark:border-white/10 shadow-xs">
                  <button
                    onClick={() => setHomeTab("workspace")}
                    className={cn(
                      "px-4 py-1 rounded-full text-[13px] font-medium ",
                      homeTab === "workspace"
                        ? "bg-[#fde293] dark:bg-amber-400/90 text-gray-900 shadow-xs"
                        : "text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
                    )}
                  >
                    Workspace
                  </button>
                  <button
                    onClick={() => setHomeTab("tools")}
                    className={cn(
                      "px-4 py-1 rounded-full text-[13px] font-medium ",
                      homeTab === "tools"
                        ? "bg-[#fde293] dark:bg-amber-400/90 text-gray-900 shadow-xs"
                        : "text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
                    )}
                  >
                    All Tools ({TOOL_REGISTRY.length})
                  </button>
                </div>
              </div>

              {/* Quick Suggestion Cards */}
              <div className="mt-7 w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {quickSuggestions.map((item) => (
                  <button
                    key={item.toolId}
                    onClick={() => openTool(item.toolId)}
                    className="group flex items-start gap-3 p-3.5 rounded-2xl bg-white dark:bg-[#1e1f20] border border-gray-200/80 dark:border-white/10 shadow-xs hover:border-gray-300 dark:hover:border-white/20 text-left"
                  >
                    <span className="p-2 rounded-xl bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-200 shrink-0">
                      {item.icon}
                    </span>
                    <span className="text-[13px] font-medium text-gray-800 dark:text-gray-200 leading-snug">
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>

              {/* Category Showcase Cards */}
              <div className="mt-8 w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {TOOL_CATEGORIES.map((cat) => {
                  const cardThemes: Record<string, { bg: string; pill: string; arrowBg: string; tags: string[]; desc: string }> = {
                    office: {
                      bg: "bg-[#8fd3f4]/75 dark:bg-sky-900/40",
                      pill: "bg-white/60 dark:bg-sky-800/60 text-sky-950 dark:text-sky-100",
                      arrowBg: "bg-[#8fd3f4]/80 dark:bg-sky-800/70 text-sky-950 dark:text-sky-100",
                      desc: "Create documents, spreadsheets, slides, and forms.",
                      tags: ["Word Docs", "Spreadsheets", "Slides"],
                    },
                    pdf: {
                      bg: "bg-[#fbd5b5]/80 dark:bg-orange-900/40",
                      pill: "bg-[#d9a982]/45 dark:bg-orange-800/60 text-orange-950 dark:text-orange-100",
                      arrowBg: "bg-[#fbd5b5]/90 dark:bg-orange-800/70 text-orange-950 dark:text-orange-100",
                      desc: "Merge, split, compress, sign, and convert PDFs.",
                      tags: ["PDF Editor", "Merge & Split", "Compress"],
                    },
                    design: {
                      bg: "bg-[#c7bdfc]/80 dark:bg-violet-900/40",
                      pill: "bg-[#a596f5]/50 dark:bg-violet-800/60 text-violet-950 dark:text-violet-100",
                      arrowBg: "bg-[#c7bdfc]/90 dark:bg-violet-800/70 text-violet-950 dark:text-violet-100",
                      desc: "Design flyers, posters, graphics, and edit videos.",
                      tags: ["Graphix Studio", "Video Studio", "QR Posters"],
                    },
                    writing: {
                      bg: "bg-[#8cf0d2]/75 dark:bg-emerald-900/40",
                      pill: "bg-[#5ad9b5]/50 dark:bg-emerald-800/60 text-emerald-950 dark:text-emerald-100",
                      arrowBg: "bg-[#8cf0d2]/85 dark:bg-emerald-800/70 text-emerald-950 dark:text-emerald-100",
                      desc: "Check originality, fix grammar, and cite sources.",
                      tags: ["Plagiarism", "APA Citations", "Essay Check"],
                    },
                    study: {
                      bg: "bg-[#fde293]/80 dark:bg-amber-900/40",
                      pill: "bg-[#e5bf5c]/45 dark:bg-amber-800/60 text-amber-950 dark:text-amber-100",
                      arrowBg: "bg-[#fde293]/90 dark:bg-amber-800/70 text-amber-950 dark:text-amber-100",
                      desc: "Solve equations, flashcards, and study timers.",
                      tags: ["Calculators", "Flashcards", "Timer"],
                    },
                    campus: {
                      bg: "bg-[#a8e6cf]/80 dark:bg-teal-900/40",
                      pill: "bg-[#6fd0ad]/50 dark:bg-teal-800/60 text-teal-950 dark:text-teal-100",
                      arrowBg: "bg-[#a8e6cf]/90 dark:bg-teal-800/70 text-teal-950 dark:text-teal-100",
                      desc: "Track KNUST CWA, UG 4.0 GPA, and timetables.",
                      tags: ["CWA / GPA", "Timetable", "Campus"],
                    },
                  };
                  const themeStyle = cardThemes[cat.id] || cardThemes.office;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleSelectCategory(cat.id)}
                      className="group rounded-2xl p-2 bg-white dark:bg-[#1e1f20] border border-gray-200/80 dark:border-white/10 shadow-xs hover:border-gray-300 dark:hover:border-white/20 text-left flex flex-col"
                    >
                      <div className={cn("rounded-xl p-4 flex-1 flex flex-col justify-between", themeStyle.bg)}>
                        <div>
                          <div className="text-[15px] font-semibold text-gray-900 dark:text-white">
                            {cat.name}
                          </div>
                          <p className="text-xs text-gray-800/85 dark:text-gray-200/90 mt-1.5 leading-relaxed">
                            {themeStyle.desc}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-1.5 mt-4">
                          {themeStyle.tags.map((tag) => (
                            <span
                              key={tag}
                              className={cn("px-2.5 py-1 rounded-full text-[11px] font-medium", themeStyle.pill)}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="px-2.5 pt-2.5 pb-1 flex items-center justify-between">
                        <span className="text-xs font-medium text-gray-800 dark:text-gray-200">
                          Explore
                        </span>
                        <span className={cn("w-7 h-7 rounded-full flex items-center justify-center", themeStyle.arrowBg)}>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* VIEW 1: FULL GEMINI-STYLE HOME PAGE (NO SIDEBAR) */}
        {isHomeView && (
          <GeminiHomeView
            onPromptSubmit={handlePromptSubmit}
            onSelectTool={(id, f) => openTool(id, f)}
            onSelectCategory={handleSelectCategory}
            onOpenCommunity={() => {
              setActiveToolId(null);
              setActiveCategory(null);
              setActiveAdminSection(null);
              setChatMessages([]);
              setCommunityOpen(true);
            }}
            onSelectAdminSection={handleSelectAdminSection}
            onInstallApp={handleInstallApp}
            onToggleTheme={handleToggleTheme}
            onProfileClick={handleProfileClick}
            selectedMode={selectedMode}
            onChangeMode={setSelectedMode}
            theme={theme}
            currentUser={currentUser}
            currentUserPlanName={activePlanName}
            isOffline={isOffline}
          />
        )}

        {/* VIEW 2: CATEGORIZED TOOL DIRECTORY GRID */}
        {isDirectoryView && (
          <div className="relative flex-1 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto px-4 md:px-8 pt-4 pb-10">
              <div className="w-full">
                {/* Directory Top Bar & Filters Trigger + Inline Search */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 mb-6">
                  <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          toolsFilter.categories.length === 0 &&
                          activeCategory &&
                          activeCategory !== "all"
                        ) {
                          setToolsFilter((prev) => ({
                            ...prev,
                            categories: [activeCategory],
                          }));
                        }
                        setFilterModalOpen(true);
                      }}
                      className={cn(
                        "inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold border transition-colors shrink-0",
                        activeFilterCount > 0
                          ? "bg-[#FCE8EE] dark:bg-rose-500/20 border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-200"
                          : "bg-white dark:bg-[#252628] border-gray-200/90 dark:border-white/10 text-gray-800 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-white/10"
                      )}
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      Filters
                      {activeFilterCount > 0 && (
                        <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold bg-rose-600 text-white">
                          {activeFilterCount}
                        </span>
                      )}
                    </button>

                    <div className="relative flex-1 min-w-[200px] max-w-[320px]">
                      <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={toolsSearchQuery}
                        onChange={(e) => setToolsSearchQuery(e.target.value)}
                        placeholder="Search tools..."
                        className="w-full pl-8 pr-7 py-1.5 rounded-full bg-white dark:bg-[#252628] border border-gray-200/90 dark:border-white/10 text-xs text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:outline-none focus:border-black dark:focus:border-white"
                      />
                      {toolsSearchQuery && (
                        <button
                          type="button"
                          onClick={() => setToolsSearchQuery("")}
                          aria-label="Clear search"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    {effectiveCategories.map((catId) => {
                      const cat = TOOL_CATEGORIES.find((c) => c.id === catId);
                      if (!cat) return null;
                      return (
                        <button
                          key={catId}
                          type="button"
                          onClick={() => {
                            const nextCats = effectiveCategories.filter((c) => c !== catId);
                            setToolsFilter((prev) => ({ ...prev, categories: nextCats }));
                            setActiveCategory(nextCats.length === 1 ? nextCats[0] : "all");
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-gray-100 dark:bg-white/10 text-gray-800 dark:text-gray-200 hover:bg-gray-200/80 dark:hover:bg-white/15"
                        >
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: cat.dotColor }}
                          />
                          {cat.name}
                          <X className="w-3 h-3 text-gray-500" />
                        </button>
                      );
                    })}

                    {toolsFilter.quickFilters.map((qf) => (
                      <button
                        key={qf}
                        type="button"
                        onClick={() =>
                          setToolsFilter((prev) => ({
                            ...prev,
                            quickFilters: prev.quickFilters.filter((x) => x !== qf),
                          }))
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-gray-100 dark:bg-white/10 text-gray-800 dark:text-gray-200 hover:bg-gray-200/80 dark:hover:bg-white/15"
                      >
                        {qf}
                        <X className="w-3 h-3 text-gray-500" />
                      </button>
                    ))}

                    {toolsFilter.badges.map((badge) => (
                      <button
                        key={badge}
                        type="button"
                        onClick={() =>
                          setToolsFilter((prev) => ({
                            ...prev,
                            badges: prev.badges.filter((x) => x !== badge),
                          }))
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-gray-100 dark:bg-white/10 text-gray-800 dark:text-gray-200 hover:bg-gray-200/80 dark:hover:bg-white/15"
                      >
                        {badge}
                        <X className="w-3 h-3 text-gray-500" />
                      </button>
                    ))}

                    {toolsFilter.audiences.map((aud) => (
                      <button
                        key={aud}
                        type="button"
                        onClick={() =>
                          setToolsFilter((prev) => ({
                            ...prev,
                            audiences: prev.audiences.filter((x) => x !== aud),
                          }))
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-gray-100 dark:bg-white/10 text-gray-800 dark:text-gray-200 hover:bg-gray-200/80 dark:hover:bg-white/15"
                      >
                        {aud}
                        <X className="w-3 h-3 text-gray-500" />
                      </button>
                    ))}

                    {activeFilterCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setToolsFilter(EMPTY_TOOLS_FILTER);
                          setActiveCategory("all");
                        }}
                        className="px-2.5 py-1 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline"
                      >
                        Clear all
                      </button>
                    )}
                  </div>

                  <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                    Showing {directoryTools.length} of {TOOL_REGISTRY.length} tools
                  </span>
                </div>

                <ToolsFilterModal
                  open={filterModalOpen}
                  value={
                    toolsFilter.categories.length === 0 &&
                    activeCategory &&
                    activeCategory !== "all"
                      ? { ...toolsFilter, categories: [activeCategory] }
                      : toolsFilter
                  }
                  onClose={() => setFilterModalOpen(false)}
                  onApply={(next) => {
                    setToolsFilter(next);
                    setActiveCategory(next.categories.length === 1 ? next.categories[0] : "all");
                    setFilterModalOpen(false);
                  }}
                />

                {/* Tool Cards Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pb-8">
                  {directoryTools.map((tool) => {
                    const catMeta = TOOL_CATEGORIES.find((c) => c.id === tool.category);
                    const dirThemes: Record<string, { bg: string; pill: string; arrowBg: string }> = {
                      office: {
                        bg: "bg-[#8fd3f4]/75 dark:bg-sky-900/40",
                        pill: "bg-white/60 dark:bg-sky-800/60 text-sky-950 dark:text-sky-100",
                        arrowBg: "bg-[#8fd3f4]/80 dark:bg-sky-800/70 text-sky-950 dark:text-sky-100",
                      },
                      pdf: {
                        bg: "bg-[#fbd5b5]/80 dark:bg-orange-900/40",
                        pill: "bg-[#d9a982]/45 dark:bg-orange-800/60 text-orange-950 dark:text-orange-100",
                        arrowBg: "bg-[#fbd5b5]/90 dark:bg-orange-800/70 text-orange-950 dark:text-orange-100",
                      },
                      design: {
                        bg: "bg-[#c7bdfc]/80 dark:bg-violet-900/40",
                        pill: "bg-[#a596f5]/50 dark:bg-violet-800/60 text-violet-950 dark:text-violet-100",
                        arrowBg: "bg-[#c7bdfc]/90 dark:bg-violet-800/70 text-violet-950 dark:text-violet-100",
                      },
                      writing: {
                        bg: "bg-[#8cf0d2]/75 dark:bg-emerald-900/40",
                        pill: "bg-[#5ad9b5]/50 dark:bg-emerald-800/60 text-emerald-950 dark:text-emerald-100",
                        arrowBg: "bg-[#8cf0d2]/85 dark:bg-emerald-800/70 text-emerald-950 dark:text-emerald-100",
                      },
                      study: {
                        bg: "bg-[#fde293]/80 dark:bg-amber-900/40",
                        pill: "bg-[#e5bf5c]/45 dark:bg-amber-800/60 text-amber-950 dark:text-amber-100",
                        arrowBg: "bg-[#fde293]/90 dark:bg-amber-800/70 text-amber-950 dark:text-amber-100",
                      },
                      campus: {
                        bg: "bg-[#a8e6cf]/80 dark:bg-teal-900/40",
                        pill: "bg-[#6fd0ad]/50 dark:bg-teal-800/60 text-teal-950 dark:text-teal-100",
                        arrowBg: "bg-[#a8e6cf]/90 dark:bg-teal-800/70 text-teal-950 dark:text-teal-100",
                      },
                    };
                    const themeStyle = dirThemes[tool.category] || dirThemes.office;
                    return (
                      <button
                        key={tool.id}
                        onClick={() => openTool(tool.id)}
                        className="group rounded-2xl p-2 bg-white dark:bg-[#1e1f20] border border-gray-200/80 dark:border-white/10 shadow-xs hover:border-gray-300 dark:hover:border-white/20 text-left flex flex-col"
                      >
                        <div className={cn("rounded-xl p-4 flex-1 flex flex-col justify-between", themeStyle.bg)}>
                          <div>
                            <h3 className="text-[15px] font-semibold text-gray-900 dark:text-white">
                              {tool.name}
                            </h3>
                            <p className="mt-1.5 text-xs text-gray-800/85 dark:text-gray-200/90 leading-relaxed line-clamp-2">
                              {tool.description}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-1.5 mt-4">
                            {catMeta?.shortName && (
                              <span className={cn("px-2.5 py-1 rounded-full text-[11px] font-medium", themeStyle.pill)}>
                                {catMeta.shortName}
                              </span>
                            )}
                            {tool.badge && (
                              <span className={cn("px-2.5 py-1 rounded-full text-[11px] font-medium", themeStyle.pill)}>
                                {tool.badge}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="px-2.5 pt-2.5 pb-1 flex items-center justify-between">
                          <span className="text-xs font-medium text-gray-800 dark:text-gray-200">
                            Open tool
                          </span>
                          <span className={cn("w-7 h-7 rounded-full flex items-center justify-center", themeStyle.arrowBg)}>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 3: CONVERSATIONAL WORKSPACE VIEW (matches Screenshot #5) */}
        {!activeTool && chatMessages.length > 0 && (
          <div className="relative flex-1 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto px-4 md:px-8 pt-6 pb-28">
              <div className="max-w-[740px] mx-auto space-y-6">
                {chatMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={cn(
                      "flex flex-col",
                      msg.role === "user" ? "items-end" : "items-start"
                    )}
                  >
                    {msg.role === "user" ? (
                      <div className="max-w-[75%] rounded-3xl bg-[#f1f3f4] dark:bg-[#282a2c] px-5 py-3.5 text-[14.5px] text-gray-900 dark:text-gray-100 leading-relaxed">
                        {msg.text}
                      </div>
                    ) : (
                      <div className="w-full space-y-4">
                        <div className="flex items-start gap-3">
                          <Bot className="w-5 h-5 text-blue-500 mt-0.5 shrink-0" />
                          <p className="text-[14.5px] text-gray-800 dark:text-gray-200 leading-relaxed">
                            {msg.text}
                          </p>
                        </div>
                        {msg.suggestedToolIds && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pl-8">
                            {msg.suggestedToolIds.map((tid) => {
                              const t = getToolById(tid);
                              if (!t) return null;
                              return (
                                <button
                                  key={t.id}
                                  onClick={() => openTool(t.id)}
                                  className="p-3.5 rounded-2xl border border-gray-200 dark:border-white/10 hover:border-blue-400 bg-white dark:bg-[#1e1f20] text-left "
                                >
                                  <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                                    {t.name}
                                  </div>
                                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2">
                                    {t.description}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="pointer-events-none absolute inset-x-0 bottom-0 px-4 pb-3 pt-2 z-20">
              <PromptBar
                docked
                onSubmit={handlePromptSubmit}
                onSelectTool={(id, f) => openTool(id, f)}
                onOpenAllTools={() => handleSelectCategory("all")}
                selectedMode={selectedMode}
                onChangeMode={setSelectedMode}
              />
              <p className="text-center text-[11px] text-gray-400 mt-1.5">
                Hello Ghana runs tools locally in your browser. Drafts save automatically to IndexedDB.
              </p>
            </div>
          </div>
        )}

        {/* VIEW 6: COMMUNITY HUB */}
        {communityOpen && (
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            <CommunityHubView
              currentUserName={currentUser?.name}
              isSignedIn={!!currentUser}
              onRequireAuth={() => {
                setPendingTool(null);
                setAuthInitialMode("login");
                setAuthActionLabel("participate in Community Hub");
                setAuthOpen(true);
              }}
            />
          </div>
        )}

        {/* VIEW 5: ADMIN MANAGEMENT / BILLING & PLANS */}
        {activeAdminSection && (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="flex-1 min-h-0 overflow-hidden bg-white dark:bg-[#161718]">
              <div className="hg-tool-frame h-full w-full">
                <AdminManagementView
                  section={activeAdminSection}
                  isAdmin={isAdmin}
                  currentUserId={currentUser?.id}
                  currentUserName={currentUser?.name}
                  currentUserEmail={currentUser?.email}
                  currentUserPlan={currentUserPlan}
                  plans={plans}
                  onPlansUpdated={setPlans}
                  onUserPlanChanged={(uid, plan) => {
                    if (uid === currentUser?.id) setCurrentUserPlan(plan);
                  }}
                  onSelectSection={handleSelectAdminSection}
                  onRequireAuth={() => {
                    setPendingTool(null);
                    setAuthInitialMode("signup");
                    setAuthActionLabel("upgrade your plan");
                    setAuthOpen(true);
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {/* VIEW 4: ACTIVE INTERACTIVE TOOL WORKSPACE + FLOATING PROMPT BAR */}
        {activeTool && ActiveToolComponent && (
          <div className="relative flex-1 flex flex-col min-h-0 bg-white dark:bg-[#161718]">
            <button
              type="button"
              onClick={handleToolBack}
              title="Back"
              aria-label="Back"
              className="absolute top-5 left-3 z-50 w-8 h-8 rounded-full bg-white/95 dark:bg-[#1e1f20]/95 border border-gray-200/80 dark:border-white/15 shadow-md hover:bg-gray-100 dark:hover:bg-white/15 flex items-center justify-center text-gray-700 dark:text-gray-200 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            {toolHeaderActions && (
              <div className="absolute top-3 right-3 z-40 flex items-center gap-2">
                {toolHeaderActions}
              </div>
            )}
            <div
              className={`flex-1 min-h-0 overflow-hidden ${
                !["word-editor", "slides-maker", "spreadsheet-studio", "graphics-studio", "graphix-studio", "poster-studio", "pdf-editor-studio", "forms-studio", "videos-studio"].includes(activeTool.id)
                  ? "pt-16"
                  : ""
              }`}
            >
              <div className="hg-tool-frame h-full w-full">
                <ToolErrorBoundary toolName={activeTool.name}>
                  <Suspense
                    fallback={
                      <div className="flex flex-col items-center justify-center py-24 text-gray-500 gap-3">
                        <Loader2 className="w-7 h-7 animate-spin text-blue-500" />
                        <span className="text-sm">Loading {activeTool.name}...</span>
                      </div>
                    }
                  >
                    <ActiveToolComponent
                      attachedFiles={attachedFiles}
                      initialPrompt={initialPrompt}
                      onSaveProject={handleSaveProject}
                      onRegisterBackHandler={registerToolBackHandler}
                      onRegisterHeaderActions={setToolHeaderActions}
                    />
                  </Suspense>
                </ToolErrorBoundary>
              </div>
            </div>
          </div>
        )}
        {/* Sticky Hanging Mobile Bottom Dock (Home, Search, Profile + All Tools '+'; hidden inside tool pages, home view, portal landing, and views with a sticky bottom PromptBar) */}
        {!(sharedFormMode && !currentUser) && !activeTool && !activeCategory && chatMessages.length === 0 && !isPortalLandingOnly && !isHomeView && (
          <div className="md:hidden fixed bottom-4 inset-x-0 z-40 flex items-center justify-center gap-2.5 px-4 pointer-events-none">
            <div className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-white/95 dark:bg-[#1e1f20]/95 backdrop-blur-md border border-gray-200/80 dark:border-white/10 shadow-[0_8px_28px_rgba(15,23,42,0.12)] px-2 py-1.5">
              <button
                type="button"
                onClick={handleNewWorkspace}
                aria-label="Home"
                className={cn(
                  "h-10 px-5 rounded-full flex items-center justify-center transition-colors",
                  isHomeView
                    ? "bg-[#fde293]/60 dark:bg-amber-400/20 text-amber-950 dark:text-amber-300"
                    : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10"
                )}
              >
                <Home className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search"
                className={cn(
                  "h-10 px-5 rounded-full flex items-center justify-center transition-colors",
                  searchOpen
                    ? "bg-[#fde293]/60 dark:bg-amber-400/20 text-amber-950 dark:text-amber-300"
                    : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10"
                )}
              >
                <Search className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={handleProfileClick}
                aria-label="Profile"
                className="h-10 px-4 rounded-full flex items-center justify-center transition-colors hover:bg-gray-100 dark:hover:bg-white/10"
              >
                {currentUser?.photoURL ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={currentUser.photoURL}
                    alt={currentUser.name}
                    className="w-7 h-7 rounded-full object-cover border border-gray-200 dark:border-white/15"
                  />
                ) : currentUser ? (
                  <span className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white text-xs font-bold flex items-center justify-center">
                    {currentUser.name.charAt(0).toUpperCase()}
                  </span>
                ) : (
                  <span className="w-7 h-7 rounded-full bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-gray-300 flex items-center justify-center">
                    <UserIcon className="w-4 h-4" />
                  </span>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleSelectCategory("all")}
              aria-label="All Tools"
              title="All Tools"
              className={cn(
                "pointer-events-auto w-12 h-12 rounded-full bg-white/95 dark:bg-[#1e1f20]/95 backdrop-blur-md border border-gray-200/80 dark:border-white/10 shadow-[0_8px_28px_rgba(15,23,42,0.12)] flex items-center justify-center transition-transform active:scale-95",
                activeCategory === "all"
                  ? "text-amber-700 dark:text-amber-400 ring-2 ring-amber-400/40"
                  : "text-gray-700 dark:text-gray-200"
              )}
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
        )}
      </main>

      {/* Modals */}
      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        projects={projects}
        onSelectTool={(id) => openTool(id)}
        onSelectProject={handleSelectProject}
      />
      <WelcomeModal
        open={welcomeOpen}
        onClose={() => setWelcomeOpen(false)}
        onExplore={() => {
          setWelcomeOpen(false);
          handleSelectCategory("all");
        }}
      />
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        currentUser={currentUser}
        currentUserPlan={currentUserPlan}
        plans={plans}
        isAdmin={isAdmin}
        onSignOut={handleSignOut}
        onOpenAuth={() => {
          setSettingsOpen(false);
          setPendingTool(null);
          setAuthActionLabel(undefined);
          setAuthOpen(true);
        }}
        onOpenBilling={() => {
          setSettingsOpen(false);
          handleSelectAdminSection("pricing");
        }}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        dataSaver={dataSaver}
        onToggleDataSaver={handleToggleDataSaver}
        isOffline={isOffline}
        onClearData={handleClearData}
      />
      <AuthModal
        open={authOpen}
        initialMode={authInitialMode}
        actionLabel={authActionLabel}
        onClose={() => {
          setAuthOpen(false);
          setAuthInitialMode("login");
          setPendingTool(null);
        }}
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
}
