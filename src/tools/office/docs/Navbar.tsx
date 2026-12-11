"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  BoldIcon,
  FileJsonIcon,
  FilePlusIcon,
  FileTextIcon,
  GlobeIcon,
  ItalicIcon,
  PrinterIcon,
  Redo2Icon,
  RemoveFormattingIcon,
  StrikethroughIcon,
  UnderlineIcon,
  Undo2Icon,
  CheckCircle2,
  Download,
  Upload,
  LayoutTemplate,
  Table as TableIcon,
  Copy,
  Trash2,
  History,
  Info,
  SlidersHorizontal,
  Search,
  Scissors,
  Clipboard,
  CheckSquare,
  Eye,
  Pencil,
  Ruler,
  Sigma,
  Maximize2,
  PanelLeft,
  Image as ImageIcon,
  Link2,
  Minus,
  MessageSquarePlus,
  Bot,
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  BookOpen,
  Quote,
  Hash,
  Keyboard,
  HelpCircle,
  Puzzle,
  Check,
  Calendar,
  FileCode2,
  SeparatorHorizontal,
  Smile,
} from "lucide-react";
import { useDocsEditorStore } from "./store";
import { downloadBlob } from "@/lib/utils";

interface DocsNavbarProps {
  title: string;
  onTitleChange: (title: string) => void;
  onRenameClick?: () => void;
  onNewDocument: () => void;
  onMakeCopy: () => void;
  onDeleteCurrent: () => void;
  onOpenTemplates: () => void;
  onExportDocx: () => void;
  onImportDocx: (file: File) => void;
  savedLabel: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const DocsNavbar = ({
  title,
  onTitleChange,
  onRenameClick,
  onNewDocument,
  onMakeCopy,
  onDeleteCurrent,
  onOpenTemplates,
  onExportDocx,
  onImportDocx,
  savedLabel,
}: DocsNavbarProps) => {
  const {
    editor,
    mode,
    setMode,
    showOutline,
    setShowOutline,
    showRuler,
    setShowRuler,
    showEquationBar,
    setShowEquationBar,
    pageless,
    setPageless,
    orientation,
    setOrientation,
    showHeaderFooter,
    setShowHeaderFooter,
    showPageNumbers,
    setShowPageNumbers,
    showLineNumbers,
    setShowLineNumbers,
    isFullscreen,
    setIsFullscreen,
    isDictating,
    setIsDictating,
    isReadingAloud,
    setIsReadingAloud,
    addVersion,
    setActiveModal,
    setPendingSelection,
  } = useDocsEditorStore();

  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const navRef = useRef<HTMLDivElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setOpenMenu(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const close = () => setOpenMenu(null);

  const insertTable = (rows: number, cols: number) => {
    editor?.chain().focus().insertTable({ rows, cols, withHeaderRow: true }).run();
    close();
  };

  const toggleVoiceTyping = () => {
    close();
    if (typeof window === "undefined") return;
    if (isDictating && recRef.current) {
      recRef.current.stop();
      setIsDictating(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      alert("Voice typing requires Chrome or Edge.");
      return;
    }
    const rec = new Rec();
    rec.lang = "en-GH";
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (event) => {
      const last = event.results[event.results.length - 1];
      const text = last?.[0]?.transcript;
      if (text) editor?.chain().focus().insertContent(`${text} `).run();
    };
    rec.onend = () => setIsDictating(false);
    rec.onerror = () => setIsDictating(false);
    recRef.current = rec;
    setIsDictating(true);
    rec.start();
  };

  const toggleReadAloud = () => {
    close();
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (isReadingAloud) {
      window.speechSynthesis.cancel();
      setIsReadingAloud(false);
      return;
    }
    const text = editor?.getText().trim();
    if (!text) return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.onend = () => setIsReadingAloud(false);
    utt.onerror = () => setIsReadingAloud(false);
    setIsReadingAloud(true);
    window.speechSynthesis.speak(utt);
  };

  const transformCase = (kind: "upper" | "lower" | "title") => {
    if (!editor) return;
    const { from, to } = editor.state.selection;
    const selected = editor.state.doc.textBetween(from, to, " ");
    if (!selected) return;
    const converted =
      kind === "upper"
        ? selected.toUpperCase()
        : kind === "lower"
        ? selected.toLowerCase()
        : selected.replace(/\b\w/g, (c) => c.toUpperCase());
    editor.chain().focus().insertContentAt({ from, to }, converted).run();
    close();
  };

  const polishAcademicSelection = () => {
    if (!editor) return;
    const { from, to } = editor.state.selection;
    const selected = editor.state.doc.textBetween(from, to, " ");
    const target = selected || editor.getText();
    if (!target.trim()) return;
    const polished = target
      .replace(/\ba lot of\b/gi, "a substantial number of")
      .replace(/\bdon't\b/gi, "do not")
      .replace(/\bcan't\b/gi, "are unable to")
      .replace(/\bwon't\b/gi, "will not")
      .replace(/\breally\b/gi, "significantly")
      .replace(/\bgood\b/gi, "effective")
      .replace(/\bshows\b/gi, "demonstrates");
    if (selected) {
      editor.chain().focus().insertContentAt({ from, to }, polished).run();
    } else {
      editor.chain().focus().insertContent(`<p><em>[AI Academic Polish]</em> ${polished}</p>`).run();
    }
    close();
  };

  const insertSummary = () => {
    if (!editor) return;
    const sentences = editor.getText().split(/(?<=[.!?])\s+/).filter(Boolean);
    const summary = sentences.slice(0, 2).join(" ") || "Add content to generate a summary.";
    editor.chain().focus().insertContent(`<blockquote><strong>Document Summary:</strong> ${summary}</blockquote>`).run();
    close();
  };

  const menuList = [
    "File",
    "Edit",
    "View",
    "Insert",
    "Format",
    "Tools",
    "Hello AI",
    "Extensions",
    "Help",
  ] as const;

  return (
    <nav ref={navRef} className="relative z-40 flex items-center justify-between gap-3 print:hidden">
      <div className="flex gap-2.5 items-center min-w-0">
        <div className="flex flex-col min-w-0">
          {(isDictating || isReadingAloud) && (
            <div className="flex items-center gap-2 mb-1">
              {isDictating && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-red-100 text-red-700 animate-pulse">
                  <Mic className="w-3 h-3" /> Listening...
                </span>
              )}
              {isReadingAloud && (
                <button
                  onClick={toggleReadAloud}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-100 text-blue-700"
                >
                  <VolumeX className="w-3 h-3" /> Stop Audio
                </button>
              )}
            </div>
          )}

          {/* All 9 Google Docs Menus */}
          <div className="flex flex-wrap items-center gap-0.5 text-[12.5px] relative">
            {menuList.map((m) => (
              <div key={m} className="relative">
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setOpenMenu(openMenu === m ? null : m)}
                  className={`py-0.5 px-2 rounded-sm  ${
                    openMenu === m
                      ? "bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300"
                      : "hover:bg-gray-200/70 dark:hover:bg-white/10"
                  }`}
                >
                  {m}
                </button>

                {/* 1. FILE */}
                {openMenu === "File" && m === "File" && (
                  <MenuPanel>
                    <MenuItem icon={<FilePlusIcon className="w-3.5 h-3.5" />} label="New document" onClick={() => { onNewDocument(); close(); }} />
                    <MenuItem icon={<LayoutTemplate className="w-3.5 h-3.5" />} label="From template gallery" onClick={() => { onOpenTemplates(); close(); }} />
                    <label className="w-full flex items-center justify-between gap-2 px-3 py-1.5 hover:bg-gray-100 dark:hover:bg-white/10 cursor-pointer">
                      <span className="flex items-center gap-2"><Upload className="w-3.5 h-3.5 text-gray-500" /><span>Open (.docx)</span></span>
                      <span className="text-[11px] text-gray-400">⌘O</span>
                      <input type="file" accept=".docx" className="hidden" onChange={(e) => { if (e.target.files?.[0]) onImportDocx(e.target.files[0]); close(); }} />
                    </label>
                    <MenuItem icon={<Copy className="w-3.5 h-3.5" />} label="Make a copy" onClick={() => { onMakeCopy(); close(); }} />
                    <MenuSep />
                    <MenuLabel text="Download" />
                    <MenuItem icon={<Download className="w-3.5 h-3.5 text-blue-600" />} label="Microsoft Word (.docx)" onClick={() => { onExportDocx(); close(); }} />
                    <MenuItem icon={<PrinterIcon className="w-3.5 h-3.5 text-red-500" />} label="PDF Document (.pdf)" onClick={() => { window.print(); close(); }} />
                    <MenuItem icon={<GlobeIcon className="w-3.5 h-3.5" />} label="Web Page (.html)" onClick={() => { if (editor) downloadBlob(new Blob([editor.getHTML()], { type: "text/html" }), `${title}.html`); close(); }} />
                    <MenuItem icon={<FileTextIcon className="w-3.5 h-3.5" />} label="Plain Text (.txt)" onClick={() => { if (editor) downloadBlob(new Blob([editor.getText()], { type: "text/plain" }), `${title}.txt`); close(); }} />
                    <MenuItem icon={<FileJsonIcon className="w-3.5 h-3.5" />} label="JSON (.json)" onClick={() => { if (editor) downloadBlob(new Blob([JSON.stringify(editor.getJSON(), null, 2)], { type: "application/json" }), `${title}.json`); close(); }} />
                    <MenuSep />
                    <MenuItem icon={<Pencil className="w-3.5 h-3.5" />} label="Rename" onClick={() => { close(); onRenameClick?.(); }} />
                    <MenuItem icon={<Trash2 className="w-3.5 h-3.5 text-red-500" />} label="Move to bin" onClick={() => { onDeleteCurrent(); close(); }} />
                    <MenuSep />
                    <MenuItem
                      icon={<History className="w-3.5 h-3.5" />}
                      label="Version history"
                      onClick={() => {
                        if (editor) addVersion("Manual snapshot", editor.getHTML());
                        setActiveModal("versionHistory");
                        close();
                      }}
                    />
                    <MenuItem icon={<Info className="w-3.5 h-3.5" />} label="Details" onClick={() => { setActiveModal("details"); close(); }} />
                    <MenuItem icon={<SlidersHorizontal className="w-3.5 h-3.5" />} label="Page setup" onClick={() => { setActiveModal("pageSetup"); close(); }} />
                    <MenuItem icon={<PrinterIcon className="w-3.5 h-3.5" />} label="Print" shortcut="⌘P" onClick={() => { window.print(); close(); }} />
                  </MenuPanel>
                )}

                {/* 2. EDIT */}
                {openMenu === "Edit" && m === "Edit" && (
                  <MenuPanel>
                    <MenuItem icon={<Undo2Icon className="w-3.5 h-3.5" />} label="Undo" shortcut="⌘Z" onClick={() => { editor?.chain().focus().undo().run(); close(); }} />
                    <MenuItem icon={<Redo2Icon className="w-3.5 h-3.5" />} label="Redo" shortcut="⌘Y" onClick={() => { editor?.chain().focus().redo().run(); close(); }} />
                    <MenuSep />
                    <MenuItem icon={<Scissors className="w-3.5 h-3.5" />} label="Cut" shortcut="⌘X" onClick={() => { document.execCommand("cut"); close(); }} />
                    <MenuItem icon={<Copy className="w-3.5 h-3.5" />} label="Copy" shortcut="⌘C" onClick={() => { document.execCommand("copy"); close(); }} />
                    <MenuItem
                      icon={<Clipboard className="w-3.5 h-3.5" />}
                      label="Paste plain text"
                      shortcut="⌘⇧V"
                      onClick={async () => {
                        try {
                          const txt = await navigator.clipboard.readText();
                          if (txt) editor?.chain().focus().insertContent(txt).run();
                        } catch {
                          // fallback
                        }
                        close();
                      }}
                    />
                    <MenuSep />
                    <MenuItem icon={<CheckSquare className="w-3.5 h-3.5" />} label="Select all" shortcut="⌘A" onClick={() => { editor?.chain().focus().selectAll().run(); close(); }} />
                    <MenuItem icon={<Trash2 className="w-3.5 h-3.5" />} label="Delete selection" onClick={() => { editor?.chain().focus().deleteSelection().run(); close(); }} />
                    <MenuSep />
                    <MenuItem icon={<Search className="w-3.5 h-3.5" />} label="Find and replace" shortcut="⌘H" onClick={() => { setActiveModal("find"); close(); }} />
                  </MenuPanel>
                )}

                {/* 3. VIEW */}
                {openMenu === "View" && m === "View" && (
                  <MenuPanel>
                    <MenuItem
                      icon={mode === "editing" ? <Pencil className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      label={`Mode: ${mode === "editing" ? "Editing (switch to Viewing)" : "Viewing (switch to Editing)"}`}
                      onClick={() => { setMode(mode === "editing" ? "viewing" : "editing"); close(); }}
                    />
                    <MenuItem
                      icon={<PanelLeft className="w-3.5 h-3.5" />}
                      label="Show document outline"
                      checked={showOutline}
                      onClick={() => { setShowOutline(!showOutline); close(); }}
                    />
                    <MenuSep />
                    <MenuItem
                      icon={<FileTextIcon className="w-3.5 h-3.5" />}
                      label="Show print layout"
                      checked={!pageless}
                      onClick={() => { setPageless(!pageless); close(); }}
                    />
                    <MenuItem
                      icon={<Ruler className="w-3.5 h-3.5" />}
                      label="Show ruler"
                      checked={showRuler}
                      onClick={() => { setShowRuler(!showRuler); close(); }}
                    />
                    <MenuItem
                      icon={<Sigma className="w-3.5 h-3.5" />}
                      label="Show equation toolbar"
                      checked={showEquationBar}
                      onClick={() => { setShowEquationBar(!showEquationBar); close(); }}
                    />
                    <MenuSep />
                    <MenuItem
                      icon={<Maximize2 className="w-3.5 h-3.5" />}
                      label={isFullscreen ? "Exit full screen" : "Full screen"}
                      onClick={() => { setIsFullscreen(!isFullscreen); close(); }}
                    />
                  </MenuPanel>
                )}

                {/* 4. INSERT */}
                {openMenu === "Insert" && m === "Insert" && (
                  <MenuPanel>
                    <MenuItem
                      icon={<ImageIcon className="w-3.5 h-3.5" />}
                      label="Image (Upload)"
                      onClick={() => {
                        close();
                        const input = document.createElement("input");
                        input.type = "file";
                        input.accept = "image/*";
                        input.onchange = (e) => {
                          const f = (e.target as HTMLInputElement).files?.[0];
                          if (f) {
                            const r = new FileReader();
                            r.onload = () => typeof r.result === "string" && editor?.chain().focus().setImage({ src: r.result }).run();
                            r.readAsDataURL(f);
                          }
                        };
                        input.click();
                      }}
                    />
                    <MenuLabel text="Table" />
                    <div className="flex gap-1 px-3 py-1">
                      {[[2, 2], [3, 3], [4, 4], [4, 6]].map(([r, c]) => (
                        <button
                          key={`${r}x${c}`}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => insertTable(r, c)}
                          className="px-2 py-1 rounded bg-gray-100 dark:bg-white/10 hover:bg-blue-100 text-[11px] font-medium"
                        >
                          {r}×{c}
                        </button>
                      ))}
                    </div>
                    {editor?.isActive("table") && (
                      <>
                        <MenuItem icon={<TableIcon className="w-3.5 h-3.5" />} label="+ Add row below" onClick={() => { editor.chain().focus().addRowAfter().run(); close(); }} />
                        <MenuItem icon={<TableIcon className="w-3.5 h-3.5" />} label="+ Add column right" onClick={() => { editor.chain().focus().addColumnAfter().run(); close(); }} />
                        <MenuItem icon={<TableIcon className="w-3.5 h-3.5 text-red-500" />} label="Delete table" onClick={() => { editor.chain().focus().deleteTable().run(); close(); }} />
                      </>
                    )}
                    <MenuSep />
                    <MenuLabel text="Building blocks & Smart chips" />
                    <MenuItem
                      icon={<FileCode2 className="w-3.5 h-3.5" />}
                      label="Lab Report Header block"
                      onClick={() => {
                        editor?.chain().focus().insertContent(`<p><strong>Course:</strong> BIO 102 &nbsp;|&nbsp; <strong>Student:</strong> Your Name &nbsp;|&nbsp; <strong>Index No.:</strong> 20948112 &nbsp;|&nbsp; <strong>Date:</strong> ${new Date().toLocaleDateString("en-GB")}</p><hr/>`).run();
                        close();
                      }}
                    />
                    <MenuItem
                      icon={<Calendar className="w-3.5 h-3.5" />}
                      label="Today's Date chip"
                      onClick={() => {
                        editor?.chain().focus().insertContent(`<strong>[${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}]</strong> `).run();
                        close();
                      }}
                    />
                    <MenuSep />
                    <MenuItem
                      icon={<Link2 className="w-3.5 h-3.5" />}
                      label="Link"
                      shortcut="⌘K"
                      onClick={() => {
                        const selection = editor?.state.selection;
                        setPendingSelection(selection ? { from: selection.from, to: selection.to } : null);
                        setActiveModal("link");
                        close();
                      }}
                    />
                    <MenuItem icon={<Smile className="w-3.5 h-3.5" />} label="Special characters & Symbols" onClick={() => { setActiveModal("symbols"); close(); }} />
                    <MenuItem icon={<Sigma className="w-3.5 h-3.5" />} label="Equation" onClick={() => { setShowEquationBar(true); close(); }} />
                    <MenuItem icon={<Minus className="w-3.5 h-3.5" />} label="Horizontal line" onClick={() => { editor?.chain().focus().setHorizontalRule().run(); close(); }} />
                    <MenuItem
                      icon={<SeparatorHorizontal className="w-3.5 h-3.5" />}
                      label="Page break"
                      onClick={() => {
                        editor?.chain().focus().insertContent('<hr style="page-break-after: always; border-top: 2px dashed #93c5fd;" /><p></p>').run();
                        close();
                      }}
                    />
                    <MenuItem icon={<FileTextIcon className="w-3.5 h-3.5" />} label="Headers & footers" checked={showHeaderFooter} onClick={() => { setShowHeaderFooter(!showHeaderFooter); close(); }} />
                    <MenuItem
                      icon={<MessageSquarePlus className="w-3.5 h-3.5" />}
                      label="Comment"
                      shortcut="⌘⌥M"
                      onClick={() => {
                        setActiveModal("comment");
                        close();
                      }}
                    />
                  </MenuPanel>
                )}

                {/* 5. FORMAT */}
                {openMenu === "Format" && m === "Format" && (
                  <MenuPanel>
                    <MenuItem icon={<BoldIcon className="w-3.5 h-3.5" />} label="Bold" shortcut="⌘B" onClick={() => { editor?.chain().focus().toggleBold().run(); close(); }} />
                    <MenuItem icon={<ItalicIcon className="w-3.5 h-3.5" />} label="Italic" shortcut="⌘I" onClick={() => { editor?.chain().focus().toggleItalic().run(); close(); }} />
                    <MenuItem icon={<UnderlineIcon className="w-3.5 h-3.5" />} label="Underline" shortcut="⌘U" onClick={() => { editor?.chain().focus().toggleUnderline().run(); close(); }} />
                    <MenuItem icon={<StrikethroughIcon className="w-3.5 h-3.5" />} label="Strikethrough" onClick={() => { editor?.chain().focus().toggleStrike().run(); close(); }} />
                    <MenuSep />
                    <MenuLabel text="Capitalization" />
                    <div className="flex gap-1 px-3 py-1">
                      <button onMouseDown={(e) => e.preventDefault()} onClick={() => transformCase("upper")} className="px-2 py-1 rounded bg-gray-100 dark:bg-white/10 text-[11px]">UPPER</button>
                      <button onMouseDown={(e) => e.preventDefault()} onClick={() => transformCase("lower")} className="px-2 py-1 rounded bg-gray-100 dark:bg-white/10 text-[11px]">lower</button>
                      <button onMouseDown={(e) => e.preventDefault()} onClick={() => transformCase("title")} className="px-2 py-1 rounded bg-gray-100 dark:bg-white/10 text-[11px]">Title</button>
                    </div>
                    <MenuSep />
                    <MenuItem icon={<FileTextIcon className="w-3.5 h-3.5" />} label="Headers and footers" checked={showHeaderFooter} onClick={() => { setShowHeaderFooter(!showHeaderFooter); close(); }} />
                    <MenuItem icon={<Hash className="w-3.5 h-3.5" />} label="Page numbers" checked={showPageNumbers} onClick={() => { setShowPageNumbers(!showPageNumbers); close(); }} />
                    <MenuItem
                      icon={<SlidersHorizontal className="w-3.5 h-3.5" />}
                      label={`Orientation: ${orientation === "portrait" ? "Portrait → Landscape" : "Landscape → Portrait"}`}
                      onClick={() => { setOrientation(orientation === "portrait" ? "landscape" : "portrait"); close(); }}
                    />
                    <MenuItem
                      icon={<Maximize2 className="w-3.5 h-3.5" />}
                      label={pageless ? "Switch to paged format" : "Switch to pageless format"}
                      onClick={() => { setPageless(!pageless); close(); }}
                    />
                    <MenuSep />
                    <MenuItem icon={<RemoveFormattingIcon className="w-3.5 h-3.5" />} label="Clear formatting" shortcut="⌘Space" onClick={() => { editor?.chain().focus().unsetAllMarks().run(); close(); }} />
                  </MenuPanel>
                )}

                {/* 6. TOOLS */}
                {openMenu === "Tools" && m === "Tools" && (
                  <MenuPanel>
                    <MenuItem
                      icon={<Check className="w-3.5 h-3.5" />}
                      label="Toggle browser spellcheck"
                      onClick={() => {
                        const cur = editor?.view.dom.getAttribute("spellcheck");
                        editor?.view.dom.setAttribute("spellcheck", cur === "false" ? "true" : "false");
                        close();
                      }}
                    />
                    <MenuItem icon={<FileTextIcon className="w-3.5 h-3.5" />} label="Word count" onClick={() => { setActiveModal("wordCount"); close(); }} />
                    <MenuItem icon={<Quote className="w-3.5 h-3.5" />} label="Citations (APA / MLA / IEEE)" onClick={() => { setActiveModal("citations"); close(); }} />
                    <MenuItem icon={<Hash className="w-3.5 h-3.5" />} label="Line numbers" checked={showLineNumbers} onClick={() => { setShowLineNumbers(!showLineNumbers); close(); }} />
                    <MenuSep />
                    <MenuItem
                      icon={isDictating ? <MicOff className="w-3.5 h-3.5 text-red-500" /> : <Mic className="w-3.5 h-3.5" />}
                      label={isDictating ? "Stop voice typing" : "Voice typing"}
                      shortcut="⌘⇧S"
                      onClick={toggleVoiceTyping}
                    />
                    <MenuItem
                      icon={isReadingAloud ? <VolumeX className="w-3.5 h-3.5 text-red-500" /> : <Volume2 className="w-3.5 h-3.5" />}
                      label={isReadingAloud ? "Stop listening" : "Listen to this document"}
                      onClick={toggleReadAloud}
                    />
                  </MenuPanel>
                )}

                {/* 7. HELLO AI (matches Gemini menu in Screenshot #8) */}
                {openMenu === "Hello AI" && m === "Hello AI" && (
                  <MenuPanel>
                    <MenuItem icon={<FilePlusIcon className="w-3.5 h-3.5 text-blue-600" />} label="Create a new doc" onClick={() => { onNewDocument(); close(); }} />
                    <MenuItem
                      icon={<Bot className="w-3.5 h-3.5 text-purple-600" />}
                      label="Insert academic essay outline"
                      onClick={() => {
                        editor?.chain().focus().insertContent("<h1>Essay Title</h1><h2>1. Introduction &amp; Thesis</h2><p>Introduce the context and state your thesis clearly.</p><h2>2. Literature &amp; Key Arguments</h2><ul><li>Argument 1 with supporting evidence</li><li>Argument 2 with Ghanaian context</li></ul><h2>3. Conclusion</h2><p>Summarize findings and recommendations.</p>").run();
                        close();
                      }}
                    />
                    <MenuItem icon={<Bot className="w-3.5 h-3.5 text-teal-600" />} label="Refine text (Academic tone)" onClick={polishAcademicSelection} />
                    <MenuSep />
                    <MenuItem icon={<Volume2 className="w-3.5 h-3.5" />} label="Listen to this tab" onClick={toggleReadAloud} />
                    <MenuItem icon={<BookOpen className="w-3.5 h-3.5" />} label="Insert document summary" onClick={insertSummary} />
                  </MenuPanel>
                )}

                {/* 8. EXTENSIONS */}
                {openMenu === "Extensions" && m === "Extensions" && (
                  <MenuPanel>
                    <MenuItem icon={<Puzzle className="w-3.5 h-3.5 text-blue-600" />} label="Ghana Student Templates" onClick={() => { onOpenTemplates(); close(); }} />
                    <MenuItem icon={<Quote className="w-3.5 h-3.5 text-teal-600" />} label="Quick Citation Inserter" onClick={() => { setActiveModal("citations"); close(); }} />
                    <MenuItem icon={<Sigma className="w-3.5 h-3.5 text-orange-600" />} label="Math Equation Ribbon" onClick={() => { setShowEquationBar(true); close(); }} />
                  </MenuPanel>
                )}

                {/* 9. HELP */}
                {openMenu === "Help" && m === "Help" && (
                  <MenuPanel>
                    <MenuItem icon={<Search className="w-3.5 h-3.5" />} label="Search the menus" shortcut="⌥/" onClick={() => { setActiveModal("menuSearch"); close(); }} />
                    <MenuItem icon={<Keyboard className="w-3.5 h-3.5" />} label="Keyboard shortcuts" shortcut="⌘/" onClick={() => { setActiveModal("shortcuts"); close(); }} />
                    <MenuSep />
                    <MenuItem icon={<HelpCircle className="w-3.5 h-3.5" />} label="Document details & stats" onClick={() => { setActiveModal("details"); close(); }} />
                  </MenuPanel>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <span
        data-testid="docs-saved-status"
        className="text-[11px] text-gray-500 dark:text-gray-400 shrink-0 px-2"
      >
        {savedLabel}
      </span>
    </nav>
  );
};

function MenuPanel({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute left-0 top-full mt-1 w-60 rounded-xl bg-white dark:bg-[#252628] shadow-xl border border-gray-200 dark:border-white/10 py-1.5 z-[90] text-xs">
      {children}
    </div>
  );
}

function MenuSep() {
  return <div className="my-1 border-t border-gray-100 dark:border-white/10" />;
}

function MenuLabel({ text }: { text: string }) {
  return <div className="px-3 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-gray-400">{text}</div>;
}

function MenuItem({
  icon,
  label,
  shortcut,
  checked,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  shortcut?: string;
  checked?: boolean;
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
        <span className="text-gray-500 dark:text-gray-400 shrink-0">{icon}</span>
        <span className="truncate">{label}</span>
      </span>
      <span className="flex items-center gap-1 shrink-0">
        {checked && <Check className="w-3.5 h-3.5 text-blue-600" />}
        {shortcut && <span className="text-[11px] text-gray-400">{shortcut}</span>}
      </span>
    </button>
  );
}
