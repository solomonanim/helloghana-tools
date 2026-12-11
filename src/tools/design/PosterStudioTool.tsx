"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  LayoutTemplate,
  Shapes,
  Type,
  Upload,
  Palette,
  Download,
  Trash2,
  Copy,
  ArrowUp,
  ArrowDown,
  Undo2,
  Plus,
  QrCode,
  Square,
  Circle,
  Minus,
} from "lucide-react";
import type { ToolWorkspaceProps } from "../types";
import StudioHome from "@/components/StudioHome";
import { getKV, setKV } from "@/lib/storage";

type RailTab = "templates" | "elements" | "text" | "uploads" | "background";

interface PosterElement {
  id: string;
  kind: "text" | "rect" | "circle" | "image" | "qr";
  x: number;
  y: number;
  w: number;
  h: number;
  text?: string;
  fontSize?: number;
  fontWeight?: "normal" | "bold";
  color?: string;
  fill?: string;
  src?: string;
  radius?: number;
}

interface SavedPoster {
  id: string;
  title: string;
  width: number;
  height: number;
  bg: string;
  elements: PosterElement[];
  updatedAt: number;
}

const POSTER_TEMPLATES: {
  id: string;
  title: string;
  subtitle: string;
  accentColor: string;
  width: number;
  height: number;
  bg: string;
  elements: PosterElement[];
}[] = [
  {
    id: "src-poster",
    title: "SRC Campaign Poster",
    subtitle: "Portrait · A4",
    accentColor: "#F59E0B",
    width: 600,
    height: 800,
    bg: "#fef6dc",
    elements: [
      { id: "e1", kind: "rect", x: 0, y: 0, w: 600, h: 160, fill: "#1f2937", radius: 0 },
      { id: "e2", kind: "text", x: 48, y: 46, w: 504, h: 50, text: "VOTE KWAME FOR SRC", fontSize: 36, fontWeight: "bold", color: "#fde293" },
      { id: "e3", kind: "text", x: 48, y: 102, w: 504, h: 30, text: "Innovation · Transparency · Student Welfare", fontSize: 16, fontWeight: "normal", color: "#ffffff" },
      { id: "e4", kind: "circle", x: 190, y: 210, w: 220, h: 220, fill: "#fde293" },
      { id: "e5", kind: "text", x: 60, y: 470, w: 480, h: 40, text: "Building a Better Campus Together", fontSize: 24, fontWeight: "bold", color: "#111827" },
      { id: "e6", kind: "qr", x: 240, y: 550, w: 120, h: 120, fill: "#111827" },
      { id: "e7", kind: "text", x: 150, y: 690, w: 300, h: 28, text: "Scan to read full manifesto", fontSize: 14, fontWeight: "normal", color: "#4b5563" },
    ],
  },
  {
    id: "event-flyer",
    title: "Campus Event Flyer",
    subtitle: "Square · 1:1",
    accentColor: "#10B981",
    width: 640,
    height: 640,
    bg: "#ecfdf5",
    elements: [
      { id: "e1", kind: "rect", x: 40, y: 40, w: 560, h: 560, fill: "#ffffff", radius: 24 },
      { id: "e2", kind: "text", x: 80, y: 100, w: 480, h: 48, text: "TECH & AI SUMMIT 2026", fontSize: 32, fontWeight: "bold", color: "#065f46" },
      { id: "e3", kind: "text", x: 80, y: 165, w: 480, h: 32, text: "Great Hall · Friday 4:00 PM GMT", fontSize: 18, fontWeight: "normal", color: "#047857" },
      { id: "e4", kind: "rect", x: 80, y: 240, w: 480, h: 220, fill: "#a7f3d0", radius: 16 },
      { id: "e5", kind: "text", x: 110, y: 330, w: 420, h: 40, text: "Free Entry · Certificates Included", fontSize: 20, fontWeight: "bold", color: "#064e3b" },
    ],
  },
  {
    id: "diagram-flow",
    title: "System Diagram",
    subtitle: "Landscape · 16:9",
    accentColor: "#3B82F6",
    width: 800,
    height: 500,
    bg: "#f8fafc",
    elements: [
      { id: "e1", kind: "text", x: 40, y: 30, w: 400, h: 36, text: "System Architecture Diagram", fontSize: 24, fontWeight: "bold", color: "#0f172a" },
      { id: "e2", kind: "rect", x: 60, y: 160, w: 180, h: 100, fill: "#dbeafe", radius: 14 },
      { id: "e3", kind: "text", x: 85, y: 196, w: 130, h: 30, text: "Client Browser", fontSize: 16, fontWeight: "bold", color: "#1e3a8a" },
      { id: "e4", kind: "rect", x: 310, y: 160, w: 180, h: 100, fill: "#fef3c7", radius: 14 },
      { id: "e5", kind: "text", x: 345, y: 196, w: 110, h: 30, text: "Local Engine", fontSize: 16, fontWeight: "bold", color: "#78350f" },
      { id: "e6", kind: "rect", x: 560, y: 160, w: 180, h: 100, fill: "#d1fae5", radius: 14 },
      { id: "e7", kind: "text", x: 595, y: 196, w: 110, h: 30, text: "IndexedDB", fontSize: 16, fontWeight: "bold", color: "#064e3b" },
    ],
  },
  {
    id: "social-post",
    title: "Instagram Post",
    subtitle: "1080 × 1080",
    accentColor: "#8B5CF6",
    width: 640,
    height: 640,
    bg: "#f5f3ff",
    elements: [
      { id: "e1", kind: "circle", x: -60, y: -60, w: 280, h: 280, fill: "#ddd6fe" },
      { id: "e2", kind: "text", x: 70, y: 240, w: 500, h: 60, text: "STUDY SMARTER,\nNOT HARDER.", fontSize: 38, fontWeight: "bold", color: "#4c1d95" },
      { id: "e3", kind: "text", x: 70, y: 370, w: 500, h: 30, text: "Powered by Hello Ghana Student Workspace", fontSize: 16, fontWeight: "normal", color: "#6d28d9" },
    ],
  },
];

const BG_SWATCHES = [
  "#ffffff",
  "#fef6dc",
  "#fde293",
  "#ecfdf5",
  "#eff6ff",
  "#f5f3ff",
  "#fff1f2",
  "#1e1f20",
  "#0f172a",
];

export default function PosterStudioTool({
  onSaveProject,
  onRegisterBackHandler,
  onRegisterHeaderActions,
}: ToolWorkspaceProps) {
  const [view, setView] = useState<"home" | "editor">("home");
  const [designs, setDesigns] = useState<SavedPoster[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);

  const [title, setTitle] = useState("Untitled Poster");
  const [canvasW, setCanvasW] = useState(600);
  const [canvasH, setCanvasH] = useState(800);
  const [bg, setBg] = useState("#ffffff");
  const [elements, setElements] = useState<PosterElement[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [railTab, setRailTab] = useState<RailTab>("templates");
  const [history, setHistory] = useState<PosterElement[][]>([]);
  const [zoom, setZoom] = useState(0.75);

  const dragRef = useRef<{ id: string; startX: number; startY: number; origX: number; origY: number } | null>(null);

  useEffect(() => {
    getKV<SavedPoster[]>("hg_poster_designs", []).then((saved: SavedPoster[]) => {
      if (Array.isArray(saved)) setDesigns(saved);
    });
  }, []);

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

  const persistCurrent = (nextEls = elements, nextBg = bg, nextTitle = title) => {
    if (!activeId) return;
    const updated: SavedPoster = {
      id: activeId,
      title: nextTitle,
      width: canvasW,
      height: canvasH,
      bg: nextBg,
      elements: nextEls,
      updatedAt: Date.now(),
    };
    const nextList = [updated, ...designs.filter((d) => d.id !== activeId)];
    setDesigns(nextList);
    setKV("hg_poster_designs", nextList);
    onSaveProject?.(nextTitle, `${canvasW}×${canvasH} · Poster`);
  };

  const pushHistory = (nextEls: PosterElement[]) => {
    setHistory((h) => [...h.slice(-19), elements]);
    setElements(nextEls);
    persistCurrent(nextEls);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setElements(prev);
    persistCurrent(prev);
  };

  const handleExportPng = () => {
    const canvas = document.createElement("canvas");
    canvas.width = canvasW;
    canvas.height = canvasH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvasW, canvasH);

    for (const el of elements) {
      if (el.kind === "rect") {
        ctx.fillStyle = el.fill || "#fde293";
        ctx.beginPath();
        ctx.roundRect(el.x, el.y, el.w, el.h, el.radius || 0);
        ctx.fill();
      } else if (el.kind === "circle") {
        ctx.fillStyle = el.fill || "#fde293";
        ctx.beginPath();
        ctx.ellipse(el.x + el.w / 2, el.y + el.h / 2, el.w / 2, el.h / 2, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (el.kind === "text") {
        ctx.fillStyle = el.color || "#111827";
        ctx.font = `${el.fontWeight === "bold" ? "bold " : ""}${el.fontSize || 24}px sans-serif`;
        const lines = (el.text || "").split("\n");
        lines.forEach((line, i) => {
          ctx.fillText(line, el.x, el.y + (el.fontSize || 24) * (i + 1));
        });
      } else if (el.kind === "qr") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(el.x, el.y, el.w, el.h);
        ctx.strokeStyle = el.fill || "#111827";
        ctx.lineWidth = 4;
        ctx.strokeRect(el.x + 4, el.y + 4, el.w - 8, el.h - 8);
        ctx.fillStyle = el.fill || "#111827";
        ctx.font = "bold 14px sans-serif";
        ctx.fillText("QR", el.x + el.w / 2 - 12, el.y + el.h / 2 + 5);
      }
    }

    const link = document.createElement("a");
    link.download = `${title.replace(/\s+/g, "-").toLowerCase()}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  useEffect(() => {
    if (view !== "editor") {
      onRegisterHeaderActions?.(null);
      return;
    }
    onRegisterHeaderActions?.(
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleUndo}
          disabled={history.length === 0}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium bg-gray-100 dark:bg-white/10 hover:bg-gray-200 disabled:opacity-40"
        >
          <Undo2 className="w-3.5 h-3.5" /> Undo
        </button>
        <button
          type="button"
          onClick={handleExportPng}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#fde293] hover:bg-[#fbd56a] text-gray-900"
        >
          <Download className="w-3.5 h-3.5" /> Export PNG
        </button>
      </div>
    );
    return () => onRegisterHeaderActions?.(null);
  }, [view, history.length, elements, bg, title, onRegisterHeaderActions]);

  const openNewDesign = (tpl?: (typeof POSTER_TEMPLATES)[number]) => {
    const id = `poster-${Date.now()}`;
    const newTitle = tpl ? tpl.title : "Untitled Poster";
    const w = tpl ? tpl.width : 600;
    const h = tpl ? tpl.height : 800;
    const initialBg = tpl ? tpl.bg : "#ffffff";
    const initialEls = tpl ? tpl.elements.map((e) => ({ ...e, id: `${e.id}-${Date.now()}` })) : [];

    const created: SavedPoster = {
      id,
      title: newTitle,
      width: w,
      height: h,
      bg: initialBg,
      elements: initialEls,
      updatedAt: Date.now(),
    };
    const nextList = [created, ...designs];
    setDesigns(nextList);
    setKV("hg_poster_designs", nextList);
    setActiveId(id);
    setTitle(newTitle);
    setCanvasW(w);
    setCanvasH(h);
    setBg(initialBg);
    setElements(initialEls);
    setSelectedId(null);
    setHistory([]);
    setView("editor");
  };

  if (view === "home") {
    return (
      <StudioHome
        startLabel="Start a new design"
        blankLabel="Blank Poster"
        recentLabel="Recent designs"
        templates={POSTER_TEMPLATES}
        items={designs.map((d) => ({
          id: d.id,
          title: d.title,
          updatedAt: d.updatedAt,
          subtitle: `${d.width} × ${d.height}`,
        }))}
        onCreateBlank={() => openNewDesign()}
        onSelectTemplate={(tplId) => {
          const tpl = POSTER_TEMPLATES.find((t) => t.id === tplId);
          openNewDesign(tpl);
        }}
        onOpenItem={(id) => {
          const found = designs.find((d) => d.id === id);
          if (!found) return;
          setActiveId(found.id);
          setTitle(found.title);
          setCanvasW(found.width);
          setCanvasH(found.height);
          setBg(found.bg);
          setElements(found.elements);
          setSelectedId(null);
          setHistory([]);
          setView("editor");
        }}
        onDeleteItem={(id) => {
          const rem = designs.filter((d) => d.id !== id);
          setDesigns(rem);
          setKV("hg_poster_designs", rem);
        }}
        itemIcon={<LayoutTemplate className="w-3.5 h-3.5 text-amber-600" />}
        emptyRecentMessage="No designs yet. Start from Blank Poster or pick a template above."
      />
    );
  }

  const selectedEl = elements.find((e) => e.id === selectedId) || null;

  const addElement = (el: Omit<PosterElement, "id">) => {
    const newEl: PosterElement = { ...el, id: `el-${Date.now()}` };
    pushHistory([...elements, newEl]);
    setSelectedId(newEl.id);
  };

  const updateSelected = (patch: Partial<PosterElement>) => {
    if (!selectedId) return;
    const next = elements.map((e) => (e.id === selectedId ? { ...e, ...patch } : e));
    setElements(next);
    persistCurrent(next);
  };

  const handleImageUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        addElement({ kind: "image", x: 100, y: 120, w: 260, h: 260, src: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="h-full w-full flex overflow-hidden bg-[#f1f3f4] dark:bg-[#131314]">
      {/* Left Canva-style Icon Rail */}
      <aside className="hidden md:flex w-16 shrink-0 bg-white dark:bg-[#1e1f20] border-r border-gray-200/80 dark:border-white/10 flex-col items-center py-3 gap-2">
        {(
          [
            { id: "templates", label: "Templates", icon: <LayoutTemplate className="w-4 h-4" /> },
            { id: "elements", label: "Elements", icon: <Shapes className="w-4 h-4" /> },
            { id: "text", label: "Text", icon: <Type className="w-4 h-4" /> },
            { id: "uploads", label: "Uploads", icon: <Upload className="w-4 h-4" /> },
            { id: "background", label: "Bg", icon: <Palette className="w-4 h-4" /> },
          ] as { id: RailTab; label: string; icon: React.ReactNode }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setRailTab(tab.id)}
            className={`w-12 py-2 rounded-xl flex flex-col items-center gap-1 text-[10px] font-medium transition-colors ${
              railTab === tab.id
                ? "bg-[#fde293]/70 dark:bg-amber-400/20 text-amber-950 dark:text-amber-300"
                : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/10"
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </aside>

      {/* Left Tool Drawer */}
      <div className="hidden md:block w-60 shrink-0 bg-white dark:bg-[#1b1c1e] border-r border-gray-200/80 dark:border-white/10 p-4 overflow-y-auto space-y-4">
        <input
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            persistCurrent(elements, bg, e.target.value);
          }}
          className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-white/10 bg-transparent text-xs font-semibold outline-none focus:border-amber-400"
        />

        {railTab === "templates" && (
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Templates</div>
            {POSTER_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => {
                  setCanvasW(tpl.width);
                  setCanvasH(tpl.height);
                  setBg(tpl.bg);
                  const cloned = tpl.elements.map((e) => ({ ...e, id: `${e.id}-${Date.now()}` }));
                  pushHistory(cloned);
                }}
                className="w-full p-2.5 rounded-xl border border-gray-200 dark:border-white/10 hover:border-amber-400 text-left space-y-1 transition-colors"
              >
                <div className="text-xs font-semibold">{tpl.title}</div>
                <div className="text-[11px] text-gray-500">{tpl.subtitle}</div>
              </button>
            ))}
          </div>
        )}

        {railTab === "elements" && (
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Shapes &amp; Diagrams</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => addElement({ kind: "rect", x: 120, y: 120, w: 180, h: 120, fill: "#fde293", radius: 14 })}
                className="p-3 rounded-xl border border-gray-200 dark:border-white/10 hover:border-amber-400 flex flex-col items-center gap-1.5 text-xs"
              >
                <Square className="w-5 h-5" /> Box
              </button>
              <button
                type="button"
                onClick={() => addElement({ kind: "circle", x: 140, y: 140, w: 150, h: 150, fill: "#8fd3f4" })}
                className="p-3 rounded-xl border border-gray-200 dark:border-white/10 hover:border-amber-400 flex flex-col items-center gap-1.5 text-xs"
              >
                <Circle className="w-5 h-5" /> Circle
              </button>
              <button
                type="button"
                onClick={() => addElement({ kind: "rect", x: 100, y: 240, w: 220, h: 6, fill: "#111827", radius: 3 })}
                className="p-3 rounded-xl border border-gray-200 dark:border-white/10 hover:border-amber-400 flex flex-col items-center gap-1.5 text-xs"
              >
                <Minus className="w-5 h-5" /> Divider
              </button>
              <button
                type="button"
                onClick={() => addElement({ kind: "qr", x: 200, y: 200, w: 120, h: 120, fill: "#111827" })}
                className="p-3 rounded-xl border border-gray-200 dark:border-white/10 hover:border-amber-400 flex flex-col items-center gap-1.5 text-xs"
              >
                <QrCode className="w-5 h-5" /> QR Code
              </button>
            </div>
          </div>
        )}

        {railTab === "text" && (
          <div className="space-y-2">
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Add Text</div>
            <button
              type="button"
              onClick={() => addElement({ kind: "text", x: 80, y: 120, w: 400, h: 50, text: "Add a heading", fontSize: 34, fontWeight: "bold", color: "#111827" })}
              className="w-full p-3 rounded-xl border border-gray-200 dark:border-white/10 hover:border-amber-400 text-left font-bold text-base"
            >
              Add a heading
            </button>
            <button
              type="button"
              onClick={() => addElement({ kind: "text", x: 80, y: 180, w: 360, h: 36, text: "Add a subheading", fontSize: 22, fontWeight: "bold", color: "#374151" })}
              className="w-full p-3 rounded-xl border border-gray-200 dark:border-white/10 hover:border-amber-400 text-left font-semibold text-sm"
            >
              Add a subheading
            </button>
            <button
              type="button"
              onClick={() => addElement({ kind: "text", x: 80, y: 240, w: 360, h: 30, text: "Add body text here", fontSize: 15, fontWeight: "normal", color: "#4b5563" })}
              className="w-full p-3 rounded-xl border border-gray-200 dark:border-white/10 hover:border-amber-400 text-left text-xs"
            >
              Add body text
            </button>
          </div>
        )}

        {railTab === "uploads" && (
          <div className="space-y-3">
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Upload Media</div>
            <label className="w-full py-3 px-4 rounded-xl bg-[#fde293] hover:bg-[#fbd56a] text-gray-900 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer">
              <Plus className="w-4 h-4" /> Upload Image
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleImageUpload(e.target.files[0])}
              />
            </label>
          </div>
        )}

        {railTab === "background" && (
          <div className="space-y-3">
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Canvas Color</div>
            <div className="grid grid-cols-3 gap-2">
              {BG_SWATCHES.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => {
                    setBg(swatch);
                    persistCurrent(elements, swatch);
                  }}
                  className={`h-9 rounded-lg border ${bg === swatch ? "ring-2 ring-amber-400" : "border-gray-300 dark:border-white/20"}`}
                  style={{ backgroundColor: swatch }}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Center Interactive Canvas */}
      <div
        className="flex-1 overflow-auto flex items-center justify-center p-8 relative"
        onMouseMove={(e) => {
          if (!dragRef.current) return;
          const dx = (e.clientX - dragRef.current.startX) / zoom;
          const dy = (e.clientY - dragRef.current.startY) / zoom;
          const id = dragRef.current.id;
          setElements((prev) =>
            prev.map((el) =>
              el.id === id ? { ...el, x: Math.round(dragRef.current!.origX + dx), y: Math.round(dragRef.current!.origY + dy) } : el
            )
          );
        }}
        onMouseUp={() => {
          if (dragRef.current) {
            dragRef.current = null;
            persistCurrent();
          }
        }}
      >
        <div
          onClick={() => setSelectedId(null)}
          className="relative shadow-xl border border-gray-200/80 dark:border-white/10 overflow-hidden shrink-0"
          style={{
            width: canvasW,
            height: canvasH,
            backgroundColor: bg,
            transform: `scale(${zoom})`,
            transformOrigin: "center center",
          }}
        >
          {elements.map((el) => {
            const isSel = el.id === selectedId;
            return (
              <div
                key={el.id}
                onMouseDown={(e) => {
                  e.stopPropagation();
                  setSelectedId(el.id);
                  dragRef.current = {
                    id: el.id,
                    startX: e.clientX,
                    startY: e.clientY,
                    origX: el.x,
                    origY: el.y,
                  };
                }}
                onClick={(e) => e.stopPropagation()}
                style={{
                  position: "absolute",
                  left: el.x,
                  top: el.y,
                  width: el.w,
                  height: el.h,
                  cursor: "move",
                  outline: isSel ? "2px solid #f59e0b" : "none",
                  outlineOffset: 2,
                }}
              >
                {el.kind === "rect" && (
                  <div className="w-full h-full" style={{ backgroundColor: el.fill, borderRadius: el.radius || 0 }} />
                )}
                {el.kind === "circle" && (
                  <div className="w-full h-full rounded-full" style={{ backgroundColor: el.fill }} />
                )}
                {el.kind === "text" && (
                  <div
                    className="w-full h-full whitespace-pre-wrap leading-tight select-none"
                    style={{
                      color: el.color,
                      fontSize: el.fontSize,
                      fontWeight: el.fontWeight,
                    }}
                  >
                    {el.text}
                  </div>
                )}
                {el.kind === "image" && el.src && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={el.src} alt="" className="w-full h-full object-contain pointer-events-none" />
                )}
                {el.kind === "qr" && (
                  <div className="w-full h-full bg-white border-4 border-gray-900 flex items-center justify-center">
                    <QrCode className="w-3/4 h-3/4 text-gray-900" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Zoom Pill */}
        <div className="fixed bottom-5 right-72 flex items-center gap-2 bg-white dark:bg-[#1e1f20] border border-gray-200 dark:border-white/10 rounded-full px-3 py-1.5 shadow-sm text-xs">
          <button type="button" onClick={() => setZoom((z) => Math.max(0.4, Number((z - 0.1).toFixed(2))))}>-</button>
          <span className="w-10 text-center font-medium">{Math.round(zoom * 100)}%</span>
          <button type="button" onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.1).toFixed(2))))}>+</button>
        </div>
      </div>

      {/* Right Inspector */}
      <aside className="hidden md:block w-64 shrink-0 bg-white dark:bg-[#1b1c1e] border-l border-gray-200/80 dark:border-white/10 p-4 overflow-y-auto space-y-4">
        <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Properties</div>
        {!selectedEl ? (
          <p className="text-xs text-gray-400">Select an element on the canvas to edit its properties.</p>
        ) : (
          <div className="space-y-3 text-xs">
            {selectedEl.kind === "text" && (
              <>
                <textarea
                  rows={3}
                  value={selectedEl.text || ""}
                  onChange={(e) => updateSelected({ text: e.target.value })}
                  className="w-full p-2 rounded-lg border border-gray-200 dark:border-white/10 bg-transparent outline-none"
                />
                <div className="flex items-center justify-between gap-2">
                  <span>Size</span>
                  <input
                    type="number"
                    min={10}
                    max={96}
                    value={selectedEl.fontSize || 24}
                    onChange={(e) => updateSelected({ fontSize: Number(e.target.value) || 24 })}
                    className="w-20 px-2 py-1 rounded border border-gray-200 dark:border-white/10 bg-transparent"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>Color</span>
                  <input
                    type="color"
                    value={selectedEl.color || "#111827"}
                    onChange={(e) => updateSelected({ color: e.target.value })}
                  />
                </div>
              </>
            )}

            {(selectedEl.kind === "rect" || selectedEl.kind === "circle") && (
              <div className="flex items-center justify-between gap-2">
                <span>Fill</span>
                <input
                  type="color"
                  value={selectedEl.fill || "#fde293"}
                  onChange={(e) => updateSelected({ fill: e.target.value })}
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-100 dark:border-white/10">
              <button
                type="button"
                onClick={() => {
                  const idx = elements.findIndex((e) => e.id === selectedEl.id);
                  if (idx < elements.length - 1) {
                    const copy = [...elements];
                    [copy[idx], copy[idx + 1]] = [copy[idx + 1], copy[idx]];
                    pushHistory(copy);
                  }
                }}
                className="px-2 py-1.5 rounded-lg bg-gray-100 dark:bg-white/10 flex items-center justify-center gap-1"
              >
                <ArrowUp className="w-3 h-3" /> Forward
              </button>
              <button
                type="button"
                onClick={() => {
                  const idx = elements.findIndex((e) => e.id === selectedEl.id);
                  if (idx > 0) {
                    const copy = [...elements];
                    [copy[idx], copy[idx - 1]] = [copy[idx - 1], copy[idx]];
                    pushHistory(copy);
                  }
                }}
                className="px-2 py-1.5 rounded-lg bg-gray-100 dark:bg-white/10 flex items-center justify-center gap-1"
              >
                <ArrowDown className="w-3 h-3" /> Back
              </button>
              <button
                type="button"
                onClick={() => addElement({ ...selectedEl, x: selectedEl.x + 20, y: selectedEl.y + 20 })}
                className="px-2 py-1.5 rounded-lg bg-gray-100 dark:bg-white/10 flex items-center justify-center gap-1"
              >
                <Copy className="w-3 h-3" /> Duplicate
              </button>
              <button
                type="button"
                onClick={() => {
                  pushHistory(elements.filter((e) => e.id !== selectedEl.id));
                  setSelectedId(null);
                }}
                className="px-2 py-1.5 rounded-lg bg-red-50 dark:bg-red-500/15 text-red-600 flex items-center justify-center gap-1"
              >
                <Trash2 className="w-3 h-3" /> Delete
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
