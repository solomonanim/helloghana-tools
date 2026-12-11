"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  BoldIcon,
  ItalicIcon,
  ListTodoIcon,
  PrinterIcon,
  Redo2Icon,
  RemoveFormattingIcon,
  SpellCheckIcon,
  UnderlineIcon,
  Undo2Icon,
  ChevronDownIcon,
  HighlighterIcon,
  Link2Icon,
  ImageIcon,
  UploadIcon,
  SearchIcon,
  AlignLeftIcon,
  AlignCenterIcon,
  AlignRightIcon,
  AlignJustifyIcon,
  ListIcon,
  ListOrderedIcon,
  MinusIcon,
  PlusIcon,
  ListCollapseIcon,
  MessageSquarePlusIcon,
  PaintRoller,
  Pencil,
  Eye,
  X,
  StrikethroughIcon,
  IndentIncreaseIcon,
  IndentDecreaseIcon,
  PilcrowIcon,
} from "lucide-react";
import type { Level } from "@tiptap/extension-heading";
import { useDocsEditorStore } from "./store";
import { copyEditorFormatting, getShortcutHint, pasteEditorFormatting } from "./shortcuts";
import { FONT_LIBRARY } from "@/lib/fonts";
import { cn } from "@/lib/utils";

const TEXT_COLORS = [
  "#000000", "#434343", "#666666", "#999999", "#b7b7b7", "#cccccc", "#d9d9d9", "#ffffff",
  "#980000", "#ff0000", "#ff9900", "#ffff00", "#00ff00", "#00ffff", "#4a86e8", "#0000ff",
  "#9900ff", "#ff00ff", "#e6b8af", "#f4cccc", "#fce5cd", "#fff2cc", "#d9ead3", "#d0e0e3",
  "#c9daf8", "#cfe2f3", "#d9d2e9", "#ead1dc", "#cc4125", "#e06666", "#f6b26b", "#ffd966",
];

const HIGHLIGHT_COLORS = [
  "#ffffff", "#fff2cc", "#fce5cd", "#f4cccc", "#d9ead3", "#d0e0e3", "#c9daf8", "#d9d2e9",
  "#ffff00", "#00ff00", "#00ffff", "#ff9900", "#ff00ff", "#ea9999", "#a4c2f4", "#b4a7d6",
];

const EQUATION_SNIPPETS = [
  { label: "Quadratic", eq: "x = (−b ± √(b² − 4ac)) / 2a" },
  { label: "Pythagorean", eq: "a² + b² = c²" },
  { label: "Ohm's Law", eq: "V = I × R" },
  { label: "Water Potential", eq: "Ψ = Ψs + Ψp" },
  { label: "Std Dev", eq: "σ = √[ Σ(xᵢ − μ)² / N ]" },
  { label: "Integral", eq: "∫ f(x) dx" },
  { label: "Ideal Gas", eq: "PV = nRT" },
];

const EQUATION_SYMBOLS = ["±", "√", "π", "θ", "Δ", "Σ", "∫", "≤", "≥", "≠", "×", "÷", "²", "³", "→", "∞", "₵"];

function Dropdown({
  trigger,
  children,
  align = "left",
}: {
  trigger: React.ReactNode;
  children: (close: () => void) => React.ReactNode;
  align?: "left" | "right";
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div ref={ref} className="relative">
      <div
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen((v) => !v)}
      >
        {trigger}
      </div>
      {open && (
        <div
          onMouseDown={(e) => {
            if ((e.target as HTMLElement).tagName !== "INPUT") {
              e.preventDefault();
            }
          }}
          className={cn(
            "absolute top-full mt-1.5 z-[80] rounded-xl bg-white dark:bg-[#252628] shadow-xl border border-gray-200 dark:border-white/10 p-1.5 min-w-[150px]",
            align === "right" ? "right-0" : "left-0"
          )}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

export const DocsToolbar = () => {
  const {
    editor,
    version,
    zoom,
    setZoom,
    mode,
    setMode,
    showEquationBar,
    setShowEquationBar,
    setActiveModal,
    copiedMarks,
    setCopiedMarks,
    showFormattingMarks,
    setShowFormattingMarks,
  } = useDocsEditorStore();
  void version;

  const [imageDialogOpen, setImageDialogOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [linkValue, setLinkValue] = useState("");

  const currentFontSize = editor?.getAttributes("textStyle").fontSize
    ? String(editor.getAttributes("textStyle").fontSize).replace("px", "")
    : "16";

  const [sizeInput, setSizeInput] = useState(currentFontSize);
  const [editingSize, setEditingSize] = useState(false);

  useEffect(() => {
    if (!editingSize) setSizeInput(currentFontSize);
  }, [currentFontSize, editingSize]);

  const applyFontSize = (val: string) => {
    const num = parseInt(val, 10);
    if (!isNaN(num) && num > 0 && num <= 96) {
      editor?.chain().focus().setFontSize(`${num}px`).run();
      setSizeInput(String(num));
    }
    setEditingSize(false);
  };

  const handlePaintFormat = () => {
    if (!editor) return;
    if (!copiedMarks) {
      setCopiedMarks(copyEditorFormatting(editor));
    } else {
      pasteEditorFormatting(editor, copiedMarks);
      setCopiedMarks(null);
    }
  };

  const handleAddComment = () => {
    if (!editor) return;
    setActiveModal("comment");
  };

  const fonts = FONT_LIBRARY;

  const headings = [
    { label: "Normal text", value: 0, fontSize: "14px" },
    { label: "Heading 1", value: 1, fontSize: "24px" },
    { label: "Heading 2", value: 2, fontSize: "20px" },
    { label: "Heading 3", value: 3, fontSize: "17px" },
    { label: "Heading 4", value: 4, fontSize: "15px" },
    { label: "Heading 5", value: 5, fontSize: "14px" },
  ];

  const getCurrentHeading = () => {
    for (let level = 1; level <= 5; level++) {
      if (editor?.isActive("heading", { level })) return `Heading ${level}`;
    }
    return "Normal text";
  };

  const textColor = editor?.getAttributes("textStyle").color || "#000000";

  const onUploadImage = (close: () => void) => {
    close();
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === "string") {
            editor?.chain().focus().setImage({ src: reader.result }).run();
          }
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  };

  return (
    <>
      <div className="bg-[#EDF2FA] dark:bg-[#252628] px-2.5 py-1.5 rounded-[20px] min-h-[40px] flex flex-wrap items-center gap-0.5 print:hidden relative z-30">
        {/* Search Menus Pill (matching Screenshot #1) */}
        <button
          type="button"
          onClick={() => setActiveModal("menuSearch")}
          className="h-7 px-2.5 mr-1 rounded-full bg-white dark:bg-white/10 hover:bg-gray-50 dark:hover:bg-white/15 flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-300 shadow-2xs shrink-0"
          title="Search the menus"
        >
          <SearchIcon className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Menus</span>
        </button>

        {/* History, Print, Spell Check, Paint Format */}
        <TBtn title={`Undo (${getShortcutHint("Ctrl+Z", "⌘Z")})`} onClick={() => editor?.chain().focus().undo().run()}>
          <Undo2Icon className="w-4 h-4" />
        </TBtn>
        <TBtn title={`Redo (${getShortcutHint("Ctrl+Y", "⌘⇧Z")})`} onClick={() => editor?.chain().focus().redo().run()}>
          <Redo2Icon className="w-4 h-4" />
        </TBtn>
        <TBtn title={`Print (${getShortcutHint("Ctrl+P", "⌘P")})`} onClick={() => window.print()}>
          <PrinterIcon className="w-4 h-4" />
        </TBtn>
        <TBtn
          title="Toggle Spell Check"
          onClick={() => {
            const current = editor?.view.dom.getAttribute("spellcheck");
            editor?.view.dom.setAttribute("spellcheck", current === "false" ? "true" : "false");
          }}
        >
          <SpellCheckIcon className="w-4 h-4" />
        </TBtn>
        <TBtn
          title={
            copiedMarks
              ? `Paste Formatting (${getShortcutHint("Ctrl+Shift+V", "⌘⇧V")})`
              : `Copy Formatting (${getShortcutHint("Ctrl+Shift+C", "⌘⇧C")})`
          }
          active={!!copiedMarks}
          onClick={handlePaintFormat}
        >
          <PaintRoller className="w-4 h-4" />
        </TBtn>

        {/* Zoom Dropdown */}
        <Dropdown
          trigger={
            <button className="h-7 px-1.5 rounded-sm hover:bg-neutral-200/80 dark:hover:bg-white/10 flex items-center gap-0.5 text-xs shrink-0">
              <span>{zoom}%</span>
              <ChevronDownIcon className="w-3 h-3" />
            </button>
          }
        >
          {(close) => (
            <div className="flex flex-col gap-0.5 w-24">
              {[50, 75, 90, 100, 125, 150].map((z) => (
                <button
                  key={z}
                  onClick={() => {
                    setZoom(z);
                    close();
                  }}
                  className={cn(
                    "text-left px-2 py-1 rounded text-xs hover:bg-neutral-100 dark:hover:bg-white/10",
                    zoom === z && "bg-neutral-200/80 dark:bg-white/15 font-medium"
                  )}
                >
                  {z}%
                </button>
              ))}
            </div>
          )}
        </Dropdown>

        <Sep />

        {/* Heading Level */}
        <Dropdown
          trigger={
            <button className="h-7 min-w-[90px] shrink-0 flex items-center justify-between rounded-sm hover:bg-neutral-200/80 dark:hover:bg-white/10 px-1.5 text-xs">
              <span className="truncate">{getCurrentHeading()}</span>
              <ChevronDownIcon className="ml-1 w-3.5 h-3.5 shrink-0" />
            </button>
          }
        >
          {(close) => (
            <div className="flex flex-col gap-0.5 w-44">
              {headings.map((h) => (
                <button
                  key={h.value}
                  style={{ fontSize: h.fontSize }}
                  onClick={() => {
                    if (h.value === 0) editor?.chain().focus().setParagraph().run();
                    else editor?.chain().focus().toggleHeading({ level: h.value as Level }).run();
                    close();
                  }}
                  className={cn(
                    "text-left px-2 py-1 rounded hover:bg-neutral-100 dark:hover:bg-white/10 font-medium",
                    ((h.value === 0 && !editor?.isActive("heading")) ||
                      editor?.isActive("heading", { level: h.value as Level })) &&
                      "bg-neutral-200/80 dark:bg-white/15"
                  )}
                >
                  {h.label}
                </button>
              ))}
            </div>
          )}
        </Dropdown>

        <Sep />

        {/* Font Family */}
        <Dropdown
          trigger={
            <button className="h-7 w-[108px] shrink-0 flex items-center justify-between rounded-sm hover:bg-neutral-200/80 dark:hover:bg-white/10 px-1.5 text-xs">
              <span className="truncate">{editor?.getAttributes("textStyle").fontFamily || "Arial"}</span>
              <ChevronDownIcon className="ml-1 w-3.5 h-3.5 shrink-0" />
            </button>
          }
        >
          {(close) => (
            <div className="flex flex-col gap-0.5 w-44">
              {fonts.map((f) => (
                <button
                  key={f.value}
                  onClick={() => {
                    editor?.chain().focus().setFontFamily(f.value).run();
                    close();
                  }}
                  style={{ fontFamily: f.value }}
                  className={cn(
                    "text-left px-2 py-1.5 rounded text-xs hover:bg-neutral-100 dark:hover:bg-white/10",
                    editor?.getAttributes("textStyle").fontFamily === f.value && "bg-neutral-200/80 dark:bg-white/15"
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}
        </Dropdown>

        <Sep />

        {/* Font Size */}
        <div className="flex items-center gap-x-0.5 shrink-0">
          <TBtn title={`Decrease font size (${getShortcutHint("Ctrl+[", "⌘[")})`} onClick={() => applyFontSize(String(Math.max(8, parseInt(sizeInput, 10) - 1)))}>
            <MinusIcon className="w-3.5 h-3.5" />
          </TBtn>
          {editingSize ? (
            <input
              type="text"
              autoFocus
              value={sizeInput}
              onChange={(e) => setSizeInput(e.target.value)}
              onBlur={() => applyFontSize(sizeInput)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  applyFontSize(sizeInput);
                }
              }}
              className="h-7 w-9 text-xs text-center border border-neutral-400 rounded-sm bg-transparent focus:outline-none"
            />
          ) : (
            <button
              onClick={() => setEditingSize(true)}
              className="h-7 w-9 text-xs text-center border border-neutral-300 dark:border-white/20 rounded-sm bg-transparent cursor-text"
            >
              {currentFontSize}
            </button>
          )}
          <TBtn title={`Increase font size (${getShortcutHint("Ctrl+]", "⌘]")})`} onClick={() => applyFontSize(String(parseInt(sizeInput, 10) + 1))}>
            <PlusIcon className="w-3.5 h-3.5" />
          </TBtn>
        </div>

        <Sep />

        {/* Bold / Italic / Underline / Strikethrough / Color / Highlight */}
        <TBtn title={`Bold (${getShortcutHint("Ctrl+B", "⌘B")})`} active={editor?.isActive("bold")} onClick={() => editor?.chain().focus().toggleBold().run()}>
          <BoldIcon className="w-4 h-4" />
        </TBtn>
        <TBtn title={`Italic (${getShortcutHint("Ctrl+I", "⌘I")})`} active={editor?.isActive("italic")} onClick={() => editor?.chain().focus().toggleItalic().run()}>
          <ItalicIcon className="w-4 h-4" />
        </TBtn>
        <TBtn title={`Underline (${getShortcutHint("Ctrl+U", "⌘U")})`} active={editor?.isActive("underline")} onClick={() => editor?.chain().focus().toggleUnderline().run()}>
          <UnderlineIcon className="w-4 h-4" />
        </TBtn>
        <TBtn title={`Strikethrough (${getShortcutHint("Ctrl+Shift+X", "⌘⇧X")})`} active={editor?.isActive("strike")} onClick={() => editor?.chain().focus().toggleStrike().run()}>
          <StrikethroughIcon className="w-4 h-4" />
        </TBtn>

        {/* Text Color */}
        <Dropdown
          trigger={
            <button
              title="Text Color"
              className="h-7 min-w-7 shrink-0 flex flex-col items-center justify-center rounded-sm hover:bg-neutral-200/80 dark:hover:bg-white/10 px-1.5 text-sm"
            >
              <span className="text-xs font-semibold leading-none">A</span>
              <div className="h-0.5 w-4 mt-0.5" style={{ backgroundColor: textColor }} />
            </button>
          }
        >
          {(close) => (
            <div className="w-48 p-1.5 space-y-2">
              <div className="grid grid-cols-8 gap-1">
                {TEXT_COLORS.map((hex) => (
                  <button
                    key={hex}
                    onClick={() => {
                      editor?.chain().focus().setColor(hex).run();
                      close();
                    }}
                    className="w-5 h-5 rounded-full border border-gray-300  "
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
              <input
                type="color"
                value={textColor}
                onChange={(e) => editor?.chain().focus().setColor(e.target.value).run()}
                className="w-full h-6 rounded cursor-pointer"
              />
            </div>
          )}
        </Dropdown>

        {/* Highlight Color */}
        <Dropdown
          trigger={
            <button
              title="Highlight Color"
              className="h-7 min-w-7 shrink-0 flex flex-col items-center justify-center rounded-sm hover:bg-neutral-200/80 dark:hover:bg-white/10 px-1.5 text-sm"
            >
              <HighlighterIcon className="w-4 h-4" />
            </button>
          }
        >
          {(close) => (
            <div className="w-44 p-1.5 space-y-2">
              <div className="grid grid-cols-8 gap-1">
                {HIGHLIGHT_COLORS.map((hex) => (
                  <button
                    key={hex}
                    onClick={() => {
                      editor?.chain().focus().setHighlight({ color: hex }).run();
                      close();
                    }}
                    className="w-5 h-5 rounded-full border border-gray-300  "
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
              <button
                onClick={() => {
                  editor?.chain().focus().unsetHighlight().run();
                  close();
                }}
                className="w-full py-1 text-xs rounded bg-gray-100 dark:bg-white/10 hover:bg-gray-200"
              >
                None
              </button>
            </div>
          )}
        </Dropdown>

        <Sep />

        {/* Link, Comment, Image */}
        <Dropdown
          trigger={
            <button
              title="Insert Link (⌘K)"
              onClick={() => setLinkValue(editor?.getAttributes("link").href || "")}
              className="h-7 min-w-7 shrink-0 flex items-center justify-center rounded-sm hover:bg-neutral-200/80 dark:hover:bg-white/10 px-1.5"
            >
              <Link2Icon className="w-4 h-4" />
            </button>
          }
        >
          {(close) => (
            <div className="flex items-center gap-1.5 p-1 w-64">
              <input
                value={linkValue}
                onChange={(e) => setLinkValue(e.target.value)}
                placeholder="https://example.com"
                className="flex-1 px-2 py-1 text-xs rounded border border-gray-300 dark:border-white/15 bg-transparent focus:outline-none"
              />
              <button
                onClick={() => {
                  if (linkValue.trim()) {
                    editor?.chain().focus().extendMarkRange("link").setLink({ href: linkValue.trim() }).run();
                  }
                  setLinkValue("");
                  close();
                }}
                className="px-2.5 py-1 rounded bg-blue-600 text-white text-xs font-medium"
              >
                Apply
              </button>
            </div>
          )}
        </Dropdown>

        <TBtn title="Add Comment (⌘⌥M)" onClick={handleAddComment}>
          <MessageSquarePlusIcon className="w-4 h-4" />
        </TBtn>

        <Dropdown
          trigger={
            <button
              title="Insert Image"
              className="h-7 min-w-7 shrink-0 flex items-center justify-center rounded-sm hover:bg-neutral-200/80 dark:hover:bg-white/10 px-1.5"
            >
              <ImageIcon className="w-4 h-4" />
            </button>
          }
        >
          {(close) => (
            <div className="flex flex-col gap-0.5 w-44">
              <button
                onClick={() => onUploadImage(close)}
                className="flex items-center gap-2 px-2 py-1.5 text-xs rounded hover:bg-neutral-100 dark:hover:bg-white/10"
              >
                <UploadIcon className="w-3.5 h-3.5" /> Upload from device
              </button>
              <button
                onClick={() => {
                  close();
                  setImageDialogOpen(true);
                }}
                className="flex items-center gap-2 px-2 py-1.5 text-xs rounded hover:bg-neutral-100 dark:hover:bg-white/10"
              >
                <SearchIcon className="w-3.5 h-3.5" /> Paste image URL
              </button>
            </div>
          )}
        </Dropdown>

        <Sep />

        {/* Alignment, Line Height, Lists, Checklist, Clear Formatting */}
        <Dropdown
          trigger={
            <button
              title="Alignment"
              className="h-7 min-w-7 shrink-0 flex items-center justify-center rounded-sm hover:bg-neutral-200/80 dark:hover:bg-white/10 px-1.5"
            >
              <AlignLeftIcon className="w-4 h-4" />
            </button>
          }
        >
          {(close) => (
            <div className="flex flex-col gap-0.5 w-36">
              {[
                { label: "Align Left", value: "left", Icon: AlignLeftIcon },
                { label: "Align Center", value: "center", Icon: AlignCenterIcon },
                { label: "Align Right", value: "right", Icon: AlignRightIcon },
                { label: "Align Justify", value: "justify", Icon: AlignJustifyIcon },
              ].map(({ label, value, Icon }) => (
                <button
                  key={value}
                  onClick={() => {
                    editor?.chain().focus().setTextAlign(value).run();
                    close();
                  }}
                  className={cn(
                    "flex items-center gap-2 px-2 py-1.5 text-xs rounded hover:bg-neutral-100 dark:hover:bg-white/10",
                    editor?.isActive({ textAlign: value }) && "bg-neutral-200/80 dark:bg-white/15"
                  )}
                >
                  <Icon className="w-3.5 h-3.5" /> {label}
                </button>
              ))}
            </div>
          )}
        </Dropdown>

        <Dropdown
          trigger={
            <button
              title="Line & Paragraph Spacing"
              className="h-7 min-w-7 shrink-0 flex items-center justify-center rounded-sm hover:bg-neutral-200/80 dark:hover:bg-white/10 px-1.5"
            >
              <ListCollapseIcon className="w-4 h-4" />
            </button>
          }
        >
          {(close) => (
            <div className="flex flex-col gap-0.5 w-32">
              {[
                { label: "Default", value: "normal" },
                { label: "Single (1.0)", value: "1" },
                { label: "1.15", value: "1.15" },
                { label: "1.5", value: "1.5" },
                { label: "Double (2.0)", value: "2" },
              ].map(({ label, value }) => (
                <button
                  key={value}
                  onClick={() => {
                    editor?.chain().focus().setLineHeight(value).run();
                    close();
                  }}
                  className={cn(
                    "text-left px-2 py-1.5 text-xs rounded hover:bg-neutral-100 dark:hover:bg-white/10",
                    editor?.getAttributes("paragraph").lineHeight === value && "bg-neutral-200/80 dark:bg-white/15"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </Dropdown>

        <TBtn
          title="Checklist"
          active={editor?.isActive("taskList")}
          onClick={() => editor?.chain().focus().toggleTaskList().run()}
        >
          <ListTodoIcon className="w-4 h-4" />
        </TBtn>
        <TBtn
          title={`Bullet List (${getShortcutHint("Ctrl+Shift+L", "⌘⇧L")})`}
          active={editor?.isActive("bulletList")}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
        >
          <ListIcon className="w-4 h-4" />
        </TBtn>
        <TBtn
          title="Numbered List"
          active={editor?.isActive("orderedList")}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
        >
          <ListOrderedIcon className="w-4 h-4" />
        </TBtn>
        <TBtn
          title={`Decrease Indent (${getShortcutHint("Ctrl+Shift+M", "⌘⇧M")})`}
          onClick={() => editor?.chain().focus().decreaseIndent().run()}
        >
          <IndentDecreaseIcon className="w-4 h-4" />
        </TBtn>
        <TBtn
          title={`Increase Indent (${getShortcutHint("Ctrl+M", "⌘M")})`}
          onClick={() => editor?.chain().focus().increaseIndent().run()}
        >
          <IndentIncreaseIcon className="w-4 h-4" />
        </TBtn>
        <TBtn
          title={`Show/Hide Formatting Marks (${getShortcutHint("Ctrl+Shift+8", "⌘⇧8")})`}
          active={showFormattingMarks}
          onClick={() => {
            const next = !showFormattingMarks;
            editor?.commands.setFormattingMarks(next);
            setShowFormattingMarks(next);
          }}
        >
          <PilcrowIcon className="w-4 h-4" />
        </TBtn>
        <TBtn
          title={`Clear Formatting (${getShortcutHint("Ctrl+Space", "⌘Space")})`}
          onClick={() => editor?.chain().focus().unsetAllMarks().run()}
        >
          <RemoveFormattingIcon className="w-4 h-4" />
        </TBtn>

        {/* Right: Editing / Viewing Mode Pill (matching Screenshot #1) */}
        <button
          type="button"
          onClick={() => setMode(mode === "editing" ? "viewing" : "editing")}
          className="ml-auto h-7 px-2.5 rounded-full bg-white/80 dark:bg-white/10 hover:bg-white dark:hover:bg-white/15 flex items-center gap-1.5 text-xs font-medium text-gray-700 dark:text-gray-200 shrink-0"
          title="Switch between Editing and Viewing mode"
        >
          {mode === "editing" ? <Pencil className="w-3.5 h-3.5 text-blue-600" /> : <Eye className="w-3.5 h-3.5 text-emerald-600" />}
          <span>{mode === "editing" ? "Editing" : "Viewing"}</span>
        </button>
      </div>

      {/* Collapsible Equation Toolbar (from View -> Show equation toolbar / Insert -> Equation) */}
      {showEquationBar && (
        <div className="mt-1.5 px-3 py-1.5 rounded-xl bg-blue-50/70 dark:bg-blue-500/10 border border-blue-200/70 dark:border-blue-500/20 flex flex-wrap items-center gap-1.5 text-xs print:hidden">
          <span className="font-semibold text-blue-700 dark:text-blue-300 mr-1">Equation Bar:</span>
          {EQUATION_SNIPPETS.map((item) => (
            <button
              key={item.label}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => editor?.chain().focus().insertContent(`<strong> ${item.eq} </strong>`).run()}
              className="px-2.5 py-1 rounded-full bg-white dark:bg-[#252628] border border-blue-200 dark:border-white/10 hover:border-blue-500 text-[11px]"
            >
              {item.label}
            </button>
          ))}
          <div className="w-px h-4 bg-blue-200 dark:bg-white/10 mx-1" />
          {EQUATION_SYMBOLS.map((sym) => (
            <button
              key={sym}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => editor?.chain().focus().insertContent(sym).run()}
              className="w-6 h-6 rounded bg-white dark:bg-[#252628] hover:bg-blue-100 font-mono text-xs"
            >
              {sym}
            </button>
          ))}
          <button onClick={() => setShowEquationBar(false)} className="ml-auto p-1 text-gray-400 hover:text-gray-700">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Paste Image URL Dialog */}
      {imageDialogOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/35 p-4"
          onClick={() => setImageDialogOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1e1f20] p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Insert image URL</h3>
              <button onClick={() => setImageDialogOpen(false)} className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://example.com/diagram.png"
              onKeyDown={(e) => {
                if (e.key === "Enter" && imageUrl.trim()) {
                  editor?.chain().focus().setImage({ src: imageUrl.trim() }).run();
                  setImageUrl("");
                  setImageDialogOpen(false);
                }
              }}
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-white/15 bg-transparent focus:outline-none focus:border-blue-500"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setImageDialogOpen(false)}
                className="px-4 py-1.5 rounded-full text-xs bg-gray-100 dark:bg-white/10"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (imageUrl.trim()) {
                    editor?.chain().focus().setImage({ src: imageUrl.trim() }).run();
                    setImageUrl("");
                    setImageDialogOpen(false);
                  }
                }}
                className="px-4 py-1.5 rounded-full text-xs font-medium bg-blue-600 text-white"
              >
                Insert
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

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
      className={cn(
        "text-sm h-7 min-w-7 shrink-0 flex items-center justify-center rounded-sm hover:bg-neutral-200/80 dark:hover:bg-white/10 ",
        active && "bg-blue-100 dark:bg-blue-500/25 text-blue-700 dark:text-blue-300"
      )}
    >
      {children}
    </button>
  );
}

function Sep() {
  return <div className="h-5 w-px bg-neutral-300 dark:bg-white/15 mx-1 shrink-0" />;
}
