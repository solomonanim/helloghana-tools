"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Undo2,
  Redo2,
  Download,
  Plus,
  Copy,
  Share2,
  Upload,
  UploadCloud,
  Clipboard,
  HardDrive,
  Image as ImageIcon,
  Palette,
  ArrowUp,
  ZoomIn,
  Crop,
  X,
  Search,
  CheckCircle2,
  Wand2,
  SlidersHorizontal,
  Columns2,
  RotateCcw,
  Eye,
  EyeOff,
  Trash2,
  ArrowDown,
  ChevronsUp,
  ChevronsDown,
  LayoutTemplate,
  ChevronDown,
} from "lucide-react";
import type { ToolWorkspaceProps } from "../types";
import { getKV, setKV } from "@/lib/storage";
import { downloadBlob } from "@/lib/utils";
import { GraphicsHome, type SavedGraphic } from "./graphics/GraphicsHome";

interface PhotoLayer {
  id: string;
  name: string;
  imageUrl: string;
  opacity: number;
  visible: boolean;
}

interface PicsState {
  imageUrl: string | null;
  layers?: PhotoLayer[];
  activeLayerId?: string;
  aspect: "16:9" | "1:1" | "4:3" | "9:16" | "Custom";
  style: string;
  brightness: number;
  contrast: number;
  saturate: number;
  grayscale: number;
  sepia: number;
  blur: number;
  exposure: number;
  temperature: number;
  hue: number;
  vignette: number;
  overlayCaption: string;
  glow: number;
  glowType: "Soft Focus" | "Orton" | "Bloom";
  dramatic: number;
  mood: number;
  matte: number;
  mystical: number;
  sunrays: number;
  filmGrain: number;
  skinSoften: number;
  details: number;
}

const DEFAULT_PICS_STATE: PicsState = {
  imageUrl: null,
  layers: [],
  aspect: "16:9",
  style: "Original",
  brightness: 100,
  contrast: 100,
  saturate: 100,
  grayscale: 0,
  sepia: 0,
  blur: 0,
  exposure: 0,
  temperature: 0,
  hue: 0,
  vignette: 0,
  overlayCaption: "",
  glow: 0,
  glowType: "Soft Focus",
  dramatic: 0,
  mood: 0,
  matte: 0,
  mystical: 0,
  sunrays: 0,
  filmGrain: 0,
  skinSoften: 0,
  details: 0,
};

const STYLE_PRESETS: { name: string; patch: Partial<PicsState> }[] = [
  { name: "Original", patch: { brightness: 100, contrast: 100, saturate: 100, grayscale: 0, sepia: 0, blur: 0 } },
  { name: "Cinematic", patch: { brightness: 96, contrast: 122, saturate: 115, grayscale: 0, sepia: 12 } },
  { name: "Warm Film", patch: { brightness: 104, contrast: 108, saturate: 125, grayscale: 0, sepia: 28 } },
  { name: "Noir B&W", patch: { brightness: 102, contrast: 130, saturate: 0, grayscale: 100, sepia: 0 } },
  { name: "Vibrant Pop", patch: { brightness: 106, contrast: 114, saturate: 155, grayscale: 0, sepia: 0 } },
  { name: "Soft Editorial", patch: { brightness: 108, contrast: 92, saturate: 88, grayscale: 0, sepia: 8 } },
];

const SAMPLE_LIBRARY = [
  { id: "lib-1", name: "Campus_Poster_Visual.png", bg: ["#1E1B4B", "#4F46E5", "#38BDF8"], title: "Campus Innovation Summit" },
  { id: "lib-2", name: "Editorial_Portrait_Card.png", bg: ["#7F1D1D", "#991B1B", "#F59E0B"], title: "Studio Portrait Look" },
  { id: "lib-3", name: "Botanical_Green_Minimal.png", bg: ["#064E3B", "#059669", "#6EE7B7"], title: "Organic Green Palette" },
  { id: "lib-4", name: "Data_Infographic_Card.png", bg: ["#0F172A", "#334155", "#F472B6"], title: "Visual Data Story" },
];

function renderSampleDataUrl(bg: string[], title: string): string {
  const c = document.createElement("canvas");
  c.width = 1200;
  c.height = 675;
  const ctx = c.getContext("2d");
  if (!ctx) return "";
  const grad = ctx.createLinearGradient(0, 0, 1200, 675);
  grad.addColorStop(0, bg[0]);
  grad.addColorStop(0.55, bg[1]);
  grad.addColorStop(1, bg[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1200, 675);
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.beginPath();
  ctx.arc(980, 140, 220, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 62px sans-serif";
  ctx.fillText(title, 84, 340);
  ctx.font = "28px sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.fillText("Created in Hello Ghana Pics Studio", 84, 400);
  return c.toDataURL("image/png");
}

export default function GraphicsStudioTool({ attachedFiles, onRegisterBackHandler }: ToolWorkspaceProps) {
  const [view, setView] = useState<"home" | "editor">("home");

  useEffect(() => {
    onRegisterBackHandler?.(() => {
      if (view !== "home") {
        setView("home");
        return true;
      }
      return false;
    });
    return () => onRegisterBackHandler?.(null);
  }, [view, onRegisterBackHandler]);
  const [graphics, setGraphics] = useState<SavedGraphic[]>([]);
  const [activeId, setActiveId] = useState("");
  const [gfxPickerOpen, setGfxPickerOpen] = useState(false);
  const gfxPickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!gfxPickerOpen) return;
    const onDown = (e: MouseEvent) => {
      if (gfxPickerRef.current && !gfxPickerRef.current.contains(e.target as Node)) {
        setGfxPickerOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [gfxPickerOpen]);
  const [pics, setPics] = useState<PicsState>(DEFAULT_PICS_STATE);
  const [history, setHistory] = useState<PicsState[]>([]);
  const [future, setFuture] = useState<PicsState[]>([]);
  const [zoom, setZoom] = useState<"Fit" | "75%" | "100%" | "125%">("Fit");
  const [prompt, setPrompt] = useState("");
  const [styleOpen, setStyleOpen] = useState(false);
  const [aspectOpen, setAspectOpen] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState<null | "drive" | "photos">(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [pickerSearch, setPickerSearch] = useState("");
  const [pickerSelectedId, setPickerSelectedId] = useState<string | null>(null);
  const [urlInput, setUrlInput] = useState("");
  const [savedLabel, setSavedLabel] = useState("Saved");
  const [showStudioTools, setShowStudioTools] = useState(true);
  const [openToolId, setOpenToolId] = useState<string>("glow");
  const [showSplit, setShowSplit] = useState(false);
  const [splitPct, setSplitPct] = useState(50);

  // Interactive "Draw a box to edit" region
  const [selBox, setSelBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const boxDragRef = useRef<{ startX: number; startY: number } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getKV<SavedGraphic[] | null>("hg_graphics_items", null).then((saved) => {
      if (saved && saved.length > 0) {
        setGraphics(saved);
        setActiveId(saved[0].id);
      }
    });
  }, []);

  useEffect(() => {
    const file = attachedFiles?.find((f) => /^image\//i.test(f.type));
    if (file) handleImportImage(file);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attachedFiles]);

  const active = graphics.find((g) => g.id === activeId) || graphics[0];

  const persistList = (next: SavedGraphic[], label = "Saved") => {
    setGraphics(next);
    setKV("hg_graphics_items", next);
    setSavedLabel(label);
  };

  const commitPics = (next: PicsState, label = "Saved") => {
    setHistory((h) => [...h.slice(-20), pics]);
    setFuture([]);
    setPics(next);
    setSavedLabel(label);
    if (active) {
      persistList(
        graphics.map((g) =>
          g.id === active.id
            ? {
                ...g,
                bg: next.imageUrl ? "#141416" : "transparent",
                elements: next.imageUrl
                  ? [{ id: "img-main", type: "image", x: 0, y: 0, w: 800, h: 520, fill: "transparent", stroke: "transparent", strokeWidth: 0, src: next.imageUrl }]
                  : [],
                updatedAt: Date.now(),
              }
            : g
        ),
        label
      );
    }
  };

  const handleUndo = () => {
    if (!history.length) return;
    const prev = history[history.length - 1];
    setFuture((f) => [pics, ...f]);
    setHistory((h) => h.slice(0, -1));
    setPics(prev);
    setSavedLabel("Undo");
  };

  const handleRedo = () => {
    if (!future.length) return;
    const next = future[0];
    setHistory((h) => [...h, pics]);
    setFuture((f) => f.slice(1));
    setPics(next);
    setSavedLabel("Redo");
  };

  const createBlank = (title = "Untitled image", initialImg: string | null = null) => {
    const item: SavedGraphic = {
      id: `gfx-${Date.now()}`,
      title,
      width: 1280,
      height: 720,
      bg: initialImg ? "#141416" : "transparent",
      elements: initialImg
        ? [{ id: "img-main", type: "image", x: 0, y: 0, w: 1280, h: 720, fill: "transparent", stroke: "transparent", strokeWidth: 0, src: initialImg }]
        : [],
      updatedAt: Date.now(),
    };
    persistList([item, ...graphics], "Created");
    setActiveId(item.id);
    setPics({ ...DEFAULT_PICS_STATE, imageUrl: initialImg });
    setSelBox(null);
    setView("editor");
  };

  const handleImportImage = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result || "");
      if (view === "editor" && active) {
        const existingLayers: PhotoLayer[] =
          pics.layers && pics.layers.length > 0
            ? pics.layers
            : pics.imageUrl
            ? [{ id: "layer-base", name: "Base Layer", imageUrl: pics.imageUrl, opacity: 100, visible: true }]
            : [];
        const newLayer: PhotoLayer = {
          id: `layer-${Date.now()}`,
          name: file.name.replace(/\.[^.]+$/, "").slice(0, 18),
          imageUrl: url,
          opacity: 100,
          visible: true,
        };
        const nextLayers = [...existingLayers, newLayer];
        commitPics(
          {
            ...pics,
            imageUrl: pics.imageUrl || url,
            layers: nextLayers,
            activeLayerId: newLayer.id,
            aspect: "Custom",
          },
          `Added layer: ${newLayer.name}`
        );
      } else {
        createBlank(file.name.replace(/\.[^.]+$/, ""), url);
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePromptSubmit = () => {
    const q = prompt.trim();
    if (!q) return;
    const lower = q.toLowerCase();

    if (!pics.imageUrl) {
      // Generate a crisp stylized visual on canvas from the prompt!
      const palette =
        lower.includes("green") || lower.includes("nature") || lower.includes("ghana")
          ? ["#064E3B", "#059669", "#FBBF24"]
          : lower.includes("red") || lower.includes("portrait") || lower.includes("warm")
          ? ["#7F1D1D", "#DC2626", "#F97316"]
          : lower.includes("purple") || lower.includes("neon")
          ? ["#3B0764", "#7C3AED", "#EC4899"]
          : ["#0F172A", "#2563EB", "#38BDF8"];
      const generated = renderSampleDataUrl(palette, q.slice(0, 38));
      commitPics({ ...pics, imageUrl: generated }, "Generated visual");
      setPrompt("");
      return;
    }

    // Edit the loaded image based on the prompt!
    const next = { ...pics };
    if (lower.includes("black and white") || lower.includes("b&w") || lower.includes("noir") || lower.includes("grayscale")) {
      next.grayscale = 100;
      next.contrast = 125;
      next.style = "Noir B&W";
    } else if (lower.includes("bright") || lower.includes("lighter")) {
      next.brightness = Math.min(160, next.brightness + 20);
    } else if (lower.includes("dark") || lower.includes("moody")) {
      next.brightness = Math.max(60, next.brightness - 20);
      next.contrast = Math.min(150, next.contrast + 15);
    } else if (lower.includes("warm") || lower.includes("vintage") || lower.includes("film")) {
      next.sepia = 35;
      next.saturate = 120;
      next.style = "Warm Film";
    } else if (lower.includes("vibrant") || lower.includes("pop") || lower.includes("saturat")) {
      next.saturate = 155;
      next.contrast = 115;
      next.style = "Vibrant Pop";
    } else if (lower.includes("blur")) {
      next.blur = 4;
    } else if (lower.includes("reset") || lower.includes("original")) {
      Object.assign(next, STYLE_PRESETS[0].patch, { style: "Original", overlayCaption: "" });
    } else {
      next.overlayCaption = q;
    }
    commitPics(next, selBox ? "Edited selected region" : "Applied AI edit");
    setPrompt("");
  };

  const handleDownloadPng = () => {
    if (!pics.imageUrl || !active) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = img.naturalWidth || 1280;
      c.height = img.naturalHeight || 720;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.filter = `brightness(${pics.brightness}%) contrast(${pics.contrast}%) saturate(${pics.saturate}%) grayscale(${pics.grayscale}%) sepia(${pics.sepia}%) blur(${pics.blur}px)`;
      ctx.drawImage(img, 0, 0, c.width, c.height);
      if (pics.overlayCaption) {
        ctx.filter = "none";
        ctx.fillStyle = "rgba(0,0,0,0.55)";
        ctx.fillRect(0, c.height - 84, c.width, 84);
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 34px sans-serif";
        ctx.fillText(pics.overlayCaption, 32, c.height - 30);
      }
      c.toBlob((blob) => {
        if (blob) {
          downloadBlob(blob, `${active.title}.png`);
          setSavedLabel("Downloaded .PNG");
        }
      }, "image/png");
    };
    img.src = pics.imageUrl;
  };

  if (view === "home" || !active) {
    return (
      <GraphicsHome
        graphics={graphics}
        onCreateBlank={() => createBlank("Untitled image", null)}
        onImportImage={handleImportImage}
        onOpenGraphic={(id) => {
          const found = graphics.find((g) => g.id === id);
          setActiveId(id);
          setPics({ ...DEFAULT_PICS_STATE, imageUrl: found?.elements?.[0]?.src || null });
          setSelBox(null);
          setView("editor");
        }}
        onDeleteGraphic={(id) => persistList(graphics.filter((g) => g.id !== id), "Deleted")}
      />
    );
  }

  const effBrightness = Math.max(40, pics.brightness + (pics.exposure || 0) + pics.glow * 0.14 + pics.matte * 0.08 - pics.dramatic * 0.06);
  const effContrast = Math.max(40, pics.contrast + pics.dramatic * 0.42 + pics.details * 0.35 - pics.matte * 0.25 + pics.mystical * 0.18);
  const effSaturate = Math.max(0, pics.saturate - pics.dramatic * 0.32 + pics.mood * 0.28 + pics.details * 0.15);
  const effSepia = Math.min(100, pics.sepia + pics.mood * 0.35 + pics.mystical * 0.15 + Math.max(0, pics.temperature || 0) * 0.45);
  const effHue = (pics.hue || 0) + Math.min(0, pics.temperature || 0) * 0.4;
  const effBlur = Number((pics.blur + pics.skinSoften * 0.015).toFixed(2));
  const filterCss = `brightness(${effBrightness}%) contrast(${effContrast}%) saturate(${effSaturate}%) grayscale(${pics.grayscale}%) sepia(${effSepia}%) hue-rotate(${effHue}deg) blur(${effBlur}px)`;

  const activeLayersList: PhotoLayer[] =
    pics.layers && pics.layers.length > 0
      ? pics.layers
      : pics.imageUrl
      ? [{ id: "layer-base", name: "Base Layer", imageUrl: pics.imageUrl, opacity: 100, visible: true }]
      : [];

  const moveLayer = (id: string, dir: "front" | "forward" | "backward" | "back") => {
    const idx = activeLayersList.findIndex((l) => l.id === id);
    if (idx < 0 || activeLayersList.length < 2) return;
    const next = [...activeLayersList];
    const [item] = next.splice(idx, 1);
    if (dir === "front") next.push(item);
    else if (dir === "back") next.unshift(item);
    else if (dir === "forward") next.splice(Math.min(next.length, idx + 1), 0, item);
    else if (dir === "backward") next.splice(Math.max(0, idx - 1), 0, item);
    commitPics({ ...pics, layers: next, imageUrl: next[0]?.imageUrl || pics.imageUrl }, `Moved ${item.name} ${dir}`);
  };
  const aspectClass =
    pics.aspect === "1:1"
      ? "aspect-square max-w-[460px]"
      : pics.aspect === "4:3"
      ? "aspect-[4/3] max-w-[600px]"
      : pics.aspect === "9:16"
      ? "aspect-[9/16] max-w-[290px]"
      : "aspect-video max-w-[740px]";

  return (
    <div className="h-full rounded-2xl bg-[#FAFBFD] dark:bg-[#0D0E10] text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-white/10 shadow-sm dark:shadow-2xl flex flex-col overflow-hidden relative">
      {/* Multi-Workspace / Document Tabs Strip (top pill below back arrow) */}
      <div className="pl-14 pr-4 pt-2.5 pb-1.5 bg-white dark:bg-[#1e1f20] border-b border-gray-200/70 dark:border-white/10 shrink-0 relative z-40">
        <div className="flex items-center gap-2 py-1 text-xs">
        <div ref={gfxPickerRef} className="relative">
          <button
            type="button"
            onClick={() => setGfxPickerOpen((v) => !v)}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white dark:bg-[#232428] text-gray-900 dark:text-white shadow-2xs border border-gray-200 dark:border-white/15 font-medium max-w-[240px]"
          >
            <span className="truncate">{active.title}</span>
            <span className="text-[10px] text-gray-400 shrink-0">({graphics.length})</span>
            <ChevronDown className="w-3.5 h-3.5 text-gray-500 shrink-0" />
          </button>
          {gfxPickerOpen && (
            <div className="absolute left-0 top-full mt-1.5 w-72 max-h-64 overflow-y-auto rounded-xl bg-white dark:bg-[#252628] shadow-xl border border-gray-200 dark:border-white/10 p-1.5 z-50 space-y-0.5">
              {graphics.map((g) => {
                const isCurr = g.id === active.id;
                return (
                  <div
                    key={g.id}
                    onClick={() => {
                      setActiveId(g.id);
                      setPics({ ...DEFAULT_PICS_STATE, imageUrl: g.elements.find((el) => el.src)?.src || null });
                      setSelBox(null);
                      setGfxPickerOpen(false);
                    }}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors ${
                      isCurr
                        ? "bg-rose-50 dark:bg-rose-500/20 text-rose-700 dark:text-rose-200 font-medium"
                        : "text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/10"
                    }`}
                  >
                    <span className="truncate">{g.title}</span>
                    {graphics.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const rem = graphics.filter((x) => x.id !== g.id);
                          persistList(rem, "Closed workspace");
                          if (isCurr && rem[0]) {
                            setActiveId(rem[0].id);
                            setPics({ ...DEFAULT_PICS_STATE, imageUrl: rem[0].elements.find((el) => el.src)?.src || null });
                          }
                        }}
                        title="Close workspace"
                        className="text-gray-400 hover:text-red-500 px-1 leading-none shrink-0"
                      >
                        ×
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => createBlank(`Workspace ${graphics.length + 1}`, null)}
          title="New workspace document"
          className="px-2.5 py-1 rounded-full text-gray-600 dark:text-gray-300 hover:bg-white/80 dark:hover:bg-white/10 inline-flex items-center gap-1 shrink-0"
        >
          <Plus className="w-3.5 h-3.5" /> New
        </button>
        <div className="ml-auto flex items-center gap-2 shrink-0 pl-2">
          <button
            type="button"
            onClick={() => setView("home")}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-white dark:bg-[#1e1f20] hover:bg-gray-100 dark:hover:bg-white/10 border border-gray-200/80 dark:border-white/10"
          >
            <LayoutTemplate className="w-3.5 h-3.5" />
            <span>Pics Home</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={!pics.imageUrl}
            className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-semibold bg-[#E11D48] hover:bg-[#be123c] text-white disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export .PNG</span>
          </button>
        </div>
        </div>
      </div>

      {/* Top Pics Studio Bar (matching Screenshots #1-#5!) */}
      <header className="relative z-30 flex items-center justify-between gap-3 px-4 py-2.5">
        {/* Center Floating Control Pill (Undo, Redo, Zoom, Aspect Ratio) */}
        <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-[#1C1D20] border border-gray-200 dark:border-white/10 shadow-2xs text-xs">
          <button onClick={handleUndo} disabled={!history.length} title="Undo" className="p-1.5 rounded-full hover:bg-white/10 disabled:opacity-35">
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button onClick={handleRedo} disabled={!future.length} title="Redo" className="p-1.5 rounded-full hover:bg-white/10 disabled:opacity-35">
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          {pics.imageUrl && (
            <div className="relative">
              <button
                onClick={() => { setZoomOpen((v) => !v); setAspectOpen(false); }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 text-gray-700 dark:text-gray-200"
              >
                <ZoomIn className="w-3.5 h-3.5" />
                <span>{zoom}</span>
              </button>
              {zoomOpen && (
                <div className="absolute left-0 top-full mt-2 w-28 rounded-xl bg-[#1E1F22] border border-white/10 shadow-xl py-1 z-50">
                  {(["Fit", "75%", "100%", "125%"] as const).map((z) => (
                    <button key={z} onClick={() => { setZoom(z); setZoomOpen(false); }} className="w-full text-left px-3 py-1.5 hover:bg-white/10">
                      {z}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="relative">
            <button
              onClick={() => { setAspectOpen((v) => !v); setZoomOpen(false); }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 text-gray-700 dark:text-gray-200"
            >
              <Crop className="w-3.5 h-3.5" />
              <span>{pics.aspect}</span>
            </button>
            {aspectOpen && (
              <div className="absolute right-0 top-full mt-2 w-32 rounded-xl bg-[#1E1F22] border border-white/10 shadow-xl py-1 z-50">
                {(["16:9", "1:1", "4:3", "9:16", "Custom"] as const).map((a) => (
                  <button
                    key={a}
                    onClick={() => { commitPics({ ...pics, aspect: a }, `Ratio ${a}`); setAspectOpen(false); }}
                    className={`w-full text-left px-3 py-1.5 hover:bg-white/10 ${pics.aspect === a ? "text-blue-400 font-medium" : ""}`}
                  >
                    {a}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Utility Icons (+, Download, Copy, Share) */}
        <div className="flex items-center gap-1 text-gray-700 dark:text-gray-300">
          <button onClick={() => createBlank("Untitled image", null)} title="New blank image" className="p-2 rounded-full hover:bg-white/10">
            <Plus className="w-4 h-4" />
          </button>
          <button onClick={handleDownloadPng} disabled={!pics.imageUrl} title="Download .PNG" className="p-2 rounded-full hover:bg-white/10 disabled:opacity-35">
            <Download className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              if (pics.imageUrl) {
                navigator.clipboard.writeText(active.title);
                setSavedLabel("Copied title");
              }
            }}
            title="Copy"
            className="p-2 rounded-full hover:bg-white/10"
          >
            <Copy className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              navigator.clipboard.writeText(`Pics visual: ${active.title} (${window.location.origin})`);
              setSavedLabel("Share link copied");
            }}
            title="Share"
            className="p-2 rounded-full hover:bg-white/10"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Center Stage: Upload Module OR Luminar-style 3-Pane Photo Studio */}
      {!pics.imageUrl ? (
        <div
          className="flex-1 flex items-center justify-center px-6 py-6"
          onDragEnter={(e) => { e.preventDefault(); setIsDragOver(true); }}
          onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
          onDragLeave={(e) => {
            if (e.currentTarget === e.target) setIsDragOver(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragOver(false);
            const f = e.dataTransfer.files?.[0];
            if (f) handleImportImage(f);
          }}
        >
          <div
            className={`w-full max-w-2xl rounded-2xl border-2 border-dashed transition-all p-8 sm:p-10 flex flex-col items-center text-center gap-6 ${
              isDragOver
                ? "border-gray-900 bg-gray-100/80 dark:border-white dark:bg-white/10 scale-[1.01]"
                : "border-gray-200 dark:border-white/15 bg-white dark:bg-[#141518] shadow-xs"
            }`}
          >
            {/* Upload Icon Badge */}
            <div className="w-14 h-14 rounded-2xl bg-gray-100 dark:bg-white/10 border border-gray-200/80 dark:border-white/10 flex items-center justify-center text-gray-800 dark:text-white">
              <UploadCloud className="w-7 h-7" />
            </div>

            {/* Title & Instructions */}
            <div className="space-y-1.5 max-w-md">
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-gray-900 dark:text-white">
                Upload an image to edit
              </h2>
              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                Drag and drop a file anywhere in this box, or browse from your device.
              </p>
            </div>

            {/* Primary Browse Button */}
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <label className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gray-900 hover:bg-black text-white dark:bg-white dark:hover:bg-gray-100 dark:text-gray-900 text-xs font-semibold cursor-pointer shadow-xs transition-colors">
                <Upload className="w-3.5 h-3.5" />
                <span>Browse files</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && handleImportImage(e.target.files[0])}
                />
              </label>
            </div>

            {/* Supported Formats Metadata */}
            <div className="pt-2 border-t border-gray-100 dark:border-white/10 w-full flex flex-wrap items-center justify-center gap-2 text-[11px] text-gray-400 dark:text-gray-500">
              <span>Supported formats:</span>
              {["PNG", "JPG", "WEBP", "SVG", "GIF"].map((fmt) => (
                <span
                  key={fmt}
                  className="px-2 py-0.5 rounded-md bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-gray-300 font-medium"
                >
                  {fmt}
                </span>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
          {/* Left Layers Sidebar */}
          <aside className="w-full md:w-24 shrink-0 border-b md:border-b-0 md:border-r border-gray-200 dark:border-white/10 bg-[#F3F4F6] dark:bg-[#141517] p-2.5 flex md:flex-col items-center gap-2.5 overflow-x-auto md:overflow-y-auto">
            <span className="text-[11px] font-medium text-gray-500 shrink-0">Layers ({activeLayersList.length})</span>
            <label
              title="Add new image layer"
              className="w-10 h-10 shrink-0 rounded-xl bg-white dark:bg-white/10 border border-gray-200 dark:border-white/15 hover:border-blue-500 flex items-center justify-center cursor-pointer text-gray-700 dark:text-gray-200"
            >
              <Plus className="w-4 h-4" />
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleImportImage(e.target.files[0])}
              />
            </label>
            {activeLayersList.map((lyr) => {
              const isSel = (pics.activeLayerId || activeLayersList[0]?.id) === lyr.id;
              return (
                <div key={lyr.id} className="group relative shrink-0 flex flex-col items-center gap-1">
                  <button
                    type="button"
                    onClick={() => commitPics({ ...pics, activeLayerId: lyr.id }, `Selected ${lyr.name}`)}
                    title={lyr.name}
                    className={`w-12 h-12 rounded-xl overflow-hidden border-2 shadow-xs bg-black transition-all ${
                      isSel ? "border-blue-500 ring-2 ring-blue-500/25" : "border-transparent opacity-75 hover:opacity-100"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={lyr.imageUrl} alt={lyr.name} className="w-full h-full object-cover" />
                  </button>
                  <div className="flex items-center gap-0.5 flex-wrap justify-center">
                    <button
                      type="button"
                      onClick={() => moveLayer(lyr.id, "front")}
                      title="Bring to Front"
                      className="p-0.5 rounded text-gray-500 hover:text-gray-900 dark:hover:text-white"
                    >
                      <ChevronsUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveLayer(lyr.id, "forward")}
                      title="Bring Forward"
                      className="p-0.5 rounded text-gray-500 hover:text-gray-900 dark:hover:text-white"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveLayer(lyr.id, "backward")}
                      title="Send Backward"
                      className="p-0.5 rounded text-gray-500 hover:text-gray-900 dark:hover:text-white"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveLayer(lyr.id, "back")}
                      title="Send to Back"
                      className="p-0.5 rounded text-gray-500 hover:text-gray-900 dark:hover:text-white"
                    >
                      <ChevronsDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = activeLayersList.map((x) =>
                          x.id === lyr.id ? { ...x, visible: !x.visible } : x
                        );
                        commitPics({ ...pics, layers: next }, "Toggle layer");
                      }}
                      title={lyr.visible ? "Hide layer" : "Show layer"}
                      className="p-0.5 rounded text-gray-500 hover:text-gray-900 dark:hover:text-white"
                    >
                      {lyr.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3 text-gray-400" />}
                    </button>
                    {activeLayersList.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = activeLayersList.filter((x) => x.id !== lyr.id);
                          commitPics(
                            { ...pics, layers: next, imageUrl: next[0]?.imageUrl || null, activeLayerId: next[0]?.id },
                            "Delete layer"
                          );
                        }}
                        title="Delete layer"
                        className="p-0.5 rounded text-gray-400 hover:text-red-500"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </aside>

          {/* Center Image Stage with Floating Yellow Try Cards + Before/After */}
          <div
            className="flex-1 flex flex-col items-center justify-center gap-3 p-4 overflow-auto min-w-0"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f && f.type.startsWith("image/")) handleImportImage(f);
            }}
          >
            <div
              ref={stageRef}
              onPointerDown={(e) => {
                const rect = stageRef.current?.getBoundingClientRect();
                if (!rect) return;
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                boxDragRef.current = { startX: x, startY: y };
                setSelBox({ x, y, w: 0, h: 0 });
              }}
              onPointerMove={(e) => {
                if (!boxDragRef.current || !stageRef.current) return;
                const rect = stageRef.current.getBoundingClientRect();
                const cx = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
                const cy = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
                const sx = boxDragRef.current.startX;
                const sy = boxDragRef.current.startY;
                setSelBox({
                  x: Math.min(sx, cx),
                  y: Math.min(sy, cy),
                  w: Math.abs(cx - sx),
                  h: Math.abs(cy - sy),
                });
              }}
              onPointerUp={() => {
                boxDragRef.current = null;
                if (selBox && selBox.w < 8 && selBox.h < 8) setSelBox(null);
              }}
              style={{
                transform:
                  zoom === "75%" ? "scale(0.75)" : zoom === "125%" ? "scale(1.15)" : undefined,
              }}
              className={`relative w-full ${aspectClass} rounded-xl overflow-hidden shadow-2xl border border-white/10 bg-black cursor-crosshair select-none transition-transform`}
            >
              {activeLayersList.map((lyr, idx) =>
                lyr.visible ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={lyr.id}
                    src={lyr.imageUrl}
                    alt={lyr.name}
                    draggable={false}
                    style={{
                      filter: filterCss,
                      opacity: (lyr.opacity ?? 100) / 100,
                    }}
                    className={`${idx === 0 ? "w-full h-full" : "absolute inset-0 w-full h-full"} object-contain pointer-events-none`}
                  />
                ) : null
              )}

              {/* Before / After Split Comparison Overlay */}
              {showSplit && (
                <>
                  <div
                    className="absolute inset-0 overflow-hidden pointer-events-none"
                    style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={pics.imageUrl}
                      alt="Before"
                      draggable={false}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div
                    className="absolute inset-y-0 w-0.5 bg-white shadow pointer-events-none"
                    style={{ left: `${splitPct}%` }}
                  >
                    <span className="absolute top-2 -left-12 px-1.5 py-0.5 rounded bg-black/60 text-white text-[10px]">
                      Before
                    </span>
                    <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-black/60 text-white text-[10px]">
                      After
                    </span>
                  </div>
                </>
              )}

              {/* Live Glow / Sunrays / Film Grain Overlays */}
              {pics.glow > 0 && (
                <div
                  className="absolute inset-0 pointer-events-none mix-blend-screen"
                  style={{
                    opacity: (pics.glow / 100) * 0.45,
                    background:
                      pics.glowType === "Orton"
                        ? "radial-gradient(circle at 50% 45%, rgba(255,244,214,0.85), rgba(255,255,255,0.15))"
                        : "radial-gradient(circle at 50% 50%, rgba(255,255,255,0.7), transparent 72%)",
                  }}
                />
              )}
              {pics.sunrays > 0 && (
                <div
                  className="absolute inset-0 pointer-events-none mix-blend-screen"
                  style={{
                    opacity: (pics.sunrays / 100) * 0.65,
                    background:
                      "conic-gradient(from 215deg at 18% 12%, rgba(255,220,145,0.75) 0deg, transparent 24deg, rgba(255,230,170,0.45) 42deg, transparent 70deg)",
                  }}
                />
              )}
              {pics.vignette > 0 && (
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: `radial-gradient(circle, transparent ${Math.max(25, 78 - pics.vignette * 0.45)}%, rgba(0,0,0,${(pics.vignette / 100) * 0.85}) 100%)`,
                  }}
                />
              )}
              {pics.filmGrain > 0 && (
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    opacity: (pics.filmGrain / 100) * 0.35,
                    backgroundImage:
                      "radial-gradient(rgba(255,255,255,0.35) 1px, transparent 0), radial-gradient(rgba(0,0,0,0.35) 1px, transparent 0)",
                    backgroundSize: "4px 4px",
                    backgroundPosition: "0 0, 2px 2px",
                  }}
                />
              )}

              {pics.overlayCaption && (
                <div className="absolute bottom-0 inset-x-0 px-5 py-3 bg-black/55 backdrop-blur-xs text-white text-sm font-semibold">
                  {pics.overlayCaption}
                </div>
              )}

              {/* "Draw a box to edit" Selection Overlay */}
              {selBox && selBox.w > 6 && selBox.h > 6 && (
                <div
                  style={{ left: selBox.x, top: selBox.y, width: selBox.w, height: selBox.h }}
                  className="absolute border-2 border-[#8AB4F8] bg-[#8AB4F8]/15 rounded pointer-events-none"
                />
              )}

              {/* Floating Yellow "Try" Cards over the Image (Luminar Neo style) */}
              <div className="hidden sm:flex absolute bottom-3 inset-x-3 items-end justify-between gap-2 pointer-events-none">
                <div className="flex flex-col gap-2 pointer-events-auto">
                  <button
                    type="button"
                    onClick={() => commitPics({ ...pics, glow: 38, glowType: "Soft Focus" }, "Soften the lines")}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-amber-300/95 hover:bg-amber-300 text-gray-900 shadow-lg text-left"
                  >
                    <div>
                      <div className="text-[11px] font-bold leading-tight">Soften the lines</div>
                      <div className="text-[9.5px] opacity-80">Add glow and light</div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-black/10 text-[10px] font-bold">Try</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => commitPics({ ...pics, skinSoften: 45, brightness: 105 }, "Beautify the skin")}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-amber-300/95 hover:bg-amber-300 text-gray-900 shadow-lg text-left"
                  >
                    <div>
                      <div className="text-[11px] font-bold leading-tight">Beautify the skin</div>
                      <div className="text-[9.5px] opacity-80">Smooth &amp; enhance</div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-black/10 text-[10px] font-bold">Try</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => commitPics({ ...pics, details: 42, contrast: 112 }, "Bring out details")}
                  className="pointer-events-auto flex items-center gap-2.5 px-3 py-2 rounded-xl bg-amber-300/95 hover:bg-amber-300 text-gray-900 shadow-lg text-left"
                >
                  <div>
                    <div className="text-[11px] font-bold leading-tight">Bring out the details</div>
                    <div className="text-[9.5px] opacity-80">Balance highlights</div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-black/10 text-[10px] font-bold">Try</span>
                </button>
              </div>

              <div className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-white/90 text-gray-900 text-[10px] font-medium shadow pointer-events-none">
                {selBox ? "Region selected · Type edit below" : "Draw a box to edit"}
              </div>
            </div>

            {/* Stage Bottom Controls: Before/After Split & Studio Tools Toggle */}
            <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setShowSplit((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border transition-colors ${
                  showSplit
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-white dark:bg-[#1C1D20] text-gray-700 dark:text-gray-200 border-gray-200 dark:border-white/10"
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" />
                <span>Before / After</span>
              </button>
              {showSplit && (
                <input
                  type="range"
                  min={5}
                  max={95}
                  value={splitPct}
                  onChange={(e) => setSplitPct(Number(e.target.value))}
                  aria-label="Before and After split position"
                  className="w-28 accent-blue-600"
                />
              )}
              <button
                type="button"
                onClick={() => setShowStudioTools((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border transition-colors ${
                  showStudioTools
                    ? "bg-gray-900 dark:bg-white text-white dark:text-gray-900 border-transparent"
                    : "bg-white dark:bg-[#1C1D20] text-gray-700 dark:text-gray-200 border-gray-200 dark:border-white/10"
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Tools</span>
              </button>
            </div>
          </div>

          {/* Right Tools Sidebar */}
          {showStudioTools && (
            <aside className="w-full md:w-72 shrink-0 border-t md:border-t-0 md:border-l border-gray-200 dark:border-white/10 bg-white dark:bg-[#18191C] p-3.5 overflow-y-auto space-y-2.5">
              <div className="flex items-center justify-between pb-1 border-b border-gray-100 dark:border-white/10">
                <span className="text-xs font-semibold text-gray-900 dark:text-white">Tools</span>
                <button
                  type="button"
                  onClick={() =>
                    commitPics(
                      {
                        ...DEFAULT_PICS_STATE,
                        imageUrl: pics.imageUrl,
                        aspect: pics.aspect,
                        overlayCaption: pics.overlayCaption,
                      },
                      "Reset adjustments"
                    )
                  }
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10"
                >
                  <RotateCcw className="w-3 h-3" /> Reset
                </button>
              </div>

              <div className="space-y-1.5 text-xs">
                {[
                  { id: "light", label: "Light & Exposure" },
                  { id: "color", label: "Color & Tone" },
                  { id: "glow", label: "Glow" },
                  { id: "dramatic", label: "Dramatic" },
                  { id: "mood", label: "Mood" },
                  { id: "matte", label: "Matte" },
                  { id: "mystical", label: "Mystical" },
                  { id: "sunrays", label: "Sunrays" },
                  { id: "vignette", label: "Vignette" },
                  { id: "grain", label: "Film Grain" },
                  { id: "portrait", label: "Portrait & Details" },
                ].map((t) => {
                  const isOpen = openToolId === t.id;
                  return (
                    <div key={t.id} className="rounded-xl border border-gray-200/80 dark:border-white/10 overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setOpenToolId(isOpen ? "" : t.id)}
                        className={`w-full flex items-center justify-between px-3 py-2 font-medium text-left transition-colors ${
                          isOpen
                            ? "bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-200"
                            : "hover:bg-gray-50 dark:hover:bg-white/5 text-gray-700 dark:text-gray-200"
                        }`}
                      >
                        <span>{t.label}</span>
                        <span className="text-[10px] opacity-60">{isOpen ? "▾" : "▸"}</span>
                      </button>
                      {isOpen && (
                        <div className="p-3 bg-gray-50/70 dark:bg-black/20 space-y-2.5 border-t border-gray-100 dark:border-white/10">
                          {t.id === "light" && (
                            <>
                              <label className="block space-y-1">
                                <div className="flex justify-between text-[11px] text-gray-500"><span>Exposure</span><span>{pics.exposure}</span></div>
                                <input type="range" min={-50} max={50} value={pics.exposure} onChange={(e) => commitPics({ ...pics, exposure: Number(e.target.value) }, "Exposure")} className="w-full accent-rose-600" />
                              </label>
                              <label className="block space-y-1">
                                <div className="flex justify-between text-[11px] text-gray-500"><span>Brightness</span><span>{pics.brightness}%</span></div>
                                <input type="range" min={50} max={150} value={pics.brightness} onChange={(e) => commitPics({ ...pics, brightness: Number(e.target.value) }, "Brightness")} className="w-full accent-rose-600" />
                              </label>
                              <label className="block space-y-1">
                                <div className="flex justify-between text-[11px] text-gray-500"><span>Contrast</span><span>{pics.contrast}%</span></div>
                                <input type="range" min={50} max={160} value={pics.contrast} onChange={(e) => commitPics({ ...pics, contrast: Number(e.target.value) }, "Contrast")} className="w-full accent-rose-600" />
                              </label>
                            </>
                          )}
                          {t.id === "color" && (
                            <>
                              <label className="block space-y-1">
                                <div className="flex justify-between text-[11px] text-gray-500"><span>Saturation</span><span>{pics.saturate}%</span></div>
                                <input type="range" min={0} max={200} value={pics.saturate} onChange={(e) => commitPics({ ...pics, saturate: Number(e.target.value) }, "Saturation")} className="w-full accent-rose-600" />
                              </label>
                              <label className="block space-y-1">
                                <div className="flex justify-between text-[11px] text-gray-500"><span>Temperature</span><span>{pics.temperature}</span></div>
                                <input type="range" min={-50} max={50} value={pics.temperature} onChange={(e) => commitPics({ ...pics, temperature: Number(e.target.value) }, "Temperature")} className="w-full accent-rose-600" />
                              </label>
                              <label className="block space-y-1">
                                <div className="flex justify-between text-[11px] text-gray-500"><span>Hue Rotate</span><span>{pics.hue}°</span></div>
                                <input type="range" min={-180} max={180} value={pics.hue} onChange={(e) => commitPics({ ...pics, hue: Number(e.target.value) }, "Hue")} className="w-full accent-rose-600" />
                              </label>
                              <label className="block space-y-1">
                                <div className="flex justify-between text-[11px] text-gray-500"><span>B&amp;W</span><span>{pics.grayscale}%</span></div>
                                <input type="range" min={0} max={100} value={pics.grayscale} onChange={(e) => commitPics({ ...pics, grayscale: Number(e.target.value) }, "B&W")} className="w-full accent-rose-600" />
                              </label>
                            </>
                          )}
                          {t.id === "vignette" && (
                            <label className="block space-y-1">
                              <div className="flex justify-between text-[11px] text-gray-500"><span>Amount</span><span>{pics.vignette}</span></div>
                              <input type="range" min={0} max={100} value={pics.vignette} onChange={(e) => commitPics({ ...pics, vignette: Number(e.target.value) }, "Vignette")} className="w-full accent-rose-600" />
                            </label>
                          )}
                          {t.id === "glow" && (
                            <>
                              <label className="flex items-center justify-between gap-2">
                                <span className="text-[11px] text-gray-500">Type</span>
                                <select
                                  value={pics.glowType}
                                  onChange={(e) => commitPics({ ...pics, glowType: e.target.value as PicsState["glowType"] }, "Glow type")}
                                  className="px-2 py-1 rounded bg-white dark:bg-white/10 border border-gray-200 dark:border-white/10 text-xs"
                                >
                                  <option value="Soft Focus">Soft Focus</option>
                                  <option value="Orton">Orton</option>
                                  <option value="Bloom">Bloom</option>
                                </select>
                              </label>
                              <label className="block space-y-1">
                                <div className="flex justify-between text-[11px] text-gray-500"><span>Amount</span><span>{pics.glow}</span></div>
                                <input type="range" min={0} max={100} value={pics.glow} onChange={(e) => commitPics({ ...pics, glow: Number(e.target.value) }, "Glow")} className="w-full accent-rose-600" />
                              </label>
                            </>
                          )}
                          {t.id === "dramatic" && (
                            <label className="block space-y-1">
                              <div className="flex justify-between text-[11px] text-gray-500"><span>Amount</span><span>{pics.dramatic}</span></div>
                              <input type="range" min={0} max={100} value={pics.dramatic} onChange={(e) => commitPics({ ...pics, dramatic: Number(e.target.value) }, "Dramatic")} className="w-full accent-rose-600" />
                            </label>
                          )}
                          {t.id === "mood" && (
                            <label className="block space-y-1">
                              <div className="flex justify-between text-[11px] text-gray-500"><span>Amount</span><span>{pics.mood}</span></div>
                              <input type="range" min={0} max={100} value={pics.mood} onChange={(e) => commitPics({ ...pics, mood: Number(e.target.value) }, "Mood")} className="w-full accent-rose-600" />
                            </label>
                          )}
                          {t.id === "matte" && (
                            <label className="block space-y-1">
                              <div className="flex justify-between text-[11px] text-gray-500"><span>Amount</span><span>{pics.matte}</span></div>
                              <input type="range" min={0} max={100} value={pics.matte} onChange={(e) => commitPics({ ...pics, matte: Number(e.target.value) }, "Matte")} className="w-full accent-rose-600" />
                            </label>
                          )}
                          {t.id === "mystical" && (
                            <label className="block space-y-1">
                              <div className="flex justify-between text-[11px] text-gray-500"><span>Amount</span><span>{pics.mystical}</span></div>
                              <input type="range" min={0} max={100} value={pics.mystical} onChange={(e) => commitPics({ ...pics, mystical: Number(e.target.value) }, "Mystical")} className="w-full accent-rose-600" />
                            </label>
                          )}
                          {t.id === "sunrays" && (
                            <label className="block space-y-1">
                              <div className="flex justify-between text-[11px] text-gray-500"><span>Amount</span><span>{pics.sunrays}</span></div>
                              <input type="range" min={0} max={100} value={pics.sunrays} onChange={(e) => commitPics({ ...pics, sunrays: Number(e.target.value) }, "Sunrays")} className="w-full accent-rose-600" />
                            </label>
                          )}
                          {t.id === "grain" && (
                            <label className="block space-y-1">
                              <div className="flex justify-between text-[11px] text-gray-500"><span>Amount</span><span>{pics.filmGrain}</span></div>
                              <input type="range" min={0} max={100} value={pics.filmGrain} onChange={(e) => commitPics({ ...pics, filmGrain: Number(e.target.value) }, "Film Grain")} className="w-full accent-rose-600" />
                            </label>
                          )}
                          {t.id === "portrait" && (
                            <>
                              <label className="block space-y-1">
                                <div className="flex justify-between text-[11px] text-gray-500"><span>Skin Soften</span><span>{pics.skinSoften}</span></div>
                                <input type="range" min={0} max={100} value={pics.skinSoften} onChange={(e) => commitPics({ ...pics, skinSoften: Number(e.target.value) }, "Skin Soften")} className="w-full accent-rose-600" />
                              </label>
                              <label className="block space-y-1">
                                <div className="flex justify-between text-[11px] text-gray-500"><span>Details</span><span>{pics.details}</span></div>
                                <input type="range" min={0} max={100} value={pics.details} onChange={(e) => commitPics({ ...pics, details: Number(e.target.value) }, "Details")} className="w-full accent-rose-600" />
                              </label>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </aside>
          )}
        </div>
      )}

      {/* Bottom Floating Prompt Pill (matching Screenshots #1 & #4!) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 px-4 pb-5 pt-2 flex justify-center z-20">
        <div className="pointer-events-auto relative w-full max-w-xl rounded-2xl bg-white dark:bg-[#1A1B1E] border border-gray-200 dark:border-white/10 shadow-lg px-4 py-3 space-y-2.5">
          <input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handlePromptSubmit()}
            placeholder={
              pics.imageUrl
                ? "Edit this image with Hello AI (e.g., Noir B&W, brighten, warm film, or add caption)"
                : "Bring your ideas to life with Hello AI"
            }
            className="w-full bg-transparent text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none"
          />

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <label
                title="Upload image"
                className="w-7 h-7 rounded-lg border border-dashed border-gray-300 dark:border-white/25 hover:border-gray-500 dark:hover:border-white/50 flex items-center justify-center cursor-pointer text-gray-600 dark:text-gray-300"
              >
                <Plus className="w-3.5 h-3.5" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && handleImportImage(e.target.files[0])}
                />
              </label>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setStyleOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 text-xs text-gray-700 dark:text-gray-300"
                >
                  <Palette className="w-3.5 h-3.5" />
                  <span>{pics.style === "Original" ? "Style" : pics.style}</span>
                </button>
                {styleOpen && (
                  <div className="absolute left-0 bottom-full mb-2 w-44 rounded-xl bg-[#222327] border border-white/10 shadow-2xl py-1.5 z-50 text-xs">
                    {STYLE_PRESETS.map((st) => (
                      <button
                        key={st.name}
                        onClick={() => {
                          commitPics({ ...pics, ...st.patch, style: st.name }, `Style: ${st.name}`);
                          setStyleOpen(false);
                        }}
                        className={`w-full text-left px-3 py-1.5 hover:bg-white/10 ${
                          pics.style === st.name ? "text-[#8AB4F8] font-medium" : "text-gray-200"
                        }`}
                      >
                        {st.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handlePromptSubmit}
              className="w-8 h-8 rounded-full bg-white/15 hover:bg-[#8AB4F8] hover:text-gray-950 flex items-center justify-center "
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Dark "Select image" Modal (matching Screenshots #3 & #5!) */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4"
          onClick={() => setPickerOpen(null)}
        >
          <div
            className="w-full max-w-3xl rounded-2xl bg-[#1E1F22] border border-white/10 text-gray-100 shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header + Search / Paste URL */}
            <div className="flex items-center gap-3 px-5 py-3.5 border-b border-white/10">
              <span className="text-sm font-medium shrink-0">
                Select image ({pickerOpen === "drive" ? "Workspace Drive" : "Photos Library"})
              </span>
              <div className="flex-1 flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#2A2B2F]">
                <Search className="w-3.5 h-3.5 text-gray-400" />
                <input
                  value={pickerSearch}
                  onChange={(e) => {
                    setPickerSearch(e.target.value);
                    if (/^https?:\/\//i.test(e.target.value)) setUrlInput(e.target.value);
                  }}
                  placeholder="Search images or paste image URL..."
                  className="w-full bg-transparent text-xs focus:outline-none"
                />
              </div>
              <button onClick={() => setPickerOpen(null)} className="p-1.5 rounded-full hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex items-center gap-5 px-5 pt-2.5 border-b border-white/10 text-xs">
              <span className="pb-2 border-b-2 border-[#8AB4F8] text-[#8AB4F8] font-medium">Recent</span>
              <span className="pb-2 text-gray-400">My Library</span>
              <span className="pb-2 text-gray-400">Starred</span>
            </div>

            {/* Image Grid */}
            <div className="p-5 overflow-y-auto grid grid-cols-2 sm:grid-cols-4 gap-3">
              {SAMPLE_LIBRARY.filter((item) =>
                item.name.toLowerCase().includes(pickerSearch.toLowerCase()) ||
                item.title.toLowerCase().includes(pickerSearch.toLowerCase())
              ).map((item) => {
                const isSel = pickerSelectedId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPickerSelectedId(item.id)}
                    className={`rounded-xl overflow-hidden text-left border-2  ${
                      isSel ? "border-[#8AB4F8] bg-[#1A355B]/40" : "border-white/10 bg-[#26272B] hover:border-white/30"
                    }`}
                  >
                    <div
                      className="aspect-[4/3] p-3 flex items-end"
                      style={{
                        background: `linear-gradient(135deg, ${item.bg[0]}, ${item.bg[1]}, ${item.bg[2]})`,
                      }}
                    >
                      <span className="text-[11px] font-semibold text-white drop-shadow">{item.title}</span>
                    </div>
                    <div className="px-2.5 py-2 text-[11px] text-gray-300 truncate">{item.name}</div>
                  </button>
                );
              })}
            </div>

            {/* Bottom Blue Selection Footer (matching Screenshot #5!) */}
            {(pickerSelectedId || urlInput) && (
              <div className="flex items-center justify-between px-5 py-3 bg-[#1A3B6E] text-white text-xs">
                <span>1 selected</span>
                <button
                  type="button"
                  onClick={() => {
                    if (urlInput && /^https?:\/\//i.test(urlInput)) {
                      commitPics({ ...pics, imageUrl: urlInput, aspect: "Custom" }, "Inserted image URL");
                    } else {
                      const chosen = SAMPLE_LIBRARY.find((x) => x.id === pickerSelectedId);
                      if (chosen) {
                        const dataUrl = renderSampleDataUrl(chosen.bg, chosen.title);
                        commitPics({ ...pics, imageUrl: dataUrl, aspect: "16:9" }, `Inserted ${chosen.name}`);
                      }
                    }
                    setPickerOpen(null);
                    setUrlInput("");
                  }}
                  className="px-5 py-1.5 rounded-full bg-[#A8C7FA] hover:bg-[#c2d8fc] text-[#062E6F] font-semibold"
                >
                  Insert
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
