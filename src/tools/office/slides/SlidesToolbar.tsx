"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Plus,
  Undo2,
  Redo2,
  Printer,
  MousePointer2,
  Type,
  Image as ImageIcon,
  Shapes,
  Minus,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  Copy,
  Trash2,
  ArrowUp,
  ArrowDown,
  Bot,
  ChevronDown,
} from "lucide-react";
import { FONT_FAMILIES, type ShapeKind, type SlideElement } from "./types";

interface SlidesToolbarProps {
  zoom: number;
  onZoomChange: (z: number) => void;
  onAddSlide: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onPrint: () => void;
  onDeselect: () => void;
  onAddText: () => void;
  onUploadImage: () => void;
  onAddShape: (kind: ShapeKind) => void;
  onOpenPanel: (panel: "slide" | "image" | "media" | "uploads" | "transform") => void;
  onPasteNotes: () => void;
  selectedEl: SlideElement | null;
  onUpdateSelected: (patch: Partial<SlideElement>) => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onBringForward: () => void;
  onSendBackward: () => void;
  onToggleList: (style: "bullet" | "number") => void;
}

const SHAPE_OPTIONS: { kind: ShapeKind; label: string }[] = [
  { kind: "rect", label: "Rectangle" },
  { kind: "rounded", label: "Rounded Box" },
  { kind: "circle", label: "Circle / Oval" },
  { kind: "triangle", label: "Triangle" },
  { kind: "star", label: "Star ★" },
  { kind: "arrow-right", label: "Arrow →" },
  { kind: "arrow-left", label: "Arrow ←" },
  { kind: "callout", label: "Callout" },
  { kind: "framed-card", label: "Framed Card" },
  { kind: "line", label: "Line" },
];

export function SlidesToolbar({
  zoom,
  onZoomChange,
  onAddSlide,
  onUndo,
  onRedo,
  onPrint,
  onDeselect,
  onAddText,
  onUploadImage,
  onAddShape,
  onOpenPanel,
  onPasteNotes,
  selectedEl,
  onUpdateSelected,
  onDuplicateSelected,
  onDeleteSelected,
  onBringForward,
  onSendBackward,
  onToggleList,
}: SlidesToolbarProps) {
  const [shapeMenuOpen, setShapeMenuOpen] = useState(false);
  const shapeMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!shapeMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (shapeMenuRef.current && !shapeMenuRef.current.contains(e.target as Node)) {
        setShapeMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [shapeMenuOpen]);

  return (
    <div className="bg-[#EDF2FA] dark:bg-[#252628] px-2.5 py-1.5 rounded-[20px] min-h-[40px] flex flex-wrap items-center gap-1 print:hidden relative z-30 text-xs">
      {/* + New Slide */}
      <button
        type="button"
        onClick={onAddSlide}
        title="New slide (⌘M)"
        className="h-7 px-2 rounded-md hover:bg-neutral-200/80 dark:hover:bg-white/10 flex items-center gap-1 font-medium"
      >
        <Plus className="w-4 h-4" />
      </button>

      <Sep />

      <TBtn title="Undo (⌘Z)" onClick={onUndo}><Undo2 className="w-4 h-4" /></TBtn>
      <TBtn title="Redo (⌘⇧Z)" onClick={onRedo}><Redo2 className="w-4 h-4" /></TBtn>
      <TBtn title="Print (⌘P)" onClick={onPrint}><Printer className="w-4 h-4" /></TBtn>

      <select
        value={zoom}
        onChange={(e) => onZoomChange(Number(e.target.value))}
        className="h-7 px-1.5 rounded-md bg-transparent hover:bg-neutral-200/80 dark:hover:bg-white/10 text-xs focus:outline-none cursor-pointer"
        title="Zoom"
      >
        <option value={50}>50%</option>
        <option value={75}>75%</option>
        <option value={90}>90%</option>
        <option value={100}>Fit</option>
        <option value={115}>115%</option>
        <option value={125}>125%</option>
        <option value={150}>150%</option>
      </select>

      <Sep />

      {/* Core Slides Creation Tools */}
      <TBtn title="Select / Deselect" active={!selectedEl} onClick={onDeselect}>
        <MousePointer2 className="w-4 h-4" />
      </TBtn>
      <TBtn title="Add Text Box" onClick={onAddText}><Type className="w-4 h-4" /></TBtn>
      <TBtn title="Insert Image" onClick={onUploadImage}><ImageIcon className="w-4 h-4" /></TBtn>

      <div ref={shapeMenuRef} className="relative">
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setShapeMenuOpen((v) => !v)}
          title="Insert Shape"
          className={`h-7 px-1.5 rounded-md flex items-center gap-0.5 ${
            shapeMenuOpen
              ? "bg-[#D3E3FD] dark:bg-blue-500/25 text-[#041E49] dark:text-blue-200"
              : "hover:bg-neutral-200/80 dark:hover:bg-white/10"
          }`}
        >
          <Shapes className="w-4 h-4" />
          <ChevronDown className="w-3 h-3 opacity-70" />
        </button>
        {shapeMenuOpen && (
          <div className="absolute left-0 top-full mt-1 w-44 rounded-xl bg-white dark:bg-[#252628] shadow-xl border border-gray-200 dark:border-white/10 py-1.5 z-[95] grid grid-cols-1">
            {SHAPE_OPTIONS.map((opt) => (
              <button
                key={opt.kind}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onAddShape(opt.kind);
                  setShapeMenuOpen(false);
                }}
                className="px-3 py-1.5 text-left text-xs hover:bg-gray-100 dark:hover:bg-white/10"
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <TBtn title="Insert Line" onClick={() => onAddShape("line")}><Minus className="w-4 h-4" /></TBtn>

      <Sep />

      {/* Background | Layout | Theme | Transition */}
      <button
        type="button"
        onClick={() => onOpenPanel("transform")}
        className="h-7 px-2.5 rounded-md hover:bg-neutral-200/80 dark:hover:bg-white/10 font-medium"
      >
        Background
      </button>
      <button
        type="button"
        onClick={() => onOpenPanel("slide")}
        className="h-7 px-2.5 rounded-md hover:bg-neutral-200/80 dark:hover:bg-white/10 font-medium"
      >
        Layout
      </button>
      <button
        type="button"
        onClick={() => onOpenPanel("transform")}
        className="h-7 px-2.5 rounded-md hover:bg-neutral-200/80 dark:hover:bg-white/10 font-medium"
      >
        Theme
      </button>
      <button
        type="button"
        onClick={() => onOpenPanel("transform")}
        className="h-7 px-2.5 rounded-md hover:bg-neutral-200/80 dark:hover:bg-white/10 font-medium"
      >
        Transition
      </button>

      {/* Contextual Formatting Controls when an Element is Selected */}
      {selectedEl && (
        <>
          <Sep />
          {selectedEl.type === "text" && (
            <>
              <select
                value={selectedEl.fontFamily || "Arial"}
                onChange={(e) => onUpdateSelected({ fontFamily: e.target.value })}
                title="Font family"
                className="h-7 px-1.5 rounded border border-gray-300 dark:border-white/20 bg-white dark:bg-black/20 text-xs max-w-[105px] focus:outline-none cursor-pointer"
              >
                {FONT_FAMILIES.map((ff) => (
                  <option key={ff} value={ff}>{ff}</option>
                ))}
              </select>

              <div className="inline-flex items-center">
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onUpdateSelected({ fontSize: Math.max(10, (selectedEl.fontSize || 20) - 2) })}
                  title="Decrease font size"
                  className="h-7 px-1.5 rounded-l border border-r-0 border-gray-300 dark:border-white/20 bg-white dark:bg-black/20 hover:bg-gray-100 dark:hover:bg-white/10"
                >
                  −
                </button>
                <input
                  type="number"
                  min={10}
                  max={96}
                  value={selectedEl.fontSize || 20}
                  onChange={(e) => onUpdateSelected({ fontSize: Math.max(10, Math.min(96, Number(e.target.value) || 20)) })}
                  title="Font size"
                  className="h-7 w-11 px-1 text-center border border-gray-300 dark:border-white/20 bg-white dark:bg-black/20 text-xs focus:outline-none"
                />
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onUpdateSelected({ fontSize: Math.min(96, (selectedEl.fontSize || 20) + 2) })}
                  title="Increase font size"
                  className="h-7 px-1.5 rounded-r border border-l-0 border-gray-300 dark:border-white/20 bg-white dark:bg-black/20 hover:bg-gray-100 dark:hover:bg-white/10"
                >
                  +
                </button>
              </div>

              <TBtn title="Bold (⌘B)" active={!!selectedEl.bold} onClick={() => onUpdateSelected({ bold: !selectedEl.bold })}>
                <Bold className="w-3.5 h-3.5" />
              </TBtn>
              <TBtn title="Italic (⌘I)" active={!!selectedEl.italic} onClick={() => onUpdateSelected({ italic: !selectedEl.italic })}>
                <Italic className="w-3.5 h-3.5" />
              </TBtn>
              <TBtn title="Underline (⌘U)" active={!!selectedEl.underline} onClick={() => onUpdateSelected({ underline: !selectedEl.underline })}>
                <Underline className="w-3.5 h-3.5" />
              </TBtn>
              <TBtn title="Strikethrough" active={!!selectedEl.strike} onClick={() => onUpdateSelected({ strike: !selectedEl.strike })}>
                <Strikethrough className="w-3.5 h-3.5" />
              </TBtn>

              <input
                type="color"
                value={selectedEl.color || "#1f2937"}
                onChange={(e) => onUpdateSelected({ color: e.target.value })}
                title="Text color"
                className="w-6 h-6 rounded cursor-pointer border border-gray-300"
              />
              <TBtn title="Align Left" active={!selectedEl.align || selectedEl.align === "left"} onClick={() => onUpdateSelected({ align: "left" })}>
                <AlignLeft className="w-3.5 h-3.5" />
              </TBtn>
              <TBtn title="Align Center" active={selectedEl.align === "center"} onClick={() => onUpdateSelected({ align: "center" })}>
                <AlignCenter className="w-3.5 h-3.5" />
              </TBtn>
              <TBtn title="Align Right" active={selectedEl.align === "right"} onClick={() => onUpdateSelected({ align: "right" })}>
                <AlignRight className="w-3.5 h-3.5" />
              </TBtn>
              <TBtn title="Justify" active={selectedEl.align === "justify"} onClick={() => onUpdateSelected({ align: "justify" })}>
                <AlignJustify className="w-3.5 h-3.5" />
              </TBtn>
              <TBtn title="Bulleted list" onClick={() => onToggleList("bullet")}>
                <List className="w-3.5 h-3.5" />
              </TBtn>
              <TBtn title="Numbered list" onClick={() => onToggleList("number")}>
                <ListOrdered className="w-3.5 h-3.5" />
              </TBtn>
            </>
          )}

          {selectedEl.type === "shape" && (
            <>
              <label className="inline-flex items-center gap-1 px-1">
                <span className="text-[11px] text-gray-500">Fill</span>
                <input
                  type="color"
                  value={selectedEl.fill || "#f05a5b"}
                  onChange={(e) => onUpdateSelected({ fill: e.target.value })}
                  className="w-6 h-6 rounded cursor-pointer border border-gray-300"
                />
              </label>
              <label className="inline-flex items-center gap-1 px-1">
                <span className="text-[11px] text-gray-500">Border</span>
                <input
                  type="color"
                  value={selectedEl.borderColor && selectedEl.borderColor !== "transparent" ? selectedEl.borderColor : "#000000"}
                  onChange={(e) => onUpdateSelected({ borderColor: e.target.value, borderWidth: selectedEl.borderWidth || 2 })}
                  className="w-6 h-6 rounded cursor-pointer border border-gray-300"
                />
              </label>
            </>
          )}

          {selectedEl.type === "table" && selectedEl.rows && (
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  const cols = selectedEl.rows![0]?.length || 2;
                  onUpdateSelected({
                    h: Math.min(82, (selectedEl.h || 36) + 10),
                    rows: [...selectedEl.rows!, Array.from({ length: cols }, (_, c) => `Cell ${selectedEl.rows!.length},${c + 1}`)],
                  });
                }}
                className="h-7 px-2 rounded bg-white dark:bg-black/20 border border-gray-300 dark:border-white/20 hover:bg-gray-100 text-[11px]"
              >
                + Row
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  if (selectedEl.rows!.length <= 1) return;
                  onUpdateSelected({ rows: selectedEl.rows!.slice(0, -1) });
                }}
                className="h-7 px-2 rounded bg-white dark:bg-black/20 border border-gray-300 dark:border-white/20 hover:bg-gray-100 text-[11px]"
              >
                − Row
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onUpdateSelected({
                    rows: selectedEl.rows!.map((r, ri) => [...r, ri === 0 ? `Header ${r.length + 1}` : `Cell ${ri},${r.length + 1}`]),
                  });
                }}
                className="h-7 px-2 rounded bg-white dark:bg-black/20 border border-gray-300 dark:border-white/20 hover:bg-gray-100 text-[11px]"
              >
                + Col
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  if ((selectedEl.rows![0]?.length || 0) <= 1) return;
                  onUpdateSelected({ rows: selectedEl.rows!.map((r) => r.slice(0, -1)) });
                }}
                className="h-7 px-2 rounded bg-white dark:bg-black/20 border border-gray-300 dark:border-white/20 hover:bg-gray-100 text-[11px]"
              >
                − Col
              </button>
            </div>
          )}

          <TBtn title="Duplicate (⌘D)" onClick={onDuplicateSelected}><Copy className="w-3.5 h-3.5" /></TBtn>
          <TBtn title="Bring Forward" onClick={onBringForward}><ArrowUp className="w-3.5 h-3.5" /></TBtn>
          <TBtn title="Send Backward" onClick={onSendBackward}><ArrowDown className="w-3.5 h-3.5" /></TBtn>
          <TBtn title="Delete selected element (Del)" onClick={onDeleteSelected}>
            <Trash2 className="w-3.5 h-3.5 text-red-500" />
          </TBtn>
        </>
      )}

      {/* Quick Paste Notes -> Slides trigger on right */}
      <button
        type="button"
        onClick={onPasteNotes}
        className="ml-auto h-7 px-3 rounded-full bg-white dark:bg-white/10 hover:bg-blue-50 dark:hover:bg-blue-500/20 text-blue-700 dark:text-blue-300 font-medium flex items-center gap-1 shadow-2xs"
      >
        <Bot className="w-3.5 h-3.5" />
        <span className="hidden md:inline">Notes → Slides</span>
      </button>
    </div>
  );
}

function TBtn({
  children,
  onClick,
  active,
  title,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  active?: boolean;
  title: string;
}) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      title={title}
      className={`h-7 min-w-7 px-1.5 rounded-md flex items-center justify-center  ${
        active
          ? "bg-[#D3E3FD] dark:bg-blue-500/25 text-[#041E49] dark:text-blue-200"
          : "hover:bg-neutral-200/80 dark:hover:bg-white/10"
      }`}
    >
      {children}
    </button>
  );
}

function Sep() {
  return <div className="h-5 w-px bg-neutral-300 dark:bg-white/15 mx-0.5 shrink-0" />;
}
