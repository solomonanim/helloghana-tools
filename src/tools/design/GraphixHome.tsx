"use client";

import React, { useRef, useState } from "react";
import {
  Home,
  FolderOpen,
  Plus,
  ChevronRight,
  Palette,
  Star,
  Trash2,
  Download,
  Search,
  Wand2,
  ArrowUpDown,
  Upload,
} from "lucide-react";

export type GraphixPersona = "Vector" | "Pixel" | "Layout" | "Slice" | "Hello AI" | "Retouching";

export interface SavedGraphixProject {
  id: string;
  title: string;
  artboardIdx: number;
  updatedAt: number;
  favorite?: boolean;
  bgPreview?: string;
  layers: {
    id: string;
    name: string;
    kind: "shape" | "text" | "image" | "path";
    shape?: "rect" | "ellipse" | "rounded" | "triangle" | "diamond" | "star" | "heart" | "callout" | "arrow";
    x: number;
    y: number;
    w: number;
    h: number;
    fill: string;
    stroke: string;
    strokeWidth: number;
    radius: number;
    opacity: number;
    rotation: number;
    visible: boolean;
    blendMode: "normal" | "multiply" | "screen" | "overlay";
    text?: string;
    fontSize?: number;
    bold?: boolean;
    src?: string;
  }[];
}

interface EssentialPreset {
  id: string;
  title: string;
  subtitle: string;
  badgeSize: string;
  persona: GraphixPersona;
  artboardIdx: number;
  projectTitle: string;
  layers: SavedGraphixProject["layers"];
  renderCover: () => React.ReactNode;
}

export const GRAPHIX_ESSENTIALS: EssentialPreset[] = [
  {
    id: "intro-graphix",
    title: "Intro to Graphix",
    subtitle: "Start designing, fast.",
    badgeSize: "5.3 MB",
    persona: "Vector",
    artboardIdx: 1,
    projectTitle: "Intro to Graphix Starter",
    layers: [
      {
        id: "eg-1",
        name: "Hero Backdrop",
        kind: "shape",
        shape: "rounded",
        x: 40,
        y: 36,
        w: 560,
        h: 288,
        fill: "#0F172A",
        stroke: "transparent",
        strokeWidth: 0,
        radius: 20,
        opacity: 100,
        rotation: 0,
        visible: true,
        blendMode: "normal",
      },
      {
        id: "eg-2",
        name: "Lime Badge",
        kind: "shape",
        shape: "rounded",
        x: 270,
        y: 120,
        w: 100,
        h: 100,
        fill: "#A3E635",
        stroke: "transparent",
        strokeWidth: 0,
        radius: 24,
        opacity: 100,
        rotation: 0,
        visible: true,
        blendMode: "normal",
      },
      {
        id: "eg-3",
        name: "Brand Title",
        kind: "text",
        x: 195,
        y: 235,
        w: 280,
        h: 48,
        fill: "#FFFFFF",
        stroke: "transparent",
        strokeWidth: 0,
        radius: 0,
        opacity: 100,
        rotation: 0,
        visible: true,
        blendMode: "normal",
        text: "Design Made Simple",
        fontSize: 24,
        bold: true,
      },
    ],
    renderCover: () => (
      <div className="w-full h-full bg-[#EFEFEF] relative overflow-hidden p-3 flex items-center justify-center">
        <div className="absolute left-3 top-6 w-16 h-24 rounded-lg bg-gradient-to-br from-sky-200 to-indigo-100 border border-white shadow-sm flex items-center justify-center">
          <div className="w-8 h-8 rounded-full bg-amber-300/80" />
        </div>
        <div className="absolute right-3 top-2 w-14 h-12 rounded-lg bg-gradient-to-br from-stone-700 to-stone-900 shadow-sm" />
        <div className="absolute right-3 bottom-9 w-16 h-20 rounded-lg bg-gradient-to-br from-orange-100 to-rose-200 border border-white shadow-sm" />
        <div className="w-16 h-16 rounded-2xl bg-[#A3E635] shadow-md flex items-center justify-center z-10 border-2 border-white">
          <Wand2 className="w-8 h-8 text-gray-900" />
        </div>
      </div>
    ),
  },
  {
    id: "vector-studio",
    title: "Vector Studio",
    subtitle: "Explore Graphix's Vector Studio.",
    badgeSize: "525 KB",
    persona: "Vector",
    artboardIdx: 2,
    projectTitle: "Vector Curve Artwork",
    layers: [
      {
        id: "vs-1",
        name: "Cream Artboard",
        kind: "shape",
        shape: "rect",
        x: 20,
        y: 20,
        w: 440,
        h: 440,
        fill: "#FFFBEB",
        stroke: "transparent",
        strokeWidth: 0,
        radius: 0,
        opacity: 100,
        rotation: 0,
        visible: true,
        blendMode: "normal",
      },
      {
        id: "vs-2",
        name: "Coral Arc",
        kind: "shape",
        shape: "ellipse",
        x: 60,
        y: 60,
        w: 280,
        h: 280,
        fill: "#EA580C",
        stroke: "#1E3A5F",
        strokeWidth: 16,
        radius: 0,
        opacity: 100,
        rotation: 0,
        visible: true,
        blendMode: "normal",
      },
      {
        id: "vs-3",
        name: "Inner Cutout",
        kind: "shape",
        shape: "ellipse",
        x: 130,
        y: 130,
        w: 140,
        h: 140,
        fill: "#FFFBEB",
        stroke: "transparent",
        strokeWidth: 0,
        radius: 0,
        opacity: 100,
        rotation: 0,
        visible: true,
        blendMode: "normal",
      },
    ],
    renderCover: () => (
      <div className="w-full h-full bg-[#FAF6ED] relative overflow-hidden">
        <div className="absolute -left-16 -top-12 w-52 h-52 rounded-full border-[26px] border-[#E85D2A]" />
        <div className="absolute -left-8 -top-4 w-36 h-36 rounded-full border-[18px] border-[#1F3A52]" />
        <div className="absolute right-2.5 top-3 w-7 h-16 rounded-md bg-white/95 border border-gray-200 shadow-sm flex flex-col items-center justify-around py-1.5">
          <div className="w-3 h-3 rounded-xs bg-gray-700" />
          <div className="w-3 h-3 rounded-full border border-gray-500" />
        </div>
      </div>
    ),
  },
  {
    id: "pixel-studio",
    title: "Pixel Studio",
    subtitle: "Dive into Pixel Studio.",
    badgeSize: "35.8 MB",
    persona: "Pixel",
    artboardIdx: 2,
    projectTitle: "Pixel Portrait Retouch",
    layers: [
      {
        id: "px-1",
        name: "Warm Backdrop",
        kind: "shape",
        shape: "rect",
        x: 0,
        y: 0,
        w: 480,
        h: 480,
        fill: "#CBD5E1",
        stroke: "transparent",
        strokeWidth: 0,
        radius: 0,
        opacity: 100,
        rotation: 0,
        visible: true,
        blendMode: "normal",
      },
      {
        id: "px-2",
        name: "Highlight Brush Overlay",
        kind: "shape",
        shape: "ellipse",
        x: 150,
        y: 140,
        w: 160,
        h: 160,
        fill: "#EF4444",
        stroke: "#FFFFFF",
        strokeWidth: 3,
        radius: 0,
        opacity: 55,
        rotation: 0,
        visible: true,
        blendMode: "overlay",
      },
      {
        id: "px-3",
        name: "Studio Title",
        kind: "text",
        x: 90,
        y: 350,
        w: 300,
        h: 50,
        fill: "#0F172A",
        stroke: "transparent",
        strokeWidth: 0,
        radius: 0,
        opacity: 100,
        rotation: 0,
        visible: true,
        blendMode: "normal",
        text: "Pixel Retouch Layer",
        fontSize: 22,
        bold: true,
      },
    ],
    renderCover: () => (
      <div className="w-full h-full bg-gradient-to-br from-slate-200 via-amber-100 to-stone-300 relative overflow-hidden">
        <div className="absolute left-6 top-6 w-24 h-24 rounded-full bg-gradient-to-br from-amber-700 to-stone-900 opacity-85" />
        <div className="absolute left-16 top-16 w-14 h-10 rounded-full bg-red-500/65 border border-white shadow" />
        <div className="absolute right-2.5 top-2.5 w-6 h-24 rounded-md bg-white/95 border border-gray-200 shadow-sm flex flex-col items-center justify-around py-1">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="w-2.5 h-2.5 rounded-full bg-gray-400" />
          ))}
        </div>
      </div>
    ),
  },
  {
    id: "hybrid-studio",
    title: "Vector and Pixel Studio",
    subtitle: "Discover moving between studios.",
    badgeSize: "28.5 MB",
    persona: "Retouching",
    artboardIdx: 2,
    projectTitle: "Hybrid Neon Composition",
    layers: [
      {
        id: "hb-1",
        name: "Neon Gradient Sky",
        kind: "shape",
        shape: "rect",
        x: 0,
        y: 0,
        w: 480,
        h: 480,
        fill: "#EC4899",
        stroke: "transparent",
        strokeWidth: 0,
        radius: 0,
        opacity: 100,
        rotation: 0,
        visible: true,
        blendMode: "normal",
      },
      {
        id: "hb-2",
        name: "Glow Aura",
        kind: "shape",
        shape: "ellipse",
        x: 110,
        y: 120,
        w: 250,
        h: 250,
        fill: "#FACC15",
        stroke: "transparent",
        strokeWidth: 0,
        radius: 0,
        opacity: 75,
        rotation: 0,
        visible: true,
        blendMode: "screen",
      },
    ],
    renderCover: () => (
      <div className="w-full h-full bg-gradient-to-br from-fuchsia-500 via-rose-400 to-cyan-400 relative overflow-hidden flex flex-col items-center pt-3">
        <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/95 text-[8px] font-semibold text-gray-800 shadow-sm">
          <span className="px-1.5 py-0.5 rounded-full bg-blue-600 text-white">Vector</span>
          <span>Pixel</span>
          <span>Layout</span>
        </div>
        <div className="mt-4 w-20 h-20 rounded-full bg-gradient-to-tr from-indigo-900 via-purple-600 to-amber-300 border-2 border-white/60 shadow-lg" />
      </div>
    ),
  },
  {
    id: "custom-studio",
    title: "Custom Studio",
    subtitle: "Create custom studio setups.",
    badgeSize: "21 MB",
    persona: "Layout",
    artboardIdx: 0,
    projectTitle: "Custom Layout Workspace",
    layers: [
      {
        id: "cs-1",
        name: "Paper Base",
        kind: "shape",
        shape: "rect",
        x: 20,
        y: 20,
        w: 380,
        h: 554,
        fill: "#FEF3C7",
        stroke: "#D97706",
        strokeWidth: 2,
        radius: 8,
        opacity: 100,
        rotation: 0,
        visible: true,
        blendMode: "normal",
      },
      {
        id: "cs-2",
        name: "Header Card",
        kind: "shape",
        shape: "rounded",
        x: 50,
        y: 50,
        w: 320,
        h: 120,
        fill: "#10B981",
        stroke: "transparent",
        strokeWidth: 0,
        radius: 14,
        opacity: 100,
        rotation: 0,
        visible: true,
        blendMode: "normal",
      },
      {
        id: "cs-3",
        name: "Headline",
        kind: "text",
        x: 75,
        y: 92,
        w: 270,
        h: 40,
        fill: "#FFFFFF",
        stroke: "transparent",
        strokeWidth: 0,
        radius: 0,
        opacity: 100,
        rotation: 0,
        visible: true,
        blendMode: "normal",
        text: "Custom Layout Grid",
        fontSize: 22,
        bold: true,
      },
    ],
    renderCover: () => (
      <div className="w-full h-full bg-gradient-to-br from-amber-100 via-lime-100 to-violet-200 relative overflow-hidden flex flex-col items-center pt-3">
        <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/95 text-[8px] font-semibold text-gray-800 shadow-sm">
          <span>Vector</span>
          <span>Pixel</span>
          <span className="px-1.5 py-0.5 rounded-full bg-[#FEF08A] text-amber-900 font-bold">Custom</span>
        </div>
        <div className="mt-4 w-24 h-20 rounded-xl bg-gradient-to-tr from-emerald-400 via-yellow-300 to-purple-500 rotate-6 border-2 border-white shadow-md" />
      </div>
    ),
  },
];

const ARTBOARD_TEMPLATES = [
  { id: "a4", name: "A4 Print Poster", desc: "210 × 297 mm · High-res print layout", artboardIdx: 0, accent: "#2563EB" },
  { id: "hd", name: "HD 16:9 Presentation Slide", desc: "1920 × 1080 · Widescreen graphic banner", artboardIdx: 1, accent: "#7C3AED" },
  { id: "square", name: "Square Social Post", desc: "1080 × 1080 · Instagram & WhatsApp flyer", artboardIdx: 2, accent: "#EC4899" },
  { id: "flyer", name: "Campus Event Flyer (A5)", desc: "148 × 210 mm · SRC & club publicity", artboardIdx: 3, accent: "#10B981" },
];

interface GraphixHomeProps {
  projects: SavedGraphixProject[];
  onCreateBlank: (artboardIdx?: number, title?: string) => void;
  onOpenProject: (proj: SavedGraphixProject) => void;
  onLoadEssential: (preset: EssentialPreset) => void;
  onDeleteProject: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onImportImage: (file: File) => void;
}

export function GraphixHome({
  projects,
  onCreateBlank,
  onOpenProject,
  onLoadEssential,
  onDeleteProject,
  onToggleFavorite,
  onImportImage,
}: GraphixHomeProps) {
  const [search, setSearch] = useState("");
  const [sortAlpha, setSortAlpha] = useState(false);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const visibleProjects = projects
    .filter((p) => p.title.toLowerCase().includes(search.toLowerCase()))
    .filter((p) => (!onlyFavorites ? true : !!p.favorite))
    .sort((a, b) => (sortAlpha ? a.title.localeCompare(b.title) : b.updatedAt - a.updatedAt));

  const renderProjectThumb = (proj: SavedGraphixProject) => {
    return (
      <div
        className="w-full h-36 rounded-xl bg-white dark:bg-[#232428] border border-gray-200/90 dark:border-white/10 group-hover:border-[#1D72E8] shadow-2xs group-hover:shadow-md  overflow-hidden relative flex items-center justify-center p-2"
        style={{ backgroundColor: proj.bgPreview || "#FFFFFF" }}
      >
        <div className="relative w-full h-full overflow-hidden rounded-lg bg-white/95 border border-gray-100">
          {proj.layers.length === 0 ? (
            <div className="w-full h-full flex items-center justify-center text-[10px] text-gray-400">
              Blank Canvas
            </div>
          ) : (
            proj.layers.slice(0, 6).map((l) => {
              if (!l.visible) return null;
              const leftPct = Math.min(85, Math.max(4, (l.x / 500) * 100));
              const topPct = Math.min(85, Math.max(4, (l.y / 500) * 100));
              const wPct = Math.min(92, Math.max(12, (l.w / 500) * 100));
              const hPct = Math.min(92, Math.max(10, (l.h / 500) * 100));
              if (l.kind === "text") {
                return (
                  <div
                    key={l.id}
                    style={{
                      position: "absolute",
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      color: l.fill,
                      fontWeight: l.bold ? 700 : 500,
                    }}
                    className="text-[9px] leading-tight truncate max-w-[90%]"
                  >
                    {l.text}
                  </div>
                );
              }
              return (
                <div
                  key={l.id}
                  style={{
                    position: "absolute",
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    width: `${wPct}%`,
                    height: `${hPct}%`,
                    backgroundColor: l.fill,
                    borderRadius:
                      l.shape === "ellipse" ? "9999px" : l.shape === "rounded" ? "8px" : "2px",
                    opacity: (l.opacity ?? 100) / 100,
                  }}
                />
              );
            })
          )}
        </div>

        {/* Favorite Star & Delete */}
        <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 ">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(proj.id);
            }}
            title="Toggle Favorite"
            className={`p-1 rounded-full bg-white/95 shadow-sm border border-gray-200 ${
              proj.favorite ? "text-amber-500" : "text-gray-400 hover:text-amber-500"
            }`}
          >
            <Star className="w-3 h-3" fill={proj.favorite ? "currentColor" : "none"} />
          </button>
          {projects.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDeleteProject(proj.id);
              }}
              title="Delete"
              className="p-1 rounded-full bg-white/95 shadow-sm border border-gray-200 text-gray-400 hover:text-red-500"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 overflow-hidden shadow-xs">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onImportImage(f);
          e.target.value = "";
        }}
      />

      {/* Top Bar matching Docs/Slides Front Page */}
      <div className="flex flex-wrap items-center justify-between gap-3 pl-14 pr-5 pt-5 pb-3 border-b border-gray-100 dark:border-white/10">
        <div className="relative flex-1 max-w-lg">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search designs..."
            className="w-full pl-9 pr-4 py-2 rounded-full bg-[#F0F4F8] dark:bg-white/10 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          />
        </div>

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 hover:bg-blue-100"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>Import Image</span>
        </button>
      </div>

      {/* Start a new design — Template Gallery Strip */}
      <div className="bg-[#fafafa] dark:bg-[#1b1c1e] px-6 py-5">
        <div className="flex items-center justify-between mb-3.5">
          <h3 className="text-sm font-medium text-gray-800 dark:text-gray-200">
            Start a new design
          </h3>
          <span className="text-xs text-gray-500">Template gallery</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3.5">
          <button
            type="button"
            onClick={() => onCreateBlank(0, "Untitled Design")}
            className="group text-left flex flex-col gap-1.5"
          >
            <div className="aspect-video w-full rounded-md border border-gray-200 dark:border-white/15 bg-white dark:bg-[#232428] overflow-hidden group-hover:border-amber-500 group-hover:shadow-md flex items-center justify-center">
              <svg width="34" height="34" viewBox="0 0 36 36">
                <path fill="#F59E0B" d="M16 6h4v10h10v4H20v10h-4V20H6v-4h10z" />
              </svg>
            </div>
            <div>
              <div className="text-xs font-medium text-gray-800 dark:text-gray-200 truncate">
                Blank design
              </div>
            </div>
          </button>

          {GRAPHIX_ESSENTIALS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onLoadEssential(item)}
              className="group text-left flex flex-col gap-1.5"
            >
              <div className="aspect-video w-full rounded-md border border-gray-200 dark:border-white/15 overflow-hidden group-hover:border-blue-500 group-hover:shadow-md">
                {item.renderCover()}
              </div>
              <div>
                <div className="text-xs font-medium text-gray-800 dark:text-gray-200 truncate">
                  {item.title}
                </div>
                <div className="text-[10.5px] text-gray-400 truncate">{item.subtitle}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Recent Designs Grid */}
      <div className="px-6 py-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-medium text-gray-800 dark:text-gray-200">
            Recent designs
          </h3>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setOnlyFavorites((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs transition-colors ${
                onlyFavorites
                  ? "bg-amber-50 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 font-medium"
                  : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10"
              }`}
            >
              <Star className="w-3.5 h-3.5" fill={onlyFavorites ? "currentColor" : "none"} />
              <span>Favorites</span>
            </button>
            <button
              type="button"
              onClick={() => setSortAlpha((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>{sortAlpha ? "A–Z" : "Last opened"}</span>
            </button>
          </div>
        </div>

        {visibleProjects.length === 0 ? (
          <div className="rounded-xl border border-gray-200/80 dark:border-white/10 py-12 text-center space-y-1">
            <p className="text-xs font-medium text-gray-700 dark:text-gray-200">
              {onlyFavorites ? "No favorite designs yet" : "No matching designs"}
            </p>
            <p className="text-[11px] text-gray-400">
              {onlyFavorites
                ? "Hover any design card and click the star icon to pin it here."
                : "Click Blank design above to start a new canvas."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {visibleProjects.map((proj) => (
              <div
                key={proj.id}
                onClick={() => onOpenProject(proj)}
                className="group rounded-xl border border-gray-200 dark:border-white/10 hover:border-blue-500 overflow-hidden bg-white dark:bg-[#252628] cursor-pointer hover:shadow-md flex flex-col"
              >
                {renderProjectThumb(proj)}
                <div className="p-3 flex items-center justify-between gap-2 border-t border-gray-100 dark:border-white/10">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-gray-900 dark:text-gray-100 truncate">
                      {proj.title}
                    </div>
                    <div className="mt-0.5 text-[11px] text-gray-400">
                      {ARTBOARD_TEMPLATES[proj.artboardIdx]?.name || "Custom Artboard"}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
