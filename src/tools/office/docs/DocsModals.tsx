"use client";

import React, { useEffect, useRef, useState } from "react";
import { X, Search, RotateCcw } from "lucide-react";
import { PAPER_SIZES, useDocsEditorStore } from "./store";
import { WORD_SHORTCUT_GROUPS, isMacPlatform } from "./shortcuts";
import { formatRelativeDate } from "@/lib/utils";

const SPECIAL_SYMBOLS = [
  "₵", "©", "®", "™", "§", "¶", "•", "—", "–", "…",
  "±", "×", "÷", "≠", "≤", "≥", "≈", "∞", "√", "π",
  "θ", "Δ", "Σ", "∫", "μ", "σ", "Ω", "α", "β", "γ",
  "²", "³", "¼", "½", "¾", "°", "→", "←", "↑", "↓",
  "✓", "✗", "★", "♦", "♣", "♠", "♥", "€", "£", "$",
];

interface DocsModalsProps {
  title: string;
  onAddComment: (quote: string, text: string) => void;
  onRestoreContent: (html: string) => void;
  onExportDocx: () => void;
  onNewDocument: () => void;
}

export function DocsModals({
  title,
  onAddComment,
  onRestoreContent,
  onExportDocx,
  onNewDocument,
}: DocsModalsProps) {
  const {
    editor,
    activeModal,
    setActiveModal,
    pendingSelection,
    setPendingSelection,
    orientation,
    setOrientation,
    paperSize,
    setPaperSize,
    pageless,
    setPageless,
    pageColor,
    setPageColor,
    leftMargin,
    rightMargin,
    setLeftMargin,
    setRightMargin,
    versions,
    setShowRuler,
    setShowOutline,
    setShowEquationBar,
    setShowHeaderFooter,
  } = useDocsEditorStore();

  const [findQuery, setFindQuery] = useState("");
  const [replaceQuery, setReplaceQuery] = useState("");
  const [citeStyle, setCiteStyle] = useState<"APA" | "MLA" | "IEEE">("APA");
  const [citeAuthor, setCiteAuthor] = useState("Mensah, K.");
  const [citeYear, setCiteYear] = useState("2025");
  const [citeTitle, setCiteTitle] = useState("Digital Education in Ghana");
  const [menuQuery, setMenuQuery] = useState("");
  const [shortcutQuery, setShortcutQuery] = useState("");
  const [findMatchStatus, setFindMatchStatus] = useState("");
  const [commentDraft, setCommentDraft] = useState("");
  const [linkDraft, setLinkDraft] = useState("");
  const [linkError, setLinkError] = useState("");
  const linkInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!activeModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        if (activeModal === "link") setPendingSelection(null);
        setActiveModal(null);
        editor?.commands.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [activeModal, editor, setActiveModal, setPendingSelection]);

  if (!activeModal) return null;

  const findMatches = (query: string) => {
    if (!editor || !query.trim()) return [];
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const matcher = new RegExp(escaped, "gi");
    const ranges: { from: number; to: number }[] = [];
    editor.state.doc.descendants((node, pos) => {
      if (!node.isText || !node.text) return;
      matcher.lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = matcher.exec(node.text)) !== null) {
        const from = pos + match.index;
        ranges.push({ from, to: from + match[0].length });
      }
    });
    return ranges;
  };

  const handleFindNext = () => {
    if (!editor || !findQuery.trim()) {
      setFindMatchStatus("");
      return;
    }
    const ranges = findMatches(findQuery);
    if (ranges.length === 0) {
      setFindMatchStatus("0 matches");
      return;
    }
    const curTo = editor.state.selection.to;
    const nextIdx = ranges.findIndex((r) => r.from >= curTo);
    const idx = nextIdx >= 0 ? nextIdx : 0;
    const match = ranges[idx];
    editor.chain().focus().setTextSelection({ from: match.from, to: match.to }).scrollIntoView().run();
    setFindMatchStatus(`${idx + 1} of ${ranges.length}`);
  };

  const text = editor?.getText() || "";
  const words = text.trim() ? text.trim().split(/\s+/).filter(Boolean).length : 0;
  const chars = text.length;
  const charsNoSpaces = text.replace(/\s/g, "").length;
  const pages = Math.max(1, Math.ceil(words / 300));

  const quickCommands = [
    { label: "New blank document", run: () => onNewDocument() },
    { label: "Download as Microsoft Word (.docx)", run: () => onExportDocx() },
    { label: "Print / Save as PDF", run: () => window.print() },
    { label: "Word count", run: () => setActiveModal("wordCount") },
    { label: "Find and replace", run: () => setActiveModal("find") },
    { label: "Page setup (Paper size / Orientation / Color)", run: () => setActiveModal("pageSetup") },
    { label: "Insert Special Characters & Symbols (₵, π, √)", run: () => setActiveModal("symbols") },
    { label: "Insert Citation (APA / MLA / IEEE)", run: () => setActiveModal("citations") },
    { label: "Toggle Equation Toolbar", run: () => setShowEquationBar(true) },
    { label: "Toggle Document Outline Sidebar", run: () => setShowOutline(true) },
    { label: "Toggle Ruler", run: () => setShowRuler(true) },
    { label: "Toggle Headers & Footers", run: () => setShowHeaderFooter(true) },
    { label: "Insert 3×3 Table", run: () => editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
    { label: "Keyboard shortcuts", run: () => setActiveModal("shortcuts") },
  ];

  const close = () => {
    if (activeModal === "link") setPendingSelection(null);
    setActiveModal(null);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/35 backdrop-blur-[1px] p-4"
      onClick={close}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1e1f20] shadow-2xl border border-gray-200 dark:border-white/10 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100 dark:border-white/10">
          <h3 className="text-sm font-semibold">
            {activeModal === "find" && "Find and replace"}
            {activeModal === "wordCount" && "Word count"}
            {activeModal === "pageSetup" && "Page setup"}
            {activeModal === "versionHistory" && "Version history"}
            {activeModal === "symbols" && "Insert special characters"}
            {activeModal === "citations" && "Insert citation"}
            {activeModal === "comment" && "Add comment"}
            {activeModal === "link" && "Insert link"}
            {activeModal === "shortcuts" && "Keyboard shortcuts"}
            {activeModal === "details" && "Document details"}
            {activeModal === "menuSearch" && "Search the menus"}
          </h3>
          <button onClick={close} className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 text-xs space-y-3">
          {activeModal === "find" && (
            <>
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-gray-500">Find</label>
                  {findMatchStatus && <span className="text-[11px] text-blue-600 font-medium">{findMatchStatus}</span>}
                </div>
                <input
                  autoFocus
                  value={findQuery}
                  onChange={(e) => {
                    setFindQuery(e.target.value);
                    setFindMatchStatus("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleFindNext();
                    }
                  }}
                  placeholder="Search word or phrase..."
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="text-gray-500">Replace with</label>
                <input
                  value={replaceQuery}
                  onChange={(e) => setReplaceQuery(e.target.value)}
                  placeholder="Replacement text..."
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent focus:outline-none focus:border-blue-500"
                />
              </div>
              <div className="flex flex-wrap justify-end gap-2 pt-1">
                <button onClick={close} className="px-3.5 py-1.5 rounded-full bg-gray-100 dark:bg-white/10">Close</button>
                <button
                  onClick={handleFindNext}
                  className="px-3.5 py-1.5 rounded-full bg-gray-100 dark:bg-white/10 hover:bg-gray-200 dark:hover:bg-white/15 font-medium"
                >
                  Find next
                </button>
                <button
                  onClick={() => {
                    if (!editor || !findQuery.trim()) return;
                    const { from, to } = editor.state.selection;
                    const selected = editor.state.doc.textBetween(from, to);
                    if (selected.toLowerCase() === findQuery.toLowerCase()) {
                      editor.chain().focus().insertContentAt({ from, to }, replaceQuery).run();
                      handleFindNext();
                    } else {
                      handleFindNext();
                    }
                  }}
                  className="px-3.5 py-1.5 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-medium"
                >
                  Replace
                </button>
                <button
                  onClick={() => {
                    if (!editor || !findQuery.trim()) return;
                    const ranges = findMatches(findQuery);
                    let transaction = editor.state.tr;
                    for (const range of ranges.sort((a, b) => b.from - a.from)) {
                      if (replaceQuery) {
                        const marks = transaction.doc.resolve(range.from).marks();
                        transaction = transaction.replaceWith(
                          range.from,
                          range.to,
                          editor.schema.text(replaceQuery, marks)
                        );
                      } else {
                        transaction = transaction.delete(range.from, range.to);
                      }
                    }
                    if (ranges.length > 0) editor.view.dispatch(transaction);
                    setFindMatchStatus(`Replaced ${ranges.length}`);
                  }}
                  className="px-4 py-1.5 rounded-full bg-blue-600 text-white font-medium"
                >
                  Replace all
                </button>
              </div>
            </>
          )}

          {activeModal === "comment" && (
            <div className="space-y-3">
              <div className="rounded-lg bg-gray-50 dark:bg-white/5 px-3 py-2 text-gray-500">
                Commenting on: <span className="font-medium text-gray-800 dark:text-gray-200">{editor?.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to, " ").trim() || "Document note"}</span>
              </div>
              <textarea
                autoFocus
                value={commentDraft}
                onChange={(e) => setCommentDraft(e.target.value)}
                placeholder="Write a comment..."
                rows={3}
                className="w-full resize-y px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent"
              />
              <div className="flex justify-end gap-2">
                <button onClick={close} className="px-4 py-1.5 rounded-full bg-gray-100 dark:bg-white/10">Cancel</button>
                <button
                  disabled={!commentDraft.trim()}
                  onClick={() => {
                    if (!commentDraft.trim()) return;
                    const selected = editor?.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to, " ").trim();
                    onAddComment(selected?.slice(0, 80) || "Document note", commentDraft.trim());
                    setCommentDraft("");
                    close();
                  }}
                  className="px-4 py-1.5 rounded-full bg-blue-600 text-white font-medium disabled:opacity-40"
                >
                  Add comment
                </button>
              </div>
            </div>
          )}

          {activeModal === "link" && (
            <div className="space-y-3">
              <label className="block">
                <span className="text-gray-500">Web address</span>
                <input
                  ref={linkInputRef}
                  autoFocus
                  value={linkDraft}
                  onChange={(e) => { setLinkDraft(e.target.value); setLinkError(""); }}
                  onKeyDown={(e) => { if (e.key === "Enter") document.getElementById("docs-insert-link")?.click(); }}
                  placeholder="https://example.com"
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent"
                />
              </label>
              {linkError && <p className="text-red-600">{linkError}</p>}
              <div className="flex justify-end gap-2">
                <button onClick={close} className="px-4 py-1.5 rounded-full bg-gray-100 dark:bg-white/10">Cancel</button>
                <button
                  id="docs-insert-link"
                  onClick={() => {
                    const rawLink = linkInputRef.current?.value.trim() || linkDraft.trim();
                    if (!editor || !rawLink) return;
                    const href = /^(https?:\/\/|mailto:)/i.test(rawLink) ? rawLink : `https://${rawLink}`;
                    try {
                      const parsed = new URL(href);
                      if (!["http:", "https:", "mailto:"].includes(parsed.protocol)) throw new Error("unsupported protocol");
                    } catch {
                      setLinkError("Enter a valid http, https, or email link.");
                      return;
                    }
                    const selection = pendingSelection || {
                      from: editor.state.selection.from,
                      to: editor.state.selection.to,
                    };
                    if (selection.from === selection.to) {
                      editor.chain().focus().setTextSelection(selection.from).insertContent({ type: "text", text: href, marks: [{ type: "link", attrs: { href } }] }).run();
                    } else {
                      editor.chain().focus().setTextSelection(selection).setLink({ href }).run();
                    }
                    setPendingSelection(null);
                    setLinkDraft("");
                    setLinkError("");
                    close();
                  }}
                  className="px-4 py-1.5 rounded-full bg-blue-600 text-white font-medium"
                >
                  Insert link
                </button>
              </div>
            </div>
          )}

          {activeModal === "wordCount" && (
            <div className="space-y-2.5">
              <Row label="Pages" value={String(pages)} />
              <Row label="Words" value={String(words)} />
              <Row label="Characters" value={String(chars)} />
              <Row label="Characters excluding spaces" value={String(charsNoSpaces)} />
              <Row label="Estimated reading time" value={`${Math.max(1, Math.ceil(words / 200))} min`} />
            </div>
          )}

          {activeModal === "pageSetup" && (
            <div className="space-y-3">
              <div className="flex gap-2">
                <button
                  onClick={() => setPageless(false)}
                  className={`flex-1 py-2 rounded-xl border font-medium ${!pageless ? "border-blue-500 bg-blue-50 dark:bg-blue-500/15 text-blue-700" : "border-gray-200 dark:border-white/10"}`}
                >
                  Pages
                </button>
                <button
                  onClick={() => setPageless(true)}
                  className={`flex-1 py-2 rounded-xl border font-medium ${pageless ? "border-blue-500 bg-blue-50 dark:bg-blue-500/15 text-blue-700" : "border-gray-200 dark:border-white/10"}`}
                >
                  Pageless
                </button>
              </div>
              {!pageless && (
                <>
                <label className="block">
                  <span className="text-gray-500">Paper size</span>
                  <select
                    aria-label="Paper size"
                    value={paperSize}
                    onChange={(e) => setPaperSize(e.target.value as keyof typeof PAPER_SIZES)}
                    className="mt-1 w-full px-2.5 py-2 rounded-lg border border-gray-200 dark:border-white/15 bg-white dark:bg-[#202124]"
                  >
                    <optgroup label="ISO paper sizes">
                      {(Object.keys(PAPER_SIZES).filter((size) => /^[AB]/.test(size)) as Array<keyof typeof PAPER_SIZES>).map((size) => (
                        <option key={size} value={size}>{PAPER_SIZES[size].label}</option>
                      ))}
                    </optgroup>
                    <optgroup label="North American paper sizes">
                      {(Object.keys(PAPER_SIZES).filter((size) => !/^[AB]/.test(size)) as Array<keyof typeof PAPER_SIZES>).map((size) => (
                        <option key={size} value={size}>{PAPER_SIZES[size].label}</option>
                      ))}
                    </optgroup>
                  </select>
                </label>
                <div className="flex gap-2">
                  <button
                    onClick={() => setOrientation("portrait")}
                    className={`flex-1 py-1.5 rounded-xl border ${orientation === "portrait" ? "border-blue-500 bg-blue-50 dark:bg-blue-500/15 text-blue-700" : "border-gray-200 dark:border-white/10"}`}
                  >
                    Portrait
                  </button>
                  <button
                    onClick={() => setOrientation("landscape")}
                    className={`flex-1 py-1.5 rounded-xl border ${orientation === "landscape" ? "border-blue-500 bg-blue-50 dark:bg-blue-500/15 text-blue-700" : "border-gray-200 dark:border-white/10"}`}
                  >
                    Landscape
                  </button>
                </div>
                </>
              )}
              <div className="grid grid-cols-2 gap-2">
                <label>
                  <span className="text-gray-500">Left margin (px)</span>
                  <input type="number" value={leftMargin} onChange={(e) => setLeftMargin(Number(e.target.value))} className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-transparent" />
                </label>
                <label>
                  <span className="text-gray-500">Right margin (px)</span>
                  <input type="number" value={rightMargin} onChange={(e) => setRightMargin(Number(e.target.value))} className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-transparent" />
                </label>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Page color</span>
                <input type="color" value={pageColor} onChange={(e) => setPageColor(e.target.value)} className="w-8 h-8 rounded cursor-pointer" />
              </div>
            </div>
          )}

          {activeModal === "versionHistory" && (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {versions.length === 0 ? (
                <p className="text-gray-500">No snapshots yet. Click File → Version history to save a snapshot.</p>
              ) : (
                versions.map((v) => (
                  <div key={v.id} className="flex items-center justify-between p-2.5 rounded-xl bg-gray-50 dark:bg-white/5">
                    <div>
                      <div className="font-medium">{v.label}</div>
                      <div className="text-[11px] text-gray-400">{formatRelativeDate(v.createdAt)}</div>
                    </div>
                    <button
                      onClick={() => {
                        onRestoreContent(v.content);
                        close();
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-600 text-white"
                    >
                      <RotateCcw className="w-3 h-3" /> Restore
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {activeModal === "symbols" && (
            <div className="grid grid-cols-10 gap-1.5">
              {SPECIAL_SYMBOLS.map((sym) => (
                <button
                  key={sym}
                  onClick={() => {
                    editor?.chain().focus().insertContent(sym).run();
                    close();
                  }}
                  className="h-8 rounded-lg border border-gray-200 dark:border-white/10 hover:bg-blue-50 dark:hover:bg-blue-500/20 text-sm font-medium"
                >
                  {sym}
                </button>
              ))}
            </div>
          )}

          {activeModal === "citations" && (
            <div className="space-y-2.5">
              <div className="flex gap-1.5">
                {(["APA", "MLA", "IEEE"] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => setCiteStyle(s)}
                    className={`px-3 py-1 rounded-full ${citeStyle === s ? "bg-blue-600 text-white" : "bg-gray-100 dark:bg-white/10"}`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <input value={citeAuthor} onChange={(e) => setCiteAuthor(e.target.value)} placeholder="Author" className="w-full px-3 py-1.5 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent" />
              <input value={citeYear} onChange={(e) => setCiteYear(e.target.value)} placeholder="Year" className="w-full px-3 py-1.5 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent" />
              <input value={citeTitle} onChange={(e) => setCiteTitle(e.target.value)} placeholder="Title" className="w-full px-3 py-1.5 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent" />
              <button
                onClick={() => {
                  const formatted =
                    citeStyle === "APA"
                      ? `${citeAuthor} (${citeYear}). ${citeTitle}.`
                      : citeStyle === "MLA"
                      ? `${citeAuthor} "${citeTitle}." ${citeYear}.`
                      : `[1] ${citeAuthor}, "${citeTitle}," ${citeYear}.`;
                  editor?.chain().focus().insertContent(`<p>${formatted}</p>`).run();
                  close();
                }}
                className="w-full py-2 rounded-full bg-blue-600 text-white font-semibold"
              >
                Insert {citeStyle} Citation into Document
              </button>
            </div>
          )}

          {activeModal === "shortcuts" && (
            <div className="space-y-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  autoFocus
                  value={shortcutQuery}
                  onChange={(e) => setShortcutQuery(e.target.value)}
                  placeholder="Filter shortcuts (e.g. bold, table, indent, heading)..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent focus:outline-none focus:border-blue-500"
                />
              </div>
              <div className="max-h-80 overflow-y-auto pr-1 space-y-3">
                {WORD_SHORTCUT_GROUPS.map((group) => {
                  const q = shortcutQuery.trim().toLowerCase();
                  const filtered = q
                    ? group.items.filter(
                        (item) =>
                          item.label.toLowerCase().includes(q) ||
                          item.win.toLowerCase().includes(q) ||
                          item.mac.toLowerCase().includes(q)
                      )
                    : group.items;
                  if (filtered.length === 0) return null;
                  const mac = isMacPlatform();
                  return (
                    <div key={group.title} className="space-y-1">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                        {group.title}
                      </div>
                      {filtered.map((item) => (
                        <Row
                          key={item.label}
                          label={item.label}
                          value={mac ? item.mac : item.win}
                        />
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeModal === "details" && (
            <div className="space-y-2">
              <Row label="Document title" value={title} />
              <Row label="Storage" value="Local Browser IndexedDB (Offline)" />
              <Row label="Layout" value={pageless ? "Pageless" : `${paperSize}, ${orientation} (${leftMargin}px / ${rightMargin}px margins)`} />
              <Row label="Words / Pages" value={`${words} words · ~${pages} page(s)`} />
            </div>
          )}

          {activeModal === "menuSearch" && (
            <div className="space-y-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  autoFocus
                  value={menuQuery}
                  onChange={(e) => setMenuQuery(e.target.value)}
                  placeholder="Type a command (e.g. table, word count, symbol, pdf)..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent focus:outline-none focus:border-blue-500"
                />
              </div>
              <div className="max-h-56 overflow-y-auto space-y-1">
                {quickCommands
                  .filter((c) => c.label.toLowerCase().includes(menuQuery.toLowerCase()))
                  .map((c) => (
                    <button
                      key={c.label}
                      onClick={() => {
                        close();
                        c.run();
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-blue-50 dark:hover:bg-white/10"
                    >
                      {c.label}
                    </button>
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-1 border-b border-gray-100 dark:border-white/5 last:border-0">
      <span className="text-gray-500">{label}</span>
      <span className="font-medium text-gray-900 dark:text-gray-100">{value}</span>
    </div>
  );
}
