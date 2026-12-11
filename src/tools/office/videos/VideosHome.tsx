"use client";

import React, { useState } from "react";
import {
  Plus,
  CircleDot,
  Upload,
  LayoutTemplate,
  List,
  LayoutGrid,
  ArrowDownAZ,
  FolderOpen,
  Film,
  Bot,
  User,
  Users,
  FileText,
  Presentation,
  Trash2,
} from "lucide-react";

export interface VideoScene {
  id: string;
  title: string;
  subtitle: string;
  script: string;
  durationSec: number;
  bg: string;
  accent: string;
  textColor: string;
  mediaUrl?: string;
  mediaType?: "image" | "video";
  avatarMode?: "none" | "ai-avatar" | "personal-avatar";
}

export interface SavedVideoProject {
  id: string;
  title: string;
  scenes: VideoScene[];
  updatedAt: number;
}

export const VIDEO_TEMPLATES: {
  id: string;
  name: string;
  category: string;
  accent: string;
  build: () => VideoScene[];
}[] = [
  {
    id: "explainer",
    name: "Lecture Explainer Video",
    category: "Education",
    accent: "#7C3AED",
    build: () => [
      {
        id: "sc-1",
        title: "Welcome to Today's Topic",
        subtitle: "A 60-second student visual breakdown",
        script: "Welcome everyone! In this short video, we will break down the key concepts step by step.",
        durationSec: 5,
        bg: "#1E1B4B",
        accent: "#818CF8",
        textColor: "#FFFFFF",
      },
      {
        id: "sc-2",
        title: "Core Idea & Formula",
        subtitle: "Understanding the fundamentals with real examples",
        script: "First, let's look at the core principle and why it matters in everyday Ghanaian engineering and science.",
        durationSec: 6,
        bg: "#0F172A",
        accent: "#38BDF8",
        textColor: "#FFFFFF",
      },
      {
        id: "sc-3",
        title: "Key Takeaways",
        subtitle: "Summary & Next Steps for Revision",
        script: "To recap, keep these three takeaways in mind for your upcoming quiz and lab report. Thanks for watching!",
        durationSec: 5,
        bg: "#064E3B",
        accent: "#34D399",
        textColor: "#FFFFFF",
      },
    ],
  },
  {
    id: "project-pitch",
    name: "Campus Project Pitch",
    category: "Presentation",
    accent: "#2563EB",
    build: () => [
      {
        id: "sc-p1",
        title: "Our Campus Innovation",
        subtitle: "Solving real student problems with technology",
        script: "Hi judges and classmates! Today we are excited to pitch our campus innovation project.",
        durationSec: 5,
        bg: "#172554",
        accent: "#60A5FA",
        textColor: "#FFFFFF",
      },
      {
        id: "sc-p2",
        title: "The Problem & Our Solution",
        subtitle: "Fast, offline-first, and built for every student",
        script: "Students often struggle with expensive tools and slow internet. Our solution runs directly in the browser.",
        durationSec: 6,
        bg: "#1E293B",
        accent: "#38BDF8",
        textColor: "#FFFFFF",
      },
    ],
  },
  {
    id: "lab-walkthrough",
    name: "Lab Experiment Walkthrough",
    category: "Science",
    accent: "#059669",
    build: () => [
      {
        id: "sc-l1",
        title: "Physics 102 Lab Demo",
        subtitle: "Apparatus, Hypothesis & Procedure",
        script: "In this lab walkthrough, we measure oscillation periods across five pendulum lengths.",
        durationSec: 5,
        bg: "#064E3B",
        accent: "#6EE7B7",
        textColor: "#FFFFFF",
      },
      {
        id: "sc-l2",
        title: "Observed Results",
        subtitle: "Measured vs. Theoretical Values",
        script: "Our measured values closely matched the theoretical formula within a two percent margin of error.",
        durationSec: 5,
        bg: "#111827",
        accent: "#34D399",
        textColor: "#FFFFFF",
      },
    ],
  },
];

interface VideosHomeProps {
  projects: SavedVideoProject[];
  onCreateBlank: () => void;
  onStartRecord: () => void;
  onUploadFile: (f: File) => void;
  onOpenTemplates: () => void;
  onStartAiVideo: () => void;
  onStartPersonalAvatar: () => void;
  onStartAiAvatar: () => void;
  onStartDocsToVideo: () => void;
  onStartSlidesToVideo: () => void;
  onOpenProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
}

export function VideosHome({
  projects,
  onCreateBlank,
  onStartRecord,
  onUploadFile,
  onOpenTemplates,
  onStartAiVideo,
  onStartPersonalAvatar,
  onStartAiAvatar,
  onStartDocsToVideo,
  onStartSlidesToVideo,
  onOpenProject,
  onDeleteProject,
}: VideosHomeProps) {
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortAlpha, setSortAlpha] = useState(false);

  const sorted = [...projects].sort((a, b) =>
    sortAlpha ? a.title.localeCompare(b.title) : b.updatedAt - a.updatedAt
  );

  const featureCards = [
    {
      id: "ai-video",
      label: "Create AI videos",
      onClick: onStartAiVideo,
      art: (
        <div className="w-full h-full bg-gradient-to-br from-slate-700 via-sky-800 to-indigo-900 flex items-center justify-center relative overflow-hidden">
          <div className="absolute -top-6 -right-6 w-20 h-20 rounded-full bg-sky-400/25 blur-xl" />
          <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/25 flex items-center justify-center">
            <Bot className="w-6 h-6 text-sky-200" />
          </div>
        </div>
      ),
    },
    {
      id: "personal-avatar",
      label: "Personal avatar",
      onClick: onStartPersonalAvatar,
      art: (
        <div className="w-full h-full bg-gradient-to-br from-amber-200 via-orange-200 to-stone-300 flex items-center justify-center relative overflow-hidden">
          <div className="w-14 h-14 rounded-full bg-white/80 shadow-sm flex items-center justify-center">
            <User className="w-7 h-7 text-amber-800" />
          </div>
        </div>
      ),
    },
    {
      id: "ai-avatar",
      label: "AI avatar",
      onClick: onStartAiAvatar,
      art: (
        <div className="w-full h-full bg-gradient-to-br from-slate-200 via-blue-100 to-purple-200 flex items-center justify-center relative overflow-hidden">
          <div className="w-14 h-14 rounded-full bg-white/85 shadow-sm flex items-center justify-center">
            <Users className="w-7 h-7 text-indigo-700" />
          </div>
        </div>
      ),
    },
    {
      id: "docs-to-video",
      label: "Docs to video",
      onClick: onStartDocsToVideo,
      art: (
        <div className="w-full h-full bg-gradient-to-br from-indigo-600 via-blue-600 to-purple-700 flex items-center justify-center relative overflow-hidden">
          <div className="w-24 h-16 rounded-xl bg-white shadow-md flex items-center justify-center">
            <FileText className="w-7 h-7 text-[#4285F4]" />
          </div>
        </div>
      ),
    },
    {
      id: "slides-to-video",
      label: "Slides to video",
      onClick: onStartSlidesToVideo,
      art: (
        <div className="w-full h-full bg-gradient-to-br from-amber-400 via-amber-500 to-orange-500 flex items-center justify-center relative overflow-hidden">
          <div className="w-14 h-11 rounded-xl bg-white/25 backdrop-blur-sm border border-white/40 flex items-center justify-center shadow-sm">
            <Presentation className="w-6 h-6 text-white" />
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className="rounded-2xl bg-white dark:bg-[#1e1f20] border border-gray-200/80 dark:border-white/10 shadow-sm overflow-hidden min-h-[600px]">
      {/* Centered "Get started" Header + 4 Pill Actions + 5 Visual Cards */}
      <div className="bg-gradient-to-b from-[#F8FAFD] to-white dark:from-[#252628] dark:to-[#1e1f20] px-6 py-8 border-b border-gray-200/70 dark:border-white/10">
        <div className="w-full space-y-6">
          <div className="text-center space-y-4">
            <h2 className="text-xl font-medium text-gray-800 dark:text-gray-100">
              Get started
            </h2>

            {/* 4 Pill Buttons matching Google Vids */}
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={onCreateBlank}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#E9EEF6] dark:bg-white/10 hover:bg-[#dce4f0] dark:hover:bg-white/15 text-xs font-medium text-gray-800 dark:text-gray-100 "
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Blank video</span>
              </button>

              <button
                type="button"
                onClick={onStartRecord}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#E9EEF6] dark:bg-white/10 hover:bg-[#dce4f0] dark:hover:bg-white/15 text-xs font-medium text-gray-800 dark:text-gray-100 "
              >
                <CircleDot className="w-3.5 h-3.5 text-red-500" />
                <span>Record</span>
              </button>

              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#E9EEF6] dark:bg-white/10 hover:bg-[#dce4f0] dark:hover:bg-white/15 text-xs font-medium text-gray-800 dark:text-gray-100  cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload</span>
                <input
                  type="file"
                  accept="video/*,image/*"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.[0]) onUploadFile(e.target.files[0]);
                  }}
                />
              </label>

              <button
                type="button"
                onClick={onOpenTemplates}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#E9EEF6] dark:bg-white/10 hover:bg-[#dce4f0] dark:hover:bg-white/15 text-xs font-medium text-gray-800 dark:text-gray-100 "
              >
                <LayoutTemplate className="w-3.5 h-3.5" />
                <span>Templates</span>
              </button>
            </div>
          </div>

          {/* 5 Feature Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 pt-1">
            {featureCards.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={card.onClick}
                className="group text-left rounded-2xl overflow-hidden bg-[#F1F5FB] dark:bg-white/5 border border-gray-200/70 dark:border-white/10 hover:border-purple-400 hover:shadow-md "
              >
                <div className="aspect-[16/10] w-full overflow-hidden">
                  {card.art}
                </div>
                <div className="px-3 py-2.5 text-xs font-medium text-gray-800 dark:text-gray-200 truncate">
                  {card.label}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Videos Section */}
      <div className="w-full px-6 py-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-gray-800 dark:text-gray-200">
            Recent videos
          </h3>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span className="hidden sm:inline px-2 py-1 rounded hover:bg-gray-100 dark:hover:bg-white/10">
              Owned by anyone ▾
            </span>
            <button
              type="button"
              onClick={() => setViewMode(viewMode === "grid" ? "list" : "grid")}
              title="Toggle grid/list view"
              className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-white/10"
            >
              {viewMode === "grid" ? <List className="w-4 h-4" /> : <LayoutGrid className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setSortAlpha((v) => !v)}
              title="Sort A-Z"
              className={`p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 ${
                sortAlpha ? "text-purple-600 bg-purple-50 dark:bg-purple-500/15" : ""
              }`}
            >
              <ArrowDownAZ className="w-4 h-4" />
            </button>
            <label
              title="Open video or image file"
              className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 cursor-pointer"
            >
              <FolderOpen className="w-4 h-4" />
              <input
                type="file"
                accept="video/*,image/*"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.[0]) onUploadFile(e.target.files[0]);
                }}
              />
            </label>
          </div>
        </div>

        {sorted.length === 0 ? (
          <div className="rounded-xl border border-gray-200/80 dark:border-white/10 py-12 text-center space-y-1">
            <div className="text-sm font-medium text-gray-700 dark:text-gray-200">
              No videos yet
            </div>
            <p className="text-xs text-gray-500">
              Create a new video above to get started
            </p>
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {sorted.map((proj) => {
              const first = proj.scenes[0];
              const totalSec = proj.scenes.reduce((s, sc) => s + sc.durationSec, 0);
              return (
                <div
                  key={proj.id}
                  onClick={() => onOpenProject(proj.id)}
                  className="group rounded-xl border border-gray-200 dark:border-white/10 hover:border-purple-400 hover:shadow-md overflow-hidden cursor-pointer bg-white dark:bg-[#252628] "
                >
                  <div
                    className="aspect-video p-3 flex flex-col justify-center items-center text-center relative"
                    style={{
                      backgroundColor: first?.bg || "#1E1B4B",
                      color: first?.textColor || "#FFFFFF",
                    }}
                  >
                    <div className="text-xs font-bold line-clamp-2">{first?.title || proj.title}</div>
                    <div className="text-[10px] opacity-75 line-clamp-1 mt-1">{first?.subtitle}</div>
                    <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/50 text-[10px] text-white">
                      {totalSec}s · {proj.scenes.length} scene{proj.scenes.length === 1 ? "" : "s"}
                    </span>
                  </div>
                  <div className="px-3 py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-medium truncate">{proj.title}</div>
                      <div className="text-[10px] text-gray-500 flex items-center gap-1 mt-0.5">
                        <Film className="w-3 h-3 text-purple-600" />
                        <span>{new Date(proj.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteProject(proj.id);
                      }}
                      title="Delete video"
                      className="opacity-0 group-hover:opacity-100 p-1 rounded-full hover:bg-red-50 text-gray-400 hover:text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-white/10 rounded-xl border border-gray-200 dark:border-white/10 overflow-hidden">
            {sorted.map((proj) => {
              const totalSec = proj.scenes.reduce((s, sc) => s + sc.durationSec, 0);
              return (
                <div
                  key={proj.id}
                  onClick={() => onOpenProject(proj.id)}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-white/5 cursor-pointer text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Film className="w-4 h-4 text-purple-600 shrink-0" />
                    <span className="font-medium truncate">{proj.title}</span>
                  </div>
                  <div className="flex items-center gap-4 text-gray-500 shrink-0">
                    <span>{proj.scenes.length} scenes · {totalSec}s</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteProject(proj.id);
                      }}
                      className="p-1 rounded hover:bg-red-50 hover:text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
