"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  MousePointer2,
  Frame,
  Spline,
  PenTool,
  Pencil,
  Palette,
  PaintBucket,
  Square,
  Circle,
  Triangle,
  Star,
  Diamond,
  Heart,
  MessageCircle,
  ArrowRight,
  Type,
  Image as ImageIcon,
  Crop,
  Pipette,
  Hand,
  ZoomIn,
  Eye,
  EyeOff,
  Trash2,
  Copy,
  Download,
  Layers,
  Wand2,
  Grid3X3,
  Undo2,
  Redo2,
  FlipHorizontal2,
  FlipVertical2,
  ArrowUp,
  ArrowDown,
  Ruler,
  MoreHorizontal,
  Home,
} from "lucide-react";
import type { ToolWorkspaceProps } from "../types";
import { getKV, setKV } from "@/lib/storage";
import { downloadBlob } from "@/lib/utils";
import {
  GraphixHome,
  GRAPHIX_ESSENTIALS,
  type SavedGraphixProject,
} from "./GraphixHome";

type Persona = "Vector" | "Pixel" | "Layout" | "Slice" | "Hello AI" | "Retouching";
type ActiveTool =
  | "move"
  | "artboard"
  | "corner"
  | "pen"
  | "pencil"
  | "fill"
  | "shape"
  | "text"
  | "image"
  | "crop"
  | "measure"
  | "eyedropper"
  | "hand"
  | "zoom";

type ShapeKind =
  | "rect"
  | "ellipse"
  | "rounded"
  | "triangle"
  | "diamond"
  | "star"
  | "heart"
  | "callout"
  | "arrow";

interface GraphixLayer {
  id: string;
  name: string;
  kind: "shape" | "text" | "image" | "path";
  shape?: ShapeKind;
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
  locked?: boolean;
  colorTag?: string;
  blendMode: "normal" | "multiply" | "screen" | "overlay";
  shadow?: boolean;
  blur?: number;
  brightness?: number;
  grayscale?: boolean;
  contrast?: number;
  saturate?: number;
  invert?: boolean;
  sepia?: boolean;
  skewX?: number;
  text?: string;
  fontSize?: number;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikeout?: boolean;
  letterSpacing?: number;
  lineHeight?: number;
  textAlign?: "left" | "center" | "right" | "justify";
  src?: string;
  points?: { x: number; y: number }[];
}

const SHAPE_LIST: { kind: ShapeKind; label: string; icon: React.ReactNode }[] = [
  { kind: "rect", label: "Rectangle", icon: <Square className="w-3.5 h-3.5" /> },
  { kind: "ellipse", label: "Ellipse", icon: <Circle className="w-3.5 h-3.5" /> },
  { kind: "rounded", label: "Rounded Rect", icon: <Square className="w-3.5 h-3.5 rounded" /> },
  { kind: "triangle", label: "Triangle", icon: <Triangle className="w-3.5 h-3.5" /> },
  { kind: "diamond", label: "Diamond", icon: <Diamond className="w-3.5 h-3.5" /> },
  { kind: "star", label: "Star", icon: <Star className="w-3.5 h-3.5" /> },
  { kind: "heart", label: "Heart", icon: <Heart className="w-3.5 h-3.5" /> },
  { kind: "callout", label: "Callout", icon: <MessageCircle className="w-3.5 h-3.5" /> },
  { kind: "arrow", label: "Arrow", icon: <ArrowRight className="w-3.5 h-3.5" /> },
];

const ARTBOARD_PRESETS = [
  { name: "A4 Portrait (210×297 mm)", w: 420, h: 594, mmW: 210, mmH: 297 },
  { name: "HD 16:9 (1920×1080)", w: 640, h: 360, mmW: 320, mmH: 180 },
  { name: "Square Social (1080×1080)", w: 480, h: 480, mmW: 240, mmH: 240 },
  { name: "Campus Flyer (A5)", w: 380, h: 520, mmW: 148, mmH: 210 },
];

const HARMONY_SWATCHES = {
  Tints: ["#FFFFFF", "#E2E8F0", "#CBD5E1", "#94A3B8", "#64748B", "#334155"],
  Shades: ["#06B6D4", "#0891B2", "#0E7490", "#155E75", "#164E63", "#083344"],
  Tones: ["#F43F5E", "#F59E0B", "#10B981", "#3B82F6", "#8B5CF6", "#EC4899"],
};

const DEFAULT_GRAPHIX_PROJECTS: SavedGraphixProject[] = [
  {
    id: "gx-end-term",
    title: "End of Term",
    artboardIdx: 1,
    updatedAt: Date.now() - 1000 * 60 * 30,
    favorite: true,
    bgPreview: "#0F172A",
    layers: GRAPHIX_ESSENTIALS[0].layers,
  },
  {
    id: "gx-bio-transcript",
    title: "BIO 102 Transcript",
    artboardIdx: 0,
    updatedAt: Date.now() - 1000 * 60 * 90,
    bgPreview: "#FFFFFF",
    layers: [
      {
        id: "bt-1",
        name: "Header",
        kind: "text",
        x: 70,
        y: 50,
        w: 280,
        h: 40,
        fill: "#1E3A8A",
        stroke: "transparent",
        strokeWidth: 0,
        radius: 0,
        opacity: 100,
        rotation: 0,
        visible: true,
        blendMode: "normal",
        text: "ACADEMIC REPORT",
        fontSize: 22,
        bold: true,
      },
      {
        id: "bt-2",
        name: "Table Frame",
        kind: "shape",
        shape: "rect",
        x: 60,
        y: 130,
        w: 300,
        h: 320,
        fill: "#F8FAFC",
        stroke: "#94A3B8",
        strokeWidth: 2,
        radius: 0,
        opacity: 100,
        rotation: 0,
        visible: true,
        blendMode: "normal",
      },
    ],
  },
  {
    id: "gx-math-sheet",
    title: "MATH 253 Summary",
    artboardIdx: 0,
    updatedAt: Date.now() - 1000 * 60 * 180,
    bgPreview: "#FFFFFF",
    layers: [
      {
        id: "ms-1",
        name: "Title",
        kind: "text",
        x: 70,
        y: 50,
        w: 280,
        h: 40,
        fill: "#0F766E",
        stroke: "transparent",
        strokeWidth: 0,
        radius: 0,
        opacity: 100,
        rotation: 0,
        visible: true,
        blendMode: "normal",
        text: "MATH 253 FORMULAS",
        fontSize: 20,
        bold: true,
      },
      {
        id: "ms-2",
        name: "Formula Card",
        kind: "shape",
        shape: "rounded",
        x: 60,
        y: 120,
        w: 300,
        h: 280,
        fill: "#F0FDFA",
        stroke: "#0D9488",
        strokeWidth: 2,
        radius: 12,
        opacity: 100,
        rotation: 0,
        visible: true,
        blendMode: "normal",
      },
    ],
  },
  {
    id: "gx-sticker-3",
    title: "Campus Club Sticker",
    artboardIdx: 2,
    updatedAt: Date.now() - 1000 * 60 * 60 * 12,
    layers: GRAPHIX_ESSENTIALS[1].layers,
  },
  {
    id: "gx-drawing-1",
    title: "drawing-1",
    artboardIdx: 2,
    updatedAt: Date.now() - 1000 * 60 * 60 * 24,
    favorite: true,
    layers: GRAPHIX_ESSENTIALS[2].layers,
  },
  {
    id: "gx-sticker-4",
    title: "SRC Badge Layout",
    artboardIdx: 3,
    updatedAt: Date.now() - 1000 * 60 * 60 * 48,
    layers: GRAPHIX_ESSENTIALS[4].layers,
  },
];

export default function GraphixStudioTool({ attachedFiles, onRegisterBackHandler }: ToolWorkspaceProps) {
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
  const [projects, setProjects] = useState<SavedGraphixProject[]>(DEFAULT_GRAPHIX_PROJECTS);
  const [activeProjectId, setActiveProjectId] = useState<string>(DEFAULT_GRAPHIX_PROJECTS[0].id);
  const [persona, setPersona] = useState<Persona>("Vector");
  const [tool, setTool] = useState<ActiveTool>("move");
  const [shapeKind, setShapeKind] = useState<ShapeKind>("rect");
  const [shapesFlyout, setShapesFlyout] = useState(false);
  const [fillFlyout, setFillFlyout] = useState(false);
  const [textFlyout, setTextFlyout] = useState(false);
  const [pickerFlyout, setPickerFlyout] = useState(false);
  const [fileMenuOpen, setFileMenuOpen] = useState(false);
  const [topMenu, setTopMenu] = useState<
    null | "File" | "Edit" | "Document" | "Text" | "Vector" | "Pixel" | "Layer" | "View" | "Window" | "Help"
  >(null);
  const [textSub, setTextSub] = useState<string | null>(null);
  const [transparentBg, setTransparentBg] = useState(false);
  const [layerClipboard, setLayerClipboard] = useState<GraphixLayer | null>(null);
  const [snapshots, setSnapshots] = useState<{ name: string; layers: GraphixLayer[] }[]>([]);
  const [boardRotation, setBoardRotation] = useState(0);
  const [boardFlipX, setBoardFlipX] = useState(false);
  const [boardFlipY, setBoardFlipY] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [helpSearch, setHelpSearch] = useState("");
  const [units, setUnits] = useState<"Millimeters" | "Pixels" | "Inches">("Millimeters");
  const [measureLine, setMeasureLine] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const measuringRef = useRef(false);
  const [copiedStyle, setCopiedStyle] = useState<Pick<GraphixLayer, "fill" | "stroke" | "strokeWidth" | "shadow"> | null>(null);

  const [docTitle, setDocTitle] = useState("Untitled");
  const [artboardIdx, setArtboardIdx] = useState(0);
  const [zoom, setZoom] = useState(100);
  const [showRulers, setShowRulers] = useState(true);
  const [showMargins, setShowMargins] = useState(true);
  const [showGuides, setShowGuides] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [hideUi, setHideUi] = useState(false);
  const [snapGrid, setSnapGrid] = useState(false);

  const [fillColor, setFillColor] = useState("#06B6D4");
  const [strokeColor, setStrokeColor] = useState("#0F172A");
  const [strokeWidth, setStrokeWidth] = useState(2);

  const [layers, setLayers] = useState<GraphixLayer[]>([]);
  const [pages, setPages] = useState<{ id: string; name: string; layers: GraphixLayer[] }[]>([
    { id: "pg-1", name: "Page 1", layers: [] },
  ]);
  const [activePageIdx, setActivePageIdx] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [history, setHistory] = useState<{ label: string; layers: GraphixLayer[] }[]>([
    { label: "New Document", layers: [] },
  ]);
  const [historyIdx, setHistoryIdx] = useState(0);

  const [colorTab, setColorTab] = useState<"Color" | "Swatches" | "Stroke">("Color");
  const [layerTab, setLayerTab] = useState<"Layers" | "Quick FX" | "Styles">("Layers");
  const [bottomTab, setBottomTab] = useState<"Transform" | "History">("Transform");
  const [docSetupOpen, setDocSetupOpen] = useState(false);

  const artboardRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const drawingPathIdRef = useRef<string | null>(null);

  const board = ARTBOARD_PRESETS[artboardIdx];
  const selectedLayer = layers.find((l) => l.id === selectedId) || null;

  useEffect(() => {
    getKV<SavedGraphixProject[] | null>("hg_graphix_projects", null).then((savedList) => {
      if (savedList && savedList.length > 0) {
        setProjects(savedList);
        setActiveProjectId(savedList[0].id);
        setDocTitle(savedList[0].title);
        setArtboardIdx(savedList[0].artboardIdx);
        setLayers(savedList[0].layers as GraphixLayer[]);
        setHistory([{ label: "Restored Document", layers: savedList[0].layers as GraphixLayer[] }]);
        setHistoryIdx(0);
      } else {
        getKV<GraphixLayer[] | null>("hg_graphix_layers", null).then((saved) => {
          if (saved && saved.length > 0) {
            setLayers(saved);
            setHistory([{ label: "Restored Document", layers: saved }]);
            setHistoryIdx(0);
          }
        });
      }
    });
  }, []);

  useEffect(() => {
    const file = attachedFiles?.find((f) => /^image\//i.test(f.type));
    if (file) {
      setView("editor");
      handlePlaceImage(file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attachedFiles]);

  const syncProjectSnapshot = (nextLayers: GraphixLayer[], nextTitle = docTitle, nextBoard = artboardIdx) => {
    setKV("hg_graphix_layers", nextLayers);
    setProjects((prev) => {
      const next = prev.map((p) =>
        p.id === activeProjectId
          ? {
              ...p,
              title: nextTitle,
              artboardIdx: nextBoard,
              layers: nextLayers as SavedGraphixProject["layers"],
              updatedAt: Date.now(),
            }
          : p
      );
      setKV("hg_graphix_projects", next);
      return next;
    });
  };

  const commitLayers = (next: GraphixLayer[], label: string) => {
    setLayers(next);
    syncProjectSnapshot(next);
    const trimmed = history.slice(0, historyIdx + 1);
    const updated = [...trimmed.slice(-24), { label, layers: next }];
    setHistory(updated);
    setHistoryIdx(updated.length - 1);
  };

  const jumpHistory = (idx: number) => {
    if (idx < 0 || idx >= history.length) return;
    setHistoryIdx(idx);
    setLayers(history[idx].layers);
  };

  const patchSelected = (patch: Partial<GraphixLayer>, label?: string) => {
    if (!selectedId) return;
    const next = layers.map((l) => (l.id === selectedId ? { ...l, ...patch } : l));
    if (label) commitLayers(next, label);
    else {
      setLayers(next);
      setKV("hg_graphix_layers", next);
    }
  };

  const addShapeLayer = (kind: ShapeKind, x = 90, y = 110) => {
    const id = `lyr-${Date.now()}`;
    const nl: GraphixLayer = {
      id,
      name: `${kind.charAt(0).toUpperCase() + kind.slice(1)} ${layers.length + 1}`,
      kind: "shape",
      shape: kind,
      x,
      y,
      w: 140,
      h: 110,
      fill: fillColor,
      stroke: strokeColor,
      strokeWidth,
      radius: kind === "rounded" ? 18 : 0,
      opacity: 100,
      rotation: 0,
      visible: true,
      blendMode: "normal",
    };
    commitLayers([...layers, nl], `Add ${kind}`);
    setSelectedId(id);
  };

  const addTextLayer = (x = 70, y = 140, frame = false) => {
    const id = `lyr-txt-${Date.now()}`;
    const nl: GraphixLayer = {
      id,
      name: `${frame ? "Frame" : "Artistic"} Text ${layers.length + 1}`,
      kind: "text",
      x,
      y,
      w: frame ? 280 : 240,
      h: frame ? 96 : 54,
      fill: fillColor === "#FFFFFF" ? "#0F172A" : fillColor,
      stroke: frame ? "#CBD5E1" : "transparent",
      strokeWidth: frame ? 1 : 0,
      radius: 0,
      opacity: 100,
      rotation: 0,
      visible: true,
      blendMode: "normal",
      text: frame ? "Frame text block — click to type paragraph copy" : "Hello Ghana Design",
      fontSize: frame ? 15 : 26,
      bold: !frame,
    };
    commitLayers([...layers, nl], frame ? "Add Frame Text" : "Add Artistic Text");
    setSelectedId(id);
  };

  const handlePlaceImage = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const id = `lyr-img-${Date.now()}`;
      const nl: GraphixLayer = {
        id,
        name: file.name.slice(0, 22),
        kind: "image",
        x: 40,
        y: 60,
        w: Math.min(320, board.w - 60),
        h: 220,
        fill: "transparent",
        stroke: "transparent",
        strokeWidth: 0,
        radius: 0,
        opacity: 100,
        rotation: 0,
        visible: true,
        blendMode: "normal",
        src: String(reader.result || ""),
      };
      commitLayers([...layers, nl], `Place ${file.name}`);
      setSelectedId(id);
    };
    reader.readAsDataURL(file);
  };

  const handleExportPng = () => {
    const canvas = document.createElement("canvas");
    canvas.width = board.w * 2;
    canvas.height = board.h * 2;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(2, 2);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, board.w, board.h);

    for (const l of layers) {
      if (!l.visible) continue;
      ctx.save();
      ctx.globalAlpha = l.opacity / 100;
      if (l.shadow) {
        ctx.shadowColor = "rgba(0,0,0,0.3)";
        ctx.shadowBlur = 12;
        ctx.shadowOffsetY = 4;
      }
      if (l.kind === "shape") {
        ctx.fillStyle = l.fill;
        ctx.strokeStyle = l.stroke;
        ctx.lineWidth = l.strokeWidth;
        if (l.shape === "ellipse") {
          ctx.beginPath();
          ctx.ellipse(l.x + l.w / 2, l.y + l.h / 2, l.w / 2, l.h / 2, 0, 0, Math.PI * 2);
          ctx.fill();
          if (l.strokeWidth > 0) ctx.stroke();
        } else if (l.shape === "triangle") {
          ctx.beginPath();
          ctx.moveTo(l.x + l.w / 2, l.y);
          ctx.lineTo(l.x + l.w, l.y + l.h);
          ctx.lineTo(l.x, l.y + l.h);
          ctx.closePath();
          ctx.fill();
          if (l.strokeWidth > 0) ctx.stroke();
        } else {
          ctx.fillRect(l.x, l.y, l.w, l.h);
          if (l.strokeWidth > 0) ctx.strokeRect(l.x, l.y, l.w, l.h);
        }
      } else if (l.kind === "text") {
        ctx.fillStyle = l.fill;
        ctx.font = `${l.bold ? "bold " : ""}${l.fontSize || 24}px sans-serif`;
        ctx.fillText(l.text || "", l.x, l.y + (l.fontSize || 24));
      } else if (l.kind === "path" && l.points && l.points.length > 1) {
        ctx.beginPath();
        ctx.moveTo(l.points[0].x, l.points[0].y);
        l.points.slice(1).forEach((pt) => ctx.lineTo(pt.x, pt.y));
        ctx.strokeStyle = l.stroke;
        ctx.lineWidth = Math.max(2, l.strokeWidth);
        ctx.lineCap = "round";
        ctx.stroke();
      }
      ctx.restore();
    }

    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, `${docTitle || "graphix"}.png`);
    }, "image/png");
  };

  const applyColorSwatch = (hex: string) => {
    setFillColor(hex);
    if (selectedLayer) {
      patchSelected(selectedLayer.kind === "path" ? { stroke: hex } : { fill: hex }, "Change Color");
    }
  };

  const leftTools: { id: ActiveTool; label: string; icon: React.ReactNode; hasFlyout?: boolean }[] = [
    { id: "move", label: "Move Tool [V]", icon: <MousePointer2 className="w-4 h-4" /> },
    { id: "artboard", label: "Artboard Tool", icon: <Frame className="w-4 h-4" /> },
    { id: "corner", label: "Corner Tool [C]", icon: <Spline className="w-4 h-4" /> },
    { id: "pen", label: "Pen Tool [P]", icon: <PenTool className="w-4 h-4" /> },
    { id: "pencil", label: "Pencil Tool [N]", icon: <Pencil className="w-4 h-4" /> },
    { id: "fill", label: "Fill / Transparency [G]", icon: <PaintBucket className="w-4 h-4" />, hasFlyout: true },
    { id: "shape", label: "Shapes [M]", icon: <Square className="w-4 h-4" />, hasFlyout: true },
    { id: "text", label: "Artistic / Frame Text [T]", icon: <Type className="w-4 h-4" />, hasFlyout: true },
    { id: "crop", label: "Vector Crop", icon: <Crop className="w-4 h-4" /> },
    { id: "measure", label: "Measure Tool", icon: <Ruler className="w-4 h-4" /> },
    { id: "eyedropper", label: "Color / Style Picker [I]", icon: <Pipette className="w-4 h-4" />, hasFlyout: true },
    { id: "hand", label: "View / Pan [H]", icon: <Hand className="w-4 h-4" /> },
    { id: "zoom", label: "Zoom [Z]", icon: <ZoomIn className="w-4 h-4" /> },
  ];

  if (view === "home") {
    return (
      <GraphixHome
        projects={projects}
        onCreateBlank={(presetIdx = 0, title = "Untitled Design") => {
          const newProj: SavedGraphixProject = {
            id: `gx-${Date.now()}`,
            title,
            artboardIdx: presetIdx,
            updatedAt: Date.now(),
            layers: [],
          };
          const next = [newProj, ...projects];
          setProjects(next);
          setKV("hg_graphix_projects", next);
          setActiveProjectId(newProj.id);
          setDocTitle(title);
          setArtboardIdx(presetIdx);
          setLayers([]);
          setSelectedId(null);
          setHistory([{ label: "New Document", layers: [] }]);
          setHistoryIdx(0);
          setView("editor");
        }}
        onOpenProject={(proj) => {
          setActiveProjectId(proj.id);
          setDocTitle(proj.title);
          setArtboardIdx(proj.artboardIdx);
          const ls = proj.layers as GraphixLayer[];
          setLayers(ls);
          setSelectedId(null);
          setHistory([{ label: `Opened ${proj.title}`, layers: ls }]);
          setHistoryIdx(0);
          setView("editor");
        }}
        onLoadEssential={(preset) => {
          const newProj: SavedGraphixProject = {
            id: `gx-${Date.now()}`,
            title: preset.projectTitle,
            artboardIdx: preset.artboardIdx,
            updatedAt: Date.now(),
            layers: preset.layers,
          };
          const next = [newProj, ...projects];
          setProjects(next);
          setKV("hg_graphix_projects", next);
          setActiveProjectId(newProj.id);
          setDocTitle(preset.projectTitle);
          setArtboardIdx(preset.artboardIdx);
          setPersona(preset.persona);
          const ls = preset.layers as GraphixLayer[];
          setLayers(ls);
          setSelectedId(null);
          setHistory([{ label: preset.title, layers: ls }]);
          setHistoryIdx(0);
          setView("editor");
        }}
        onDeleteProject={(id) => {
          const remaining = projects.filter((p) => p.id !== id);
          if (remaining.length === 0) return;
          setProjects(remaining);
          setKV("hg_graphix_projects", remaining);
        }}
        onToggleFavorite={(id) => {
          const next = projects.map((p) =>
            p.id === id ? { ...p, favorite: !p.favorite } : p
          );
          setProjects(next);
          setKV("hg_graphix_projects", next);
        }}
        onImportImage={(file) => {
          const newProj: SavedGraphixProject = {
            id: `gx-${Date.now()}`,
            title: file.name.replace(/\.[^.]+$/, ""),
            artboardIdx: 1,
            updatedAt: Date.now(),
            layers: [],
          };
          const next = [newProj, ...projects];
          setProjects(next);
          setKV("hg_graphix_projects", next);
          setActiveProjectId(newProj.id);
          setDocTitle(newProj.title);
          setArtboardIdx(1);
          setLayers([]);
          setView("editor");
          setTimeout(() => handlePlaceImage(file), 60);
        }}
      />
    );
  }

  return (
    <div className="h-full rounded-2xl bg-white dark:bg-[#1E1F21] text-gray-800 dark:text-gray-200 border border-gray-200 dark:border-white/10 shadow-sm dark:shadow-2xl flex flex-col overflow-hidden select-none">
      {/* Row 0: Native-style File / Edit / Document / Text / Vector / Pixel / Layer / View / Window / Help Menu Bar + Quick Actions */}
      <div className="relative z-40 flex flex-wrap items-center justify-between gap-2 pl-14 pr-3 py-2.5 min-h-[52px] bg-[#F3F4F6] dark:bg-[#1A1B1D] border-b border-gray-200 dark:border-black/60 text-[11px] text-gray-700 dark:text-gray-300">
        <div className="flex flex-wrap items-center gap-1">
        {(["File", "Edit", "Document", "Text", "Vector", "Pixel", "Layer", "View", "Window", "Help"] as const).map((m) => (
          <div key={m} className="relative">
            <button
              type="button"
              onClick={() => {
                setTopMenu(topMenu === m ? null : m);
                setTextSub(null);
                setFileMenuOpen(false);
              }}
              className={`px-2 py-0.5 rounded ${topMenu === m ? "bg-cyan-100 dark:bg-[#22D3EE]/20 text-cyan-900 dark:text-white" : "hover:bg-gray-200/80 dark:hover:bg-white/10"}`}
            >
              {m}
            </button>

            {topMenu === "File" && m === "File" && (
              <div className="absolute left-0 top-full mt-1 w-52 rounded-xl bg-[#2A2B2E] border border-white/15 shadow-2xl py-1.5 z-50 text-xs text-gray-200">
                <button onClick={() => { commitLayers([], "New Document"); setSelectedId(null); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20">
                  <span>New...</span><span className="text-gray-400">⌘N</span>
                </button>
                <button onClick={() => { setDocSetupOpen(true); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20">
                  <span>Document Setup...</span>
                </button>
                <div className="my-1 border-t border-white/10" />
                <button onClick={() => { setKV("hg_graphix_layers", layers); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20">
                  <span>Save</span><span className="text-gray-400">⌘S</span>
                </button>
                <label className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20 cursor-pointer">
                  <span>Place Image...</span><span className="text-gray-400">⌘⇧M</span>
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => { if (e.target.files?.[0]) handlePlaceImage(e.target.files[0]); setTopMenu(null); }} />
                </label>
                <div className="my-1 border-t border-white/10" />
                <button onClick={() => { handleExportPng(); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20">
                  <span>Export PNG...</span>
                </button>
                <button onClick={() => { navigator.clipboard.writeText(`Graphix project: ${docTitle}`); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20">
                  <span>Share (Copy title)</span>
                </button>
                <button onClick={() => { window.print(); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20">
                  <span>Print...</span><span className="text-gray-400">⌘P</span>
                </button>
              </div>
            )}

            {topMenu === "Edit" && m === "Edit" && (
              <div className="absolute left-0 top-full mt-1 w-52 rounded-xl bg-[#2A2B2E] border border-white/15 shadow-2xl py-1.5 z-50 text-xs text-gray-200">
                <button onClick={() => { jumpHistory(historyIdx - 1); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20">
                  <span>Undo</span><span className="text-gray-400">⌘Z</span>
                </button>
                <button onClick={() => { jumpHistory(historyIdx + 1); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20">
                  <span>Redo</span><span className="text-gray-400">⇧⌘Z</span>
                </button>
                <div className="my-1 border-t border-white/10" />
                <button onClick={() => { if (layers.length) setSelectedId(layers[layers.length - 1].id); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20">
                  <span>Select Top Layer</span><span className="text-gray-400">⌘A</span>
                </button>
                <button onClick={() => { setSelectedId(null); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20">
                  <span>Deselect</span><span className="text-gray-400">⌘D</span>
                </button>
                <div className="my-1 border-t border-white/10" />
                <button
                  onClick={() => {
                    if (selectedLayer) {
                      setLayerClipboard(selectedLayer);
                      commitLayers(layers.filter((x) => x.id !== selectedLayer.id), "Cut");
                      setSelectedId(null);
                    }
                    setTopMenu(null);
                  }}
                  className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20"
                >
                  <span>Cut</span><span className="text-gray-400">⌘X</span>
                </button>
                <button onClick={() => { if (selectedLayer) setLayerClipboard(selectedLayer); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20">
                  <span>Copy</span><span className="text-gray-400">⌘C</span>
                </button>
                <button
                  onClick={() => {
                    if (selectedLayer) {
                      const copy = { ...selectedLayer, id: `lyr-${Date.now()}`, name: `${selectedLayer.name} Copy`, x: selectedLayer.x + 18, y: selectedLayer.y + 18 };
                      commitLayers([...layers, copy], "Duplicate Layer");
                      setSelectedId(copy.id);
                    }
                    setTopMenu(null);
                  }}
                  className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20"
                >
                  <span>Duplicate Layer</span><span className="text-gray-400">⌘J</span>
                </button>
                <button
                  onClick={() => {
                    if (layerClipboard) {
                      const pasted = { ...layerClipboard, id: `lyr-${Date.now()}`, x: layerClipboard.x + 20, y: layerClipboard.y + 20 };
                      commitLayers([...layers, pasted], "Paste");
                      setSelectedId(pasted.id);
                    }
                    setTopMenu(null);
                  }}
                  className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20"
                >
                  <span>Paste</span><span className="text-gray-400">⌘V</span>
                </button>
                <button
                  onClick={() => {
                    if (layerClipboard && selectedLayer) {
                      patchSelected({ fill: layerClipboard.fill, stroke: layerClipboard.stroke, strokeWidth: layerClipboard.strokeWidth }, "Paste Style");
                    }
                    setTopMenu(null);
                  }}
                  className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20"
                >
                  <span>Paste Style</span><span className="text-gray-400">⇧⌘V</span>
                </button>
                <button
                  onClick={() => {
                    if (layerClipboard && selectedLayer) {
                      patchSelected({ shadow: layerClipboard.shadow, blur: layerClipboard.blur }, "Paste FX");
                    }
                    setTopMenu(null);
                  }}
                  className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20"
                >
                  <span>Paste FX</span><span className="text-gray-400">⌃⌘V</span>
                </button>
              </div>
            )}

            {topMenu === "Document" && m === "Document" && (
              <div className="absolute left-0 top-full mt-1 w-56 rounded-xl bg-[#2A2B2E] border border-white/15 shadow-2xl py-1.5 z-50 text-xs text-gray-200">
                <button onClick={() => { setDocSetupOpen(true); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20">
                  <span>Document Setup...</span>
                </button>
                <button onClick={() => { setTransparentBg((v) => !v); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20">
                  <span>Transparent Background</span>
                  {transparentBg && <span className="text-[#22D3EE]">✓</span>}
                </button>
                <div className="my-1 border-t border-white/10" />
                <button onClick={() => { setBoardRotation((r) => (r + 90) % 360); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20">
                  <span>Rotate 90° Clockwise</span>
                </button>
                <button onClick={() => { setBoardRotation((r) => (r + 270) % 360); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20">
                  <span>Rotate 90° Counter-clockwise</span>
                </button>
                <button onClick={() => { setBoardFlipX((v) => !v); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20">
                  <span>Flip Horizontal</span>
                </button>
                <button onClick={() => { setBoardFlipY((v) => !v); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20">
                  <span>Flip Vertical</span>
                </button>
                <div className="my-1 border-t border-white/10" />
                <button
                  onClick={() => {
                    const name = `Snapshot ${snapshots.length + 1} (${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })})`;
                    setSnapshots((prev) => [...prev, { name, layers }]);
                    setTopMenu(null);
                  }}
                  className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20"
                >
                  <span>Add Snapshot</span>
                </button>
                {snapshots.length > 0 && (
                  <button
                    onClick={() => {
                      const last = snapshots[snapshots.length - 1];
                      commitLayers(last.layers, `Restore ${last.name}`);
                      setTopMenu(null);
                    }}
                    className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20 text-[#22D3EE]"
                  >
                    <span>Restore Latest Snapshot ({snapshots.length})</span>
                  </button>
                )}
              </div>
            )}

            {topMenu === "Text" && m === "Text" && (
              <div className="absolute left-0 top-full mt-1 w-52 rounded-xl bg-[#2A2B2E] border border-white/15 shadow-2xl py-1.5 z-50 text-xs text-gray-200">
                <div className="relative" onMouseEnter={() => setTextSub("traits")}>
                  <button onClick={() => setTextSub(textSub === "traits" ? null : "traits")} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20">
                    <span>Character Traits</span><span>▸</span>
                  </button>
                  {textSub === "traits" && (
                    <div className="absolute left-full top-0 ml-1 w-40 rounded-xl bg-[#2A2B2E] border border-white/15 shadow-2xl py-1.5">
                      <button onClick={() => { patchSelected({ bold: !selectedLayer?.bold }, "Bold"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20 font-bold">Bold</button>
                      <button onClick={() => { patchSelected({ italic: !selectedLayer?.italic }, "Italic"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20 italic">Italic</button>
                      <button onClick={() => { patchSelected({ underline: !selectedLayer?.underline }, "Underline"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20 underline">Underline</button>
                      <button onClick={() => { patchSelected({ strikeout: !selectedLayer?.strikeout }, "Strikeout"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20 line-through">Strikeout</button>
                    </div>
                  )}
                </div>

                <div className="relative" onMouseEnter={() => setTextSub("size")}>
                  <button onClick={() => setTextSub(textSub === "size" ? null : "size")} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20">
                    <span>Size</span><span>▸</span>
                  </button>
                  {textSub === "size" && (
                    <div className="absolute left-full top-0 ml-1 w-44 rounded-xl bg-[#2A2B2E] border border-white/15 shadow-2xl py-1.5">
                      <button onClick={() => { patchSelected({ fontSize: (selectedLayer?.fontSize || 24) + 4 }, "Bigger"); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20"><span>Bigger</span><span className="text-gray-400">⌘&gt;</span></button>
                      <button onClick={() => { patchSelected({ fontSize: Math.max(8, (selectedLayer?.fontSize || 24) - 4) }, "Smaller"); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20"><span>Smaller</span><span className="text-gray-400">⌘&lt;</span></button>
                      <button onClick={() => { patchSelected({ fontSize: (selectedLayer?.fontSize || 24) + 1 }, "Precise Bigger"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Precise Bigger (+1)</button>
                      <button onClick={() => { patchSelected({ fontSize: Math.max(8, (selectedLayer?.fontSize || 24) - 1) }, "Precise Smaller"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Precise Smaller (-1)</button>
                    </div>
                  )}
                </div>

                <div className="relative" onMouseEnter={() => setTextSub("spacing")}>
                  <button onClick={() => setTextSub(textSub === "spacing" ? null : "spacing")} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20">
                    <span>Spacing</span><span>▸</span>
                  </button>
                  {textSub === "spacing" && (
                    <div className="absolute left-full top-0 ml-1 w-40 rounded-xl bg-[#2A2B2E] border border-white/15 shadow-2xl py-1.5">
                      <button onClick={() => { patchSelected({ letterSpacing: 0 }, "Default Spacing"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Use Default</button>
                      <button onClick={() => { patchSelected({ letterSpacing: (selectedLayer?.letterSpacing || 0) - 1 }, "Tighten"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Tighten</button>
                      <button onClick={() => { patchSelected({ letterSpacing: (selectedLayer?.letterSpacing || 0) + 2 }, "Loosen"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Loosen</button>
                    </div>
                  )}
                </div>

                <div className="relative" onMouseEnter={() => setTextSub("caps")}>
                  <button onClick={() => setTextSub(textSub === "caps" ? null : "caps")} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20">
                    <span>Capitalization</span><span>▸</span>
                  </button>
                  {textSub === "caps" && (
                    <div className="absolute left-full top-0 ml-1 w-40 rounded-xl bg-[#2A2B2E] border border-white/15 shadow-2xl py-1.5">
                      <button onClick={() => { if (selectedLayer?.text) patchSelected({ text: selectedLayer.text.toUpperCase() }, "Upper Case"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Upper Case</button>
                      <button onClick={() => { if (selectedLayer?.text) patchSelected({ text: selectedLayer.text.toLowerCase() }, "Lower Case"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Lower Case</button>
                      <button onClick={() => { if (selectedLayer?.text) patchSelected({ text: selectedLayer.text.replace(/\b\w/g, (c) => c.toUpperCase()) }, "Title Case"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Title Case</button>
                    </div>
                  )}
                </div>

                <div className="relative" onMouseEnter={() => setTextSub("align")}>
                  <button onClick={() => setTextSub(textSub === "align" ? null : "align")} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20">
                    <span>Alignment</span><span>▸</span>
                  </button>
                  {textSub === "align" && (
                    <div className="absolute left-full top-0 ml-1 w-40 rounded-xl bg-[#2A2B2E] border border-white/15 shadow-2xl py-1.5">
                      {(["left", "center", "right", "justify"] as const).map((a) => (
                        <button key={a} onClick={() => { patchSelected({ textAlign: a }, `Align ${a}`); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20 capitalize">
                          Align {a}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="relative" onMouseEnter={() => setTextSub("list")}>
                  <button onClick={() => setTextSub(textSub === "list" ? null : "list")} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20">
                    <span>List</span><span>▸</span>
                  </button>
                  {textSub === "list" && (
                    <div className="absolute left-full top-0 ml-1 w-40 rounded-xl bg-[#2A2B2E] border border-white/15 shadow-2xl py-1.5">
                      <button onClick={() => { if (selectedLayer?.text) patchSelected({ text: `• ${selectedLayer.text.replace(/^[•\d.]+\s*/, "")}` }, "Bullet"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Bullet</button>
                      <button onClick={() => { if (selectedLayer?.text) patchSelected({ text: `1. ${selectedLayer.text.replace(/^[•\d.]+\s*/, "")}` }, "Number"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Number</button>
                    </div>
                  )}
                </div>

                <div className="my-1 border-t border-white/10" />
                <div className="relative" onMouseEnter={() => setTextSub("ins")}>
                  <button onClick={() => setTextSub(textSub === "ins" ? null : "ins")} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20">
                    <span>Insert</span><span>▸</span>
                  </button>
                  {textSub === "ins" && (
                    <div className="absolute left-full top-0 ml-1 w-44 rounded-xl bg-[#2A2B2E] border border-white/15 shadow-2xl py-1.5">
                      <button onClick={() => { if (selectedLayer?.kind === "text") patchSelected({ text: "Lorem ipsum dolor sit amet, consectetur adipiscing elit." }, "Filler Text"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Filler Text</button>
                      <button onClick={() => { if (selectedLayer?.kind === "text") patchSelected({ text: `${selectedLayer.text || ""} ©` }, "Symbol ©"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Symbol: © ® ™ ₵</button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {topMenu === "Vector" && m === "Vector" && (
              <div className="absolute left-0 top-full mt-1 w-52 rounded-xl bg-[#2A2B2E] border border-white/15 shadow-2xl py-1.5 z-50 text-xs text-gray-200">
                <button onClick={() => { addShapeLayer("rect", 80, 100); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20">
                  <span>New Vector Shape</span><span className="text-gray-400">⌥⌘L</span>
                </button>
                <button onClick={() => { if (selectedLayer) patchSelected({ radius: selectedLayer.radius ? 0 : 20 }, "Convert Corners"); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20">
                  <span>Toggle Rounded Curves</span><span className="text-gray-400">⌘↩</span>
                </button>
                <div className="my-1 border-t border-white/10" />
                <button onClick={() => { if (selectedLayer) patchSelected({ skewX: (selectedLayer.skewX || 0) === 0 ? -12 : 0 }, "Warp Perspective"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">
                  Warp Group (Perspective Skew)
                </button>
                <button onClick={() => { if (selectedLayer) patchSelected({ strokeWidth: (selectedLayer.strokeWidth || 0) + 2 }, "Expand Stroke"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">
                  Expand Stroke (+2pt)
                </button>
                <button onClick={() => { setPersona("Vector"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">
                  Switch to Vector Persona
                </button>
              </div>
            )}

            {topMenu === "Pixel" && m === "Pixel" && (
              <div className="absolute left-0 top-full mt-1 w-52 rounded-xl bg-[#2A2B2E] border border-white/15 shadow-2xl py-1.5 z-50 text-xs text-gray-200">
                <button onClick={() => { setPersona("Pixel"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Switch to Pixel Persona</button>
                <div className="my-1 border-t border-white/10" />
                <button onClick={() => { if (selectedLayer) patchSelected({ blur: (selectedLayer.blur || 0) + 2 }, "Gaussian Blur"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Filter: Gaussian Blur (+2px)</button>
                <button onClick={() => { if (selectedLayer) patchSelected({ contrast: 135, blur: 0 }, "Sharpen / Auto Contrast"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Filter: Auto Contrast / Sharpen</button>
                <button onClick={() => { if (selectedLayer) patchSelected({ saturate: 165 }, "Vibrant Colors"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Adjustment: Vibrance / Saturation</button>
                <button onClick={() => { if (selectedLayer) patchSelected({ brightness: (selectedLayer.brightness || 100) + 18 }, "Exposure +18%"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Adjustment: Exposure (+18%)</button>
                <button onClick={() => { if (selectedLayer) patchSelected({ grayscale: !selectedLayer.grayscale }, "Black & White"); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20"><span>Adjustment: Black &amp; White</span><span className="text-gray-400">⌥⇧⌘B</span></button>
                <button onClick={() => { if (selectedLayer) patchSelected({ sepia: !selectedLayer.sepia }, "Sepia Tone"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Filter: Warm Sepia Tone</button>
                <button onClick={() => { if (selectedLayer) patchSelected({ invert: !selectedLayer.invert }, "Invert Colors"); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20"><span>Invert</span><span className="text-gray-400">⌘I</span></button>
                <div className="my-1 border-t border-white/10" />
                <button onClick={() => { if (selectedLayer) patchSelected({ blur: 0, brightness: 100, grayscale: false, contrast: 100, saturate: 100, invert: false, sepia: false, skewX: 0 }, "Reset Filters"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20 text-cyan-300">Reset All Adjustments</button>
              </div>
            )}

            {topMenu === "Layer" && m === "Layer" && (
              <div className="absolute left-0 top-full mt-1 w-52 rounded-xl bg-[#2A2B2E] border border-white/15 shadow-2xl py-1.5 z-50 text-xs text-gray-200">
                <button onClick={() => { addShapeLayer("rect"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">New Shape Layer</button>
                <button onClick={() => { addTextLayer(); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">New Text Layer</button>
                <div className="my-1 border-t border-white/10" />
                <button
                  onClick={() => {
                    if (selectedLayer) {
                      commitLayers([...layers.filter((x) => x.id !== selectedLayer.id), selectedLayer], "Bring to Front");
                    }
                    setTopMenu(null);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20"
                >
                  Arrange: Bring to Front
                </button>
                <button
                  onClick={() => {
                    if (selectedLayer) {
                      commitLayers([selectedLayer, ...layers.filter((x) => x.id !== selectedLayer.id)], "Send to Back");
                    }
                    setTopMenu(null);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20"
                >
                  Arrange: Send to Back
                </button>
                <button
                  onClick={() => {
                    if (selectedLayer) {
                      patchSelected({ x: Math.round((board.w - selectedLayer.w) / 2), y: Math.round((board.h - selectedLayer.h) / 2) }, "Center on Artboard");
                    }
                    setTopMenu(null);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20"
                >
                  Arrange: Center on Artboard
                </button>
                <div className="my-1 border-t border-white/10" />
                <button onClick={() => { if (selectedLayer) patchSelected({ locked: !selectedLayer.locked }, selectedLayer.locked ? "Unlock Layer" : "Lock Layer"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">
                  {selectedLayer?.locked ? "Unlock Layer" : "Lock Layer"}
                </button>
                <button onClick={() => { commitLayers(layers.map((x) => ({ ...x, locked: false })), "Unlock All"); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20">
                  <span>Unlock All</span><span className="text-gray-400">⇧⌘L</span>
                </button>
                <button onClick={() => { if (selectedLayer) patchSelected({ visible: !selectedLayer.visible }, "Toggle Visibility"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Hide / Show Layer</button>
                <button onClick={() => { if (selectedLayer) commitLayers(layers.map((x) => ({ ...x, visible: x.id === selectedLayer.id })), "Hide Others"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Hide Others</button>
                <button onClick={() => { commitLayers(layers.map((x) => ({ ...x, visible: true })), "Show All Layers"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Show All Layers</button>
                <div className="px-3 py-1.5 flex items-center justify-between">
                  <span className="text-gray-400">Color Tag</span>
                  <div className="flex gap-1">
                    {["#EF4444", "#F59E0B", "#10B981", "#3B82F6", "#A855F7"].map((c) => (
                      <button key={c} onClick={() => { patchSelected({ colorTag: c }, "Color Tag"); setTopMenu(null); }} className="w-3.5 h-3.5 rounded-full border border-white/25" style={{ backgroundColor: c }} />
                    ))}
                  </div>
                </div>
                <div className="my-1 border-t border-white/10" />
                <button onClick={() => { if (selectedLayer) { commitLayers(layers.filter((x) => x.id !== selectedLayer.id), "Delete Layer"); setSelectedId(null); } setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20 text-red-400">Delete Layer</button>
              </div>
            )}

            {topMenu === "View" && m === "View" && (
              <div className="absolute left-0 top-full mt-1 w-52 rounded-xl bg-[#2A2B2E] border border-white/15 shadow-2xl py-1.5 z-50 text-xs text-gray-200">
                <button onClick={() => { setZoom((z) => Math.min(200, z + 25)); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20"><span>Zoom In</span><span className="text-gray-400">⌘+</span></button>
                <button onClick={() => { setZoom((z) => Math.max(50, z - 25)); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20"><span>Zoom Out</span><span className="text-gray-400">⌘-</span></button>
                <button onClick={() => { setZoom(100); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20"><span>100% / To Fit</span><span className="text-gray-400">⌘1</span></button>
                <button onClick={() => { setZoom(200); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20"><span>200%</span><span className="text-gray-400">⌘2</span></button>
                <div className="my-1 border-t border-white/10" />
                <button onClick={() => { setBoardRotation((r) => (r + 270) % 360); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Rotate View Left</button>
                <button onClick={() => { setBoardRotation((r) => (r + 90) % 360); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Rotate View Right</button>
                <button onClick={() => { setBoardRotation(0); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Reset Rotation</button>
                <div className="my-1 border-t border-white/10" />
                <button onClick={() => { setShowMargins((v) => !v); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20"><span>Show Margins</span>{showMargins && <span className="text-[#22D3EE]">✓</span>}</button>
                <button onClick={() => { setShowGuides((v) => !v); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20"><span>Show Center Guides</span>{showGuides && <span className="text-[#22D3EE]">✓</span>}</button>
                <button onClick={() => { setShowRulers((v) => !v); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20"><span>Show Rulers</span>{showRulers && <span className="text-[#22D3EE]">✓</span>}</button>
                <button onClick={() => { setSnapGrid((v) => !v); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20"><span>Snap to Grid</span>{snapGrid && <span className="text-[#22D3EE]">✓</span>}</button>
                <div className="my-1 border-t border-white/10" />
                <button onClick={() => { setPreviewMode((v) => !v); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20"><span>Preview Mode</span>{previewMode && <span className="text-[#22D3EE]">✓</span>}</button>
                <button onClick={() => { setHideUi((v) => !v); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20"><span>Toggle UI (Hide Panels)</span>{hideUi && <span className="text-[#22D3EE]">✓</span>}</button>
              </div>
            )}

            {topMenu === "Window" && m === "Window" && (
              <div className="absolute left-0 top-full mt-1 w-52 rounded-xl bg-[#2A2B2E] border border-white/15 shadow-2xl py-1.5 z-50 text-xs text-gray-200">
                <button onClick={() => { setHideUi((v) => !v); setTopMenu(null); }} className="w-full flex justify-between px-3 py-1.5 hover:bg-[#22D3EE]/20">
                  <span>Show Right Studio</span>{!hideUi && <span className="text-[#22D3EE]">✓</span>}
                </button>
                <div className="my-1 border-t border-white/10" />
                <button onClick={() => { setHideUi(false); setColorTab("Color"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Panel: Color</button>
                <button onClick={() => { setHideUi(false); setColorTab("Swatches"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Panel: Swatches</button>
                <button onClick={() => { setHideUi(false); setColorTab("Stroke"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Panel: Stroke</button>
                <button onClick={() => { setHideUi(false); setLayerTab("Layers"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Panel: Layers</button>
                <button onClick={() => { setHideUi(false); setLayerTab("Quick FX"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Panel: Quick FX</button>
                <button onClick={() => { setHideUi(false); setLayerTab("Styles"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Panel: Styles</button>
                <button onClick={() => { setHideUi(false); setBottomTab("Transform"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Panel: Transform</button>
                <button onClick={() => { setHideUi(false); setBottomTab("History"); setTopMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20">Panel: History</button>
                <div className="my-1 border-t border-white/10" />
                <button
                  onClick={() => {
                    setHideUi(false);
                    setShowRulers(true);
                    setPreviewMode(false);
                    setZoom(100);
                    setTopMenu(null);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-[#22D3EE]/20 text-cyan-300"
                >
                  Reset Studio Layout
                </button>
              </div>
            )}

            {topMenu === "Help" && m === "Help" && (
              <div className="absolute left-0 top-full mt-1 w-60 rounded-xl bg-[#2A2B2E] border border-white/15 shadow-2xl p-2 z-50 text-xs text-gray-200 space-y-1.5">
                <input
                  value={helpSearch}
                  onChange={(e) => setHelpSearch(e.target.value)}
                  placeholder="Search tools & features..."
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#1E1F21] border border-white/15 text-xs focus:outline-none"
                  autoFocus
                />
                {helpSearch.trim() ? (
                  <div className="max-h-40 overflow-y-auto space-y-0.5">
                    {leftTools
                      .filter((t) => t.label.toLowerCase().includes(helpSearch.toLowerCase()))
                      .map((t) => (
                        <button
                          key={t.id}
                          onClick={() => { setTool(t.id); setHelpSearch(""); setTopMenu(null); }}
                          className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-[#22D3EE]/20 text-left"
                        >
                          {t.icon}
                          <span>{t.label}</span>
                        </button>
                      ))}
                  </div>
                ) : (
                  <>
                    <button onClick={() => { setCustomizeOpen(true); setTopMenu(null); }} className="w-full flex justify-between px-2 py-1.5 rounded hover:bg-[#22D3EE]/20">
                      <span>Feature Finder...</span><span className="text-gray-400">⌃⌥⌘F</span>
                    </button>
                    <button onClick={() => { setZoom(100); setBoardRotation(0); setBoardFlipX(false); setBoardFlipY(false); setTopMenu(null); }} className="w-full text-left px-2 py-1.5 rounded hover:bg-[#22D3EE]/20">
                      Reset Canvas View
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        ))}
        </div>

        <div className="flex items-center gap-1.5 text-xs shrink-0">
          <button
            onClick={() => jumpHistory(historyIdx - 1)}
            disabled={historyIdx <= 0}
            title="Undo"
            className="p-1.5 rounded hover:bg-gray-200/70 dark:hover:bg-white/10 disabled:opacity-35"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => jumpHistory(historyIdx + 1)}
            disabled={historyIdx >= history.length - 1}
            title="Redo"
            className="p-1.5 rounded hover:bg-gray-200/70 dark:hover:bg-white/10 disabled:opacity-35"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setShowRulers((v) => !v)}
            title="Toggle Rulers"
            className={`p-1.5 rounded ${showRulers ? "bg-cyan-50 dark:bg-white/15 text-cyan-600 dark:text-cyan-300" : "hover:bg-gray-200/70 dark:hover:bg-white/10"}`}
          >
            <Grid3X3 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => selectedLayer && patchSelected({ rotation: (selectedLayer.rotation + 90) % 360 }, "Rotate 90°")}
            title="Flip / Rotate"
            className="p-1.5 rounded hover:bg-gray-200/70 dark:hover:bg-white/10"
          >
            <FlipHorizontal2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => selectedLayer && patchSelected({ rotation: (selectedLayer.rotation + 180) % 360 }, "Flip 180°")}
            title="Flip Vertical"
            className="p-1.5 rounded hover:bg-gray-200/70 dark:hover:bg-white/10"
          >
            <FlipVertical2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleExportPng}
            className="ml-1 inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#06B6D4] hover:bg-[#0891B2] dark:bg-[#2B3036] dark:hover:bg-[#353b42] border border-[#06B6D4] dark:border-[#22D3EE]/60 text-white font-medium"
          >
            <Download className="w-3.5 h-3.5 text-white dark:text-[#22D3EE]" />
            <span>Export PNG</span>
          </button>
        </div>
      </div>

      {/* Row 2: Dynamic Context Toolbar */}
      <div className="flex flex-wrap items-center gap-3 px-3 py-1.5 bg-[#F8FAFC] dark:bg-[#2A2B2E] border-b border-gray-200 dark:border-black/50 text-[11px] text-gray-700 dark:text-gray-300">
        <span className="font-semibold text-gray-900 dark:text-white capitalize">{tool === "move" ? (selectedLayer ? selectedLayer.name : "No Selection") : `${tool} Tool`}</span>
        <div className="h-3.5 w-px bg-gray-300 dark:bg-white/15" />

        {tool === "artboard" ? (
          <>
            <span>W: {board.mmW} mm</span>
            <span>H: {board.mmH} mm</span>
            <button onClick={() => setDocSetupOpen(true)} className="px-2.5 py-0.5 rounded bg-[#3A3C40] hover:bg-[#484A50] text-white">
              Change Artboard Size
            </button>
          </>
        ) : tool === "zoom" || tool === "hand" ? (
          <>
            <span>{zoom}%</span>
            <input type="range" min={50} max={200} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="w-28 accent-[#22D3EE]" />
            <span>Units:</span>
            <select value={units} onChange={(e) => setUnits(e.target.value as "Millimeters" | "Pixels" | "Inches")} className="bg-[#1E1F21] border border-white/15 rounded px-1.5 py-0.5">
              <option>Millimeters</option>
              <option>Pixels</option>
              <option>Inches</option>
            </select>
          </>
        ) : tool === "measure" ? (
          <>
            <span>Drag anywhere on artboard to measure distance</span>
            <span>Units: {units}</span>
            {measureLine && (
              <button onClick={() => setMeasureLine(null)} className="px-2 py-0.5 rounded bg-[#3A3C40] text-white">
                Clear Measurement
              </button>
            )}
          </>
        ) : (
          <>
            <label className="inline-flex items-center gap-1.5">
              <span>Fill</span>
              <input
                type="color"
                value={selectedLayer?.fill && selectedLayer.fill !== "transparent" ? selectedLayer.fill : fillColor}
                onChange={(e) => applyColorSwatch(e.target.value)}
                className="w-5 h-5 rounded cursor-pointer bg-transparent border border-white/20"
              />
            </label>
            <label className="inline-flex items-center gap-1.5">
              <span>Stroke</span>
              <input
                type="color"
                value={selectedLayer?.stroke && selectedLayer.stroke !== "transparent" ? selectedLayer.stroke : strokeColor}
                onChange={(e) => {
                  setStrokeColor(e.target.value);
                  if (selectedLayer) patchSelected({ stroke: e.target.value });
                }}
                className="w-5 h-5 rounded cursor-pointer bg-transparent border border-white/20"
              />
            </label>
            <label className="inline-flex items-center gap-1">
              <span>Width</span>
              <input
                type="number"
                min={0}
                max={24}
                value={selectedLayer?.strokeWidth ?? strokeWidth}
                onChange={(e) => {
                  const v = Math.max(0, Number(e.target.value));
                  setStrokeWidth(v);
                  if (selectedLayer) patchSelected({ strokeWidth: v });
                }}
                className="w-12 px-1.5 py-0.5 rounded bg-[#1E1F21] border border-white/15 text-center"
              />
              <span>pt</span>
            </label>
            {selectedLayer?.kind === "shape" && (
              <label className="inline-flex items-center gap-1">
                <span>Radius</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={selectedLayer.radius}
                  onChange={(e) => patchSelected({ radius: Math.max(0, Number(e.target.value)) })}
                  className="w-12 px-1.5 py-0.5 rounded bg-[#1E1F21] border border-white/15 text-center"
                />
              </label>
            )}
            <button onClick={() => setDocSetupOpen(true)} className="px-2.5 py-0.5 rounded bg-[#3A3C40] hover:bg-[#484A50] text-white">
              Document Setup...
            </button>
            <button
              onClick={() => setSnapGrid((v) => !v)}
              className={`px-2 py-0.5 rounded ${snapGrid ? "bg-[#22D3EE]/20 text-cyan-300" : "bg-[#3A3C40]"}`}
            >
              Snap: {snapGrid ? "On" : "Off"}
            </button>
          </>
        )}
      </div>

      {/* Main 3-Pane Affinity Workspace */}
      <div className="flex flex-1 min-h-[580px] relative">
        {/* Left Vertical Tool Rail */}
        <aside className="relative z-30 w-11 bg-[#F8FAFC] dark:bg-[#262729] border-r border-gray-200 dark:border-black/50 flex flex-col items-center py-2 gap-1 shrink-0">
          {leftTools.map((t) => (
            <button
              key={t.id}
              type="button"
              title={t.label}
              onClick={() => {
                setTool(t.id);
                setShapesFlyout(t.id === "shape" ? !shapesFlyout : false);
                setFillFlyout(t.id === "fill" ? !fillFlyout : false);
                setTextFlyout(t.id === "text" ? !textFlyout : false);
                setPickerFlyout(t.id === "eyedropper" ? !pickerFlyout : false);
                if (t.id === "zoom") setZoom((z) => (z >= 150 ? 75 : z + 25));
              }}
              className={`relative w-8 h-8 rounded-md flex items-center justify-center  ${
                tool === t.id
                  ? "bg-cyan-50 dark:bg-[#151618] text-[#0891B2] dark:text-[#22D3EE] ring-1 ring-cyan-300 dark:ring-white/15"
                  : "text-gray-600 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-white/10"
              }`}
            >
              {t.icon}
              {t.hasFlyout && (
                <span className="absolute bottom-0.5 right-0.5 w-1.5 h-1.5 border-r border-b border-gray-400" />
              )}
            </button>
          ))}

          {/* Place Image Tool */}
          <label
            title="Place Image"
            className="w-8 h-8 rounded-md flex items-center justify-center text-gray-700 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-white/10 cursor-pointer"
          >
            <ImageIcon className="w-4 h-4" />
            <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handlePlaceImage(e.target.files[0])} />
          </label>

          {/* Customize Tools (...) Button (matching Screenshot #9-#10!) */}
          <button
            type="button"
            onClick={() => setCustomizeOpen(true)}
            title="Customize Tools..."
            className="w-8 h-6 rounded-md flex items-center justify-center text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200/70 dark:hover:bg-white/10"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          {/* Bottom Dual Fill / Stroke Rings */}
          <div className="mt-auto pt-3 flex flex-col items-center">
            <div className="relative w-7 h-7">
              <span
                className="absolute bottom-0 right-0 w-4 h-4 rounded-full border-2 border-white/70"
                style={{ backgroundColor: strokeColor }}
              />
              <span
                className="absolute top-0 left-0 w-5 h-5 rounded-full border-2 border-white shadow"
                style={{ backgroundColor: fillColor }}
              />
            </div>
          </div>

          {/* Shapes 2-Column Flyout (matching Screenshot #9!) */}
          {shapesFlyout && (
            <div className="absolute left-12 top-36 w-24 rounded-xl bg-[#2B2C2F] border border-white/15 shadow-2xl p-2 grid grid-cols-2 gap-1.5 z-50">
              {SHAPE_LIST.map((s) => (
                <button
                  key={s.kind}
                  title={s.label}
                  onClick={() => {
                    setShapeKind(s.kind);
                    addShapeLayer(s.kind, 60 + (layers.length % 5) * 20, 80 + (layers.length % 5) * 20);
                    setShapesFlyout(false);
                  }}
                  className={`h-8 rounded-lg flex items-center justify-center hover:bg-white/15 ${
                    shapeKind === s.kind ? "bg-cyan-500/20 text-cyan-300" : "text-gray-200"
                  }`}
                >
                  {s.icon}
                </button>
              ))}
            </div>
          )}

          {/* Fill / Transparency Flyout (matching Screenshot #5!) */}
          {fillFlyout && (
            <div className="absolute left-12 top-32 w-40 rounded-xl bg-[#2B2C2F] border border-white/15 shadow-2xl py-1.5 z-50 text-xs">
              <button
                onClick={() => {
                  if (selectedLayer) patchSelected({ fill: fillColor }, "Apply Fill");
                  setFillFlyout(false);
                }}
                className="w-full text-left px-3 py-1.5 hover:bg-white/10"
              >
                Fill Tool (Apply Color)
              </button>
              <button
                onClick={() => {
                  if (selectedLayer) patchSelected({ opacity: selectedLayer.opacity === 100 ? 50 : 100 }, "Toggle Transparency");
                  setFillFlyout(false);
                }}
                className="w-full text-left px-3 py-1.5 hover:bg-white/10"
              >
                Transparency Tool (50%)
              </button>
            </div>
          )}
          {/* Text Tool Flyout (Artistic Text / Frame Text) */}
          {textFlyout && (
            <div className="absolute left-12 top-64 w-44 rounded-xl bg-[#2B2C2F] border border-white/15 shadow-2xl py-1.5 z-50 text-xs">
              <button onClick={() => { addTextLayer(70, 120, false); setTextFlyout(false); }} className="w-full text-left px-3 py-1.5 hover:bg-white/10">
                Artistic Text Tool
              </button>
              <button onClick={() => { addTextLayer(70, 190, true); setTextFlyout(false); }} className="w-full text-left px-3 py-1.5 hover:bg-white/10">
                Frame Text Tool
              </button>
            </div>
          )}

          {/* Color / Style Picker Flyout */}
          {pickerFlyout && (
            <div className="absolute left-12 top-80 w-44 rounded-xl bg-[#2B2C2F] border border-white/15 shadow-2xl py-1.5 z-50 text-xs">
              <button
                onClick={() => {
                  if (selectedLayer) setFillColor(selectedLayer.fill);
                  setPickerFlyout(false);
                }}
                className="w-full text-left px-3 py-1.5 hover:bg-white/10"
              >
                Color Picker Tool
              </button>
              <button
                onClick={() => {
                  if (selectedLayer) {
                    if (!copiedStyle) {
                      setCopiedStyle({ fill: selectedLayer.fill, stroke: selectedLayer.stroke, strokeWidth: selectedLayer.strokeWidth, shadow: selectedLayer.shadow });
                    } else {
                      patchSelected(copiedStyle, "Apply Picked Style");
                      setCopiedStyle(null);
                    }
                  }
                  setPickerFlyout(false);
                }}
                className="w-full text-left px-3 py-1.5 hover:bg-white/10"
              >
                {copiedStyle ? "Apply Picked Style" : "Style Picker Tool (Copy)"}
              </button>
            </div>
          )}
        </aside>

        {/* Center Canvas + Rulers */}
        <div className="flex-1 flex flex-col bg-[#ECEFF3] dark:bg-[#1A1B1D] min-w-0 overflow-hidden">
          {/* Document Tab Strip */}
          <div className="flex items-center justify-center py-1 bg-[#F3F4F6] dark:bg-[#222325] border-b border-gray-200 dark:border-black/50 text-[11px] text-gray-700 dark:text-gray-300">
            <input
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              className="bg-transparent text-center focus:outline-none w-32"
            />
            <span className="text-gray-500">@ {zoom}% · {persona}</span>
          </div>

          {/* Horizontal mm Ruler */}
          {showRulers && !previewMode && (
            <div className="h-5 bg-[#F8FAFC] dark:bg-[#202124] border-b border-gray-200 dark:border-black/50 flex items-end px-8 text-[9px] text-gray-500 font-mono overflow-hidden">
              {Array.from({ length: 18 }).map((_, i) => (
                <div key={i} className="flex-1 border-l border-gray-600 pl-1">
                  {i * 20}
                </div>
              ))}
            </div>
          )}

          {/* Artboard Viewport */}
          <div
            className="flex-1 overflow-auto flex items-center justify-center p-8"
            onPointerMove={(e) => {
              if (dragRef.current) {
                const dx = (e.clientX - dragRef.current.startX) / (zoom / 100);
                const dy = (e.clientY - dragRef.current.startY) / (zoom / 100);
                let nx = dragRef.current.origX + dx;
                let ny = dragRef.current.origY + dy;
                if (snapGrid) {
                  nx = Math.round(nx / 10) * 10;
                  ny = Math.round(ny / 10) * 10;
                }
                const id = dragRef.current.id;
                setLayers((prev) => prev.map((l) => (l.id === id ? { ...l, x: nx, y: ny } : l)));
              } else if (drawingPathIdRef.current && artboardRef.current) {
                const rect = artboardRef.current.getBoundingClientRect();
                const px = (e.clientX - rect.left) / (zoom / 100);
                const py = (e.clientY - rect.top) / (zoom / 100);
                const pid = drawingPathIdRef.current;
                setLayers((prev) =>
                  prev.map((l) =>
                    l.id === pid ? { ...l, points: [...(l.points || []), { x: px, y: py }] } : l
                  )
                );
              } else if (measuringRef.current && artboardRef.current) {
                const rect = artboardRef.current.getBoundingClientRect();
                const px = (e.clientX - rect.left) / (zoom / 100);
                const py = (e.clientY - rect.top) / (zoom / 100);
                setMeasureLine((m) => (m ? { ...m, x2: px, y2: py } : null));
              }
            }}
            onPointerUp={() => {
              if (measuringRef.current) measuringRef.current = false;
              if (dragRef.current) {
                dragRef.current = null;
                commitLayers(layers, "Move Layer");
              }
              if (drawingPathIdRef.current) {
                drawingPathIdRef.current = null;
                commitLayers(layers, "Draw Path");
              }
            }}
          >
            <div
              ref={artboardRef}
              onPointerDown={(e) => {
                if (tool === "measure") {
                  const rect = artboardRef.current?.getBoundingClientRect();
                  if (!rect) return;
                  const px = (e.clientX - rect.left) / (zoom / 100);
                  const py = (e.clientY - rect.top) / (zoom / 100);
                  measuringRef.current = true;
                  setMeasureLine({ x1: px, y1: py, x2: px, y2: py });
                  return;
                }
                if (tool === "pencil" || tool === "pen") {
                  const rect = artboardRef.current?.getBoundingClientRect();
                  if (!rect) return;
                  const px = (e.clientX - rect.left) / (zoom / 100);
                  const py = (e.clientY - rect.top) / (zoom / 100);
                  const id = `lyr-path-${Date.now()}`;
                  const nl: GraphixLayer = {
                    id,
                    name: `Curve ${layers.length + 1}`,
                    kind: "path",
                    x: 0,
                    y: 0,
                    w: board.w,
                    h: board.h,
                    fill: "transparent",
                    stroke: strokeColor,
                    strokeWidth: Math.max(2, strokeWidth),
                    radius: 0,
                    opacity: 100,
                    rotation: 0,
                    visible: true,
                    blendMode: "normal",
                    points: [{ x: px, y: py }],
                  };
                  drawingPathIdRef.current = id;
                  setLayers((prev) => [...prev, nl]);
                  setSelectedId(id);
                } else {
                  setSelectedId(null);
                }
              }}
              style={{
                width: board.w,
                height: board.h,
                transform: `scale(${zoom / 100}) rotate(${boardRotation}deg) scaleX(${boardFlipX ? -1 : 1}) scaleY(${boardFlipY ? -1 : 1})`,
                transformOrigin: "center center",
                backgroundColor: transparentBg ? "#f8fafc" : "#ffffff",
                backgroundImage: transparentBg
                  ? "linear-gradient(45deg, #cbd5e1 25%, transparent 25%), linear-gradient(-45deg, #cbd5e1 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #cbd5e1 75%), linear-gradient(-45deg, transparent 75%, #cbd5e1 75%)"
                  : undefined,
                backgroundSize: "14px 14px",
                backgroundPosition: "0 0, 0 7px, 7px -7px, -7px 0px",
              }}
              className={`relative shadow-2xl overflow-hidden shrink-0 ${
                tool === "pencil" || tool === "pen" ? "cursor-crosshair" : "cursor-default"
              }`}
            >
              {/* Optional Margins & Center Guides */}
              {!previewMode && showMargins && (
                <div className="absolute inset-5 border border-dashed border-cyan-400/50 pointer-events-none" />
              )}
              {!previewMode && showGuides && (
                <>
                  <div className="absolute inset-y-0 left-1/2 w-px bg-cyan-400/70 pointer-events-none" />
                  <div className="absolute inset-x-0 top-1/2 h-px bg-cyan-400/70 pointer-events-none" />
                </>
              )}

              {/* Vector Paths SVG Layer */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none">
                {layers
                  .filter((l) => l.kind === "path" && l.visible && l.points && l.points.length > 1)
                  .map((l) => (
                    <polyline
                      key={l.id}
                      fill="none"
                      stroke={l.stroke}
                      strokeWidth={l.strokeWidth}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity={l.opacity / 100}
                      points={l.points!.map((pt) => `${pt.x},${pt.y}`).join(" ")}
                    />
                  ))}
                {measureLine && (() => {
                  const dx = measureLine.x2 - measureLine.x1;
                  const dy = measureLine.y2 - measureLine.y1;
                  const pxDist = Math.hypot(dx, dy);
                  const val =
                    units === "Pixels"
                      ? `${Math.round(pxDist)} px`
                      : units === "Inches"
                      ? `${(pxDist / 50.8).toFixed(2)} in`
                      : `${(pxDist / 2).toFixed(1)} mm`;
                  return (
                    <g>
                      <line x1={measureLine.x1} y1={measureLine.y1} x2={measureLine.x2} y2={measureLine.y2} stroke="#06B6D4" strokeWidth={1.5} strokeDasharray="4 3" />
                      <circle cx={measureLine.x1} cy={measureLine.y1} r={3} fill="#06B6D4" />
                      <circle cx={measureLine.x2} cy={measureLine.y2} r={3} fill="#06B6D4" />
                      <text x={(measureLine.x1 + measureLine.x2) / 2 + 6} y={(measureLine.y1 + measureLine.y2) / 2 - 6} fill="#0E7490" fontSize={11} fontWeight="bold">
                        {val}
                      </text>
                    </g>
                  );
                })()}
              </svg>

              {/* Shapes, Text & Image Layers */}
              {layers
                .filter((l) => l.kind !== "path" && l.visible)
                .map((l) => {
                  const isSel = l.id === selectedId;
                  return (
                    <div
                      key={l.id}
                      onPointerDown={(e) => {
                        if (tool === "pencil" || tool === "pen" || tool === "measure") return;
                        e.stopPropagation();
                        setSelectedId(l.id);
                        if (l.locked) return;
                        dragRef.current = {
                          id: l.id,
                          startX: e.clientX,
                          startY: e.clientY,
                          origX: l.x,
                          origY: l.y,
                        };
                      }}
                      style={{
                        position: "absolute",
                        left: l.x,
                        top: l.y,
                        width: l.w,
                        height: l.h,
                        opacity: l.opacity / 100,
                        transform: [
                          l.rotation ? `rotate(${l.rotation}deg)` : "",
                          l.skewX ? `skewX(${l.skewX}deg)` : "",
                        ].filter(Boolean).join(" ") || undefined,
                        mixBlendMode: l.blendMode,
                        filter: [
                          l.shadow ? "drop-shadow(0 6px 12px rgba(0,0,0,0.32))" : "",
                          l.blur ? `blur(${l.blur}px)` : "",
                          l.brightness && l.brightness !== 100 ? `brightness(${l.brightness}%)` : "",
                          l.grayscale ? "grayscale(100%)" : "",
                          l.contrast && l.contrast !== 100 ? `contrast(${l.contrast}%)` : "",
                          l.saturate && l.saturate !== 100 ? `saturate(${l.saturate}%)` : "",
                          l.invert ? "invert(100%)" : "",
                          l.sepia ? "sepia(65%)" : "",
                        ]
                          .filter(Boolean)
                          .join(" ") || undefined,
                      }}
                      className={`cursor-move ${isSel ? "ring-2 ring-[#22D3EE]" : ""}`}
                    >
                      {l.kind === "shape" && (l.shape === "rect" || l.shape === "rounded") && (
                        <div
                          className="w-full h-full"
                          style={{
                            backgroundColor: l.fill,
                            border: `${l.strokeWidth}px solid ${l.stroke}`,
                            borderRadius: l.radius,
                          }}
                        />
                      )}
                      {l.kind === "shape" && l.shape === "ellipse" && (
                        <div
                          className="w-full h-full rounded-full"
                          style={{
                            backgroundColor: l.fill,
                            border: `${l.strokeWidth}px solid ${l.stroke}`,
                          }}
                        />
                      )}
                      {l.kind === "shape" && l.shape === "triangle" && (
                        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
                          <polygon points="50,4 96,96 4,96" fill={l.fill} stroke={l.stroke} strokeWidth={l.strokeWidth * 2} />
                        </svg>
                      )}
                      {l.kind === "shape" && l.shape === "diamond" && (
                        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
                          <polygon points="50,4 96,50 50,96 4,50" fill={l.fill} stroke={l.stroke} strokeWidth={l.strokeWidth * 2} />
                        </svg>
                      )}
                      {l.kind === "shape" && l.shape === "star" && (
                        <svg viewBox="0 0 100 100" className="w-full h-full">
                          <polygon points="50,5 63,36 96,38 70,59 79,92 50,73 21,92 30,59 4,38 37,36" fill={l.fill} stroke={l.stroke} strokeWidth={l.strokeWidth * 2} />
                        </svg>
                      )}
                      {l.kind === "shape" && l.shape === "heart" && (
                        <svg viewBox="0 0 100 100" className="w-full h-full">
                          <path d="M50 88 C20 68 6 48 6 30 C6 16 17 6 30 6 C39 6 46 11 50 18 C54 11 61 6 70 6 C83 6 94 16 94 30 C94 48 80 68 50 88 Z" fill={l.fill} stroke={l.stroke} strokeWidth={l.strokeWidth * 2} />
                        </svg>
                      )}
                      {l.kind === "shape" && l.shape === "callout" && (
                        <svg viewBox="0 0 120 100" preserveAspectRatio="none" className="w-full h-full">
                          <path d="M10 10 H110 V72 H46 L24 94 V72 H10 Z" fill={l.fill} stroke={l.stroke} strokeWidth={l.strokeWidth * 2} />
                        </svg>
                      )}
                      {l.kind === "shape" && l.shape === "arrow" && (
                        <svg viewBox="0 0 120 60" preserveAspectRatio="none" className="w-full h-full">
                          <polygon points="5,20 75,20 75,5 115,30 75,55 75,40 5,40" fill={l.fill} stroke={l.stroke} strokeWidth={l.strokeWidth * 2} />
                        </svg>
                      )}
                      {l.kind === "image" && l.src && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={l.src} alt={l.name} className="w-full h-full object-contain pointer-events-none" />
                      )}
                      {l.kind === "text" && (
                        <input
                          value={l.text || ""}
                          onChange={(e) => patchSelected({ text: e.target.value })}
                          onPointerDown={(e) => e.stopPropagation()}
                          style={{
                            color: l.fill,
                            fontSize: l.fontSize || 26,
                            fontWeight: l.bold ? 700 : 400,
                            fontStyle: l.italic ? "italic" : "normal",
                            textDecoration: [l.underline ? "underline" : "", l.strikeout ? "line-through" : ""].filter(Boolean).join(" ") || undefined,
                            letterSpacing: l.letterSpacing ? `${l.letterSpacing}px` : undefined,
                            lineHeight: l.lineHeight || undefined,
                            textAlign: l.textAlign || "left",
                          }}
                          className="w-full h-full bg-transparent focus:outline-none"
                        />
                      )}
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Multi-Page Bar */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#FAFBFD] dark:bg-[#232426] border-t border-gray-200 dark:border-black/50 overflow-x-auto text-[11px] shrink-0">
            {pages.map((pg, idx) => (
              <div
                key={pg.id}
                onClick={() => {
                  const updated = pages.map((p, i) => (i === activePageIdx ? { ...p, layers } : p));
                  setPages(updated);
                  setActivePageIdx(idx);
                  setLayers(updated[idx]?.layers || []);
                  setSelectedId(null);
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md cursor-pointer shrink-0 ${
                  idx === activePageIdx
                    ? "bg-[#06B6D4] text-white font-semibold"
                    : "bg-gray-200/70 dark:bg-white/10 text-gray-700 dark:text-gray-300 hover:bg-gray-300/70 dark:hover:bg-white/15"
                }`}
              >
                <span>{pg.name}</span>
                {pages.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const updated = pages.map((p, i) => (i === activePageIdx ? { ...p, layers } : p)).filter((_, i) => i !== idx);
                      const nextIdx = Math.max(0, Math.min(activePageIdx, updated.length - 1));
                      setPages(updated);
                      setActivePageIdx(nextIdx);
                      setLayers(updated[nextIdx]?.layers || []);
                      setSelectedId(null);
                    }}
                    title="Delete page"
                    className="opacity-75 hover:opacity-100 leading-none"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={() => {
                const updated = pages.map((p, i) => (i === activePageIdx ? { ...p, layers } : p));
                const newPg = { id: `pg-${Date.now()}`, name: `Page ${updated.length + 1}`, layers: [] };
                const next = [...updated, newPg];
                setPages(next);
                setActivePageIdx(next.length - 1);
                setLayers([]);
                setSelectedId(null);
              }}
              className="px-2.5 py-1 rounded-md bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 text-gray-700 dark:text-gray-200 font-medium shrink-0"
            >
              + Add Page
            </button>
          </div>
        </div>

        {/* Right Pro Studio Dock (Color / Layers / Transform & History) */}
        {!hideUi && (
        <aside className="w-full md:w-64 bg-[#FAFBFD] dark:bg-[#262729] border-t md:border-t-0 md:border-l border-gray-200 dark:border-black/50 flex flex-col text-[11px] shrink-0">
          {/* Top Dock: Color / Swatches / Stroke */}
          <div className="border-b border-gray-200 dark:border-black/50 p-3 space-y-2.5">
            <div className="flex items-center gap-2 border-b border-gray-200 dark:border-white/10 pb-1.5">
              {(["Color", "Swatches", "Stroke"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setColorTab(tab)}
                  className={`px-2 py-0.5 rounded ${colorTab === tab ? "bg-gray-200 dark:bg-[#3A3C40] text-gray-900 dark:text-white font-medium" : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"}`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {colorTab === "Color" && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={fillColor}
                    onChange={(e) => applyColorSwatch(e.target.value)}
                    className="w-9 h-9 rounded-full cursor-pointer bg-transparent"
                  />
                  <div className="flex-1">
                    <div className="flex justify-between text-gray-400">
                      <span>Opacity</span>
                      <span>{selectedLayer?.opacity ?? 100}%</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      value={selectedLayer?.opacity ?? 100}
                      onChange={(e) => patchSelected({ opacity: Number(e.target.value) })}
                      className="w-full accent-[#22D3EE]"
                    />
                  </div>
                </div>
                {Object.entries(HARMONY_SWATCHES).map(([group, cols]) => (
                  <div key={group} className="space-y-1">
                    <div className="text-[10px] text-gray-400">{group}</div>
                    <div className="grid grid-cols-6 gap-1">
                      {cols.map((c) => (
                        <button
                          key={c}
                          onClick={() => applyColorSwatch(c)}
                          className="h-4 rounded-xs border border-white/15  "
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {colorTab === "Swatches" && (
              <div className="grid grid-cols-6 gap-1.5">
                {["#0F172A", "#FFFFFF", "#EF4444", "#F97316", "#F59E0B", "#10B981", "#06B6D4", "#3B82F6", "#6366F1", "#8B5CF6", "#EC4899", "#14B8A6"].map((c) => (
                  <button key={c} onClick={() => applyColorSwatch(c)} className="h-6 rounded border border-white/15" style={{ backgroundColor: c }} />
                ))}
              </div>
            )}

            {colorTab === "Stroke" && (
              <div className="space-y-2">
                <div className="flex justify-between text-gray-400">
                  <span>Stroke Width</span>
                  <span>{selectedLayer?.strokeWidth ?? strokeWidth} pt</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={20}
                  value={selectedLayer?.strokeWidth ?? strokeWidth}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setStrokeWidth(v);
                    if (selectedLayer) patchSelected({ strokeWidth: v });
                  }}
                  className="w-full accent-[#22D3EE]"
                />
              </div>
            )}
          </div>

          {/* Middle Dock: Layers / Quick FX / Styles */}
          <div className="flex-1 border-b border-gray-200 dark:border-black/50 p-3 flex flex-col min-h-[180px] overflow-hidden">
            <div className="flex items-center gap-2 border-b border-gray-200 dark:border-white/10 pb-1.5 mb-2">
              {(["Layers", "Quick FX", "Styles"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setLayerTab(tab)}
                  className={`px-2 py-0.5 rounded ${layerTab === tab ? "bg-gray-200 dark:bg-[#3A3C40] text-gray-900 dark:text-white font-medium" : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"}`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {layerTab === "Layers" && (
              <div className="flex-1 overflow-y-auto space-y-1">
                {layers.length === 0 ? (
                  <div className="text-gray-500 text-center py-6 flex flex-col items-center gap-1">
                    <Layers className="w-4 h-4 opacity-50" />
                    <span>No layers yet</span>
                  </div>
                ) : (
                  [...layers].reverse().map((l) => (
                    <div
                      key={l.id}
                      onClick={() => setSelectedId(l.id)}
                      className={`flex items-center justify-between gap-1.5 px-2 py-1.5 rounded cursor-pointer ${
                        l.id === selectedId ? "bg-cyan-100 dark:bg-[#22D3EE]/20 text-cyan-950 dark:text-white font-medium" : "hover:bg-gray-100 dark:hover:bg-white/5 text-gray-700 dark:text-gray-300"
                      }`}
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        {l.colorTag && <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: l.colorTag }} />}
                        <span className="truncate">{l.name}{l.locked ? " 🔒" : ""}</span>
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setLayers((prev) => prev.map((x) => (x.id === l.id ? { ...x, visible: !x.visible } : x)));
                          }}
                          className="p-0.5 text-gray-400 hover:text-white"
                        >
                          {l.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            commitLayers(layers.filter((x) => x.id !== l.id), `Delete ${l.name}`);
                            if (selectedId === l.id) setSelectedId(null);
                          }}
                          className="p-0.5 text-gray-400 hover:text-red-400"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {layerTab === "Quick FX" && (
              <div className="space-y-2 text-gray-300">
                <label className="flex items-center justify-between">
                  <span>Drop Shadow</span>
                  <input
                    type="checkbox"
                    checked={Boolean(selectedLayer?.shadow)}
                    onChange={(e) => patchSelected({ shadow: e.target.checked }, "Toggle Shadow")}
                    className="accent-[#22D3EE]"
                  />
                </label>
                <div>
                  <div className="flex justify-between text-gray-400">
                    <span>Gaussian Blur</span>
                    <span>{selectedLayer?.blur || 0}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={12}
                    value={selectedLayer?.blur || 0}
                    onChange={(e) => patchSelected({ blur: Number(e.target.value) })}
                    className="w-full accent-[#22D3EE]"
                  />
                </div>
              </div>
            )}

            {layerTab === "Styles" && (
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { name: "Neon Cyan", fill: "#06B6D4", stroke: "#0E7490", shadow: true },
                  { name: "Ghana Gold", fill: "#F59E0B", stroke: "#B45309", shadow: true },
                  { name: "Deep Indigo", fill: "#4F46E5", stroke: "#312E81", shadow: true },
                  { name: "Emerald Pro", fill: "#10B981", stroke: "#047857", shadow: false },
                ].map((st) => (
                  <button
                    key={st.name}
                    onClick={() => patchSelected({ fill: st.fill, stroke: st.stroke, shadow: st.shadow }, `Style ${st.name}`)}
                    className="p-2 rounded-lg text-[10px] font-semibold text-white text-center"
                    style={{ backgroundColor: st.fill }}
                  >
                    {st.name}
                  </button>
                ))}
              </div>
            )}

            {/* Layer Actions Footer */}
            {selectedLayer && (
              <div className="pt-2 mt-2 border-t border-white/10 flex items-center justify-between">
                <div className="flex gap-1">
                  <button
                    title="Duplicate"
                    onClick={() => {
                      const copy = { ...selectedLayer, id: `lyr-${Date.now()}`, name: `${selectedLayer.name} Copy`, x: selectedLayer.x + 16, y: selectedLayer.y + 16 };
                      commitLayers([...layers, copy], "Duplicate");
                      setSelectedId(copy.id);
                    }}
                    className="p-1 rounded hover:bg-white/10"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    title="Bring Forward"
                    onClick={() => {
                      const i = layers.findIndex((x) => x.id === selectedLayer.id);
                      if (i < layers.length - 1) {
                        const copy = [...layers];
                        [copy[i], copy[i + 1]] = [copy[i + 1], copy[i]];
                        commitLayers(copy, "Bring Forward");
                      }
                    }}
                    className="p-1 rounded hover:bg-white/10"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    title="Send Backward"
                    onClick={() => {
                      const i = layers.findIndex((x) => x.id === selectedLayer.id);
                      if (i > 0) {
                        const copy = [...layers];
                        [copy[i], copy[i - 1]] = [copy[i - 1], copy[i]];
                        commitLayers(copy, "Send Backward");
                      }
                    }}
                    className="p-1 rounded hover:bg-white/10"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
                <span className="text-[10px] text-gray-400">{layers.length} layer{layers.length === 1 ? "" : "s"}</span>
              </div>
            )}
          </div>

          {/* Bottom Dock: Transform / History */}
          <div className="p-3 space-y-2">
            <div className="flex items-center gap-2 border-b border-gray-200 dark:border-white/10 pb-1.5">
              {(["Transform", "History"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setBottomTab(tab)}
                  className={`px-2 py-0.5 rounded ${bottomTab === tab ? "bg-gray-200 dark:bg-[#3A3C40] text-gray-900 dark:text-white font-medium" : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"}`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {bottomTab === "Transform" ? (
              selectedLayer ? (
                <div className="grid grid-cols-2 gap-1.5">
                  <label className="flex items-center gap-1 bg-[#1E1F21] px-2 py-1 rounded">
                    <span className="text-gray-500">W</span>
                    <input type="number" value={Math.round(selectedLayer.w)} onChange={(e) => patchSelected({ w: Math.max(10, Number(e.target.value)) })} className="w-full bg-transparent focus:outline-none text-right" />
                  </label>
                  <label className="flex items-center gap-1 bg-[#1E1F21] px-2 py-1 rounded">
                    <span className="text-gray-500">H</span>
                    <input type="number" value={Math.round(selectedLayer.h)} onChange={(e) => patchSelected({ h: Math.max(10, Number(e.target.value)) })} className="w-full bg-transparent focus:outline-none text-right" />
                  </label>
                  <label className="flex items-center gap-1 bg-[#1E1F21] px-2 py-1 rounded">
                    <span className="text-gray-500">R°</span>
                    <input type="number" value={selectedLayer.rotation} onChange={(e) => patchSelected({ rotation: Number(e.target.value) })} className="w-full bg-transparent focus:outline-none text-right" />
                  </label>
                  <label className="flex items-center gap-1 bg-[#1E1F21] px-2 py-1 rounded">
                    <span className="text-gray-500">X</span>
                    <input type="number" value={Math.round(selectedLayer.x)} onChange={(e) => patchSelected({ x: Number(e.target.value) })} className="w-full bg-transparent focus:outline-none text-right" />
                  </label>
                </div>
              ) : (
                <div className="text-gray-500 text-[10px]">Select a layer to transform</div>
              )
            ) : (
              <div className="space-y-1.5">
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, history.length - 1)}
                  value={historyIdx}
                  onChange={(e) => jumpHistory(Number(e.target.value))}
                  className="w-full accent-[#22D3EE]"
                />
                <div className="text-[10px] text-gray-400 flex justify-between">
                  <span>{history[historyIdx]?.label}</span>
                  <span>{historyIdx + 1} / {history.length}</span>
                </div>
              </div>
            )}
          </div>
        </aside>
        )}
      </div>

      {/* Customize Tools Modal (matching Screenshot #10!) */}
      {customizeOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4" onClick={() => setCustomizeOpen(false)}>
          <div className="w-full max-w-xl rounded-2xl bg-[#262729] border border-white/15 p-5 space-y-4 text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-sm">Customize Tools</span>
              <button onClick={() => setCustomizeOpen(false)} className="text-gray-400 hover:text-white">✕</button>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {leftTools.map((t) => (
                <button
                  key={t.id}
                  onClick={() => { setTool(t.id); setCustomizeOpen(false); }}
                  className={`p-3 rounded-xl border flex flex-col items-center gap-1.5  ${
                    tool === t.id ? "border-[#22D3EE] bg-[#22D3EE]/15 text-white" : "border-white/10 bg-[#1E1F21] hover:border-white/30 text-gray-300"
                  }`}
                >
                  {t.icon}
                  <span className="text-[10px] text-center">{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Multi-Page Bar */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#FAFBFD] dark:bg-[#232426] border-t border-gray-200 dark:border-black/50 overflow-x-auto text-[11px] shrink-0">
            {pages.map((pg, idx) => (
              <div
                key={pg.id}
                onClick={() => {
                  const updated = pages.map((p, i) => (i === activePageIdx ? { ...p, layers } : p));
                  setPages(updated);
                  setActivePageIdx(idx);
                  setLayers(updated[idx]?.layers || []);
                  setSelectedId(null);
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md cursor-pointer shrink-0 ${
                  idx === activePageIdx
                    ? "bg-[#06B6D4] text-white font-semibold"
                    : "bg-gray-200/70 dark:bg-white/10 text-gray-700 dark:text-gray-300 hover:bg-gray-300/70 dark:hover:bg-white/15"
                }`}
              >
                <span>{pg.name}</span>
                {pages.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const updated = pages.map((p, i) => (i === activePageIdx ? { ...p, layers } : p)).filter((_, i) => i !== idx);
                      const nextIdx = Math.max(0, Math.min(activePageIdx, updated.length - 1));
                      setPages(updated);
                      setActivePageIdx(nextIdx);
                      setLayers(updated[nextIdx]?.layers || []);
                      setSelectedId(null);
                    }}
                    title="Delete page"
                    className="opacity-75 hover:opacity-100 leading-none"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={() => {
                const updated = pages.map((p, i) => (i === activePageIdx ? { ...p, layers } : p));
                const newPg = { id: `pg-${Date.now()}`, name: `Page ${updated.length + 1}`, layers: [] };
                const next = [...updated, newPg];
                setPages(next);
                setActivePageIdx(next.length - 1);
                setLayers([]);
                setSelectedId(null);
              }}
              className="px-2.5 py-1 rounded-md bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 text-gray-700 dark:text-gray-200 font-medium shrink-0"
            >
              + Add Page
            </button>
          </div>
        </div>
      )}

      {/* Document Setup Modal */}
      {docSetupOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4" onClick={() => setDocSetupOpen(false)}>
          <div className="w-full max-w-sm rounded-2xl bg-[#262729] border border-white/15 p-5 space-y-3 text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-sm flex items-center gap-1.5"><Wand2 className="w-4 h-4 text-[#22D3EE]" /> Document Setup</span>
              <button onClick={() => setDocSetupOpen(false)} className="text-gray-400 hover:text-white">✕</button>
            </div>
            <div className="space-y-1.5">
              {ARTBOARD_PRESETS.map((p, idx) => (
                <button
                  key={p.name}
                  onClick={() => { setArtboardIdx(idx); setDocSetupOpen(false); }}
                  className={`w-full text-left px-3 py-2 rounded-xl border ${
                    artboardIdx === idx ? "border-[#22D3EE] bg-[#22D3EE]/15 text-white" : "border-white/10 hover:bg-white/5"
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          {/* Multi-Page Bar */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#FAFBFD] dark:bg-[#232426] border-t border-gray-200 dark:border-black/50 overflow-x-auto text-[11px] shrink-0">
            {pages.map((pg, idx) => (
              <div
                key={pg.id}
                onClick={() => {
                  const updated = pages.map((p, i) => (i === activePageIdx ? { ...p, layers } : p));
                  setPages(updated);
                  setActivePageIdx(idx);
                  setLayers(updated[idx]?.layers || []);
                  setSelectedId(null);
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md cursor-pointer shrink-0 ${
                  idx === activePageIdx
                    ? "bg-[#06B6D4] text-white font-semibold"
                    : "bg-gray-200/70 dark:bg-white/10 text-gray-700 dark:text-gray-300 hover:bg-gray-300/70 dark:hover:bg-white/15"
                }`}
              >
                <span>{pg.name}</span>
                {pages.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const updated = pages.map((p, i) => (i === activePageIdx ? { ...p, layers } : p)).filter((_, i) => i !== idx);
                      const nextIdx = Math.max(0, Math.min(activePageIdx, updated.length - 1));
                      setPages(updated);
                      setActivePageIdx(nextIdx);
                      setLayers(updated[nextIdx]?.layers || []);
                      setSelectedId(null);
                    }}
                    title="Delete page"
                    className="opacity-75 hover:opacity-100 leading-none"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={() => {
                const updated = pages.map((p, i) => (i === activePageIdx ? { ...p, layers } : p));
                const newPg = { id: `pg-${Date.now()}`, name: `Page ${updated.length + 1}`, layers: [] };
                const next = [...updated, newPg];
                setPages(next);
                setActivePageIdx(next.length - 1);
                setLayers([]);
                setSelectedId(null);
              }}
              className="px-2.5 py-1 rounded-md bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 text-gray-700 dark:text-gray-200 font-medium shrink-0"
            >
              + Add Page
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
