"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  X,
  Copy,
  Trash2,
  Wand2,
  Image as ImageIcon,
  Shapes,
  Upload,
  Sliders,
  Presentation,
  ArrowUp,
  RotateCcw,
  ArrowLeft,
  Plus,
  Play,
  Type,
  Square,
  Circle,
  Download,
} from "lucide-react";
import type { ToolWorkspaceProps } from "../types";
import { getKV, setKV } from "@/lib/storage";
import { formatRelativeDate } from "@/lib/utils";
import {
  DEFAULT_DECK_SLIDES,
  SLIDE_THEMES,
  createSlideFromLayout,
  type DeckTheme,
  type SlideData,
  type SlideElement,
  type SlideTransition,
} from "./slides/types";
import {
  exportSlidesToPptx,
  exportSlidesToPdf,
  exportSlideToImage,
  exportSlideToSvg,
  exportSlidesToTxt,
} from "./slides/exporters";
import { SlidesNavbar } from "./slides/SlidesNavbar";
import { SlidesToolbar } from "./slides/SlidesToolbar";
import { SlidesHome, type SavedPresentation } from "./slides/SlidesHome";

type RightPanelTab = null | "slide" | "image" | "media" | "uploads" | "transform";

interface DeckVersion {
  id: string;
  label: string;
  slides: SlideData[];
  createdAt: number;
}

const VISUAL_CARDS = [
  { label: "Sunset Gradient", c1: "#f97316", c2: "#db2777" },
  { label: "Ocean Blue", c1: "#0284c7", c2: "#1d4ed8" },
  { label: "Ghana Gold", c1: "#eab308", c2: "#15803d" },
  { label: "Royal Violet", c1: "#7c3aed", c2: "#2563eb" },
];

export default function SlidesMakerTool({ onSaveProject, onRegisterBackHandler }: ToolWorkspaceProps) {
  const [view, setView] = useState<"home" | "editor">("home");
  const [mobileEditMode, setMobileEditMode] = useState(false);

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
  const [decks, setDecks] = useState<SavedPresentation[]>([
    {
      id: "deck-default",
      title: "Simple Snacks",
      slides: DEFAULT_DECK_SLIDES,
      updatedAt: Date.now(),
    },
    {
      id: "deck-knust",
      title: "Renewable Energy in Ghana",
      slides: [
        createSlideFromLayout("title", SLIDE_THEMES[1]),
        createSlideFromLayout("two-col", SLIDE_THEMES[1]),
      ],
      updatedAt: Date.now() - 1000 * 60 * 60 * 24,
    },
    {
      id: "deck-lab",
      title: "Biology Lab Presentation",
      slides: [
        createSlideFromLayout("title", SLIDE_THEMES[3]),
        createSlideFromLayout("big-number", SLIDE_THEMES[3]),
      ],
      updatedAt: Date.now() - 1000 * 60 * 60 * 72,
    },
  ]);
  const [activeDeckId, setActiveDeckId] = useState("deck-default");
  const [deckTitle, setDeckTitle] = useState("Simple Snacks");
  const [slides, setSlides] = useState<SlideData[]>(DEFAULT_DECK_SLIDES);
  const [history, setHistory] = useState<SlideData[][]>([]);
  const [future, setFuture] = useState<SlideData[][]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [selectedElId, setSelectedElId] = useState<string | null>(null);
  const [theme, setTheme] = useState<DeckTheme>(SLIDE_THEMES[0]);
  const [zoom, setZoom] = useState(100);
  const [showRuler, setShowRuler] = useState(true);
  const [gridView, setGridView] = useState(false);
  const [rightPanel, setRightPanel] = useState<RightPanelTab>(null);
  const [presentMode, setPresentMode] = useState(false);
  const [pasteNotesOpen, setPasteNotesOpen] = useState(false);
  const [rawNotes, setRawNotes] = useState("");
  const [uploads, setUploads] = useState<string[]>([]);
  const [visualPrompt, setVisualPrompt] = useState("");
  const [versions, setVersions] = useState<DeckVersion[]>([]);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [savedLabel, setSavedLabel] = useState("Saved locally");

  // Edit & View menu states
  const [clipboardEl, setClipboardEl] = useState<SlideElement | null>(null);
  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState("");
  const [replaceQuery, setReplaceQuery] = useState("");
  const [mode, setMode] = useState<"editing" | "commenting" | "viewing">("editing");
  const [showGuides, setShowGuides] = useState(false);
  const [vGuides, setVGuides] = useState<number[]>([50]);
  const [hGuides, setHGuides] = useState<number[]>([50]);
  const [snapToGrid, setSnapToGrid] = useState(false);
  const [snapToGuides, setSnapToGuides] = useState(true);
  const [showSpeakerNotes, setShowSpeakerNotes] = useState(true);
  const [showFilmstrip, setShowFilmstrip] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showSlideNumbers, setShowSlideNumbers] = useState(false);
  const [isDictatingNotes, setIsDictatingNotes] = useState(false);
  const [spellCheckEnabled, setSpellCheckEnabled] = useState(true);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [imageUrlOpen, setImageUrlOpen] = useState(false);
  const [imageUrlDraft, setImageUrlDraft] = useState("");
  const [wordArtOpen, setWordArtOpen] = useState(false);
  const [wordArtDraft, setWordArtDraft] = useState("HELLO GHANA");
  const [versionModalOpen, setVersionModalOpen] = useState(false);
  const [versionDraft, setVersionDraft] = useState("");
  const [commentDraft, setCommentDraft] = useState("");
  const [showPresenterNotes, setShowPresenterNotes] = useState(false);
  const [deckPickerOpen, setDeckPickerOpen] = useState(false);
  const deckPickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!deckPickerOpen) return;
    const onDown = (e: MouseEvent) => {
      if (deckPickerRef.current && !deckPickerRef.current.contains(e.target as Node)) {
        setDeckPickerOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [deckPickerOpen]);

  const stageRef = useRef<HTMLDivElement>(null);
  const [stageScale, setStageScale] = useState(0.8125);
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const update = () => {
      if (el.clientWidth > 0) setStageScale(el.clientWidth / 960);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [view, gridView, showFilmstrip, rightPanel]);
  const dragStateRef = useRef<{
    elId: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    snapshot: SlideData[];
  } | null>(null);
  const resizeStateRef = useRef<{
    elId: string;
    handle: "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
    snapshot: SlideData[];
  } | null>(null);

  const currentSlide = slides[activeIdx] || slides[0];
  const selectedEl = currentSlide?.elements.find((e) => e.id === selectedElId) || null;

  useEffect(() => {
    if (view !== "editor") return;
    const onEditorShortcut = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const mod = event.metaKey || event.ctrlKey;
      const target = event.target as HTMLElement | null;
      const editingText = !!target && (
        target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target.isContentEditable
      );

      if (mod && event.altKey && key === "x") {
        event.preventDefault();
        setSpellCheckEnabled((enabled) => !enabled);
        return;
      }
      if (mod && event.shiftKey && key === "/") {
        event.preventDefault();
        setShortcutsOpen(true);
        return;
      }
      if (key === "escape" && !presentMode) {
        setSelectedElId(null);
        return;
      }
      if (!editingText && (key === "delete" || key === "backspace") && selectedElId) {
        event.preventDefault();
        updateCurrentSlide((s) => ({ ...s, elements: s.elements.filter((e) => e.id !== selectedElId) }));
        setSelectedElId(null);
        return;
      }
      if (!editingText && selectedEl && ["arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
        event.preventDefault();
        const step = event.shiftKey ? 0.25 : 1;
        const dx = key === "arrowleft" ? -step : key === "arrowright" ? step : 0;
        const dy = key === "arrowup" ? -step : key === "arrowdown" ? step : 0;
        updateElement(selectedEl.id, {
          x: Math.max(0, Math.min(95, selectedEl.x + dx)),
          y: Math.max(0, Math.min(95, selectedEl.y + dy)),
        });
        return;
      }
      if (mod && selectedEl && selectedEl.type === "text" && ["b", "i", "u"].includes(key)) {
        event.preventDefault();
        if (key === "b") updateElement(selectedEl.id, { bold: !selectedEl.bold });
        if (key === "i") updateElement(selectedEl.id, { italic: !selectedEl.italic });
        if (key === "u") updateElement(selectedEl.id, { underline: !selectedEl.underline });
        return;
      }
      if (!mod || editingText) return;
      if (key === "c" && selectedEl) {
        event.preventDefault();
        setClipboardEl({ ...selectedEl });
        setSavedLabel("Copied element");
      } else if (key === "x" && selectedEl) {
        event.preventDefault();
        setClipboardEl({ ...selectedEl });
        updateCurrentSlide((s) => ({ ...s, elements: s.elements.filter((e) => e.id !== selectedEl.id) }));
        setSelectedElId(null);
        setSavedLabel("Cut element");
      } else if (key === "v" && clipboardEl) {
        event.preventDefault();
        addElement({
          ...clipboardEl,
          id: `paste-${Date.now()}`,
          x: Math.min(85, clipboardEl.x + 3),
          y: Math.min(85, clipboardEl.y + 3),
        });
        setSavedLabel("Pasted element");
      } else if (key === "z" && event.shiftKey || key === "y") {
        event.preventDefault();
        handleRedo();
      } else if (key === "z") {
        event.preventDefault();
        handleUndo();
      } else if (event.shiftKey && key === "h") {
        event.preventDefault();
        setFindOpen(true);
      } else if (key === "m") {
        event.preventDefault();
        addNewSlide();
      } else if (key === "d") {
        event.preventDefault();
        if (selectedElId) {
          const selected = slides[activeIdx]?.elements.find((el) => el.id === selectedElId);
          if (selected) addElement({ ...selected, id: `dup-${Date.now()}`, x: Math.min(85, selected.x + 3), y: Math.min(85, selected.y + 3) });
        } else {
          duplicateCurrentSlide();
        }
      } else if (key === "enter") {
        event.preventDefault();
        setPresentMode(true);
      } else if (key === "\\") {
        event.preventDefault();
        setRightPanel("transform");
      }
    };
    window.addEventListener("keydown", onEditorShortcut);
    return () => window.removeEventListener("keydown", onEditorShortcut);
  }, [view, selectedElId, slides, activeIdx, history, future]);

  // Load saved decks from IndexedDB
  useEffect(() => {
    getKV<SavedPresentation[] | null>("hg_slides_decks_v2", null).then((saved) => {
      if (saved && saved.length > 0) {
        setDecks(saved);
        setActiveDeckId(saved[0].id);
        setDeckTitle(saved[0].title);
        setSlides(saved[0].slides);
      }
    });
  }, []);

  const goPresentSlide = (dir: 1 | -1) => {
    setActiveIdx((cur) => {
      for (let step = 1; step <= slides.length; step++) {
        const nextIdx = cur + dir * step;
        if (nextIdx < 0 || nextIdx >= slides.length) return cur;
        if (!slides[nextIdx]?.skipped) return nextIdx;
      }
      return cur;
    });
  };

  // Keyboard navigation in Slideshow mode
  useEffect(() => {
    if (!presentMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        goPresentSlide(1);
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPresentSlide(-1);
      }
      if (e.key === "Escape") setPresentMode(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [presentMode, slides]);

  const persistDecks = (nextTitle: string, nextSlides: SlideData[]) => {
    setDecks((prev) => {
      const updated = prev.map((d) =>
        d.id === activeDeckId ? { ...d, title: nextTitle, slides: nextSlides, updatedAt: Date.now() } : d
      );
      setKV("hg_slides_decks_v2", updated);
      return updated;
    });
  };

  const createNewPresentation = () => {
    const fresh = [createSlideFromLayout("title-body", theme)];
    const newDeck: SavedPresentation = {
      id: `deck-${Date.now()}`,
      title: "Untitled Presentation",
      slides: fresh,
      updatedAt: Date.now(),
    };
    const next = [newDeck, ...decks];
    setDecks(next);
    setKV("hg_slides_decks_v2", next);
    setActiveDeckId(newDeck.id);
    setDeckTitle(newDeck.title);
    setSlides(fresh);
    setHistory([]);
    setFuture([]);
    setActiveIdx(0);
    setSelectedElId(null);
    setSavedLabel("New presentation");
  };

  const copyCurrentPresentation = () => {
    const copy: SavedPresentation = {
      id: `deck-${Date.now()}`,
      title: `Copy of ${deckTitle}`,
      slides: structuredClone(slides),
      updatedAt: Date.now(),
    };
    const next = [copy, ...decks];
    setDecks(next);
    setKV("hg_slides_decks_v2", next);
    setActiveDeckId(copy.id);
    setDeckTitle(copy.title);
    setSlides(copy.slides);
    setHistory([]);
    setFuture([]);
    setSelectedElId(null);
    setSavedLabel("Copied presentation");
  };

  const downloadPptx = async () => {
    try {
      setSavedLabel("Exporting PowerPoint...");
      await exportSlidesToPptx(deckTitle, slides);
      setSavedLabel("Exported PowerPoint");
    } catch (error) {
      console.error("PowerPoint export failed", error);
      setSavedLabel("PowerPoint export failed");
    }
  };

  const downloadPdf = async () => {
    try {
      setSavedLabel("Exporting PDF...");
      await exportSlidesToPdf(deckTitle, slides);
      setSavedLabel("Exported PDF");
    } catch (error) {
      console.error("PDF export failed", error);
      setSavedLabel("PDF export failed");
    }
  };

  const commitSlides = (next: SlideData[], label = "Saved locally") => {
    setHistory((h) => [...h.slice(-20), slides]);
    setFuture([]);
    setSlides(next);
    persistDecks(deckTitle, next);
    setSavedLabel(label);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setFuture((f) => [slides, ...f]);
    setHistory((h) => h.slice(0, -1));
    setSlides(prev);
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setHistory((h) => [...h, slides]);
    setFuture((f) => f.slice(1));
    setSlides(next);
  };

  const updateCurrentSlide = (updater: (s: SlideData) => SlideData) => {
    const next = slides.map((s, i) => (i === activeIdx ? updater(s) : s));
    commitSlides(next);
  };

  const updateElement = (elId: string, patch: Partial<SlideElement>) => {
    updateCurrentSlide((s) => ({
      ...s,
      elements: s.elements.map((e) => (e.id === elId ? { ...e, ...patch } : e)),
    }));
  };

  const addElement = (el: SlideElement) => {
    updateCurrentSlide((s) => ({ ...s, elements: [...s.elements, el] }));
    setSelectedElId(el.id);
  };

  const addTextBox = () => {
    addElement({
      id: `txt-${Date.now()}`,
      type: "text",
      x: 20,
      y: 35,
      w: 60,
      h: 16,
      text: "Click to edit text",
      fontSize: 24,
      bold: false,
      align: "center",
      color: currentSlide.background === "#ffffff" ? "#1f2937" : "#ffffff",
    });
  };

  const addShape = (
    kind: "rect" | "rounded" | "circle" | "line" | "framed-card" | "arrow-right" | "arrow-left" | "triangle" | "callout" | "star"
  ) => {
    const bg = (currentSlide?.background || "#ffffff").toLowerCase();
    const defaultFill = bg === (theme.accent || "#f05a5b").toLowerCase() ? "#ffffff" : theme.accent;
    addElement({
      id: `shp-${Date.now()}`,
      type: "shape",
      shapeKind: kind,
      x: 32,
      y: 28,
      w: kind === "line" ? 50 : kind.startsWith("arrow") ? 22 : 30,
      h: kind === "line" ? 1.5 : kind.startsWith("arrow") ? 14 : 34,
      fill: defaultFill,
      borderColor: defaultFill === "#ffffff" ? "#1f2937" : "#ffffff",
    });
  };

  const insertImageByUrl = () => {
    setImageUrlDraft("");
    setImageUrlOpen(true);
  };

  const insertTableElement = (rows: number, cols: number) => {
    const data = Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (_, c) => (r === 0 ? `Header ${c + 1}` : `Cell ${r},${c + 1}`))
    );
    addElement({
      id: `tbl-${Date.now()}`,
      type: "table",
      x: 12,
      y: 24,
      w: 76,
      h: Math.min(72, Math.max(24, rows * 13)),
      rows: data,
      color: theme.text,
      fill: theme.accent,
    });
  };

  const insertDiagramVisual = (kind: "grid" | "hierarchy" | "timeline" | "process" | "cycle") => {
    const c = document.createElement("canvas");
    c.width = 720;
    c.height = 360;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 720, 360);
    const accent = theme.accent || "#1a73e8";
    const steps =
      kind === "timeline"
        ? ["2024 Plan", "2025 Build", "2026 Launch", "2027 Scale"]
        : kind === "hierarchy"
        ? ["Lead", "Team A", "Team B", "Team C"]
        : ["Step 1", "Step 2", "Step 3", "Step 4"];

    if (kind === "hierarchy") {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(270, 30, 180, 64, 12);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "bold 20px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(steps[0], 360, 68);
      [90, 290, 490].forEach((x, i) => {
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(360, 94);
        ctx.lineTo(x + 70, 190);
        ctx.stroke();
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.roundRect(x, 190, 140, 64, 12);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.fillText(steps[i + 1], x + 70, 228);
      });
    } else {
      steps.forEach((label, i) => {
        const x = 35 + i * 170;
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.roundRect(x, 130, 140, 90, 14);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.font = "bold 18px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(label, x + 70, 182);
        if (i < steps.length - 1) {
          ctx.fillStyle = "#64748b";
          ctx.font = "bold 24px sans-serif";
          ctx.fillText("→", x + 155, 182);
        }
      });
    }
    addElement({ id: `dia-${Date.now()}`, type: "image", x: 10, y: 22, w: 80, h: 56, src: c.toDataURL("image/png") });
  };

  const insertChartVisual = (kind: "bar" | "column" | "line" | "pie") => {
    const c = document.createElement("canvas");
    c.width = 640;
    c.height = 380;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 640, 380);
    const vals = [65, 88, 52, 94];
    const colors = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444"];
    const labels = ["Q1", "Q2", "Q3", "Q4"];
    if (kind === "pie") {
      let start = 0;
      const total = vals.reduce((a, b) => a + b, 0);
      vals.forEach((v, i) => {
        const angle = (v / total) * Math.PI * 2;
        ctx.fillStyle = colors[i];
        ctx.beginPath();
        ctx.moveTo(320, 190);
        ctx.arc(320, 190, 130, start, start + angle);
        ctx.closePath();
        ctx.fill();
        start += angle;
      });
    } else if (kind === "line") {
      ctx.strokeStyle = "#1a73e8";
      ctx.lineWidth = 5;
      ctx.beginPath();
      vals.forEach((v, i) => {
        const x = 100 + i * 145;
        const y = 320 - v * 2.6;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    } else {
      vals.forEach((v, i) => {
        ctx.fillStyle = colors[i];
        if (kind === "bar") {
          ctx.fillRect(80, 50 + i * 75, v * 4.5, 45);
        } else {
          const h = v * 2.6;
          ctx.fillRect(90 + i * 125, 320 - h, 72, h);
          ctx.fillStyle = "#334155";
          ctx.font = "bold 16px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(labels[i], 126 + i * 125, 348);
        }
      });
    }
    addElement({ id: `cht-${Date.now()}`, type: "image", x: 18, y: 20, w: 64, h: 60, src: c.toDataURL("image/png") });
  };

  const insertWordArt = () => {
    setWordArtDraft("HELLO GHANA");
    setWordArtOpen(true);
  };

  const triggerUploadImage = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = (e) => {
      const f = (e.target as HTMLInputElement).files?.[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          const src = reader.result;
          setUploads((prev) => [src, ...prev]);
          addElement({ id: `img-${Date.now()}`, type: "image", x: 25, y: 20, w: 50, h: 55, src });
        }
      };
      reader.readAsDataURL(f);
    };
    input.click();
  };

  const insertGeneratedVisual = (label: string, c1: string, c2: string) => {
    const c = document.createElement("canvas");
    c.width = 640;
    c.height = 400;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const g = ctx.createLinearGradient(0, 0, 640, 400);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 640, 400);
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.beginPath();
    ctx.arc(520, 90, 120, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 32px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label.slice(0, 28), 320, 210);
    const dataUrl = c.toDataURL("image/png");
    setUploads((prev) => [dataUrl, ...prev]);
    addElement({ id: `vis-${Date.now()}`, type: "image", x: 22, y: 18, w: 56, h: 60, src: dataUrl });
  };

  const handleStageMouseMove = (e: React.MouseEvent) => {
    if (!stageRef.current || mode !== "editing") return;
    const rect = stageRef.current.getBoundingClientRect();

    const rsz = resizeStateRef.current;
    if (rsz) {
      const dxPct = ((e.clientX - rsz.startX) / rect.width) * 100;
      const dyPct = ((e.clientY - rsz.startY) / rect.height) * 100;
      let nx = rsz.origX;
      let ny = rsz.origY;
      let nw = rsz.origW;
      let nh = rsz.origH;
      if (rsz.handle.includes("e")) nw = Math.max(4, Math.min(100 - rsz.origX, rsz.origW + dxPct));
      if (rsz.handle.includes("s")) nh = Math.max(2, Math.min(100 - rsz.origY, rsz.origH + dyPct));
      if (rsz.handle.includes("w")) {
        const clampedDx = Math.max(-rsz.origX, Math.min(rsz.origW - 4, dxPct));
        nx = rsz.origX + clampedDx;
        nw = rsz.origW - clampedDx;
      }
      if (rsz.handle.includes("n")) {
        const clampedDy = Math.max(-rsz.origY, Math.min(rsz.origH - 2, dyPct));
        ny = rsz.origY + clampedDy;
        nh = rsz.origH - clampedDy;
      }
      if (snapToGrid) {
        nx = Math.round(nx / 2) * 2;
        ny = Math.round(ny / 2) * 2;
        nw = Math.max(4, Math.round(nw / 2) * 2);
        nh = Math.max(2, Math.round(nh / 2) * 2);
      }
      setSlides((prev) =>
        prev.map((s, i) =>
          i === activeIdx
            ? { ...s, elements: s.elements.map((el) => (el.id === rsz.elId ? { ...el, x: nx, y: ny, w: nw, h: nh } : el)) }
            : s
        )
      );
      return;
    }

    const drag = dragStateRef.current;
    if (!drag) return;
    const dxPct = ((e.clientX - drag.startX) / rect.width) * 100;
    const dyPct = ((e.clientY - drag.startY) / rect.height) * 100;
    let nx = Math.max(0, Math.min(92, drag.origX + dxPct));
    let ny = Math.max(0, Math.min(92, drag.origY + dyPct));

    if (snapToGrid) {
      nx = Math.round(nx / 5) * 5;
      ny = Math.round(ny / 5) * 5;
    }
    if (snapToGuides && showGuides) {
      for (const vg of vGuides) {
        if (Math.abs(nx - vg) < 2) nx = vg;
      }
      for (const hg of hGuides) {
        if (Math.abs(ny - hg) < 2) ny = hg;
      }
    }

    setSlides((prev) =>
      prev.map((s, i) =>
        i === activeIdx
          ? { ...s, elements: s.elements.map((el) => (el.id === drag.elId ? { ...el, x: nx, y: ny } : el)) }
          : s
      )
    );
  };

  const handleStageMouseUp = () => {
    const activeOp = dragStateRef.current || resizeStateRef.current;
    if (activeOp) {
      setHistory((h) => [...h.slice(-20), activeOp.snapshot]);
      setFuture([]);
      dragStateRef.current = null;
      resizeStateRef.current = null;
      persistDecks(deckTitle, slides);
      setSavedLabel("Saved locally");
    }
  };

  const addNewSlide = (layout = "title-body") => {
    const newSlide = createSlideFromLayout(layout, theme);
    const next = [...slides];
    next.splice(activeIdx + 1, 0, newSlide);
    commitSlides(next, "Added slide");
    setActiveIdx(activeIdx + 1);
    setSelectedElId(null);
  };

  const duplicateCurrentSlide = () => {
    const clone: SlideData = {
      ...currentSlide,
      id: `sl-${Date.now()}`,
      elements: currentSlide.elements.map((el) => ({ ...el, id: `${el.id}-${Date.now()}` })),
    };
    const next = [...slides];
    next.splice(activeIdx + 1, 0, clone);
    commitSlides(next, "Duplicated slide");
    setActiveIdx(activeIdx + 1);
  };

  const deleteCurrentSlide = () => {
    if (slides.length <= 1) return;
    const next = slides.filter((_, i) => i !== activeIdx);
    commitSlides(next, "Deleted slide");
    setActiveIdx(Math.max(0, activeIdx - 1));
    setSelectedElId(null);
  };

  const moveSlide = (dir: -1 | 1 | "top" | "bottom") => {
    const target =
      dir === "top"
        ? 0
        : dir === "bottom"
        ? slides.length - 1
        : activeIdx + dir;
    if (target < 0 || target >= slides.length || target === activeIdx) return;
    const next = [...slides];
    const [moved] = next.splice(activeIdx, 1);
    next.splice(target, 0, moved);
    commitSlides(next, `Moved slide ${activeIdx + 1} → ${target + 1}`);
    setActiveIdx(target);
  };

  const applyLayoutToCurrent = (layout: string) => {
    const tpl = createSlideFromLayout(layout, theme);
    updateCurrentSlide((s) => ({
      ...s,
      background: tpl.background,
      elements: tpl.elements,
    }));
    setSelectedElId(null);
    setSavedLabel(`Applied ${layout} layout`);
  };

  const reorderSelectedElement = (dir: 1 | -1 | "front" | "back") => {
    if (!selectedElId) return;
    updateCurrentSlide((s) => {
      const idx = s.elements.findIndex((e) => e.id === selectedElId);
      if (idx < 0) return s;
      const copy = [...s.elements];
      const [item] = copy.splice(idx, 1);
      if (dir === "front") copy.push(item);
      else if (dir === "back") copy.unshift(item);
      else {
        const target = Math.max(0, Math.min(copy.length, idx + dir));
        copy.splice(target, 0, item);
      }
      return { ...s, elements: copy };
    });
  };

  const centerSelectedOnPage = (axis: "h" | "v") => {
    if (!selectedEl) return;
    if (axis === "h") updateElement(selectedEl.id, { x: Math.max(0, (100 - selectedEl.w) / 2) });
    else updateElement(selectedEl.id, { y: Math.max(0, (100 - selectedEl.h) / 2) });
  };

  const rotateSelectedElement = (action: "cw" | "ccw" | "flipH" | "flipV") => {
    if (!selectedEl) return;
    if (action === "cw") updateElement(selectedEl.id, { rotate: ((selectedEl.rotate || 0) + 90) % 360 });
    else if (action === "ccw") updateElement(selectedEl.id, { rotate: ((selectedEl.rotate || 0) + 270) % 360 });
    else if (action === "flipH") updateElement(selectedEl.id, { flipX: !selectedEl.flipX });
    else if (action === "flipV") updateElement(selectedEl.id, { flipY: !selectedEl.flipY });
  };

  const toggleDictateSpeakerNotes = () => {
    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      setSavedLabel("Voice dictation requires Chrome or Edge");
      return;
    }
    const rec = new Rec();
    rec.lang = "en-GH";
    rec.onresult = (e) => {
      const txt = e.results[0]?.[0]?.transcript;
      if (txt) {
        updateCurrentSlide((s) => ({ ...s, notes: s.notes ? `${s.notes} ${txt}` : txt }));
      }
    };
    rec.onend = () => setIsDictatingNotes(false);
    setIsDictatingNotes(true);
    rec.start();
  };

  const applyThemeToDeck = (t: DeckTheme) => {
    setTheme(t);
    const next = slides.map((s) => ({
      ...s,
      background: s.background === "#ffffff" || s.background === "#f8fafc" ? t.bg : t.accent,
      elements: s.elements.map((el) => {
        if (el.type === "shape") return { ...el, fill: t.accent };
        return el;
      }),
    }));
    commitSlides(next, `Applied ${t.name} theme`);
  };

  const generateFromNotes = () => {
    const blocks = rawNotes.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
    if (!blocks.length) return;
    const gen: SlideData[] = blocks.map((block, idx) => {
      const lines = block.split("\n").map((l) => l.replace(/^[-•*]\s*/, "").trim()).filter(Boolean);
      return {
        id: `gen-${Date.now()}-${idx}`,
        background: theme.bg,
        transition: "fade",
        notes: `Generated from section ${idx + 1}.`,
        elements: [
          {
            id: `gt-${Date.now()}-${idx}`,
            type: "text",
            x: 7,
            y: 10,
            w: 86,
            h: 14,
            text: lines[0] || `Slide ${idx + 1}`,
            fontSize: 32,
            bold: true,
            color: theme.accent,
          },
          {
            id: `gb-${Date.now()}-${idx}`,
            type: "text",
            x: 7,
            y: 28,
            w: 86,
            h: 58,
            text: (lines.length > 1 ? lines.slice(1) : [block]).map((l) => `• ${l}`).join("\n"),
            fontSize: 20,
            color: theme.text,
          },
        ],
      };
    });
    commitSlides(gen, `Generated ${gen.length} slides`);
    setActiveIdx(0);
    setPasteNotesOpen(false);
    setRawNotes("");
  };

  const renderSlideElements = (slide: SlideData, interactive: boolean, fontScale = 1) =>
    slide.elements.map((el) => {
      const isSel = interactive && el.id === selectedElId;
      const transformParts: string[] = [];
      if (el.rotate) transformParts.push(`rotate(${el.rotate}deg)`);
      if (el.flipX) transformParts.push("scaleX(-1)");
      if (el.flipY) transformParts.push("scaleY(-1)");

      const baseStyle: React.CSSProperties = {
        position: "absolute",
        left: `${el.x}%`,
        top: `${el.y}%`,
        width: `${el.w}%`,
        height: `${el.h}%`,
        transform: transformParts.length ? transformParts.join(" ") : undefined,
      };

      const onMouseDown = (e: React.MouseEvent) => {
        if (!interactive) return;
        e.stopPropagation();
        setSelectedElId(el.id);
        dragStateRef.current = {
          elId: el.id,
          startX: e.clientX,
          startY: e.clientY,
          origX: el.x,
          origY: el.y,
          snapshot: slides,
        };
      };

      const resizeHandles = isSel ? (
        <>
          {(
            [
              { h: "nw", cls: "-top-1.5 -left-1.5 cursor-nwse-resize" },
              { h: "n", cls: "-top-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize" },
              { h: "ne", cls: "-top-1.5 -right-1.5 cursor-nesw-resize" },
              { h: "e", cls: "top-1/2 -right-1.5 -translate-y-1/2 cursor-ew-resize" },
              { h: "se", cls: "-bottom-1.5 -right-1.5 cursor-nwse-resize" },
              { h: "s", cls: "-bottom-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize" },
              { h: "sw", cls: "-bottom-1.5 -left-1.5 cursor-nesw-resize" },
              { h: "w", cls: "top-1/2 -left-1.5 -translate-y-1/2 cursor-ew-resize" },
            ] as const
          ).map(({ h, cls }) => (
            <span
              key={h}
              onMouseDown={(e) => {
                e.stopPropagation();
                resizeStateRef.current = {
                  elId: el.id,
                  handle: h,
                  startX: e.clientX,
                  startY: e.clientY,
                  origX: el.x,
                  origY: el.y,
                  origW: el.w,
                  origH: el.h,
                  snapshot: slides,
                };
              }}
              className={`absolute w-2.5 h-2.5 bg-white border-2 border-blue-600 rounded-xs z-20 ${cls}`}
            />
          ))}
        </>
      ) : null;

      if (el.type === "table" && el.rows) {
        return (
          <div
            key={el.id}
            onMouseDown={onMouseDown}
            style={baseStyle}
            className={`bg-white rounded-md border border-gray-300 shadow-2xs ${
              interactive ? "cursor-move" : ""
            } ${isSel ? "ring-2 ring-blue-500 ring-offset-1" : ""}`}
          >
            {resizeHandles}
            <div className="w-full h-full overflow-auto rounded-md">
            <table className="w-full h-full table-fixed border-collapse text-xs text-gray-800">
              <tbody>
                {el.rows.map((row, ri) => (
                  <tr key={ri}>
                    {row.map((cell, ci) => (
                      <td
                        key={ci}
                        className={`border border-gray-300 px-1.5 py-0.5 ${ri === 0 ? "font-semibold bg-gray-100" : ""}`}
                      >
                        {interactive ? (
                          <input
                            value={cell}
                            spellCheck={spellCheckEnabled}
                            onMouseDown={(e) => {
                              setSelectedElId(el.id);
                              if (isSel) e.stopPropagation();
                            }}
                            onChange={(e) => {
                              const nextRows = el.rows!.map((r, rIdx) =>
                                rIdx === ri ? r.map((cVal, cIdx) => (cIdx === ci ? e.target.value : cVal)) : r
                              );
                              updateElement(el.id, { rows: nextRows });
                            }}
                            className="w-full bg-transparent focus:outline-none text-xs"
                          />
                        ) : (
                          cell
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        );
      }

      if (el.type === "shape") {
        const isSvgShape =
          el.shapeKind === "arrow-right" ||
          el.shapeKind === "arrow-left" ||
          el.shapeKind === "triangle" ||
          el.shapeKind === "star" ||
          el.shapeKind === "callout";

        if (isSvgShape) {
          return (
            <div
              key={el.id}
              onMouseDown={onMouseDown}
              style={baseStyle}
              className={`${interactive ? "cursor-move" : ""} ${isSel ? "ring-2 ring-blue-500 ring-offset-2" : ""}`}
            >
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
                {el.shapeKind === "arrow-right" && (
                  <polygon points="0,30 62,30 62,10 100,50 62,90 62,70 0,70" fill={el.fill || "#f05a5b"} />
                )}
                {el.shapeKind === "arrow-left" && (
                  <polygon points="100,30 38,30 38,10 0,50 38,90 38,70 100,70" fill={el.fill || "#f05a5b"} />
                )}
                {el.shapeKind === "triangle" && (
                  <polygon points="50,5 95,95 5,95" fill={el.fill || "#f05a5b"} />
                )}
                {el.shapeKind === "star" && (
                  <polygon points="50,5 61,35 95,35 68,57 79,90 50,70 21,90 32,57 5,35 39,35" fill={el.fill || "#f05a5b"} />
                )}
                {el.shapeKind === "callout" && (
                  <path d="M10,10 H90 A8,8 0 0 1 98,18 V66 A8,8 0 0 1 90,74 H40 L20,94 V74 H10 A8,8 0 0 1 2,66 V18 A8,8 0 0 1 10,10 Z" fill={el.fill || "#f05a5b"} />
                )}
              </svg>
              {resizeHandles}
            </div>
          );
        }

        return (
          <div
            key={el.id}
            onMouseDown={onMouseDown}
            style={{
              ...baseStyle,
              backgroundColor: el.fill || "#f05a5b",
              borderRadius:
                el.shapeKind === "circle" ? "9999px" : el.shapeKind === "rounded" ? "16px" : "0px",
            }}
            className={`${interactive ? "cursor-move" : ""} ${isSel ? "ring-2 ring-blue-500 ring-offset-2" : ""}`}
          >
            {el.shapeKind === "framed-card" && (
              <div className="w-full h-full p-[6%] pointer-events-none">
                <div className="w-full h-full border-2" style={{ borderColor: el.borderColor || "#ffffff" }} />
              </div>
            )}
            {resizeHandles}
          </div>
        );
      }

      if (el.type === "image" && el.src) {
        return (
          <div
            key={el.id}
            onMouseDown={onMouseDown}
            style={baseStyle}
            className={`rounded-lg ${interactive ? "cursor-move" : ""} ${
              isSel ? "ring-2 ring-blue-500 ring-offset-2" : ""
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={el.src} alt="Slide visual" className="w-full h-full object-cover rounded-lg pointer-events-none" />
            {resizeHandles}
          </div>
        );
      }

      const borderCss =
        el.borderWidth && el.borderWidth > 0 && el.borderColor && el.borderColor !== "transparent"
          ? `${el.borderWidth}px ${el.borderStyle || "solid"} ${el.borderColor}`
          : undefined;

      return (
        <div
          key={el.id}
          onMouseDown={onMouseDown}
          onClick={(e) => e.stopPropagation()}
          style={{
            ...baseStyle,
            border: borderCss,
            borderRadius: el.borderRadius !== undefined ? `${el.borderRadius}px` : undefined,
            backgroundColor: el.highlightColor && el.highlightColor !== "transparent" ? el.highlightColor : undefined,
            display: "flex",
            flexDirection: "column",
            justifyContent:
              el.valign === "middle" ? "center" : el.valign === "bottom" ? "flex-end" : "flex-start",
          }}
          className={`${interactive ? "cursor-move" : ""} ${
            isSel ? "ring-2 ring-blue-500 rounded-sm bg-blue-500/5" : ""
          }`}
        >
          {interactive ? (
            <textarea
              value={el.text || ""}
              spellCheck={spellCheckEnabled}
              onChange={(e) => updateElement(el.id, { text: e.target.value })}
              onMouseDown={(e) => {
                setSelectedElId(el.id);
                if (isSel) e.stopPropagation();
              }}
              onClick={(e) => e.stopPropagation()}
              style={{
                fontFamily: el.fontFamily || "Arial",
                fontSize: `${Math.round((el.fontSize || 20) * fontScale * 10) / 10}px`,
                fontWeight: el.bold ? 700 : 400,
                fontStyle: el.italic ? "italic" : "normal",
                textDecoration:
                  [el.underline ? "underline" : "", el.strike ? "line-through" : ""].filter(Boolean).join(" ") || "none",
                letterSpacing: el.letterSpacing !== undefined ? `${el.letterSpacing}px` : undefined,
                lineHeight: el.lineHeight || 1.35,
                textAlign: el.align || "left",
                color: el.color || "#1f2937",
              }}
              className="w-full h-full bg-transparent resize-none overflow-hidden focus:outline-none"
            />
          ) : (
            <div
              style={{
                fontFamily: el.fontFamily || "Arial",
                fontSize: `${Math.round((el.fontSize || 20) * fontScale * 10) / 10}px`,
                fontWeight: el.bold ? 700 : 400,
                fontStyle: el.italic ? "italic" : "normal",
                textDecoration:
                  [el.underline ? "underline" : "", el.strike ? "line-through" : ""].filter(Boolean).join(" ") || "none",
                letterSpacing: el.letterSpacing !== undefined ? `${el.letterSpacing}px` : undefined,
                lineHeight: el.lineHeight || 1.35,
                textAlign: el.align || "left",
                color: el.color || "#1f2937",
              }}
              className="w-full h-full whitespace-pre-wrap overflow-hidden"
            >
              {el.text}
            </div>
          )}
          {resizeHandles}
        </div>
      );
    });

  if (view === "home") {
    return (
      <>
        <SlidesHome
          decks={decks}
          onOpenDeck={(deck) => {
            setActiveDeckId(deck.id);
            setDeckTitle(deck.title);
            setSlides(deck.slides);
            setActiveIdx(0);
            setSelectedElId(null);
            setView("editor");
          }}
          onCreateFromTemplate={(title, initialSlides) => {
            const newDeck: SavedPresentation = {
              id: `deck-${Date.now()}`,
              title,
              slides: initialSlides,
              updatedAt: Date.now(),
            };
            const next = [newDeck, ...decks];
            setDecks(next);
            setKV("hg_slides_decks_v2", next);
            setActiveDeckId(newDeck.id);
            setDeckTitle(newDeck.title);
            setSlides(newDeck.slides);
            setActiveIdx(0);
            setSelectedElId(null);
            setView("editor");
            onSaveProject?.(title, `${initialSlides.length} slides · PPTX Deck`);
          }}
          onDeleteDeck={(id) => {
            const remaining = decks.filter((d) => d.id !== id);
            if (remaining.length > 0) {
              setDecks(remaining);
              setKV("hg_slides_decks_v2", remaining);
            }
          }}
          onOpenNotesGenerator={() => {
            setView("editor");
            setPasteNotesOpen(true);
          }}
        />
      </>
    );
  }

  return (
    <div
      className={
        isFullscreen
          ? "fixed inset-0 z-50 bg-[#F9FBFD] dark:bg-[#161718] flex flex-col overflow-hidden"
          : "h-full rounded-2xl border border-gray-200/80 dark:border-white/10 bg-[#F9FBFD] dark:bg-[#161718] shadow-xs flex flex-col overflow-hidden"
      }
    >
      {/* MOBILE GOOGLE SLIDES VIEW (< md) */}
      <div className="md:hidden flex-1 flex flex-col min-h-0 bg-[#1f2023] text-white">
        {/* Mobile Top Bar */}
        <div className="flex items-center justify-between px-3 py-2.5 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2">
            {mobileEditMode ? (
              <button
                type="button"
                onClick={() => setMobileEditMode(false)}
                className="p-2 rounded-full hover:bg-white/10"
                aria-label="Back to slides list"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setView("home")}
                className="p-2 rounded-full hover:bg-white/10"
                aria-label="Slides Home"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <span className="text-sm font-medium truncate max-w-[140px]">{deckTitle}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPresentMode(true)}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20"
              aria-label="Present"
            >
              <Play className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const newSlide: SlideData = {
                  id: `slide-${Date.now()}`,
                  background: "#ffffff",
                  transition: "none",
                  notes: "",
                  elements: [
                    {
                      id: `el-${Date.now()}`,
                      type: "text",
                      x: 8,
                      y: 35,
                      w: 84,
                      h: 18,
                      text: `Slide ${slides.length + 1}`,
                      fontSize: 28,
                      bold: true,
                      color: "#111827",
                    },
                  ],
                };
                setSlides([...slides, newSlide]);
                setActiveIdx(slides.length);
              }}
              className="p-2 rounded-full hover:bg-white/10"
              aria-label="Add slide"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
        </div>

        {!mobileEditMode ? (
          /* Mobile Browse Mode: Vertical Scrollable Slides List */
          <div className="relative flex-1 overflow-y-auto p-3 space-y-3 pb-20">
            {slides.map((s, idx) => {
              const isSelected = idx === activeIdx;
              return (
                <div
                  key={s.id}
                  onClick={() => setActiveIdx(idx)}
                  className={`rounded-xl overflow-hidden border-2 transition-all ${
                    isSelected ? "border-amber-400 shadow-lg" : "border-white/10"
                  }`}
                >
                  <div
                    className="aspect-video w-full p-5 flex flex-col justify-center gap-2"
                    style={{
                      backgroundColor: s.background || "#ffffff",
                      color: s.elements.find((e) => e.type === "text")?.color || "#111827",
                    }}
                  >
                    <div className="text-base font-bold leading-snug">
                      {s.elements.find((e) => e.type === "text")?.text || `Slide ${idx + 1}`}
                    </div>
                    {s.elements.filter((e) => e.type === "text")[1]?.text && (
                      <div className="text-xs opacity-80 line-clamp-3 whitespace-pre-wrap">
                        {s.elements.filter((e) => e.type === "text")[1].text}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Floating "Edit slide" Pill */}
            <div className="fixed bottom-5 inset-x-0 flex justify-center pointer-events-none z-30">
              <button
                type="button"
                onClick={() => setMobileEditMode(true)}
                className="pointer-events-auto px-5 py-2.5 rounded-full bg-[#303134] border border-white/15 text-white text-xs font-semibold shadow-xl hover:bg-[#3c4043]"
              >
                Edit slide {activeIdx + 1}
              </button>
            </div>
          </div>
        ) : (
          /* Mobile Edit Mode: Center Slide + Bottom Filmstrip + Toolbar */
          <div className="flex-1 flex flex-col min-h-0">
            <div className="flex-1 flex items-center justify-center p-3 overflow-hidden">
              {slides[activeIdx] && (
                <div
                  className="w-full aspect-video rounded-lg shadow-2xl p-5 flex flex-col justify-center gap-2 overflow-hidden"
                  style={{
                    backgroundColor: slides[activeIdx].background || "#ffffff",
                    color: slides[activeIdx].elements.find((e) => e.type === "text")?.color || "#111827",
                  }}
                >
                  <input
                    value={slides[activeIdx].elements.find((e) => e.type === "text")?.text || ""}
                    onChange={(e) => {
                      const targetId = slides[activeIdx].elements.find((el) => el.type === "text")?.id;
                      const next = slides.map((sl, i) =>
                        i === activeIdx
                          ? {
                              ...sl,
                              elements: targetId
                                ? sl.elements.map((el) => (el.id === targetId ? { ...el, text: e.target.value } : el))
                                : [
                                    {
                                      id: `el-${Date.now()}`,
                                      type: "text" as const,
                                      x: 8,
                                      y: 25,
                                      w: 84,
                                      h: 18,
                                      text: e.target.value,
                                      fontSize: 28,
                                      bold: true,
                                    },
                                    ...sl.elements,
                                  ],
                            }
                          : sl
                      );
                      commitSlides(next);
                    }}
                    className="bg-transparent text-base font-bold outline-none w-full"
                    placeholder="Slide title"
                  />
                  <textarea
                    rows={4}
                    value={slides[activeIdx].elements.filter((e) => e.type === "text")[1]?.text || ""}
                    onChange={(e) => {
                      const bodyEl = slides[activeIdx].elements.filter((el) => el.type === "text")[1];
                      const next = slides.map((sl, i) =>
                        i === activeIdx
                          ? {
                              ...sl,
                              elements: bodyEl
                                ? sl.elements.map((el) => (el.id === bodyEl.id ? { ...el, text: e.target.value } : el))
                                : [
                                    ...sl.elements,
                                    {
                                      id: `el-${Date.now()}`,
                                      type: "text" as const,
                                      x: 8,
                                      y: 50,
                                      w: 84,
                                      h: 30,
                                      text: e.target.value,
                                      fontSize: 16,
                                    },
                                  ],
                            }
                          : sl
                      );
                      commitSlides(next);
                    }}
                    className="bg-transparent text-xs outline-none w-full resize-none opacity-85"
                    placeholder="Tap to add slide content..."
                  />
                </div>
              )}
            </div>

            {/* Bottom Horizontal Filmstrip + Add Slide */}
            <div className="px-3 py-2 border-t border-white/10 flex items-center gap-2 overflow-x-auto shrink-0">
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className={`shrink-0 w-20 aspect-video rounded-md overflow-hidden border-2 p-1.5 text-left bg-white text-gray-900 ${
                    idx === activeIdx ? "border-amber-400" : "border-white/15 opacity-75"
                  }`}
                >
                  <div className="text-[8px] font-bold truncate">
                    {s.elements.find((e) => e.type === "text")?.text || `Slide ${idx + 1}`}
                  </div>
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  const newSlide: SlideData = {
                    id: `slide-${Date.now()}`,
                    background: "#ffffff",
                    transition: "none",
                    notes: "",
                    elements: [
                      {
                        id: `el-${Date.now()}`,
                        type: "text",
                        x: 8,
                        y: 35,
                        w: 84,
                        h: 18,
                        text: `Slide ${slides.length + 1}`,
                        fontSize: 28,
                        bold: true,
                        color: "#111827",
                      },
                    ],
                  };
                  commitSlides([...slides, newSlide], "Added slide");
                  setActiveIdx(slides.length);
                }}
                className="shrink-0 w-12 h-11 rounded-xl bg-[#fde293] text-gray-900 flex items-center justify-center font-bold"
                aria-label="New slide"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>

            {/* Bottom Mobile Insert Toolbar */}
            <div className="px-3 py-2 border-t border-white/10 bg-[#27282b] flex items-center justify-around shrink-0">
              <button
                type="button"
                onClick={() =>
                  addElement({
                    id: `el-${Date.now()}`,
                    type: "text",
                    x: 15,
                    y: 25,
                    w: 60,
                    h: 18,
                    text: "New text",
                    fontSize: 20,
                    color: "#111827",
                  })
                }
                className="p-2 rounded-lg hover:bg-white/10 flex flex-col items-center gap-0.5 text-[10px]"
              >
                <Type className="w-4 h-4" /> Text
              </button>
              <button
                type="button"
                onClick={() =>
                  addElement({
                    id: `el-${Date.now()}`,
                    type: "shape",
                    shapeKind: "rect",
                    x: 20,
                    y: 30,
                    w: 25,
                    h: 25,
                    fill: "#fde293",
                  })
                }
                className="p-2 rounded-lg hover:bg-white/10 flex flex-col items-center gap-0.5 text-[10px]"
              >
                <Square className="w-4 h-4" /> Box
              </button>
              <button
                type="button"
                onClick={() =>
                  addElement({
                    id: `el-${Date.now()}`,
                    type: "shape",
                    shapeKind: "circle",
                    x: 35,
                    y: 30,
                    w: 22,
                    h: 22,
                    fill: "#8fd3f4",
                  })
                }
                className="p-2 rounded-lg hover:bg-white/10 flex flex-col items-center gap-0.5 text-[10px]"
              >
                <Circle className="w-4 h-4" /> Circle
              </button>
              <button
                type="button"
                onClick={() => {
                  if (slides.length <= 1) return;
                  const next = slides.filter((_, i) => i !== activeIdx);
                  commitSlides(next, "Deleted slide");
                  setActiveIdx(Math.max(0, activeIdx - 1));
                }}
                disabled={slides.length <= 1}
                className="p-2 rounded-lg hover:bg-white/10 text-red-400 disabled:opacity-30 flex flex-col items-center gap-0.5 text-[10px]"
              >
                <Trash2 className="w-4 h-4" /> Delete
              </button>
            </div>
          </div>
        )}
      </div>

      {/* DESKTOP SLIDES EDITOR (>= md) */}
      <div className="hidden md:flex flex-col flex-1 min-h-0">
      {/* Multi-Presentation Tabs Strip (top pill below back arrow) */}
      <div className="pl-14 pr-4 pt-2.5 pb-1.5 bg-white dark:bg-[#1e1f20] border-b border-gray-200/70 dark:border-white/10 shrink-0 print:hidden relative z-40">
        <div className="flex items-center gap-2 py-1 text-xs">
        <div ref={deckPickerRef} className="relative">
          <button
            type="button"
            onClick={() => setDeckPickerOpen((v) => !v)}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white dark:bg-[#232428] text-gray-900 dark:text-white shadow-2xs border border-gray-200 dark:border-white/15 font-medium max-w-[240px]"
          >
            <span className="truncate">{deckTitle}</span>
            <span className="text-[10px] text-gray-400 shrink-0">({decks.length})</span>
            <ChevronDown className="w-3.5 h-3.5 text-gray-500 shrink-0" />
          </button>
          {deckPickerOpen && (
            <div className="absolute left-0 top-full mt-1.5 w-72 max-h-64 overflow-y-auto rounded-xl bg-white dark:bg-[#252628] shadow-xl border border-gray-200 dark:border-white/10 p-1.5 z-50 space-y-0.5">
              {decks.map((d) => {
                const isCurr = d.id === activeDeckId;
                return (
                  <div
                    key={d.id}
                    onClick={() => {
                      setActiveDeckId(d.id);
                      setDeckTitle(d.title);
                      setSlides(d.slides);
                      setHistory([]);
                      setFuture([]);
                      setActiveIdx(0);
                      setSelectedElId(null);
                      setDeckPickerOpen(false);
                    }}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors ${
                      isCurr
                        ? "bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-200 font-medium"
                        : "text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/10"
                    }`}
                  >
                    <span className="truncate">{d.title}</span>
                    {decks.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const rem = decks.filter((x) => x.id !== d.id);
                          setDecks(rem);
                          setKV("hg_slides_decks_v2", rem);
                          if (isCurr && rem[0]) {
                            setActiveDeckId(rem[0].id);
                            setDeckTitle(rem[0].title);
                            setSlides(rem[0].slides);
                            setHistory([]);
                            setFuture([]);
                            setActiveIdx(0);
                            setSelectedElId(null);
                          }
                        }}
                        title="Close presentation"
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
          onClick={() => {
            const blank = {
              id: `deck-${Date.now()}`,
              title: `Presentation ${decks.length + 1}`,
              slides: [createSlideFromLayout("title-body", SLIDE_THEMES[4])],
              updatedAt: Date.now(),
            };
            const next = [blank, ...decks];
            setDecks(next);
            setKV("hg_slides_decks_v2", next);
            setActiveDeckId(blank.id);
            setDeckTitle(blank.title);
            setSlides(blank.slides);
            setHistory([]);
            setFuture([]);
            setActiveIdx(0);
            setSelectedElId(null);
          }}
          className="px-2.5 py-1 rounded-full text-gray-600 dark:text-gray-300 hover:bg-white/80 dark:hover:bg-white/10 inline-flex items-center gap-1 shrink-0"
        >
          + New
        </button>
        <div className="ml-auto flex items-center gap-2 shrink-0 pl-2">
          <button
            type="button"
            onClick={() => setPresentMode(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-medium border border-gray-300 dark:border-white/20 bg-white dark:bg-[#1e1f20] hover:bg-gray-100 dark:hover:bg-white/10"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Slideshow</span>
          </button>
          <button
            type="button"
            onClick={downloadPptx}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-semibold bg-[#c2e7ff] hover:bg-[#a8d8fa] text-[#001d35]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export .PPTX</span>
          </button>
        </div>
        </div>
      </div>

      {/* Top Google Slides Header + Pill Toolbar */}
      <div className="flex flex-col gap-y-2 px-4 pt-2 pb-2 bg-white dark:bg-[#1e1f20] border-b border-gray-200/70 dark:border-white/10 relative z-30">
        <SlidesNavbar
          title={deckTitle}
          onTitleChange={(t) => {
            setDeckTitle(t);
            persistDecks(t, slides);
            onSaveProject?.(t, `${slides.length} slides · PPTX Deck`);
          }}
          savedLabel={savedLabel}
          onOpenHome={() => setView("home")}
          onStartSlideshow={() => setPresentMode(true)}
          onNewPresentation={createNewPresentation}
          onImportNotes={() => setPasteNotesOpen(true)}
          onCopyPresentation={copyCurrentPresentation}
          onDuplicateSlide={duplicateCurrentSlide}
          onDeleteSlide={deleteCurrentSlide}
          onDownloadPptx={downloadPptx}
          onDownloadPdf={downloadPdf}
          onDownloadTxt={() => exportSlidesToTxt(deckTitle, slides)}
          onDownloadPng={() => exportSlideToImage(currentSlide, `${deckTitle}_slide_${activeIdx + 1}.png`, "image/png")}
          onDownloadJpg={() => exportSlideToImage(currentSlide, `${deckTitle}_slide_${activeIdx + 1}.jpg`, "image/jpeg")}
          onDownloadSvg={() => exportSlideToSvg(currentSlide, `${deckTitle}_slide_${activeIdx + 1}.svg`)}
          onSaveVersion={() => {
            setVersionDraft(`Draft ${versions.length + 1}`);
            setVersionModalOpen(true);
          }}
          onOpenVersions={() => setVersionsOpen(true)}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onCutElement={() => {
            if (!selectedEl) return;
            setClipboardEl({ ...selectedEl });
            updateCurrentSlide((s) => ({ ...s, elements: s.elements.filter((e) => e.id !== selectedEl.id) }));
            setSelectedElId(null);
            setSavedLabel("Cut element");
          }}
          onCopyElement={() => {
            if (!selectedEl) return;
            setClipboardEl({ ...selectedEl });
            setSavedLabel("Copied element");
          }}
          onPasteElement={() => {
            if (!clipboardEl) return;
            addElement({
              ...clipboardEl,
              id: `paste-${Date.now()}`,
              x: Math.min(85, clipboardEl.x + 3),
              y: Math.min(85, clipboardEl.y + 3),
            });
            setSavedLabel("Pasted element");
          }}
          onDuplicateElementOrSlide={() => {
            if (selectedEl) {
              addElement({
                ...selectedEl,
                id: `dup-${Date.now()}`,
                x: Math.min(85, selectedEl.x + 3),
                y: Math.min(85, selectedEl.y + 3),
              });
            } else {
              duplicateCurrentSlide();
            }
          }}
          onDeleteElementOrSlide={() => {
            if (selectedEl) {
              updateCurrentSlide((s) => ({ ...s, elements: s.elements.filter((e) => e.id !== selectedEl.id) }));
              setSelectedElId(null);
            } else {
              deleteCurrentSlide();
            }
          }}
          onOpenFindReplace={() => setFindOpen(true)}
          mode={mode}
          onChangeMode={setMode}
          onToggleGridView={() => setGridView((v) => !v)}
          onToggleRuler={() => setShowRuler((v) => !v)}
          showRuler={showRuler}
          gridView={gridView}
          showGuides={showGuides}
          onToggleGuides={() => setShowGuides((v) => !v)}
          onAddVerticalGuide={() => {
            setShowGuides(true);
            setVGuides((g) => [...g, Math.min(90, (g[g.length - 1] ?? 25) + 15)]);
          }}
          onAddHorizontalGuide={() => {
            setShowGuides(true);
            setHGuides((g) => [...g, Math.min(90, (g[g.length - 1] ?? 25) + 15)]);
          }}
          onClearGuides={() => {
            setVGuides([]);
            setHGuides([]);
            setShowGuides(false);
          }}
          snapToGrid={snapToGrid}
          onToggleSnapToGrid={() => setSnapToGrid((v) => !v)}
          snapToGuides={snapToGuides}
          onToggleSnapToGuides={() => setSnapToGuides((v) => !v)}
          showSpeakerNotes={showSpeakerNotes}
          onToggleSpeakerNotes={() => setShowSpeakerNotes((v) => !v)}
          showFilmstrip={showFilmstrip}
          onToggleFilmstrip={() => setShowFilmstrip((v) => !v)}
          zoom={zoom}
          onZoomChange={setZoom}
          isFullscreen={isFullscreen}
          onToggleFullscreen={() => setIsFullscreen((v) => !v)}
          onAddText={addTextBox}
          onAddShape={addShape}
          onUploadImage={triggerUploadImage}
          onInsertImageByUrl={insertImageByUrl}
          onInsertDiagram={insertDiagramVisual}
          onInsertTable={insertTableElement}
          onInsertChart={insertChartVisual}
          onInsertWordArt={insertWordArt}
          showSlideNumbers={showSlideNumbers}
          onToggleSlideNumbers={() => setShowSlideNumbers((v) => !v)}
          onFormatSelected={(fmt) => {
            if (!selectedEl) return;
            if (fmt.clearFormatting) {
              updateElement(selectedEl.id, {
                bold: false,
                italic: false,
                underline: false,
                strike: false,
                letterSpacing: 0,
                lineHeight: 1.35,
                highlightColor: "transparent",
                borderWidth: 0,
              });
              return;
            }
            const patch: Partial<SlideElement> = {};
            if (fmt.bold !== undefined) patch.bold = fmt.bold;
            if (fmt.italic !== undefined) patch.italic = fmt.italic;
            if (fmt.underline !== undefined) patch.underline = fmt.underline;
            if (fmt.strike !== undefined) patch.strike = fmt.strike;
            if (fmt.letterSpacing !== undefined) patch.letterSpacing = fmt.letterSpacing;
            if (fmt.lineHeight !== undefined) patch.lineHeight = fmt.lineHeight;
            if (fmt.fontSizeDelta) patch.fontSize = Math.max(10, Math.min(96, (selectedEl.fontSize || 20) + fmt.fontSizeDelta));
            if (fmt.color) patch.color = fmt.color;
            if (fmt.highlightColor) patch.highlightColor = fmt.highlightColor;
            if (fmt.align) patch.align = fmt.align;
            if (fmt.valign) patch.valign = fmt.valign;
            if (fmt.borderColor) patch.borderColor = fmt.borderColor;
            if (fmt.borderWidth !== undefined) patch.borderWidth = fmt.borderWidth;
            if (fmt.borderStyle) patch.borderStyle = fmt.borderStyle;
            if (fmt.borderRadius !== undefined) patch.borderRadius = fmt.borderRadius;
            if (fmt.capitalisation && selectedEl.text) {
              patch.text =
                fmt.capitalisation === "upper"
                  ? selectedEl.text.toUpperCase()
                  : fmt.capitalisation === "lower"
                  ? selectedEl.text.toLowerCase()
                  : selectedEl.text.replace(/\b\w/g, (c) => c.toUpperCase());
            }
            if (fmt.listStyle && selectedEl.text) {
              const lines = selectedEl.text.split("\n").map((l) => l.replace(/^(•|\d+\.)\s*/, ""));
              patch.text =
                fmt.listStyle === "bullet"
                  ? lines.map((l) => `• ${l}`).join("\n")
                  : lines.map((l, i) => `${i + 1}. ${l}`).join("\n");
            }
            updateElement(selectedEl.id, patch);
          }}
          onAddSlide={() => addNewSlide("title-body")}
          onApplyLayout={applyLayoutToCurrent}
          currentSlideSkipped={!!currentSlide?.skipped}
          onToggleSkipSlide={() =>
            updateCurrentSlide((s) => ({ ...s, skipped: !s.skipped }))
          }
          onMoveSlide={moveSlide}
          onOpenPanel={(p) => setRightPanel((cur) => (cur === p ? null : p))}
          onBringForward={() => reorderSelectedElement(1)}
          onSendBackward={() => reorderSelectedElement(-1)}
          onBringToFront={() => reorderSelectedElement("front")}
          onSendToBack={() => reorderSelectedElement("back")}
          onCenterOnPage={centerSelectedOnPage}
          onRotateSelected={rotateSelectedElement}
          isDictatingNotes={isDictatingNotes}
          onToggleDictateNotes={toggleDictateSpeakerNotes}
          spellCheckEnabled={spellCheckEnabled}
          onToggleSpellCheck={() => setSpellCheckEnabled((enabled) => !enabled)}
          onOpenDetails={() => setDetailsOpen(true)}
          onOpenShortcuts={() => setShortcutsOpen(true)}
        />

        <SlidesToolbar
          zoom={zoom}
          onZoomChange={setZoom}
          onAddSlide={() => addNewSlide("title-body")}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onPrint={() => window.print()}
          onDeselect={() => setSelectedElId(null)}
          onAddText={addTextBox}
          onUploadImage={triggerUploadImage}
          onAddShape={addShape}
          onOpenPanel={(p) => setRightPanel((cur) => (cur === p ? null : p))}
          onPasteNotes={() => setPasteNotesOpen(true)}
          selectedEl={selectedEl}
          onUpdateSelected={(patch) => selectedElId && updateElement(selectedElId, patch)}
          onDuplicateSelected={() => {
            if (!selectedEl) return;
            addElement({
              ...selectedEl,
              id: `dup-${Date.now()}`,
              x: Math.min(85, selectedEl.x + 3),
              y: Math.min(85, selectedEl.y + 3),
            });
          }}
          onDeleteSelected={() => {
            if (!selectedElId) return;
            updateCurrentSlide((s) => ({ ...s, elements: s.elements.filter((e) => e.id !== selectedElId) }));
            setSelectedElId(null);
          }}
          onBringForward={() => reorderSelectedElement(1)}
          onSendBackward={() => reorderSelectedElement(-1)}
          onToggleList={(style) => {
            if (!selectedEl || selectedEl.type !== "text") return;
            const lines = (selectedEl.text || "").split("\n").map((l) => l.replace(/^(•|\d+\.)\s*/, ""));
            const nextText =
              style === "bullet"
                ? lines.map((l) => `• ${l}`).join("\n")
                : lines.map((l, i) => `${i + 1}. ${l}`).join("\n");
            updateElement(selectedEl.id, { text: nextText });
          }}
        />
      </div>

      {/* Main 3-Pane Google Slides Workspace */}
      <div className="flex-1 flex min-h-0 relative">
        {/* Left Filmstrip Sidebar */}
        {!gridView && showFilmstrip && (
          <aside className="w-[164px] shrink-0 border-r border-gray-200/80 dark:border-white/10 bg-[#F9FBFD] dark:bg-[#1a1b1c] flex flex-col justify-between p-2.5">
            <div className="space-y-2.5 overflow-y-auto max-h-[480px] pr-1">
              {slides.map((s, idx) => (
                <div
                  key={s.id}
                  onClick={() => {
                    setActiveIdx(idx);
                    setSelectedElId(null);
                  }}
                  className="group flex items-start gap-1.5 cursor-pointer"
                >
                  <span className="text-[11px] font-medium text-gray-500 w-3.5 pt-1 text-right shrink-0">
                    {idx + 1}
                  </span>
                  <div
                    className={`relative flex-1 aspect-video rounded-md overflow-hidden border-2  ${
                      idx === activeIdx
                        ? "border-[#1a73e8] ring-2 ring-[#1a73e8]/20 shadow-xs"
                        : "border-gray-200 dark:border-white/15 hover:border-gray-400"
                    } ${s.skipped ? "opacity-45" : ""}`}
                    style={{ backgroundColor: s.background }}
                  >
                    {s.skipped && (
                      <span className="absolute top-0.5 left-0.5 z-10 px-1 py-0.2 rounded bg-black/70 text-[8px] text-white font-semibold">
                        SKIP
                      </span>
                    )}
                    {/* Mini scaled preview */}
                    <div
                      className="origin-top-left pointer-events-none"
                      style={{ width: "960px", height: "540px", transform: "scale(0.132)" }}
                    >
                      {renderSlideElements(s, false)}
                    </div>

                    {/* Hover quick actions */}
                    <div className="opacity-0 group-hover:opacity-100 absolute top-0.5 right-0.5 flex gap-0.5 bg-white/90 dark:bg-black/70 rounded p-0.5">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const target = slides[idx];
                          if (!target) return;
                          const clone: SlideData = {
                            ...target,
                            id: `sl-${Date.now()}`,
                            elements: target.elements.map((el) => ({ ...el, id: `${el.id}-${Date.now()}` })),
                          };
                          const next = [...slides];
                          next.splice(idx + 1, 0, clone);
                          commitSlides(next, "Duplicated slide");
                          setActiveIdx(idx + 1);
                        }}
                        title="Duplicate"
                        className="p-0.5 hover:text-blue-600"
                      >
                        <Copy className="w-2.5 h-2.5" />
                      </button>
                      {slides.length > 1 && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            const next = slides.filter((_, i) => i !== idx);
                            commitSlides(next, "Deleted slide");
                            setActiveIdx(Math.max(0, Math.min(idx, next.length - 1)));
                          }}
                          title="Delete"
                          className="p-0.5 hover:text-red-500"
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom-left Grid View toggle (matching Screenshot #1) */}
            <div className="pt-2 border-t border-gray-200/70 dark:border-white/10 flex items-center justify-between">
              <button
                onClick={() => setGridView(true)}
                title="Grid view"
                className="p-1.5 rounded-lg hover:bg-gray-200/70 dark:hover:bg-white/10 text-gray-600 dark:text-gray-300"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <span className="text-[11px] text-gray-400">{slides.length} slides</span>
            </div>
          </aside>
        )}

        {/* Center Interactive Canvas OR Grid View */}
        <div className="flex-1 flex flex-col min-w-0">
          {gridView ? (
            <div className="flex-1 p-6 overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                  Slide Grid Overview ({slides.length} slides)
                </span>
                <button
                  onClick={() => setGridView(false)}
                  className="px-3 py-1 rounded-full text-xs bg-blue-600 text-white"
                >
                  Back to Editor
                </button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {slides.map((s, idx) => (
                  <button
                    key={s.id}
                    onClick={() => {
                      setActiveIdx(idx);
                      setGridView(false);
                    }}
                    className={`relative aspect-video rounded-xl overflow-hidden border-2 text-left ${
                      idx === activeIdx ? "border-blue-600 ring-2 ring-blue-500/20" : "border-gray-200 dark:border-white/15"
                    }`}
                    style={{ backgroundColor: s.background }}
                  >
                    <div
                      className="origin-top-left pointer-events-none"
                      style={{ width: "960px", height: "540px", transform: "scale(0.28)" }}
                    >
                      {renderSlideElements(s, false)}
                    </div>
                    <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/60 text-white text-[10px]">
                      Slide {idx + 1}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {/* Rulers + 16:9 Editable Stage */}
              <div
                className="flex-1 overflow-auto p-5 flex flex-col items-center justify-center bg-[#F1F3F4] dark:bg-[#141516]"
                onMouseMove={handleStageMouseMove}
                onMouseUp={handleStageMouseUp}
                onMouseLeave={handleStageMouseUp}
                onClick={(e) => {
                  if (e.target === e.currentTarget || e.target === stageRef.current) {
                    setSelectedElId(null);
                  }
                }}
              >
                {showRuler && (
                  <div className="w-full max-w-[780px] h-5 mb-2 border-b border-gray-300 dark:border-white/15 flex justify-between items-end px-2 text-[9px] text-gray-400 select-none">
                    {Array.from({ length: 10 }, (_, i) => (
                      <span key={i}>{i + 1}</span>
                    ))}
                  </div>
                )}

                <div
                  ref={stageRef}
                  className="relative w-full max-w-[780px] aspect-video shadow-md border border-gray-300/80 dark:border-white/10 overflow-hidden transition-transform"
                  style={{
                    backgroundColor: currentSlide.background,
                    transform: zoom !== 100 ? `scale(${zoom / 100})` : undefined,
                  }}
                >
                  {renderSlideElements(currentSlide, mode === "editing", stageScale)}
                  {/* Optional Slide Number badge */}
                  {showSlideNumbers && (
                    <span className="absolute bottom-2.5 right-3.5 text-xs font-mono text-gray-500/80 pointer-events-none">
                      {activeIdx + 1}
                    </span>
                  )}
                  {/* Optional Alignment Guides */}
                  {showGuides && (
                    <>
                      {vGuides.map((x, idx) => (
                        <div
                          key={`vg-${idx}`}
                          style={{ left: `${x}%` }}
                          className="absolute inset-y-0 w-px border-l border-dashed border-cyan-500 pointer-events-none z-20"
                        />
                      ))}
                      {hGuides.map((y, idx) => (
                        <div
                          key={`hg-${idx}`}
                          style={{ top: `${y}%` }}
                          className="absolute inset-x-0 h-px border-t border-dashed border-cyan-500 pointer-events-none z-20"
                        />
                      ))}
                    </>
                  )}
                </div>
              </div>

              {/* Slide Comments Bar in Commenting Mode */}
              {mode === "commenting" && (
                <div className="border-t border-amber-200 dark:border-amber-500/20 bg-amber-50/70 dark:bg-amber-500/10 px-4 py-2 space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      value={commentDraft}
                      onChange={(e) => setCommentDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && commentDraft.trim()) {
                          const txt = commentDraft.trim();
                          updateCurrentSlide((s) => ({
                            ...s,
                            comments: [
                              { id: `sc-${Date.now()}`, text: txt, author: "You", createdAt: Date.now() },
                              ...(s.comments || []),
                            ],
                          }));
                          setCommentDraft("");
                        }
                      }}
                      placeholder={`Add a comment on Slide ${activeIdx + 1}...`}
                      className="flex-1 px-2.5 py-1 rounded-lg border border-amber-300/70 dark:border-white/15 bg-white dark:bg-[#1e1f20] text-xs focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!commentDraft.trim()) return;
                        const txt = commentDraft.trim();
                        updateCurrentSlide((s) => ({
                          ...s,
                          comments: [
                            { id: `sc-${Date.now()}`, text: txt, author: "You", createdAt: Date.now() },
                            ...(s.comments || []),
                          ],
                        }));
                        setCommentDraft("");
                      }}
                      className="px-3 py-1 rounded-lg bg-amber-500 text-white text-xs font-medium"
                    >
                      Comment
                    </button>
                  </div>
                  {(currentSlide.comments?.length || 0) > 0 && (
                    <div className="flex flex-wrap gap-2 max-h-24 overflow-y-auto">
                      {currentSlide.comments!.map((c) => (
                        <div key={c.id} className={`flex items-center gap-2 px-2.5 py-1 rounded-lg bg-white dark:bg-[#1e1f20] border border-gray-200 dark:border-white/10 text-[11px] ${c.resolved ? "opacity-55 line-through" : ""}`}>
                          <span>{c.text}</span>
                          <button
                            type="button"
                            onClick={() =>
                              updateCurrentSlide((s) => ({
                                ...s,
                                comments: (s.comments || []).map((x) => (x.id === c.id ? { ...x, resolved: !x.resolved } : x)),
                              }))
                            }
                            className="text-emerald-600 hover:underline"
                          >
                            {c.resolved ? "Reopen" : "Resolve"}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateCurrentSlide((s) => ({
                                ...s,
                                comments: (s.comments || []).filter((x) => x.id !== c.id),
                              }))
                            }
                            className="text-red-500 hover:underline"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Bottom Speaker Notes Bar (matching Screenshot #1) */}
              {showSpeakerNotes && (
                <div className="border-t border-gray-200/80 dark:border-white/10 bg-white dark:bg-[#1e1f20] px-4 py-2">
                  <input
                    value={currentSlide.notes}
                  spellCheck={spellCheckEnabled}
                    onChange={(e) => updateCurrentSlide((s) => ({ ...s, notes: e.target.value }))}
                    placeholder="Click to add speaker notes"
                    className="w-full bg-transparent text-xs text-gray-700 dark:text-gray-300 placeholder:text-gray-400 focus:outline-none"
                  />
                </div>
              )}
            </>
          )}
        </div>

        {/* Expandable Right Side Panel ("Help me visualise", Layouts, Media, Uploads, Transform) */}
        {rightPanel && (
          <aside className="w-full md:w-[260px] shrink-0 border-t md:border-t-0 md:border-l border-gray-200/80 dark:border-white/10 bg-white dark:bg-[#1e1f20] p-4 flex flex-col justify-between space-y-4 overflow-y-auto max-h-[540px]">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold flex items-center gap-1.5">
                  <Wand2 className="w-3.5 h-3.5 text-amber-500" />
                  {rightPanel === "image" && "Help me visualise"}
                  {rightPanel === "slide" && "Slide Layouts"}
                  {rightPanel === "media" && "Shapes & Media"}
                  {rightPanel === "uploads" && "Uploads"}
                  {rightPanel === "transform" && "Themes & Transitions"}
                </span>
                <button onClick={() => setRightPanel(null)} className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-white/10">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {rightPanel === "image" && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    {VISUAL_CARDS.map((card) => (
                      <button
                        key={card.label}
                        onClick={() => insertGeneratedVisual(card.label, card.c1, card.c2)}
                        className="h-24 rounded-xl p-2 flex items-end text-left text-[11px] font-semibold text-white shadow-xs  "
                        style={{ background: `linear-gradient(135deg, ${card.c1}, ${card.c2})` }}
                      >
                        {card.label}
                      </button>
                    ))}
                  </div>
                  <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 space-y-2">
                    <textarea
                      value={visualPrompt}
                      onChange={(e) => setVisualPrompt(e.target.value)}
                      rows={2}
                      placeholder="Describe a visual card to insert..."
                      className="w-full bg-transparent text-xs focus:outline-none resize-none"
                    />
                    <button
                      onClick={() => {
                        if (!visualPrompt.trim()) return;
                        insertGeneratedVisual(visualPrompt.trim(), "#1a73e8", "#7c3aed");
                        setVisualPrompt("");
                      }}
                      className="ml-auto flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-medium bg-blue-600 text-white"
                    >
                      <ArrowUp className="w-3 h-3" /> Insert Visual
                    </button>
                  </div>
                </div>
              )}

              {rightPanel === "slide" && (
                <div className="space-y-2.5">
                  <p className="text-[11px] text-gray-500">Click to apply to current slide, or + to add a new slide:</p>
                  <div className="grid grid-cols-1 gap-1.5">
                    {[
                      { id: "title", label: "Title slide" },
                      { id: "section", label: "Section header" },
                      { id: "title-body", label: "Title & body" },
                      { id: "two-col", label: "Two columns" },
                      { id: "title-only", label: "Title only" },
                      { id: "main-point", label: "Main point" },
                      { id: "big-number", label: "Big number" },
                      { id: "blank", label: "Blank slide" },
                    ].map((l) => (
                      <div key={l.id} className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => applyLayoutToCurrent(l.id)}
                          className="flex-1 px-2.5 py-2 rounded-xl border border-gray-200 dark:border-white/10 hover:border-blue-500 text-left text-xs font-medium"
                        >
                          {l.label}
                        </button>
                        <button
                          type="button"
                          onClick={() => addNewSlide(l.id)}
                          title={`Add new ${l.label}`}
                          className="p-2 rounded-xl border border-gray-200 dark:border-white/10 hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-500/15 text-xs font-semibold"
                        >
                          +
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {rightPanel === "media" && (
                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-1.5">
                    <button onClick={() => addShape("framed-card")} className="p-2.5 rounded-xl border border-gray-200 dark:border-white/10 hover:border-blue-500">Framed Card</button>
                    <button onClick={() => addShape("rect")} className="p-2.5 rounded-xl border border-gray-200 dark:border-white/10 hover:border-blue-500">Rectangle</button>
                    <button onClick={() => addShape("rounded")} className="p-2.5 rounded-xl border border-gray-200 dark:border-white/10 hover:border-blue-500">Rounded Box</button>
                    <button onClick={() => addShape("circle")} className="p-2.5 rounded-xl border border-gray-200 dark:border-white/10 hover:border-blue-500">Circle</button>
                    <button onClick={() => addShape("triangle")} className="p-2.5 rounded-xl border border-gray-200 dark:border-white/10 hover:border-blue-500">Triangle</button>
                    <button onClick={() => addShape("star")} className="p-2.5 rounded-xl border border-gray-200 dark:border-white/10 hover:border-blue-500">Star ★</button>
                    <button onClick={() => addShape("arrow-right")} className="p-2.5 rounded-xl border border-gray-200 dark:border-white/10 hover:border-blue-500">Arrow →</button>
                    <button onClick={() => addShape("arrow-left")} className="p-2.5 rounded-xl border border-gray-200 dark:border-white/10 hover:border-blue-500">Arrow ←</button>
                    <button onClick={() => addShape("callout")} className="p-2.5 rounded-xl border border-gray-200 dark:border-white/10 hover:border-blue-500">Callout</button>
                    <button onClick={() => addShape("line")} className="p-2.5 rounded-xl border border-gray-200 dark:border-white/10 hover:border-blue-500">Divider Line</button>
                  </div>
                  <div className="pt-2 border-t border-gray-200 dark:border-white/10 space-y-1.5">
                    <div className="text-[11px] font-semibold text-gray-500">Quick Elements</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button onClick={() => insertTableElement(3, 3)} className="p-2 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 hover:border-blue-500">3×3 Table</button>
                      <button onClick={() => insertChartVisual("column")} className="p-2 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 hover:border-blue-500">Column Chart</button>
                      <button onClick={() => insertDiagramVisual("process")} className="p-2 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 hover:border-blue-500">Process Flow</button>
                      <button onClick={insertWordArt} className="p-2 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 hover:border-blue-500">Word Art</button>
                    </div>
                  </div>
                </div>
              )}

              {rightPanel === "uploads" && (
                <div className="space-y-3">
                  <button
                    onClick={triggerUploadImage}
                    className="w-full py-2.5 rounded-xl border-2 border-dashed border-gray-300 dark:border-white/15 hover:border-blue-500 text-xs font-medium flex items-center justify-center gap-1.5"
                  >
                    <Upload className="w-4 h-4" /> Upload Image
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    {uploads.map((src, i) => (
                      <button
                        key={i}
                        onClick={() => addElement({ id: `img-${Date.now()}`, type: "image", x: 25, y: 20, w: 50, h: 55, src })}
                        className="aspect-video rounded-lg overflow-hidden border border-gray-200"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={src} alt="Upload" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {rightPanel === "transform" && (
                <div className="space-y-4 text-xs">
                  <div>
                    <label className="block text-[11px] text-gray-500 mb-1.5">Slide Background Color</label>
                    <div className="flex items-center gap-2 mb-2">
                      <input
                        type="color"
                        value={currentSlide.background}
                        onChange={(e) => updateCurrentSlide((s) => ({ ...s, background: e.target.value }))}
                        className="w-8 h-8 rounded cursor-pointer"
                      />
                      <span className="font-mono text-[11px] text-gray-500">{currentSlide.background}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const next = slides.map((s) => ({ ...s, background: currentSlide.background }));
                          commitSlides(next, "Applied background to all slides");
                        }}
                        className="ml-auto px-2 py-1 rounded-lg bg-gray-100 dark:bg-white/10 hover:bg-blue-50 text-[10.5px] font-medium"
                      >
                        Apply to all
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {["#ffffff", "#f8fafc", "#0f172a", "#1c1917", "#064e3b", "#f05a5b", "#1a73e8", "#eab308"].map((bg) => (
                        <button
                          key={bg}
                          type="button"
                          onClick={() => updateCurrentSlide((s) => ({ ...s, background: bg }))}
                          className="w-5 h-5 rounded-full border border-gray-300"
                          style={{ backgroundColor: bg }}
                          title={bg}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] text-gray-500 mb-1.5">Deck Themes</label>
                    <div className="space-y-1.5">
                      {SLIDE_THEMES.map((t) => (
                        <button
                          key={t.id}
                          onClick={() => applyThemeToDeck(t)}
                          className={`w-full flex items-center gap-2.5 p-2 rounded-xl border ${
                            theme.id === t.id
                              ? "border-blue-500 bg-blue-50/50 dark:bg-blue-500/15"
                              : "border-gray-200 dark:border-white/10 hover:border-blue-500"
                          }`}
                        >
                          <span className="w-5 h-5 rounded-full border" style={{ backgroundColor: t.accent }} />
                          <span className="font-medium">{t.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[11px] text-gray-500">Slide Transition</label>
                      <button
                        type="button"
                        onClick={() => {
                          const next = slides.map((s) => ({ ...s, transition: currentSlide.transition }));
                          commitSlides(next, "Applied transition to all slides");
                        }}
                        className="text-[10.5px] text-blue-600 hover:underline"
                      >
                        Apply to all
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(["none", "fade", "slide", "zoom"] as SlideTransition[]).map((tr) => (
                        <button
                          key={tr}
                          onClick={() => updateCurrentSlide((s) => ({ ...s, transition: tr }))}
                          className={`py-1.5 rounded-lg capitalize ${
                            currentSlide.transition === tr
                              ? "bg-blue-600 text-white"
                              : "bg-gray-100 dark:bg-white/10"
                          }`}
                        >
                          {tr}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}

        {/* Right Vertical Tool Rail (Exact match of Screenshots #1–#8: Slide, Image, Media, Uploads, Transform) */}
        <aside className="w-[62px] shrink-0 border-l border-gray-200/80 dark:border-white/10 bg-white dark:bg-[#1e1f20] py-3 flex flex-col items-center gap-2 print:hidden">
          {[
            { id: "slide", label: "Slide", Icon: Presentation },
            { id: "image", label: "Image", Icon: ImageIcon },
            { id: "media", label: "Media", Icon: Shapes },
            { id: "uploads", label: "Uploads", Icon: Upload },
            { id: "transform", label: "Transform", Icon: Sliders },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setRightPanel((cur) => (cur === id ? null : (id as RightPanelTab)))}
              className={`w-12 py-2 rounded-xl flex flex-col items-center gap-1 text-[10px] font-medium focus:outline-none ${
                rightPanel === id
                  ? "bg-[#D3E3FD] dark:bg-blue-500/25 text-[#041E49] dark:text-blue-200"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/10"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          ))}
        </aside>
      </div>

      {/* Find & Replace Across All Slides Modal */}
      {findOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4" onClick={() => setFindOpen(false)}>
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1e1f20] p-5 shadow-2xl space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Find and replace across all slides</h3>
              <button onClick={() => setFindOpen(false)} className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              value={findQuery}
              onChange={(e) => setFindQuery(e.target.value)}
              placeholder="Find text..."
              className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-xs"
            />
            <input
              value={replaceQuery}
              onChange={(e) => setReplaceQuery(e.target.value)}
              placeholder="Replace with..."
              className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-xs"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setFindOpen(false)} className="px-4 py-1.5 rounded-full text-xs bg-gray-100 dark:bg-white/10">Cancel</button>
              <button
                onClick={() => {
                  if (!findQuery.trim()) return;
                  const rx = new RegExp(findQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
                  const next = slides.map((s) => ({
                    ...s,
                    elements: s.elements.map((el) =>
                      el.type === "text" && el.text ? { ...el, text: el.text.replace(rx, replaceQuery) } : el
                    ),
                  }));
                  commitSlides(next, `Replaced "${findQuery}"`);
                  setFindOpen(false);
                }}
                className="px-4 py-1.5 rounded-full text-xs font-semibold bg-blue-600 text-white"
              >
                Replace all
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Paste Notes -> Slides Modal */}
      {pasteNotesOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4" onClick={() => setPasteNotesOpen(false)}>
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#1e1f20] p-5 shadow-2xl space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Import / Paste Notes → Generate Slides</h3>
              <button onClick={() => setPasteNotesOpen(false)} className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-gray-500">Separate each slide with a blank line. First line becomes the title; remaining lines become bullets.</p>
            <textarea
              value={rawNotes}
              onChange={(e) => setRawNotes(e.target.value)}
              rows={7}
              placeholder={`Introduction to Renewable Energy\nSolar mini-grids across Northern Ghana\nBui Hydro-Solar hybrid project\n\nConclusion\nExpand campus microgrids\nThank you!`}
              className="w-full rounded-xl border border-gray-200 dark:border-white/15 bg-transparent p-3 text-xs focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setPasteNotesOpen(false)} className="px-4 py-1.5 rounded-full text-xs bg-gray-100 dark:bg-white/10">Cancel</button>
              <button onClick={generateFromNotes} className="px-4 py-1.5 rounded-full text-xs font-semibold bg-blue-600 text-white">Generate Slides</button>
            </div>
          </div>
        </div>
      )}

      {/* Version History Modal */}
      {versionsOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4" onClick={() => setVersionsOpen(false)}>
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1e1f20] p-5 shadow-2xl space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Version history</h3>
              <button onClick={() => setVersionsOpen(false)} className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>
            {versions.length === 0 ? (
              <p className="text-xs text-gray-500">No named versions yet. Use File → Version history → Name current version.</p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {versions.map((v) => (
                  <div key={v.id} className="flex items-center justify-between p-2.5 rounded-xl bg-gray-50 dark:bg-white/5 text-xs">
                    <div>
                      <div className="font-medium">{v.label}</div>
                      <div className="text-[11px] text-gray-400">{formatRelativeDate(v.createdAt)}</div>
                    </div>
                    <button
                      onClick={() => {
                        setSlides(v.slides);
                        setActiveIdx(0);
                        setVersionsOpen(false);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-600 text-white"
                    >
                      <RotateCcw className="w-3 h-3" /> Restore
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {detailsOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4" onClick={() => setDetailsOpen(false)}>
          <section role="dialog" aria-modal="true" aria-labelledby="slides-details-title" className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1e1f20] p-5 shadow-2xl space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 id="slides-details-title" className="text-sm font-semibold">Presentation details</h3>
              <button aria-label="Close presentation details" onClick={() => setDetailsOpen(false)} className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-white/10"><X className="w-4 h-4" /></button>
            </div>
            <dl className="grid grid-cols-[120px_1fr] gap-y-2 text-xs">
              <dt className="text-gray-500">Name</dt><dd className="font-medium break-all">{deckTitle}</dd>
              <dt className="text-gray-500">Slides</dt><dd>{slides.length}</dd>
              <dt className="text-gray-500">Page size</dt><dd>Widescreen (16:9)</dd>
              <dt className="text-gray-500">Speaker notes</dt><dd>{slides.filter((slide) => slide.notes.trim()).length} slides with notes</dd>
              <dt className="text-gray-500">Saved</dt><dd>{savedLabel}</dd>
              <dt className="text-gray-500">Storage</dt><dd>This browser on this device</dd>
            </dl>
            <p className="text-[11px] text-gray-500">This presentation is stored locally. It is not shared with other editors.</p>
          </section>
        </div>
      )}

      {shortcutsOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4" onClick={() => setShortcutsOpen(false)}>
          <section role="dialog" aria-modal="true" aria-labelledby="slides-shortcuts-title" className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1e1f20] p-5 shadow-2xl space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 id="slides-shortcuts-title" className="text-sm font-semibold">Keyboard shortcuts</h3>
              <button aria-label="Close keyboard shortcuts" onClick={() => setShortcutsOpen(false)} className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-white/10"><X className="w-4 h-4" /></button>
            </div>
            <div className="divide-y divide-gray-100 dark:divide-white/10 text-xs">
              {[
                ["Undo", "⌘/Ctrl + Z"], ["Redo", "⌘/Ctrl + Shift + Z or Y"],
                ["New slide", "⌘/Ctrl + M"], ["Duplicate selection or slide", "⌘/Ctrl + D"],
                ["Find and replace", "⌘/Ctrl + Shift + H"], ["Start slideshow", "⌘/Ctrl + Enter"],
                ["Spell check", "⌘ + Option + X"], ["Show shortcuts", "⌘/Ctrl + Shift + /"],
                ["Navigate slideshow", "← / →, Space, Esc"],
              ].map(([label, shortcut]) => <div key={label} className="flex justify-between gap-4 py-2"><span>{label}</span><kbd className="text-gray-500">{shortcut}</kbd></div>)}
            </div>
          </section>
        </div>
      )}

      {/* Insert Image by URL Modal */}
      {imageUrlOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4" onClick={() => setImageUrlOpen(false)}>
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1e1f20] p-5 shadow-2xl space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Insert image by URL</h3>
              <button onClick={() => setImageUrlOpen(false)} className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              value={imageUrlDraft}
              onChange={(e) => setImageUrlDraft(e.target.value)}
              placeholder="https://example.com/photo.jpg"
              className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-xs focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setImageUrlOpen(false)} className="px-4 py-1.5 rounded-full text-xs bg-gray-100 dark:bg-white/10">Cancel</button>
              <button
                onClick={() => {
                  if (!imageUrlDraft.trim()) return;
                  addElement({ id: `img-${Date.now()}`, type: "image", x: 24, y: 18, w: 52, h: 58, src: imageUrlDraft.trim() });
                  setImageUrlOpen(false);
                }}
                className="px-4 py-1.5 rounded-full text-xs font-semibold bg-blue-600 text-white"
              >
                Insert image
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Insert Word Art Modal */}
      {wordArtOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4" onClick={() => setWordArtOpen(false)}>
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1e1f20] p-5 shadow-2xl space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Insert Word Art</h3>
              <button onClick={() => setWordArtOpen(false)} className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              value={wordArtDraft}
              onChange={(e) => setWordArtDraft(e.target.value)}
              placeholder="Enter Word Art text..."
              className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-xs focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setWordArtOpen(false)} className="px-4 py-1.5 rounded-full text-xs bg-gray-100 dark:bg-white/10">Cancel</button>
              <button
                onClick={() => {
                  if (!wordArtDraft.trim()) return;
                  addElement({
                    id: `wa-${Date.now()}`,
                    type: "text",
                    x: 15,
                    y: 34,
                    w: 70,
                    h: 20,
                    text: wordArtDraft.trim(),
                    fontSize: 48,
                    bold: true,
                    align: "center",
                    color: theme.accent,
                  });
                  setWordArtOpen(false);
                }}
                className="px-4 py-1.5 rounded-full text-xs font-semibold bg-blue-600 text-white"
              >
                Insert Word Art
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Name Current Version Modal */}
      {versionModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4" onClick={() => setVersionModalOpen(false)}>
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1e1f20] p-5 shadow-2xl space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Name current version</h3>
              <button onClick={() => setVersionModalOpen(false)} className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              value={versionDraft}
              onChange={(e) => setVersionDraft(e.target.value)}
              placeholder="Version name..."
              className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-xs focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setVersionModalOpen(false)} className="px-4 py-1.5 rounded-full text-xs bg-gray-100 dark:bg-white/10">Cancel</button>
              <button
                onClick={() => {
                  if (!versionDraft.trim()) return;
                  const name = versionDraft.trim();
                  setVersions((v) => [{ id: `v-${Date.now()}`, label: name, slides, createdAt: Date.now() }, ...v]);
                  setSavedLabel(`Saved "${name}"`);
                  setVersionModalOpen(false);
                }}
                className="px-4 py-1.5 rounded-full text-xs font-semibold bg-blue-600 text-white"
              >
                Save version
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Animated Slideshow Player */}
      {presentMode && (
        <div className="fixed inset-0 z-[120] bg-black flex flex-col items-center justify-center p-4">
          <div className="absolute top-4 right-4 flex items-center gap-2">
            <button
              onClick={() => setShowPresenterNotes((v) => !v)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium ${showPresenterNotes ? "bg-amber-500 text-white" : "bg-white/15 hover:bg-white/25 text-white"}`}
            >
              Speaker Notes
            </button>
            <button
              onClick={() => setPresentMode(false)}
              className="p-2 rounded-full bg-white/15 hover:bg-white/25 text-white"
              aria-label="Exit slideshow"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div
            key={currentSlide.id}
            className={`relative w-full max-w-[1100px] aspect-video shadow-2xl overflow-hidden ${
              currentSlide.transition === "fade"
                ? "animate-in fade-in duration-300"
                : currentSlide.transition === "slide"
                ? "animate-in slide-in-from-right-12 duration-300"
                : currentSlide.transition === "zoom"
                ? "animate-in zoom-in-95 duration-300"
                : ""
            }`}
            style={{ backgroundColor: currentSlide.background }}
          >
            {renderSlideElements(currentSlide, false)}
            {showSlideNumbers && (
              <span className="absolute bottom-3 right-4 text-xs font-mono text-gray-500/80 pointer-events-none">
                {activeIdx + 1}
              </span>
            )}
          </div>

          {showPresenterNotes && (
            <div className="mt-3 w-full max-w-[1100px] rounded-xl bg-white/10 text-white/90 px-4 py-2.5 text-xs">
              <span className="font-semibold text-amber-300 mr-2">Notes:</span>
              {currentSlide.notes || "No speaker notes for this slide."}
            </div>
          )}

          <div className="mt-4 flex items-center gap-4 text-white text-xs">
            <button
              onClick={() => goPresentSlide(-1)}
              className="p-2 rounded-full bg-white/15 hover:bg-white/25"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span>
              Slide {activeIdx + 1} / {slides.length}
            </span>
            <button
              onClick={() => goPresentSlide(1)}
              className="p-2 rounded-full bg-white/15 hover:bg-white/25"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
