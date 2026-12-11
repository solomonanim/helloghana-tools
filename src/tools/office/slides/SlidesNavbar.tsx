"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Play,
  Presentation,
  FilePlus2,
  FolderOpen,
  Copy,
  Share2,
  Download,
  Pencil,
  Trash2,
  History,
  Info,
  SlidersHorizontal,
  Printer,
  Undo2,
  Redo2,
  Type,
  Image as ImageIcon,
  Shapes,
  Minus,
  Plus,
  Layers,
  Grid,
  Ruler,
  ChevronRight,
  Wand2,
  Bot,
  Keyboard,
  HelpCircle,
  CheckCircle2,
  Scissors,
  Clipboard,
  CheckSquare,
  Search,
  Eye,
  MessageSquare,
  Maximize2,
  ZoomIn,
  Check,
  Magnet,
  Upload,
} from "lucide-react";

interface SlidesNavbarProps {
  title: string;
  onTitleChange: (t: string) => void;
  savedLabel: string;
  onOpenHome: () => void;
  onStartSlideshow: () => void;
  onNewPresentation: () => void;
  onImportNotes: () => void;
  onCopyPresentation: () => void;
  onDuplicateSlide: () => void;
  onDeleteSlide: () => void;
  onDownloadPptx: () => void;
  onDownloadPdf: () => void;
  onDownloadTxt: () => void;
  onDownloadPng: () => void;
  onDownloadJpg: () => void;
  onDownloadSvg: () => void;
  onSaveVersion: () => void;
  onOpenVersions: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onCutElement: () => void;
  onCopyElement: () => void;
  onPasteElement: () => void;
  onDuplicateElementOrSlide: () => void;
  onDeleteElementOrSlide: () => void;
  onOpenFindReplace: () => void;
  mode: "editing" | "commenting" | "viewing";
  onChangeMode: (m: "editing" | "commenting" | "viewing") => void;
  onToggleGridView: () => void;
  onToggleRuler: () => void;
  showRuler: boolean;
  gridView: boolean;
  showGuides: boolean;
  onToggleGuides: () => void;
  onAddVerticalGuide: () => void;
  onAddHorizontalGuide: () => void;
  onClearGuides: () => void;
  snapToGrid: boolean;
  onToggleSnapToGrid: () => void;
  snapToGuides: boolean;
  onToggleSnapToGuides: () => void;
  showSpeakerNotes: boolean;
  onToggleSpeakerNotes: () => void;
  showFilmstrip: boolean;
  onToggleFilmstrip: () => void;
  zoom: number;
  onZoomChange: (z: number) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onAddText: () => void;
  onAddShape: (kind: "rect" | "rounded" | "circle" | "line" | "framed-card" | "arrow-right" | "arrow-left" | "triangle" | "callout" | "star") => void;
  onUploadImage: () => void;
  onInsertImageByUrl: () => void;
  onInsertDiagram: (kind: "grid" | "hierarchy" | "timeline" | "process" | "cycle") => void;
  onInsertTable: (rows: number, cols: number) => void;
  onInsertChart: (kind: "bar" | "column" | "line" | "pie") => void;
  onInsertWordArt: () => void;
  showSlideNumbers: boolean;
  onToggleSlideNumbers: () => void;
  onFormatSelected: (patch: {
    bold?: boolean;
    italic?: boolean;
    underline?: boolean;
    strike?: boolean;
    letterSpacing?: number;
    lineHeight?: number;
    fontSizeDelta?: number;
    color?: string;
    highlightColor?: string;
    align?: "left" | "center" | "right" | "justify";
    valign?: "top" | "middle" | "bottom";
    borderColor?: string;
    borderWidth?: number;
    borderStyle?: "solid" | "dashed" | "dotted" | "double";
    borderRadius?: number;
    capitalisation?: "lower" | "upper" | "title";
    listStyle?: "bullet" | "number";
    clearFormatting?: boolean;
  }) => void;
  onAddSlide: () => void;
  onApplyLayout: (layout: string) => void;
  currentSlideSkipped: boolean;
  onToggleSkipSlide: () => void;
  onMoveSlide: (dir: -1 | 1 | "top" | "bottom") => void;
  onOpenPanel: (panel: "slide" | "image" | "media" | "uploads" | "transform") => void;
  onBringForward: () => void;
  onSendBackward: () => void;
  onBringToFront: () => void;
  onSendToBack: () => void;
  onCenterOnPage: (axis: "h" | "v") => void;
  onRotateSelected: (action: "cw" | "ccw" | "flipH" | "flipV") => void;
  isDictatingNotes: boolean;
  onToggleDictateNotes: () => void;
  spellCheckEnabled: boolean;
  onToggleSpellCheck: () => void;
  onOpenDetails: () => void;
  onOpenShortcuts: () => void;
}

export function SlidesNavbar(props: SlidesNavbarProps) {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [subMenu, setSubMenu] = useState<string | null>(null);
  const [tableHover, setTableHover] = useState<[number, number]>([3, 3]);
  const navRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
        setSubMenu(null);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const close = () => {
    setOpenMenu(null);
    setSubMenu(null);
  };

  const menus = [
    "File",
    "Edit",
    "View",
    "Insert",
    "Format",
    "Slide",
    "Arrange",
    "Tools",
    "Extensions",
    "Help",
  ] as const;

  return (
    <nav ref={navRef} className="relative z-40 flex items-center justify-between gap-3 print:hidden">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex flex-col min-w-0">
          {/* All 10 Google Slides Menus */}
          <div className="flex flex-wrap items-center gap-0.5 text-[12.5px]">
            {menus.map((m) => (
              <div key={m} className="relative">
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setOpenMenu(openMenu === m ? null : m);
                    setSubMenu(null);
                  }}
                  className={`py-0.5 px-2 rounded-sm  ${
                    openMenu === m
                      ? "bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300"
                      : "hover:bg-gray-200/70 dark:hover:bg-white/10"
                  }`}
                >
                  {m}
                </button>

                {/* FILE MENU (matching Screenshots #3–#8 with nested submenus!) */}
                {openMenu === "File" && m === "File" && (
                  <Panel>
                    <Item icon={<FilePlus2 className="w-3.5 h-3.5" />} label="New presentation" onClick={() => { props.onNewPresentation(); close(); }} />
                    <Item icon={<FolderOpen className="w-3.5 h-3.5" />} label="Import slides (from notes)" onClick={() => { props.onImportNotes(); close(); }} />

                    {/* Make a copy submenu (Screenshot #6) */}
                    <div
                      className="relative"
                      onMouseEnter={() => setSubMenu("copy")}
                    >
                      <Item
                        icon={<Copy className="w-3.5 h-3.5" />}
                        label="Make a copy"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "copy" ? null : "copy")}
                      />
                      {subMenu === "copy" && (
                        <SubPanel>
                          <Item label="Entire presentation" onClick={() => { props.onCopyPresentation(); close(); }} />
                          <Item label="Selected slide" onClick={() => { props.onDuplicateSlide(); close(); }} />
                        </SubPanel>
                      )}
                    </div>

                    <Sep />

                    {/* Share submenu (Screenshot #8) */}
                    <div className="relative" onMouseEnter={() => setSubMenu("share")}>
                      <Item
                        icon={<Share2 className="w-3.5 h-3.5" />}
                        label="Share"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "share" ? null : "share")}
                      />
                      {subMenu === "share" && (
                        <SubPanel>
                          <Item
                            label="Copy deck summary to clipboard"
                            onClick={() => {
                              navigator.clipboard.writeText(`Presentation: ${props.title} (Created in Hello Ghana Slides)`);
                              close();
                            }}
                          />
                          <Item label="Start presentation mode" onClick={() => { props.onStartSlideshow(); close(); }} />
                        </SubPanel>
                      )}
                    </div>

                    {/* Download submenu (Screenshot #7) */}
                    <div className="relative" onMouseEnter={() => setSubMenu("download")}>
                      <Item
                        icon={<Download className="w-3.5 h-3.5" />}
                        label="Download"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "download" ? null : "download")}
                      />
                      {subMenu === "download" && (
                        <SubPanel wide>
                          <Item label="Microsoft PowerPoint (.pptx)" onClick={() => { props.onDownloadPptx(); close(); }} />
                          <Item label="PDF document (.pdf)" onClick={() => { props.onDownloadPdf(); close(); }} />
                          <Item label="Plain text (.txt)" onClick={() => { props.onDownloadTxt(); close(); }} />
                          <Item label="JPEG image (.jpg, current slide)" onClick={() => { props.onDownloadJpg(); close(); }} />
                          <Item label="PNG image (.png, current slide)" onClick={() => { props.onDownloadPng(); close(); }} />
                          <Item label="Scalable Vector Graphics (.svg, current slide)" onClick={() => { props.onDownloadSvg(); close(); }} />
                        </SubPanel>
                      )}
                    </div>

                    <Sep />

                    <Item icon={<Pencil className="w-3.5 h-3.5" />} label="Rename" onClick={() => { titleRef.current?.focus(); titleRef.current?.select(); close(); }} />
                    <Item icon={<Trash2 className="w-3.5 h-3.5 text-red-500" />} label="Delete current slide" onClick={() => { props.onDeleteSlide(); close(); }} />

                    <Sep />

                    {/* Version history submenu (Screenshot #3) */}
                    <div className="relative" onMouseEnter={() => setSubMenu("version")}>
                      <Item
                        icon={<History className="w-3.5 h-3.5" />}
                        label="Version history"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "version" ? null : "version")}
                      />
                      {subMenu === "version" && (
                        <SubPanel>
                          <Item label="Name current version" onClick={() => { props.onSaveVersion(); close(); }} />
                          <Item label="See version history" onClick={() => { props.onOpenVersions(); close(); }} />
                        </SubPanel>
                      )}
                    </div>

                    <Item icon={<Info className="w-3.5 h-3.5" />} label="Presentation details" onClick={() => { props.onOpenDetails(); close(); }} />
                    <Item icon={<SlidersHorizontal className="w-3.5 h-3.5" />} label="Page setup (Widescreen 16:9)" onClick={() => { props.onOpenPanel("transform"); close(); }} />
                    <Item icon={<Printer className="w-3.5 h-3.5" />} label="Print" shortcut="⌘P" onClick={() => { props.onDownloadPdf(); close(); }} />
                  </Panel>
                )}

                {/* EDIT (matching Screenshot #1) */}
                {openMenu === "Edit" && m === "Edit" && (
                  <Panel>
                    <Item icon={<Undo2 className="w-3.5 h-3.5" />} label="Undo" shortcut="⌘Z" onClick={() => { props.onUndo(); close(); }} />
                    <Item icon={<Redo2 className="w-3.5 h-3.5" />} label="Redo" shortcut="⌘Y" onClick={() => { props.onRedo(); close(); }} />
                    <Sep />
                    <Item icon={<Scissors className="w-3.5 h-3.5" />} label="Cut" shortcut="⌘X" onClick={() => { props.onCutElement(); close(); }} />
                    <Item icon={<Copy className="w-3.5 h-3.5" />} label="Copy" shortcut="⌘C" onClick={() => { props.onCopyElement(); close(); }} />
                    <Item icon={<Clipboard className="w-3.5 h-3.5" />} label="Paste" shortcut="⌘V" onClick={() => { props.onPasteElement(); close(); }} />
                    <Sep />
                    <Item icon={<CheckSquare className="w-3.5 h-3.5" />} label="Duplicate" shortcut="⌘D" onClick={() => { props.onDuplicateElementOrSlide(); close(); }} />
                    <Item icon={<Trash2 className="w-3.5 h-3.5 text-red-500" />} label="Delete" onClick={() => { props.onDeleteElementOrSlide(); close(); }} />
                    <Sep />
                    <Item icon={<Search className="w-3.5 h-3.5" />} label="Find and replace" shortcut="⌘⇧H" onClick={() => { props.onOpenFindReplace(); close(); }} />
                  </Panel>
                )}

                {/* VIEW (matching Screenshots #2–#9 with Mode, Guides, Snap to, Zoom submenus!) */}
                {openMenu === "View" && m === "View" && (
                  <Panel>
                    <div className="relative" onMouseEnter={() => setSubMenu("mode")}>
                      <Item
                        icon={<Pencil className="w-3.5 h-3.5" />}
                        label="Mode"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "mode" ? null : "mode")}
                      />
                      {subMenu === "mode" && (
                        <SubPanel>
                          <Item icon={<Pencil className="w-3.5 h-3.5" />} label="Editing" checked={props.mode === "editing"} onClick={() => { props.onChangeMode("editing"); close(); }} />
                          <Item icon={<MessageSquare className="w-3.5 h-3.5" />} label="Commenting" checked={props.mode === "commenting"} onClick={() => { props.onChangeMode("commenting"); close(); }} />
                          <Item icon={<Eye className="w-3.5 h-3.5" />} label="Viewing" checked={props.mode === "viewing"} onClick={() => { props.onChangeMode("viewing"); close(); }} />
                        </SubPanel>
                      )}
                    </div>
                    <Sep />
                    <Item icon={<Play className="w-3.5 h-3.5" />} label="Slideshow" shortcut="⌘↵" onClick={() => { props.onStartSlideshow(); close(); }} />
                    <Item icon={<Wand2 className="w-3.5 h-3.5" />} label="Motion / Transitions" onClick={() => { props.onOpenPanel("transform"); close(); }} />
                    <Item icon={<SlidersHorizontal className="w-3.5 h-3.5" />} label="Theme builder" onClick={() => { props.onOpenPanel("transform"); close(); }} />
                    <Sep />
                    <Item icon={<Grid className="w-3.5 h-3.5" />} label="Grid view" checked={props.gridView} onClick={() => { props.onToggleGridView(); close(); }} />
                    <Item icon={<Ruler className="w-3.5 h-3.5" />} label="Show ruler" checked={props.showRuler} onClick={() => { props.onToggleRuler(); close(); }} />
                    <Sep />

                    {/* Guides submenu */}
                    <div className="relative" onMouseEnter={() => setSubMenu("guides")}>
                      <Item
                        icon={<Grid className="w-3.5 h-3.5" />}
                        label="Guides"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "guides" ? null : "guides")}
                      />
                      {subMenu === "guides" && (
                        <SubPanel>
                          <Item label="Show guides" checked={props.showGuides} onClick={() => { props.onToggleGuides(); close(); }} />
                          <Sep />
                          <Item label="Add vertical guide" onClick={() => { props.onAddVerticalGuide(); close(); }} />
                          <Item label="Add horizontal guide" onClick={() => { props.onAddHorizontalGuide(); close(); }} />
                          <Sep />
                          <Item label="Clear guides" onClick={() => { props.onClearGuides(); close(); }} />
                        </SubPanel>
                      )}
                    </div>

                    {/* Snap to submenu */}
                    <div className="relative" onMouseEnter={() => setSubMenu("snap")}>
                      <Item
                        icon={<Magnet className="w-3.5 h-3.5" />}
                        label="Snap to"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "snap" ? null : "snap")}
                      />
                      {subMenu === "snap" && (
                        <SubPanel>
                          <Item label="Grid" checked={props.snapToGrid} onClick={() => { props.onToggleSnapToGrid(); close(); }} />
                          <Item label="Guides" checked={props.snapToGuides} onClick={() => { props.onToggleSnapToGuides(); close(); }} />
                        </SubPanel>
                      )}
                    </div>

                    <Sep />
                    <Item label="Show speaker notes" checked={props.showSpeakerNotes} onClick={() => { props.onToggleSpeakerNotes(); close(); }} />
                    <Item label="Show filmstrip" checked={props.showFilmstrip} onClick={() => { props.onToggleFilmstrip(); close(); }} />
                    <Sep />

                    {/* Zoom menu submenu */}
                    <div className="relative" onMouseEnter={() => setSubMenu("zoom")}>
                      <Item
                        icon={<ZoomIn className="w-3.5 h-3.5" />}
                        label="Zoom menu"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "zoom" ? null : "zoom")}
                      />
                      {subMenu === "zoom" && (
                        <SubPanel>
                          {[
                            { label: "Fit (100%)", val: 100 },
                            { label: "50%", val: 50 },
                            { label: "75%", val: 75 },
                            { label: "90%", val: 90 },
                            { label: "125%", val: 125 },
                            { label: "150%", val: 150 },
                          ].map((z) => (
                            <Item key={z.val} label={z.label} checked={props.zoom === z.val} onClick={() => { props.onZoomChange(z.val); close(); }} />
                          ))}
                          <Sep />
                          <Item label="Zoom in" onClick={() => { props.onZoomChange(Math.min(150, props.zoom + 15)); close(); }} />
                          <Item label="Zoom out" onClick={() => { props.onZoomChange(Math.max(50, props.zoom - 15)); close(); }} />
                        </SubPanel>
                      )}
                    </div>

                    <Item icon={<Maximize2 className="w-3.5 h-3.5" />} label={props.isFullscreen ? "Exit full screen" : "Full screen"} onClick={() => { props.onToggleFullscreen(); close(); }} />
                  </Panel>
                )}

                {/* INSERT (matching all 13 Insert menu screenshots!) */}
                {openMenu === "Insert" && m === "Insert" && (
                  <Panel>
                    {/* Help me visualise */}
                    <div className="relative" onMouseEnter={() => setSubMenu("vis")}>
                      <Item
                        icon={<Wand2 className="w-3.5 h-3.5 text-amber-500" />}
                        label="Help me visualise"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "vis" ? null : "vis")}
                      />
                      {subMenu === "vis" && (
                        <SubPanel>
                          <Item label="Image" onClick={() => { props.onOpenPanel("image"); close(); }} />
                          <Item label="Infographic" onClick={() => { props.onInsertDiagram("process"); close(); }} />
                          <Item label="Slide" onClick={() => { props.onOpenPanel("slide"); close(); }} />
                        </SubPanel>
                      )}
                    </div>

                    <Sep />

                    {/* Image submenu */}
                    <div className="relative" onMouseEnter={() => setSubMenu("img")}>
                      <Item
                        icon={<ImageIcon className="w-3.5 h-3.5" />}
                        label="Image"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "img" ? null : "img")}
                      />
                      {subMenu === "img" && (
                        <SubPanel>
                          <Item label="Generate an image" onClick={() => { props.onOpenPanel("image"); close(); }} />
                          <Item label="Upload from computer" onClick={() => { props.onUploadImage(); close(); }} />
                          <Item label="By URL" onClick={() => { props.onInsertImageByUrl(); close(); }} />
                        </SubPanel>
                      )}
                    </div>

                    <Item icon={<Type className="w-3.5 h-3.5" />} label="Text box" onClick={() => { props.onAddText(); close(); }} />

                    {/* Shape submenu (Shapes, Arrows, Call outs, Equation) */}
                    <div className="relative" onMouseEnter={() => setSubMenu("shape")}>
                      <Item
                        icon={<Shapes className="w-3.5 h-3.5" />}
                        label="Shape"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "shape" ? null : "shape")}
                      />
                      {subMenu === "shape" && (
                        <SubPanel wide>
                          <div className="px-3 py-1 text-[10px] font-semibold uppercase text-gray-400">Shapes</div>
                          <div className="flex flex-wrap gap-1 px-2.5 pb-1.5">
                            {[
                              { k: "rect", l: "Rect" },
                              { k: "rounded", l: "Rounded" },
                              { k: "circle", l: "Circle" },
                              { k: "triangle", l: "Triangle" },
                              { k: "framed-card", l: "Frame" },
                            ].map((s) => (
                              <button
                                key={s.k}
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => { props.onAddShape(s.k as Parameters<typeof props.onAddShape>[0]); close(); }}
                                className="px-2 py-1 rounded bg-gray-100 dark:bg-white/10 hover:bg-blue-100 text-[11px]"
                              >
                                {s.l}
                              </button>
                            ))}
                          </div>
                          <div className="px-3 py-1 text-[10px] font-semibold uppercase text-gray-400">Arrows &amp; Call outs</div>
                          <div className="flex flex-wrap gap-1 px-2.5 pb-1.5">
                            {[
                              { k: "arrow-right", l: "Arrow →" },
                              { k: "arrow-left", l: "Arrow ←" },
                              { k: "callout", l: "Callout" },
                              { k: "star", l: "Star ★" },
                            ].map((s) => (
                              <button
                                key={s.k}
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => { props.onAddShape(s.k as Parameters<typeof props.onAddShape>[0]); close(); }}
                                className="px-2 py-1 rounded bg-gray-100 dark:bg-white/10 hover:bg-blue-100 text-[11px]"
                              >
                                {s.l}
                              </button>
                            ))}
                          </div>
                        </SubPanel>
                      )}
                    </div>

                    {/* Diagram submenu */}
                    <div className="relative" onMouseEnter={() => setSubMenu("diagram")}>
                      <Item
                        icon={<Layers className="w-3.5 h-3.5" />}
                        label="Diagram"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "diagram" ? null : "diagram")}
                      />
                      {subMenu === "diagram" && (
                        <SubPanel>
                          <Item label="Grid" onClick={() => { props.onInsertDiagram("grid"); close(); }} />
                          <Item label="Hierarchy" onClick={() => { props.onInsertDiagram("hierarchy"); close(); }} />
                          <Item label="Timeline" onClick={() => { props.onInsertDiagram("timeline"); close(); }} />
                          <Item label="Process" onClick={() => { props.onInsertDiagram("process"); close(); }} />
                          <Item label="Cycle" onClick={() => { props.onInsertDiagram("cycle"); close(); }} />
                        </SubPanel>
                      )}
                    </div>

                    {/* Interactive Table Grid Picker (matching Screenshot #10) */}
                    <div className="relative" onMouseEnter={() => setSubMenu("table")}>
                      <Item
                        icon={<Grid className="w-3.5 h-3.5" />}
                        label="Table"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "table" ? null : "table")}
                      />
                      {subMenu === "table" && (
                        <SubPanel>
                          <div className="p-2.5 space-y-2">
                            <div className="grid grid-cols-5 gap-1">
                              {Array.from({ length: 25 }, (_, idx) => {
                                const r = Math.floor(idx / 5) + 1;
                                const c = (idx % 5) + 1;
                                const active = r <= tableHover[0] && c <= tableHover[1];
                                return (
                                  <button
                                    key={idx}
                                    onMouseEnter={() => setTableHover([r, c])}
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => { props.onInsertTable(r, c); close(); }}
                                    className={`w-6 h-5 rounded-xs border transition-colors ${
                                      active
                                        ? "bg-blue-500/25 border-blue-500"
                                        : "border-gray-200 dark:border-white/15"
                                    }`}
                                  />
                                );
                              })}
                            </div>
                            <div className="text-center text-[11px] font-medium text-gray-500">
                              {tableHover[0]} × {tableHover[1]} Table
                            </div>
                          </div>
                        </SubPanel>
                      )}
                    </div>

                    {/* Chart submenu */}
                    <div className="relative" onMouseEnter={() => setSubMenu("chart")}>
                      <Item
                        icon={<SlidersHorizontal className="w-3.5 h-3.5" />}
                        label="Chart"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "chart" ? null : "chart")}
                      />
                      {subMenu === "chart" && (
                        <SubPanel>
                          <Item label="Bar chart" onClick={() => { props.onInsertChart("bar"); close(); }} />
                          <Item label="Column chart" onClick={() => { props.onInsertChart("column"); close(); }} />
                          <Item label="Line chart" onClick={() => { props.onInsertChart("line"); close(); }} />
                          <Item label="Pie chart" onClick={() => { props.onInsertChart("pie"); close(); }} />
                        </SubPanel>
                      )}
                    </div>

                    {/* Line submenu */}
                    <div className="relative" onMouseEnter={() => setSubMenu("line")}>
                      <Item
                        icon={<Minus className="w-3.5 h-3.5" />}
                        label="Line"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "line" ? null : "line")}
                      />
                      {subMenu === "line" && (
                        <SubPanel>
                          <Item label="Line" onClick={() => { props.onAddShape("line"); close(); }} />
                          <Item label="Arrow" onClick={() => { props.onAddShape("arrow-right"); close(); }} />
                        </SubPanel>
                      )}
                    </div>

                    <Item icon={<Type className="w-3.5 h-3.5 font-bold" />} label="Word art" onClick={() => { props.onInsertWordArt(); close(); }} />
                    <Sep />
                    <Item icon={<Plus className="w-3.5 h-3.5" />} label="New slide" shortcut="Ctrl+M" onClick={() => { props.onAddSlide(); close(); }} />
                    <Item
                      icon={<Check className="w-3.5 h-3.5" />}
                      label="Slide numbers"
                      checked={props.showSlideNumbers}
                      onClick={() => { props.onToggleSlideNumbers(); close(); }}
                    />
                  </Panel>
                )}

                {/* FORMAT (matching all 15 Format menu screenshots!) */}
                {openMenu === "Format" && m === "Format" && (
                  <Panel>
                    {/* Text submenu */}
                    <div className="relative" onMouseEnter={() => setSubMenu("fmt-text")}>
                      <Item
                        icon={<Type className="w-3.5 h-3.5" />}
                        label="Text"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "fmt-text" ? null : "fmt-text")}
                      />
                      {subMenu === "fmt-text" && (
                        <SubPanel wide>
                          <Item label="Bold" shortcut="⌘B" onClick={() => { props.onFormatSelected({ bold: true }); close(); }} />
                          <Item label="Italic" shortcut="⌘I" onClick={() => { props.onFormatSelected({ italic: true }); close(); }} />
                          <Item label="Underline" shortcut="⌘U" onClick={() => { props.onFormatSelected({ underline: true }); close(); }} />
                          <Item label="Strike-through" shortcut="⌘⇧X" onClick={() => { props.onFormatSelected({ strike: true }); close(); }} />
                          <Sep />
                          <div className="px-3 py-1 text-[10px] font-semibold uppercase text-gray-400">Size &amp; Letter spacing</div>
                          <div className="flex flex-wrap gap-1 px-2.5 pb-1">
                            <button onMouseDown={(e) => e.preventDefault()} onClick={() => { props.onFormatSelected({ fontSizeDelta: 4 }); close(); }} className="px-2 py-1 rounded bg-gray-100 dark:bg-white/10 text-[11px]">Size +</button>
                            <button onMouseDown={(e) => e.preventDefault()} onClick={() => { props.onFormatSelected({ fontSizeDelta: -4 }); close(); }} className="px-2 py-1 rounded bg-gray-100 dark:bg-white/10 text-[11px]">Size −</button>
                            {[-1.5, 0, 3, 6].map((ls) => (
                              <button key={ls} onMouseDown={(e) => e.preventDefault()} onClick={() => { props.onFormatSelected({ letterSpacing: ls }); close(); }} className="px-2 py-1 rounded bg-gray-100 dark:bg-white/10 text-[11px]">{ls}px</button>
                            ))}
                          </div>
                          <div className="px-3 py-1 text-[10px] font-semibold uppercase text-gray-400">Text Colour</div>
                          <div className="flex flex-wrap gap-1 px-2.5 pb-1.5">
                            {["#000000", "#ffffff", "#f05a5b", "#1a73e8", "#15803d", "#eab308", "#7c3aed"].map((c) => (
                              <button key={c} onMouseDown={(e) => e.preventDefault()} onClick={() => { props.onFormatSelected({ color: c }); close(); }} className="w-5 h-5 rounded-full border border-gray-300" style={{ backgroundColor: c }} />
                            ))}
                          </div>
                          <div className="px-3 py-1 text-[10px] font-semibold uppercase text-gray-400">Highlight Colour</div>
                          <div className="flex flex-wrap gap-1 px-2.5 pb-1.5">
                            {["transparent", "#fff2cc", "#d9ead3", "#c9daf8", "#f4cccc", "#ffff00"].map((c) => (
                              <button key={c} onMouseDown={(e) => e.preventDefault()} onClick={() => { props.onFormatSelected({ highlightColor: c }); close(); }} className="w-5 h-5 rounded-full border border-gray-300 text-[9px]" style={{ backgroundColor: c === "transparent" ? "#fff" : c }}>{c === "transparent" ? "×" : ""}</button>
                            ))}
                          </div>
                          <div className="px-3 py-1 text-[10px] font-semibold uppercase text-gray-400">Capitalisation</div>
                          <div className="flex gap-1 px-2.5 pb-1">
                            <button onMouseDown={(e) => e.preventDefault()} onClick={() => { props.onFormatSelected({ capitalisation: "lower" }); close(); }} className="px-2 py-1 rounded bg-gray-100 dark:bg-white/10 text-[11px]">lower</button>
                            <button onMouseDown={(e) => e.preventDefault()} onClick={() => { props.onFormatSelected({ capitalisation: "upper" }); close(); }} className="px-2 py-1 rounded bg-gray-100 dark:bg-white/10 text-[11px]">UPPER</button>
                            <button onMouseDown={(e) => e.preventDefault()} onClick={() => { props.onFormatSelected({ capitalisation: "title" }); close(); }} className="px-2 py-1 rounded bg-gray-100 dark:bg-white/10 text-[11px]">Title</button>
                          </div>
                        </SubPanel>
                      )}
                    </div>

                    {/* Align and indent submenu */}
                    <div className="relative" onMouseEnter={() => setSubMenu("fmt-align")}>
                      <Item
                        icon={<SlidersHorizontal className="w-3.5 h-3.5" />}
                        label="Align and indent"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "fmt-align" ? null : "fmt-align")}
                      />
                      {subMenu === "fmt-align" && (
                        <SubPanel>
                          <Item label="Left" shortcut="⌘⇧L" onClick={() => { props.onFormatSelected({ align: "left" }); close(); }} />
                          <Item label="Centre" shortcut="⌘⇧E" onClick={() => { props.onFormatSelected({ align: "center" }); close(); }} />
                          <Item label="Right" shortcut="⌘⇧R" onClick={() => { props.onFormatSelected({ align: "right" }); close(); }} />
                          <Item label="Justified" shortcut="⌘⇧J" onClick={() => { props.onFormatSelected({ align: "justify" }); close(); }} />
                          <Sep />
                          <Item label="Vertical: Top" onClick={() => { props.onFormatSelected({ valign: "top" }); close(); }} />
                          <Item label="Vertical: Middle" onClick={() => { props.onFormatSelected({ valign: "middle" }); close(); }} />
                          <Item label="Vertical: Bottom" onClick={() => { props.onFormatSelected({ valign: "bottom" }); close(); }} />
                        </SubPanel>
                      )}
                    </div>

                    {/* Line & paragraph spacing */}
                    <div className="relative" onMouseEnter={() => setSubMenu("fmt-space")}>
                      <Item
                        label="Line & paragraph spacing"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "fmt-space" ? null : "fmt-space")}
                      />
                      {subMenu === "fmt-space" && (
                        <SubPanel>
                          <Item label="Single (1.0)" onClick={() => { props.onFormatSelected({ lineHeight: 1.0 }); close(); }} />
                          <Item label="1.15" onClick={() => { props.onFormatSelected({ lineHeight: 1.15 }); close(); }} />
                          <Item label="1.5" onClick={() => { props.onFormatSelected({ lineHeight: 1.5 }); close(); }} />
                          <Item label="Double (2.0)" onClick={() => { props.onFormatSelected({ lineHeight: 2.0 }); close(); }} />
                        </SubPanel>
                      )}
                    </div>

                    {/* Bullets and numbering */}
                    <div className="relative" onMouseEnter={() => setSubMenu("fmt-list")}>
                      <Item
                        label="Bullets and numbering"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "fmt-list" ? null : "fmt-list")}
                      />
                      {subMenu === "fmt-list" && (
                        <SubPanel>
                          <Item label="Bulleted list (•)" onClick={() => { props.onFormatSelected({ listStyle: "bullet" }); close(); }} />
                          <Item label="Numbered list (1. 2. 3.)" onClick={() => { props.onFormatSelected({ listStyle: "number" }); close(); }} />
                        </SubPanel>
                      )}
                    </div>

                    <Sep />

                    {/* Borders and lines */}
                    <div className="relative" onMouseEnter={() => setSubMenu("fmt-border")}>
                      <Item
                        icon={<Minus className="w-3.5 h-3.5" />}
                        label="Borders and lines"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "fmt-border" ? null : "fmt-border")}
                      />
                      {subMenu === "fmt-border" && (
                        <SubPanel wide>
                          <div className="px-3 py-1 text-[10px] font-semibold uppercase text-gray-400">Border Colour</div>
                          <div className="flex flex-wrap gap-1 px-2.5 pb-1.5">
                            {["transparent", "#000000", "#ffffff", "#f05a5b", "#1a73e8", "#15803d", "#eab308"].map((c) => (
                              <button key={c} onMouseDown={(e) => e.preventDefault()} onClick={() => { props.onFormatSelected({ borderColor: c, borderWidth: c === "transparent" ? 0 : 2 }); close(); }} className="w-5 h-5 rounded-full border border-gray-300 text-[9px]" style={{ backgroundColor: c === "transparent" ? "#fff" : c }}>{c === "transparent" ? "×" : ""}</button>
                            ))}
                          </div>
                          <div className="px-3 py-1 text-[10px] font-semibold uppercase text-gray-400">Border Weight</div>
                          <div className="flex flex-wrap gap-1 px-2.5 pb-1.5">
                            {[1, 2, 3, 4, 8].map((w) => (
                              <button key={w} onMouseDown={(e) => e.preventDefault()} onClick={() => { props.onFormatSelected({ borderWidth: w }); close(); }} className="px-2 py-1 rounded bg-gray-100 dark:bg-white/10 text-[11px]">{w}px</button>
                            ))}
                          </div>
                          <div className="px-3 py-1 text-[10px] font-semibold uppercase text-gray-400">Border Dash &amp; Type</div>
                          <div className="flex flex-wrap gap-1 px-2.5 pb-1.5">
                            {(["solid", "double", "dashed", "dotted"] as const).map((st) => (
                              <button key={st} onMouseDown={(e) => e.preventDefault()} onClick={() => { props.onFormatSelected({ borderStyle: st }); close(); }} className="px-2 py-1 rounded bg-gray-100 dark:bg-white/10 text-[11px] capitalize">{st}</button>
                            ))}
                          </div>
                          <div className="px-3 py-1 text-[10px] font-semibold uppercase text-gray-400">Border Decorations (Join / Cap)</div>
                          <div className="flex flex-wrap gap-1 px-2.5 pb-1">
                            <button onMouseDown={(e) => e.preventDefault()} onClick={() => { props.onFormatSelected({ borderRadius: 0 }); close(); }} className="px-2 py-1 rounded bg-gray-100 dark:bg-white/10 text-[11px]">Mitre / Square</button>
                            <button onMouseDown={(e) => e.preventDefault()} onClick={() => { props.onFormatSelected({ borderRadius: 6 }); close(); }} className="px-2 py-1 rounded bg-gray-100 dark:bg-white/10 text-[11px]">Bevel</button>
                            <button onMouseDown={(e) => e.preventDefault()} onClick={() => { props.onFormatSelected({ borderRadius: 16 }); close(); }} className="px-2 py-1 rounded bg-gray-100 dark:bg-white/10 text-[11px]">Round join</button>
                          </div>
                        </SubPanel>
                      )}
                    </div>

                    <Sep />
                    <Item icon={<Wand2 className="w-3.5 h-3.5" />} label="Format options (Theme & BG)" onClick={() => { props.onOpenPanel("transform"); close(); }} />
                    <Item label="Clear formatting" shortcut="⌘\" onClick={() => { props.onFormatSelected({ clearFormatting: true }); close(); }} />
                  </Panel>
                )}

                {/* SLIDE (matching all 3 Slide menu screenshots!) */}
                {openMenu === "Slide" && m === "Slide" && (
                  <Panel>
                    <Item icon={<Plus className="w-3.5 h-3.5" />} label="New slide" shortcut="Ctrl+M" onClick={() => { props.onAddSlide(); close(); }} />
                    <div className="relative" onMouseEnter={() => setSubMenu("create-slide")}>
                      <Item
                        icon={<Wand2 className="w-3.5 h-3.5 text-amber-500" />}
                        label="Create a slide"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "create-slide" ? null : "create-slide")}
                      />
                      {subMenu === "create-slide" && (
                        <SubPanel>
                          <Item label="Create an editable slide (Notes)" onClick={() => { props.onImportNotes(); close(); }} />
                          <Item label="Create a slide image" onClick={() => { props.onOpenPanel("image"); close(); }} />
                        </SubPanel>
                      )}
                    </div>
                    <Sep />
                    <Item icon={<Copy className="w-3.5 h-3.5" />} label="Duplicate slide" onClick={() => { props.onDuplicateSlide(); close(); }} />
                    <Item icon={<Trash2 className="w-3.5 h-3.5 text-red-500" />} label="Delete slide" onClick={() => { props.onDeleteSlide(); close(); }} />
                    <Item icon={<Eye className="w-3.5 h-3.5" />} label="Skip slide" checked={props.currentSlideSkipped} onClick={() => { props.onToggleSkipSlide(); close(); }} />

                    {/* Move slide submenu */}
                    <div className="relative" onMouseEnter={() => setSubMenu("move-slide")}>
                      <Item
                        label="Move slide"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "move-slide" ? null : "move-slide")}
                      />
                      {subMenu === "move-slide" && (
                        <SubPanel>
                          <Item label="Move slide up" onClick={() => { props.onMoveSlide(-1); close(); }} />
                          <Item label="Move slide down" onClick={() => { props.onMoveSlide(1); close(); }} />
                          <Sep />
                          <Item label="Move to beginning" onClick={() => { props.onMoveSlide("top"); close(); }} />
                          <Item label="Move to end" onClick={() => { props.onMoveSlide("bottom"); close(); }} />
                        </SubPanel>
                      )}
                    </div>

                    <Sep />
                    <Item label="Change background" onClick={() => { props.onOpenPanel("transform"); close(); }} />

                    {/* Apply layout visual grid submenu (Screenshot #3!) */}
                    <div className="relative" onMouseEnter={() => setSubMenu("apply-layout")}>
                      <Item
                        icon={<Grid className="w-3.5 h-3.5" />}
                        label="Apply layout"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "apply-layout" ? null : "apply-layout")}
                      />
                      {subMenu === "apply-layout" && (
                        <SubPanel wide>
                          <div className="grid grid-cols-2 gap-1.5 p-2">
                            {[
                              { id: "title", label: "Title slide" },
                              { id: "section", label: "Section header" },
                              { id: "title-body", label: "Title and body" },
                              { id: "two-col", label: "Two columns" },
                              { id: "title-only", label: "Title only" },
                              { id: "main-point", label: "Main point" },
                              { id: "big-number", label: "Big number" },
                              { id: "blank", label: "Blank" },
                            ].map((lay) => (
                              <button
                                key={lay.id}
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => { props.onApplyLayout(lay.id); close(); }}
                                className="p-2 rounded-lg border border-gray-200 dark:border-white/15 hover:border-blue-500 hover:bg-blue-50/50 dark:hover:bg-blue-500/15 text-left text-[11px] font-medium"
                              >
                                {lay.label}
                              </button>
                            ))}
                          </div>
                        </SubPanel>
                      )}
                    </div>

                    <Item label="Transition" onClick={() => { props.onOpenPanel("transform"); close(); }} />
                    <Sep />
                    <Item label="Edit theme" onClick={() => { props.onOpenPanel("transform"); close(); }} />
                    <Item label="Change theme" onClick={() => { props.onOpenPanel("transform"); close(); }} />
                  </Panel>
                )}

                {/* ARRANGE (matching Screenshots #4, #5, #6: Order, Centre on page, Rotate!) */}
                {openMenu === "Arrange" && m === "Arrange" && (
                  <Panel>
                    <div className="relative" onMouseEnter={() => setSubMenu("arr-order")}>
                      <Item
                        icon={<Layers className="w-3.5 h-3.5" />}
                        label="Order"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "arr-order" ? null : "arr-order")}
                      />
                      {subMenu === "arr-order" && (
                        <SubPanel>
                          <Item label="Bring to front" shortcut="⌘⇧↑" onClick={() => { props.onBringToFront(); close(); }} />
                          <Item label="Bring forward" shortcut="⌘↑" onClick={() => { props.onBringForward(); close(); }} />
                          <Item label="Send backwards" shortcut="⌘↓" onClick={() => { props.onSendBackward(); close(); }} />
                          <Item label="Send to back" shortcut="⌘⇧↓" onClick={() => { props.onSendToBack(); close(); }} />
                        </SubPanel>
                      )}
                    </div>

                    <div className="relative" onMouseEnter={() => setSubMenu("arr-center")}>
                      <Item
                        label="Centre on page"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "arr-center" ? null : "arr-center")}
                      />
                      {subMenu === "arr-center" && (
                        <SubPanel>
                          <Item label="Horizontally" onClick={() => { props.onCenterOnPage("h"); close(); }} />
                          <Item label="Vertically" onClick={() => { props.onCenterOnPage("v"); close(); }} />
                        </SubPanel>
                      )}
                    </div>

                    <div className="relative" onMouseEnter={() => setSubMenu("arr-rotate")}>
                      <Item
                        label="Rotate"
                        trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
                        onClick={() => setSubMenu(subMenu === "arr-rotate" ? null : "arr-rotate")}
                      />
                      {subMenu === "arr-rotate" && (
                        <SubPanel wide>
                          <Item label="Rotate clockwise by 90°" onClick={() => { props.onRotateSelected("cw"); close(); }} />
                          <Item label="Rotate anticlockwise by 90°" onClick={() => { props.onRotateSelected("ccw"); close(); }} />
                          <Sep />
                          <Item label="Flip horizontally" onClick={() => { props.onRotateSelected("flipH"); close(); }} />
                          <Item label="Flip vertically" onClick={() => { props.onRotateSelected("flipV"); close(); }} />
                        </SubPanel>
                      )}
                    </div>
                  </Panel>
                )}

                {/* TOOLS (matching Screenshot #7: Spelling, Dictate speaker notes, Notes -> Slides!) */}
                {openMenu === "Tools" && m === "Tools" && (
                  <Panel>
                    <Item icon={<Check className="w-3.5 h-3.5" />} label={props.spellCheckEnabled ? "Turn spell check off" : "Turn spell check on"} checked={props.spellCheckEnabled} shortcut="⌘⌥X" onClick={() => { props.onToggleSpellCheck(); close(); }} />
                    <Sep />
                    <Item
                      icon={<Wand2 className="w-3.5 h-3.5 text-blue-600" />}
                      label={props.isDictatingNotes ? "Stop dictating speaker notes" : "Dictate speaker notes"}
                      shortcut="⌘⇧S"
                      onClick={() => { props.onToggleDictateNotes(); close(); }}
                    />
                    <Item icon={<Bot className="w-3.5 h-3.5 text-purple-600" />} label="Paste Notes → Generate Slides" onClick={() => { props.onImportNotes(); close(); }} />
                    <Item icon={<Upload className="w-3.5 h-3.5" />} label="Upload Slide Media" onClick={() => { props.onOpenPanel("uploads"); close(); }} />
                  </Panel>
                )}

                {/* EXTENSIONS */}
                {openMenu === "Extensions" && m === "Extensions" && (
                  <Panel>
                    <Item icon={<Bot className="w-3.5 h-3.5 text-amber-500" />} label="Help me visualise (Add-on)" onClick={() => { props.onOpenPanel("image"); close(); }} />
                    <Item icon={<SlidersHorizontal className="w-3.5 h-3.5" />} label="Theme & Transition Studio" onClick={() => { props.onOpenPanel("transform"); close(); }} />
                  </Panel>
                )}

                {/* HELP */}
                {openMenu === "Help" && m === "Help" && (
                  <Panel>
                    <Item icon={<Keyboard className="w-3.5 h-3.5" />} label="Keyboard shortcuts" shortcut="⌘/" onClick={() => { props.onOpenShortcuts(); close(); }} />
                    <Item icon={<HelpCircle className="w-3.5 h-3.5" />} label="Slides Maker help" onClick={() => { props.onOpenShortcuts(); close(); }} />
                  </Panel>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Slideshow & Export moved to top tabs pill */}
    </nav>
  );
}

function Panel({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute left-0 top-full mt-1 w-60 rounded-xl bg-white dark:bg-[#252628] shadow-xl border border-gray-200 dark:border-white/10 py-1.5 z-[90] text-xs">
      {children}
    </div>
  );
}

function SubPanel({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <div
      className={`absolute left-full top-0 ml-0.5 ${
        wide ? "w-64" : "w-48"
      } rounded-xl bg-white dark:bg-[#252628] shadow-xl border border-gray-200 dark:border-white/10 py-1.5 z-[95] text-xs`}
    >
      {children}
    </div>
  );
}

function Sep() {
  return <div className="my-1 border-t border-gray-100 dark:border-white/10" />;
}

function Item({
  icon,
  label,
  shortcut,
  checked,
  trailing,
  onClick,
}: {
  icon?: React.ReactNode;
  label: string;
  shortcut?: string;
  checked?: boolean;
  trailing?: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className="w-full flex items-center justify-between gap-2 px-3 py-1.5 hover:bg-gray-100 dark:hover:bg-white/10 text-left"
    >
      <span className="flex items-center gap-2 min-w-0">
        {icon && <span className="text-gray-500 dark:text-gray-400 shrink-0">{icon}</span>}
        <span className="truncate">{label}</span>
      </span>
      <span className="flex items-center gap-1 shrink-0">
        {checked && <Check className="w-3.5 h-3.5 text-blue-600" />}
        {shortcut && <span className="text-[11px] text-gray-400">{shortcut}</span>}
        {trailing}
      </span>
    </button>
  );
}
