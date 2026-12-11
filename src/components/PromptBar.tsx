"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Plus,
  X,
  Paperclip,
  Mic,
  MicOff,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  FileText,
  FileStack,
  Image as ImageIcon,
  ShieldCheck,
  GraduationCap,
  LayoutGrid,
  FolderOpen,
  Bot,
} from "lucide-react";
import { TOOL_CATEGORIES } from "@/tools/registry";
import type { ToolCategoryId } from "@/tools/types";
import { cn } from "@/lib/utils";

interface PromptBarProps {
  onSubmit: (query: string, files: File[]) => void;
  onSelectTool: (toolId: string, files?: File[]) => void;
  onOpenAllTools: () => void;
  selectedMode: ToolCategoryId | "all";
  onChangeMode: (mode: ToolCategoryId | "all") => void;
  placeholder?: string;
  docked?: boolean;
}

interface SpeechRecognitionEventLike {
  results: {
    [index: number]: {
      [index: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function PromptBar({
  onSubmit,
  onSelectTool,
  onOpenAllTools,
  selectedMode,
  onChangeMode,
  placeholder = "Ask Hello Ghana or type a tool (e.g., Merge PDFs, KNUST CWA)...",
  docked = false,
}: PromptBarProps) {
  const [value, setValue] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [listening, setListening] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setModeMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const currentModeMeta =
    selectedMode === "all"
      ? { shortName: "All Tools", dotColor: "#3b82f6" }
      : TOOL_CATEGORIES.find((c) => c.id === selectedMode) || {
          shortName: "All Tools",
          dotColor: "#3b82f6",
        };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFiles((prev) => [...prev, ...Array.from(e.target.files!)]);
    }
    setMenuOpen(false);
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setFiles((prev) => [...prev, ...Array.from(e.dataTransfer.files)]);
    }
  };

  const toggleVoice = () => {
    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      alert("Voice-to-text is not supported in this browser. Try Chrome or Edge.");
      return;
    }
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    const rec = new SpeechRec();
    rec.lang = "en-GH";
    rec.interimResults = false;
    rec.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript;
      if (transcript) {
        setValue((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim() && files.length === 0) return;
    onSubmit(value.trim(), files);
    setValue("");
    setFiles([]);
    setMenuOpen(false);
  };

  return (
    <div
      ref={containerRef}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={cn(
        "relative w-full mx-auto transition-all pointer-events-auto",
        docked ? "max-w-[740px]" : "max-w-[680px]"
      )}
    >
      {/* Hidden universal file input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".pdf,.docx,.doc,.pptx,.xlsx,.xls,.csv,.zip,.txt,.md,image/*,audio/*,video/*"
        onChange={handleFilePick}
        className="hidden"
      />

      {/* Attached files strip */}
      {files.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2 px-3">
          {files.map((f, idx) => (
            <span
              key={`${f.name}-${idx}`}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs bg-white/90 dark:bg-[#282a2c] border border-gray-200 dark:border-white/10 text-gray-700 dark:text-gray-200 shadow-xs"
            >
              <Paperclip className="w-3 h-3 text-blue-500" />
              <span className="max-w-[160px] truncate">{f.name}</span>
              <button
                type="button"
                onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                className="text-gray-400 hover:text-gray-700 dark:hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Main Pill Bar (matching Screenshots #2, #3, #5, #6, #7) */}
      <form
        onSubmit={handleFormSubmit}
        className={cn(
          "flex items-center gap-2 rounded-full bg-white dark:bg-[#1e1f20] px-2.5 py-2 border ",
          dragging
            ? "border-blue-500 ring-4 ring-blue-500/15"
            : docked
            ? "border-gray-200/80 dark:border-white/10 shadow-[0_8px_28px_rgba(15,23,42,0.09)] dark:shadow-[0_10px_30px_rgba(0,0,0,0.45)]"
            : "border-gray-200/80 dark:border-white/10 shadow-[0_2px_14px_rgba(0,0,0,0.06)] dark:shadow-[0_2px_18px_rgba(0,0,0,0.4)]"
        )}
      >
        {/* Plus / Close button */}
        <button
          type="button"
          onClick={() => {
            setMenuOpen((v) => !v);
            setModeMenuOpen(false);
          }}
          aria-label="Add files or launch tool"
          className={cn(
            "w-9 h-9 rounded-full flex items-center justify-center  shrink-0",
            menuOpen
              ? "bg-gray-200/80 dark:bg-white/15 text-gray-900 dark:text-white"
              : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10"
          )}
        >
          {menuOpen ? <X className="w-[18px] h-[18px]" /> : <Plus className="w-5 h-5" />}
        </button>

        {/* Text Input */}
        <input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={dragging ? "Drop files here to open in the right tool..." : placeholder}
          className="flex-1 min-w-0 bg-transparent text-[14.5px] text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none px-1"
        />

        {/* Mode / Category Selector (matches `• Hydrogen ⌄`) */}
        <div className="relative hidden sm:block">
          <button
            type="button"
            onClick={() => {
              setModeMenuOpen((v) => !v);
              setMenuOpen(false);
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[13px] font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/10 "
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: currentModeMeta.dotColor }}
            />
            <span>{currentModeMeta.shortName}</span>
            <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
          </button>

          {modeMenuOpen && (
            <div
              className={cn(
                "absolute right-0 w-48 rounded-2xl bg-white dark:bg-[#252628] shadow-xl border border-gray-200/80 dark:border-white/10 py-1.5 z-50",
                docked ? "bottom-full mb-2" : "top-full mt-2"
              )}
            >
              <button
                type="button"
                onClick={() => {
                  onChangeMode("all");
                  setModeMenuOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/10"
              >
                <span className="w-2 h-2 rounded-full bg-blue-500" />
                <span>All Tools (Auto)</span>
              </button>
              {TOOL_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    onChangeMode(cat.id);
                    setModeMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/10"
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: cat.dotColor }}
                  />
                  <span>{cat.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Voice-to-text Mic Button */}
        <button
          type="button"
          onClick={toggleVoice}
          title={listening ? "Stop voice input" : "Voice input"}
          className={cn(
            "w-9 h-9 rounded-full flex items-center justify-center  shrink-0",
            listening
              ? "bg-red-500 text-white animate-pulse"
              : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10"
          )}
        >
          {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-[18px] h-[18px]" />}
        </button>

        {/* Submit arrow when input or files present */}
        {(value.trim() || files.length > 0) && (
          <button
            type="submit"
            aria-label="Run command"
            className="w-9 h-9 rounded-full bg-gray-900 dark:bg-white text-white dark:text-gray-900 flex items-center justify-center hover:opacity-90  shrink-0"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        )}
      </form>

      {/* Floating `+` Popover Menu (exact match of Screenshots #3 & #7!) */}
      {menuOpen && (
        <div
          className={cn(
            "absolute left-2 w-[240px] rounded-2xl bg-white dark:bg-[#252628] shadow-[0_8px_30px_rgba(0,0,0,0.12)] border border-gray-200/80 dark:border-white/10 py-2 z-50",
            docked ? "bottom-full mb-2.5" : "top-full mt-2"
          )}
        >
          <PopoverItem
            icon={<Paperclip className="w-4 h-4" />}
            label="Upload files"
            onClick={() => fileInputRef.current?.click()}
          />
          <PopoverItem
            icon={<FolderOpen className="w-4 h-4" />}
            label="ZIP & Format Converter"
            onClick={() => {
              onSelectTool("file-archive", files);
              setMenuOpen(false);
            }}
          />
          <PopoverItem
            icon={<Bot className="w-4 h-4" />}
            label="Paste notes → Flashcards"
            onClick={() => {
              onSelectTool("flashcards-quiz");
              setMenuOpen(false);
            }}
          />

          <div className="my-1.5 border-t border-gray-100 dark:border-white/10" />

          <PopoverItem
            icon={<FileText className="w-4 h-4" />}
            label="Document Editor"
            onClick={() => {
              onSelectTool("word-editor", files);
              setMenuOpen(false);
            }}
          />
          <PopoverItem
            icon={<FileStack className="w-4 h-4" />}
            label="Merge & Edit PDFs"
            onClick={() => {
              onSelectTool("pdf-toolkit", files);
              setMenuOpen(false);
            }}
          />
          <PopoverItem
            icon={<ImageIcon className="w-4 h-4" />}
            label="Design Poster / Flyer"
            onClick={() => {
              onSelectTool("poster-studio");
              setMenuOpen(false);
            }}
          />
          <PopoverItem
            icon={<ShieldCheck className="w-4 h-4" />}
            label="Check Plagiarism & AI"
            onClick={() => {
              onSelectTool("plagiarism-checker");
              setMenuOpen(false);
            }}
          />
          <PopoverItem
            icon={<GraduationCap className="w-4 h-4" />}
            label="Ghana GPA / CWA"
            onClick={() => {
              onSelectTool("gpa-calculator");
              setMenuOpen(false);
            }}
          />
          <PopoverItem
            icon={<LayoutGrid className="w-4 h-4" />}
            label="More tools"
            trailing={<ChevronRight className="w-3.5 h-3.5 text-gray-400" />}
            onClick={() => {
              onOpenAllTools();
              setMenuOpen(false);
            }}
          />
        </div>
      )}
    </div>
  );
}

function PopoverItem({
  icon,
  label,
  trailing,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  trailing?: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center justify-between gap-2.5 px-3.5 py-2 text-[13.5px] text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/10 "
    >
      <span className="flex items-center gap-2.5 truncate">
        <span className="text-gray-500 dark:text-gray-400">{icon}</span>
        <span className="truncate">{label}</span>
      </span>
      {trailing}
    </button>
  );
}
