"use client";

import React, { useEffect, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TaskItem from "@tiptap/extension-task-item";
import TaskList from "@tiptap/extension-task-list";
import Table from "@tiptap/extension-table";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import TableRow from "@tiptap/extension-table-row";
import Image from "@tiptap/extension-image";
import ImageResize from "tiptap-extension-resize-image";
import Underline from "@tiptap/extension-underline";
import FontFamily from "@tiptap/extension-font-family";
import TextStyle from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import TextAlign from "@tiptap/extension-text-align";
import Link from "@tiptap/extension-link";
import {
  Trash2,
  FileText,
  Plus,
  ListTree,
  Check,
  ArrowLeft,
  MoreVertical,
  Copy,
  Pencil,
  Download,
  LayoutTemplate,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ArrowUp,
  ArrowDown,
  FilePlus2,
} from "lucide-react";

import type { ToolWorkspaceProps } from "../types";
import { downloadBlob, formatRelativeDate } from "@/lib/utils";
import { getKV, setKV } from "@/lib/storage";
import { FontSizeExtensions } from "./docs/extensions/font-size";
import { LineHeightExtension } from "./docs/extensions/line-height";
import { IndentExtension } from "./docs/extensions/indent";
import { FormattingMarksExtension } from "./docs/extensions/formatting-marks";
import { handleWordEditorKeyDown } from "./docs/shortcuts";
import { LEFT_MARGIN_DEFAULT, PAPER_SIZES, RIGHT_MARGIN_DEFAULT, useDocsEditorStore, type DocComment, type DocVersion, type PaperSize } from "./docs/store";
import { DOCS_TEMPLATES, type DocsTemplate } from "./docs/templates";
import { DocsNavbar } from "./docs/Navbar";
import { DocsToolbar } from "./docs/Toolbar";
import { Ruler } from "./docs/Ruler";
import { DocsModals } from "./docs/DocsModals";
import { DocsHome } from "./docs/DocsHome";

interface DocTab {
  id: string;
  title: string;
  content: string;
  pages?: string[];
}

interface LocalDocument {
  id: string;
  title: string;
  content: string;
  tabs?: DocTab[];
  updatedAt: number;
  isDocx?: boolean;
  shared?: boolean;
  comments?: DocComment[];
  versions?: DocVersion[];
  paperSize?: PaperSize;
  orientation?: "portrait" | "landscape";
  leftMargin?: number;
  rightMargin?: number;
}

function getTabPages(tab: DocTab): string[] {
  if (tab.pages && tab.pages.length > 0) return tab.pages;
  return [tab.content || "<p></p>"];
}

function getDocTabs(doc: LocalDocument): DocTab[] {
  if (doc.tabs && doc.tabs.length > 0) return doc.tabs;
  return [{ id: "tab-1", title: "Tab 1", content: doc.content || "<p></p>", pages: [doc.content || "<p></p>"] }];
}

const DEFAULT_DOCS: LocalDocument[] = [
  {
    id: "doc-resume-swiss",
    title: "Resume",
    content: DOCS_TEMPLATES[1].initialContent,
    updatedAt: Date.now() - 1000 * 60 * 35,
  },
  {
    id: "doc-welcome",
    title: "Software Development Proposal",
    content: DOCS_TEMPLATES[7].initialContent,
    tabs: [
      {
        id: "tab-1",
        title: "Tab 1",
        content: DOCS_TEMPLATES[7].initialContent,
        pages: [
          DOCS_TEMPLATES[7].initialContent,
          "<h1>Page 2 — Implementation Plan &amp; Milestones</h1><h2>Phase 1: Campus Rollout</h2><p>Deploy offline-first PWA workspace across student labs and mobile devices.</p><h2>Phase 2: Evaluation</h2><p>Collect feedback from UG, KNUST, UCC, and Ashesi students.</p>",
        ],
      },
      {
        id: "tab-2",
        title: "Research Notes",
        content: "<h1>Research Notes</h1><h2>Key References</h2><ul><li>Ghana Higher Education Digital Report (2025)</li><li>Offline-First Web Applications Study</li></ul>",
        pages: [
          "<h1>Research Notes</h1><h2>Key References</h2><ul><li>Ghana Higher Education Digital Report (2025)</li><li>Offline-First Web Applications Study</li></ul>",
        ],
      },
    ],
    updatedAt: Date.now() - 1000 * 60 * 120,
    shared: true,
  },
  {
    id: "doc-bio-report",
    title: "BIO 102 Science Lab Report",
    content: DOCS_TEMPLATES[2].initialContent,
    updatedAt: Date.now() - 1000 * 60 * 60 * 24,
  },
  {
    id: "doc-notes-docx",
    title: "Semester Exam Revision.docx",
    content: DOCS_TEMPLATES[3].initialContent,
    updatedAt: Date.now() - 1000 * 60 * 60 * 48,
    isDocx: true,
    shared: true,
  },
  {
    id: "doc-project-tropic",
    title: "Campus Digital Hub Proposal",
    content: DOCS_TEMPLATES[6].initialContent,
    updatedAt: Date.now() - 1000 * 60 * 60 * 72,
    shared: true,
  },
];

export default function WordEditorTool({ attachedFiles, onSaveProject, onRegisterBackHandler }: ToolWorkspaceProps) {
  const {
    setEditor,
    bump,
    leftMargin,
    rightMargin,
    zoom,
    showRuler,
    showOutline,
    setShowOutline,
    pageless,
    orientation,
    paperSize,
    pageColor,
    mode,
    showHeaderFooter,
    headerText,
    setHeaderText,
    footerText,
    setFooterText,
    showPageNumbers,
    showLineNumbers,
    isFullscreen,
    comments,
    setComments,
    versions,
    setVersions,
    setPaperSize,
    setOrientation,
    setLeftMargin,
    setRightMargin,
    activeModal,
    setActiveModal,
    setPendingSelection,
    copiedMarks,
    setCopiedMarks,
    showFormattingMarks,
    setShowFormattingMarks,
  } = useDocsEditorStore();

  const [view, setView] = useState<"editor" | "home">("home");
  const [docs, setDocs] = useState<LocalDocument[]>(DEFAULT_DOCS);
  const [docsLoaded, setDocsLoaded] = useState(false);
  const [activeDocId, setActiveDocId] = useState<string>(DEFAULT_DOCS[0].id);
  const [activeTabId, setActiveTabId] = useState<string>("tab-1");
  const [activePageIdx, setActivePageIdx] = useState<number>(0);
  const [openTabMenuId, setOpenTabMenuId] = useState<string | null>(null);
  const [renamingTabId, setRenamingTabId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [savedLabel, setSavedLabel] = useState("Saved locally");
  const [headings, setHeadings] = useState<{ level: number; text: string }[]>([]);
  const [lineOffsets, setLineOffsets] = useState<number[]>([]);
  const [pagePickerOpen, setPagePickerOpen] = useState(false);
  const pagePickerRef = React.useRef<HTMLDivElement>(null);
  const centerScrollRef = React.useRef<HTMLDivElement>(null);
  const pageRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const [visiblePageIdx, setVisiblePageIdx] = useState(0);
  const [docPickerOpen, setDocPickerOpen] = useState(false);
  const docPickerRef = React.useRef<HTMLDivElement>(null);
  const [renamingActiveDoc, setRenamingActiveDoc] = useState(false);
  const [renamingPickerDocId, setRenamingPickerDocId] = useState<string | null>(null);
  const [docRenameDraft, setDocRenameDraft] = useState("");
  const activeDocTitleInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!docPickerOpen) return;
    const onDown = (e: MouseEvent) => {
      if (docPickerRef.current && !docPickerRef.current.contains(e.target as Node)) {
        setDocPickerOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [docPickerOpen]);

  useEffect(() => {
    if (!pagePickerOpen) return;
    const onDown = (e: MouseEvent) => {
      if (pagePickerRef.current && !pagePickerRef.current.contains(e.target as Node)) {
        setPagePickerOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [pagePickerOpen]);

  const activeDoc = docs.find((d) => d.id === activeDocId) || docs[0];
  const activeTabs = getDocTabs(activeDoc);
  const activeTab = activeTabs.find((t) => t.id === activeTabId) || activeTabs[0];
  const activePages = getTabPages(activeTab);
  const safePageIdx = Math.min(activePageIdx, activePages.length - 1);
  const currentPageHtml = activePages[safePageIdx] || "<p></p>";

  const extractHeadings = (html: string) => {
    if (typeof window === "undefined") return;
    const dom = new DOMParser().parseFromString(html, "text/html");
    const list: { level: number; text: string }[] = [];
    dom.querySelectorAll("h1, h2, h3").forEach((el) => {
      const text = el.textContent?.trim();
      if (text) list.push({ level: Number(el.tagName[1]), text });
    });
    setHeadings(list);
  };

  const selectedPaper = PAPER_SIZES[paperSize];
  const paperWidthMm = orientation === "landscape" ? selectedPaper.heightMm : selectedPaper.widthMm;
  const paperHeightMm = orientation === "landscape" ? selectedPaper.widthMm : selectedPaper.heightMm;
  const pageWidthPx = pageless ? "100%" : `${Math.round((paperWidthMm / 25.4) * 96)}px`;
  const pageHeightPx = Math.round((paperHeightMm / 25.4) * 96);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const style = document.createElement("style");
    style.dataset.hgPrintPageSize = "true";
    const leftMm = Math.max(0, leftMargin) / 96 * 25.4;
    const rightMm = Math.max(0, rightMargin) / 96 * 25.4;
    style.textContent = `@media print { @page { size: ${paperWidthMm}mm ${paperHeightMm}mm; margin: 25.4mm ${rightMm}mm 25.4mm ${leftMm}mm; } }`;
    document.head.querySelectorAll('style[data-hg-print-page-size="true"]').forEach((existing) => existing.remove());
    document.head.appendChild(style);
    return () => style.remove();
  }, [paperWidthMm, paperHeightMm, leftMargin, rightMargin]);

  const editor = useEditor({
    immediatelyRender: false,
    editable: mode === "editing",
    content: currentPageHtml,
    onCreate({ editor: ed }) {
      setEditor(ed);
      extractHeadings(ed.getHTML());
    },
    onDestroy() {
      setEditor(null);
    },
    onUpdate({ editor: ed }) {
      bump();
      const html = ed.getHTML();
      extractHeadings(html);
      setDocs((prev) => {
        const next = prev.map((d) => {
          if (d.id !== activeDocId) return d;
          const tabs = getDocTabs(d).map((t) => {
            if (t.id !== activeTab.id) return t;
            const pages = [...getTabPages(t)];
            const idx = Math.min(activePageIdx, pages.length - 1);
            pages[idx] = html;
            return { ...t, pages, content: pages.join('<hr style="page-break-after: always;" />') };
          });
          return { ...d, content: tabs[0]?.content || html, tabs, updatedAt: Date.now() };
        });
        setKV("hg_google_docs", next);
        return next;
      });
      setSavedLabel("Saved locally");
    },
    onSelectionUpdate() {
      bump();
    },
    onTransaction() {
      bump();
    },
    editorProps: {
      attributes: {
        style: `padding-left: ${leftMargin}px; padding-right: ${rightMargin}px; background-color: ${pageColor};`,
        class:
          "focus:outline-none print:border-0 flex flex-col min-h-[1054px] pt-10 pb-10 cursor-text text-black",
      },
    },
    extensions: [
      StarterKit,
      Table.configure({ resizable: true }),
      TableCell,
      TableHeader,
      TableRow,
      TaskList,
      TaskItem.configure({ nested: true }),
      Image,
      ImageResize,
      Underline,
      FontFamily,
      TextStyle,
      Color,
      LineHeightExtension.configure({
        types: ["heading", "paragraph"],
        defaultLineHeight: "1.5",
      }),
      FontSizeExtensions,
      IndentExtension.configure({
        types: ["heading", "paragraph"],
      }),
      FormattingMarksExtension,
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
      Link.configure({
        openOnClick: false,
        autolink: true,
        defaultProtocol: "https",
      }),
      Highlight.configure({
        multicolor: true,
      }),
    ],
  });

  useEffect(() => {
    const root = editor?.view?.dom;
    if (!root || !showLineNumbers) {
      setLineOffsets([]);
      return;
    }
    const updateLineNumbers = () => {
      const range = document.createRange();
      range.selectNodeContents(root);
      const rootTop = root.getBoundingClientRect().top;
      const offsets: number[] = [];
      for (const rect of Array.from(range.getClientRects())) {
        if (!rect.width || !rect.height) continue;
        const top = Math.max(0, Math.round(rect.top - rootTop));
        const sameRenderedLine = offsets.some((offset) => Math.abs(offset - top) <= Math.max(8, rect.height * 0.5));
        if (!sameRenderedLine) offsets.push(top);
      }
      offsets.sort((a, b) => a - b);
      setLineOffsets(offsets);
    };
    updateLineNumbers();
    const observer = new ResizeObserver(updateLineNumbers);
    observer.observe(root);
    const mutationObserver = new MutationObserver(updateLineNumbers);
    mutationObserver.observe(root, { childList: true, characterData: true, subtree: true });
    return () => {
      observer.disconnect();
      mutationObserver.disconnect();
    };
  }, [editor, headings, showLineNumbers, zoom, pageWidthPx, pageHeightPx]);

  const handleSaveDocument = React.useCallback(() => {
    if (!editor) return;
    const html = editor.getHTML();
    setDocs((prev) => {
      const next = prev.map((d) => {
        if (d.id !== activeDocId) return d;
        const tabs = getDocTabs(d).map((t) => {
          if (t.id !== activeTab.id) return t;
          const pages = [...getTabPages(t)];
          const idx = Math.min(activePageIdx, pages.length - 1);
          pages[idx] = html;
          return { ...t, pages, content: pages.join('<hr style="page-break-after: always;" />') };
        });
        return { ...d, content: tabs[0]?.content || html, tabs, updatedAt: Date.now() };
      });
      setKV("hg_google_docs", next);
      return next;
    });
    onSaveProject?.(activeDoc.title, "Google Docs Clone · Local Document");
    setSavedLabel("Saved just now");
  }, [editor, activeDocId, activeTab.id, activePageIdx, activeDoc.title, onSaveProject]);

  const shortcutCtxRef = React.useRef({
    copiedMarks,
    activeModal,
    showFormattingMarks,
    handleSaveDocument,
  });
  shortcutCtxRef.current = {
    copiedMarks,
    activeModal,
    showFormattingMarks,
    handleSaveDocument,
  };

  useEffect(() => {
    const root = editor?.view?.dom;
    if (!root) return;
    const onEditorShortcut = (event: KeyboardEvent) => {
      const latest = shortcutCtxRef.current;
      handleWordEditorKeyDown(event, {
        editor,
        copiedMarks: latest.copiedMarks,
        setCopiedMarks,
        activeModal: latest.activeModal,
        setActiveModal,
        setPendingSelection,
        onSaveDocument: latest.handleSaveDocument,
        onPrintDocument: () => window.print(),
        onToggleFormattingMarks: () => {
          const next = !latest.showFormattingMarks;
          editor.commands.setFormattingMarks(next);
          setShowFormattingMarks(next);
        },
      });
    };
    root.addEventListener("keydown", onEditorShortcut, true);
    return () => root.removeEventListener("keydown", onEditorShortcut, true);
  }, [editor, setActiveModal, setPendingSelection, setCopiedMarks, setShowFormattingMarks]);

  // Sync editable mode
  useEffect(() => {
    editor?.setEditable(mode === "editing");
  }, [editor, mode]);

  // Sync margins & page color dynamically
  useEffect(() => {
    if (editor?.view?.dom) {
      editor.view.dom.style.paddingLeft = `${leftMargin}px`;
      editor.view.dom.style.paddingRight = `${rightMargin}px`;
      editor.view.dom.style.backgroundColor = pageColor;
      editor.view.dom.style.minHeight = pageless ? "900px" : `${pageHeightPx}px`;
    }
  }, [editor, leftMargin, rightMargin, pageColor, pageless, pageHeightPx]);

  // Load persisted docs from IndexedDB
  useEffect(() => {
    getKV<LocalDocument[]>("hg_google_docs", []).then((stored) => {
      if (stored && stored.length > 0) {
        setDocs(stored);
        const firstDoc = stored[0];
        const firstTab = getDocTabs(firstDoc)[0];
        const firstPage = getTabPages(firstTab)[0];
        setActiveDocId(firstDoc.id);
        setActiveTabId(firstTab.id);
        setActivePageIdx(0);
        setComments(firstDoc.comments || []);
        setVersions(firstDoc.versions || []);
        setPaperSize(firstDoc.paperSize || "A4");
        setOrientation(firstDoc.orientation || "portrait");
        setLeftMargin(firstDoc.leftMargin ?? LEFT_MARGIN_DEFAULT);
        setRightMargin(firstDoc.rightMargin ?? RIGHT_MARGIN_DEFAULT);
        editor?.commands.setContent(firstPage);
        extractHeadings(firstPage);
      }
      setDocsLoaded(true);
    });
  }, [editor]);

  useEffect(() => {
    if (!docsLoaded || !activeDocId) return;
    setDocs((prev) => {
      const current = prev.find((doc) => doc.id === activeDocId);
      if (!current || (
        current.paperSize === paperSize && current.orientation === orientation &&
        current.leftMargin === leftMargin && current.rightMargin === rightMargin
      )) return prev;
      const next = prev.map((doc) => doc.id === activeDocId
        ? { ...doc, paperSize, orientation, leftMargin, rightMargin, updatedAt: Date.now() }
        : doc
      );
      setKV("hg_google_docs", next);
      return next;
    });
  }, [docsLoaded, activeDocId, paperSize, orientation, leftMargin, rightMargin]);

  useEffect(() => {
    if (!activeDocId) return;
    setDocs((prev) => {
      const current = prev.find((doc) => doc.id === activeDocId);
      if (!current || current.versions === versions) return prev;
      const next = prev.map((doc) => doc.id === activeDocId ? { ...doc, versions } : doc);
      setKV("hg_google_docs", next);
      return next;
    });
  }, [activeDocId, versions]);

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

  // Import attached .docx from prompt bar
  useEffect(() => {
    const docxFile = attachedFiles?.find((f) => f.name.toLowerCase().endsWith(".docx"));
    if (docxFile && editor) {
      handleImportDocx(docxFile);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attachedFiles, editor]);

  const openDocument = (doc: LocalDocument) => {
    const firstTab = getDocTabs(doc)[0];
    const firstPage = getTabPages(firstTab)[0];
    setActiveDocId(doc.id);
    setActiveTabId(firstTab.id);
    setActivePageIdx(0);
    setComments(doc.comments || []);
    setVersions(doc.versions || []);
    setPaperSize(doc.paperSize || "A4");
    setOrientation(doc.orientation || "portrait");
    setLeftMargin(doc.leftMargin ?? LEFT_MARGIN_DEFAULT);
    setRightMargin(doc.rightMargin ?? RIGHT_MARGIN_DEFAULT);
    editor?.commands.setContent(firstPage);
    extractHeadings(firstPage);
    setView("editor");
  };

  const switchTab = (tab: DocTab) => {
    const firstPage = getTabPages(tab)[0];
    setActiveTabId(tab.id);
    setActivePageIdx(0);
    editor?.commands.setContent(firstPage);
    extractHeadings(firstPage);
    setOpenTabMenuId(null);
  };

  const saveComments = (nextComments: DocComment[]) => {
    setComments(nextComments);
    setDocs((prev) => {
      const next = prev.map((doc) =>
        doc.id === activeDocId ? { ...doc, comments: nextComments, updatedAt: Date.now() } : doc
      );
      setKV("hg_google_docs", next);
      return next;
    });
  };

  const handleAddComment = (quote: string, text: string) => {
    saveComments([{ id: `cmt-${Date.now()}`, quote, text, createdAt: Date.now() }, ...comments]);
  };

  const handleResolveComment = (id: string) => {
    saveComments(comments.map((comment) =>
      comment.id === id ? { ...comment, resolved: !comment.resolved } : comment
    ));
  };

  const handleRemoveComment = (id: string) => {
    saveComments(comments.filter((comment) => comment.id !== id));
  };

  const goToPage = (idx: number, scroll = true) => {
    const pages = getTabPages(activeTab);
    if (idx < 0 || idx >= pages.length) return;
    setActivePageIdx(idx);
    setVisiblePageIdx(idx);
    editor?.commands.setContent(pages[idx]);
    extractHeadings(pages[idx]);
    if (scroll) {
      requestAnimationFrame(() => {
        pageRefs.current[idx]?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  };

  const addPage = () => {
    const pages = [...getTabPages(activeTab)];
    const insertAt = safePageIdx + 1;
    const blank = `<h2>Page ${insertAt + 1}</h2><p></p>`;
    pages.splice(insertAt, 0, blank);
    const nextDocs = docs.map((d) => {
      if (d.id !== activeDoc.id) return d;
      const tabs = getDocTabs(d).map((t) =>
        t.id === activeTab.id ? { ...t, pages, content: pages.join('<hr style="page-break-after: always;" />') } : t
      );
      return { ...d, tabs, updatedAt: Date.now() };
    });
    setDocs(nextDocs);
    setKV("hg_google_docs", nextDocs);
    setActivePageIdx(insertAt);
    editor?.commands.setContent(blank);
    extractHeadings(blank);
    setSavedLabel(`Added Page ${insertAt + 1}`);
  };

  const movePage = (dir: -1 | 1) => {
    const pages = [...getTabPages(activeTab)];
    const target = safePageIdx + dir;
    if (target < 0 || target >= pages.length) return;
    const [moved] = pages.splice(safePageIdx, 1);
    pages.splice(target, 0, moved);
    const nextDocs = docs.map((d) => {
      if (d.id !== activeDoc.id) return d;
      const tabs = getDocTabs(d).map((t) =>
        t.id === activeTab.id ? { ...t, pages, content: pages.join('<hr style="page-break-after: always;" />') } : t
      );
      return { ...d, tabs, updatedAt: Date.now() };
    });
    setDocs(nextDocs);
    setKV("hg_google_docs", nextDocs);
    setActivePageIdx(target);
    setSavedLabel(`Moved Page ${safePageIdx + 1} → Page ${target + 1}`);
  };

  const deleteCurrentPage = () => {
    const pages = [...getTabPages(activeTab)];
    if (pages.length <= 1) return;
    pages.splice(safePageIdx, 1);
    const nextIdx = Math.max(0, safePageIdx - 1);
    const nextDocs = docs.map((d) => {
      if (d.id !== activeDoc.id) return d;
      const tabs = getDocTabs(d).map((t) =>
        t.id === activeTab.id ? { ...t, pages, content: pages.join('<hr style="page-break-after: always;" />') } : t
      );
      return { ...d, tabs, updatedAt: Date.now() };
    });
    setDocs(nextDocs);
    setKV("hg_google_docs", nextDocs);
    setActivePageIdx(nextIdx);
    editor?.commands.setContent(pages[nextIdx]);
    extractHeadings(pages[nextIdx]);
    setSavedLabel("Deleted page");
  };

  const addTab = () => {
    const tabs = getDocTabs(activeDoc);
    const newTab: DocTab = {
      id: `tab-${Date.now()}`,
      title: `Tab ${tabs.length + 1}`,
      content: `<h1>Tab ${tabs.length + 1}</h1><p></p>`,
    };
    const nextTabs = [...tabs, newTab];
    const nextDocs = docs.map((d) =>
      d.id === activeDoc.id ? { ...d, tabs: nextTabs, updatedAt: Date.now() } : d
    );
    setDocs(nextDocs);
    setKV("hg_google_docs", nextDocs);
    setActiveTabId(newTab.id);
    editor?.commands.setContent(newTab.content);
    extractHeadings(newTab.content);
  };

  const renameTab = (tab: DocTab, name: string) => {
    if (!name || !name.trim()) return;
    const nextTabs = getDocTabs(activeDoc).map((t) =>
      t.id === tab.id ? { ...t, title: name.trim() } : t
    );
    const nextDocs = docs.map((d) =>
      d.id === activeDoc.id ? { ...d, tabs: nextTabs, updatedAt: Date.now() } : d
    );
    setDocs(nextDocs);
    setKV("hg_google_docs", nextDocs);
    setOpenTabMenuId(null);
  };

  const duplicateTab = (tab: DocTab) => {
    const pages = getTabPages(tab).slice();
    const copy: DocTab = {
      id: `tab-${Date.now()}`,
      title: `Copy of ${tab.title}`,
      content: pages.join('<hr style="page-break-after: always;" />'),
      pages,
    };
    const nextTabs = [...getDocTabs(activeDoc), copy];
    const nextDocs = docs.map((d) =>
      d.id === activeDoc.id ? { ...d, tabs: nextTabs, updatedAt: Date.now() } : d
    );
    setDocs(nextDocs);
    setKV("hg_google_docs", nextDocs);
    setActiveTabId(copy.id);
    editor?.commands.setContent(copy.content);
    extractHeadings(copy.content);
    setOpenTabMenuId(null);
  };

  const deleteTab = (tabId: string) => {
    const tabs = getDocTabs(activeDoc);
    if (tabs.length <= 1) return;
    const remaining = tabs.filter((t) => t.id !== tabId);
    const nextDocs = docs.map((d) =>
      d.id === activeDoc.id ? { ...d, tabs: remaining, updatedAt: Date.now() } : d
    );
    setDocs(nextDocs);
    setKV("hg_google_docs", nextDocs);
    if (activeTab.id === tabId) {
      setActiveTabId(remaining[0].id);
      editor?.commands.setContent(remaining[0].content);
      extractHeadings(remaining[0].content);
    }
    setOpenTabMenuId(null);
  };

  const scrollToHeading = (headingText: string) => {
    if (!editor?.view?.dom) return;
    const els = editor.view.dom.querySelectorAll("h1, h2, h3");
    for (const el of Array.from(els)) {
      if (el.textContent?.trim() === headingText) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        break;
      }
    }
  };

  const createFromTemplate = (tpl: DocsTemplate) => {
    const initialTab: DocTab = { id: "tab-1", title: "Tab 1", content: tpl.initialContent };
    const newDoc: LocalDocument = {
      id: `doc-${Date.now()}`,
      title: tpl.id === "blank" ? "Untitled Document" : tpl.label,
      content: tpl.initialContent,
      tabs: [initialTab],
      updatedAt: Date.now(),
    };
    const next = [newDoc, ...docs];
    setDocs(next);
    setKV("hg_google_docs", next);
    setActiveDocId(newDoc.id);
    setActiveTabId(initialTab.id);
    setComments([]);
    setVersions([]);
    setPaperSize("A4");
    setOrientation("portrait");
    setLeftMargin(LEFT_MARGIN_DEFAULT);
    setRightMargin(RIGHT_MARGIN_DEFAULT);
    editor?.commands.setContent(initialTab.content);
    extractHeadings(initialTab.content);
    setView("editor");
    onSaveProject?.(newDoc.title, "Google Docs Clone · Local Document");
  };

  const handleMakeCopy = () => {
    if (!activeDoc) return;
    const copy: LocalDocument = {
      ...activeDoc,
      id: `doc-${Date.now()}`,
      title: `Copy of ${activeDoc.title}`,
      updatedAt: Date.now(),
    };
    const next = [copy, ...docs];
    setDocs(next);
    setKV("hg_google_docs", next);
    setActiveDocId(copy.id);
    setComments(activeDoc.comments || []);
    setVersions(activeDoc.versions || []);
    setSavedLabel("Created copy");
  };

  const handleTitleChange = (newTitle: string) => {
    const next = docs.map((d) =>
      d.id === activeDocId ? { ...d, title: newTitle, updatedAt: Date.now() } : d
    );
    setDocs(next);
    setKV("hg_google_docs", next);
    onSaveProject?.(newTitle, "Google Docs Clone · Local Document");
  };

  const startRenamingActiveDoc = () => {
    setDocRenameDraft(activeDoc?.title || "Untitled Document");
    setRenamingActiveDoc(true);
    setDocPickerOpen(false);
    requestAnimationFrame(() => {
      activeDocTitleInputRef.current?.focus();
      activeDocTitleInputRef.current?.select();
    });
  };

  const commitActiveDocRename = () => {
    const trimmed = docRenameDraft.trim();
    if (trimmed && trimmed !== activeDoc?.title) {
      handleTitleChange(trimmed);
      setSavedLabel("Renamed");
    }
    setRenamingActiveDoc(false);
  };

  const handleDeleteDoc = (id: string) => {
    const remaining = docs.filter((d) => d.id !== id);
    const finalDocs = remaining.length > 0 ? remaining : DEFAULT_DOCS;
    setDocs(finalDocs);
    setKV("hg_google_docs", finalDocs);
    if (activeDocId === id) {
      setActiveDocId(finalDocs[0].id);
      setComments(finalDocs[0].comments || []);
      setVersions(finalDocs[0].versions || []);
      setPaperSize(finalDocs[0].paperSize || "A4");
      setOrientation(finalDocs[0].orientation || "portrait");
      setLeftMargin(finalDocs[0].leftMargin ?? LEFT_MARGIN_DEFAULT);
      setRightMargin(finalDocs[0].rightMargin ?? RIGHT_MARGIN_DEFAULT);
      editor?.commands.setContent(finalDocs[0].content);
      extractHeadings(finalDocs[0].content);
    }
  };

  const handleImportDocx = async (file: File) => {
    try {
      setSavedLabel("Importing .docx...");
      const mammoth = await import("mammoth");
      const result = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() });
      const newDoc: LocalDocument = {
        id: `doc-${Date.now()}`,
        title: file.name,
        content: result.value || "<p></p>",
        updatedAt: Date.now(),
        isDocx: true,
      };
      const next = [newDoc, ...docs];
      setDocs(next);
      setKV("hg_google_docs", next);
      setActiveDocId(newDoc.id);
      setComments([]);
      setVersions([]);
      setPaperSize("A4");
      setOrientation("portrait");
      setLeftMargin(LEFT_MARGIN_DEFAULT);
      setRightMargin(RIGHT_MARGIN_DEFAULT);
      editor?.commands.setContent(newDoc.content);
      extractHeadings(newDoc.content);
      setView("editor");
      setSavedLabel(`Imported ${file.name}`);
    } catch {
      setSavedLabel("Import failed");
    }
  };

  const exportHtmlToDocx = async (docTitle: string, html: string) => {
    try {
      setSavedLabel("Exporting .docx...");
      const {
      Document,
      Packer,
      Paragraph,
      TextRun,
      Run,
      Header,
      Footer,
      PageNumber,
      ImageRun,
      ExternalHyperlink,
      HeadingLevel,
      Table: DocxTable,
      TableRow: DocxRow,
      TableCell: DocxCell,
      WidthType,
      } = await import("docx");

      const dom = new DOMParser().parseFromString(html, "text/html");
    const children: (InstanceType<typeof Paragraph> | InstanceType<typeof DocxTable>)[] = [];
    const cssHexColor = (style: string, property: string) => {
      const value = style.match(new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*([^;]+)`, "i"))?.[1]?.trim();
      if (!value) return undefined;
      const hex = value.match(/^#?([\da-f]{3}|[\da-f]{6})$/i)?.[1];
      if (hex) return hex.length === 3 ? hex.split("").map((digit) => digit + digit).join("") : hex;
      const rgb = value.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
      return rgb ? rgb.slice(1, 4).map((channel) => Number(channel).toString(16).padStart(2, "0")).join("") : undefined;
    };
    type ExportRun = InstanceType<typeof TextRun> | InstanceType<typeof ImageRun> | InstanceType<typeof ExternalHyperlink>;
    const toRuns = (node: Node, marks: Record<string, unknown> = {}): ExportRun[] => {
      if (node.nodeType === Node.TEXT_NODE) {
        return node.textContent ? [new TextRun({ text: node.textContent, ...marks })] : [];
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return [];
      const el = node as HTMLElement;
      const tag = el.tagName.toLowerCase();
      const style = el.getAttribute("style") || "";
      const color = cssHexColor(style, "color");
      const background = cssHexColor(style, "background-color");
      const fontFamily = style.match(/font-family:\s*["']?([^;"']+)/i)?.[1]?.trim();
      const fontSize = style.match(/font-size:\s*([\d.]+)(px|pt)/i);
      const size = fontSize ? Math.round(Number(fontSize[1]) * (fontSize[2].toLowerCase() === "px" ? 1.5 : 2)) : undefined;
      const next: Record<string, unknown> = {
        ...marks,
        ...(tag === "strong" || tag === "b" ? { bold: true } : {}),
        ...(tag === "em" || tag === "i" ? { italics: true } : {}),
        ...(tag === "u" ? { underline: {} } : {}),
        ...(tag === "s" || tag === "del" || tag === "strike" ? { strike: true } : {}),
        ...(color ? { color } : {}),
        ...(background ? { shading: { fill: background, type: "clear" } } : {}),
        ...(fontFamily ? { font: { name: fontFamily.split(",")[0].trim() } } : {}),
        ...(size ? { size } : {}),
      };
      if (tag === "br") return [new TextRun({ break: 1, ...next })];
      if (tag === "a") {
        const linked = { ...next, color: color || "0563C1", underline: {} };
        const runs = Array.from(el.childNodes).flatMap((child) => toRuns(child, linked));
        const href = el.getAttribute("href") || "";
        if (/^(https?:|mailto:)/i.test(href) && runs.length) {
          return [new ExternalHyperlink({ link: href, children: runs as InstanceType<typeof TextRun>[] })];
        }
        return runs;
      }
      if (tag === "img") {
        const src = el.getAttribute("src") || "";
        const match = src.match(/^data:image\/(png|jpe?g|gif|bmp);base64,([\da-z+/=]+)$/i);
        if (!match) return el.getAttribute("alt") ? [new TextRun({ text: `[${el.getAttribute("alt")}]` })] : [];
        const bytes = Uint8Array.from(atob(match[2]), (char) => char.charCodeAt(0));
        const type = match[1].toLowerCase().replace("jpeg", "jpg") as "png" | "jpg" | "gif" | "bmp";
        const width = Math.min(600, Math.max(1, Number(el.getAttribute("width")) || 480));
        const height = Math.min(800, Math.max(1, Number(el.getAttribute("height")) || 320));
        return [new ImageRun({ data: bytes, type, transformation: { width, height } })];
      }
      return Array.from(el.childNodes).flatMap((child) => toRuns(child, next));
    };
    const addParagraph = (el: HTMLElement, options: Record<string, unknown> = {}) => {
      const style = el.getAttribute("style") || "";
      const alignment = style.match(/text-align:\s*(left|center|right|justify)/i)?.[1]?.toLowerCase();
      const lineHeight = style.match(/line-height:\s*([\d.]+)(px|pt)?/i);
      const paragraphSpacing = style.match(/margin-bottom:\s*([\d.]+)px/i);
      const lineSpacing = lineHeight
        ? Math.round(Number(lineHeight[1]) * (lineHeight[2]?.toLowerCase() === "px" ? 15 : lineHeight[2]?.toLowerCase() === "pt" ? 20 : 240))
        : undefined;
      const afterSpacing = paragraphSpacing ? Math.round(Number(paragraphSpacing[1]) * 15) : undefined;
      const heading = ({
        h1: HeadingLevel.HEADING_1,
        h2: HeadingLevel.HEADING_2,
        h3: HeadingLevel.HEADING_3,
        h4: HeadingLevel.HEADING_4,
        h5: HeadingLevel.HEADING_5,
        h6: HeadingLevel.HEADING_6,
      } as Record<string, unknown>)[el.tagName.toLowerCase()];
      children.push(new Paragraph({
        ...options,
        ...(heading ? { heading } : {}),
        ...(alignment ? { alignment } : {}),
        ...(lineSpacing || afterSpacing ? { spacing: { ...(lineSpacing ? { line: lineSpacing } : {}), ...(afterSpacing ? { after: afterSpacing } : {}) } } : {}),
        children: Array.from(el.childNodes).flatMap((node) => toRuns(node)),
      } as never));
    };
    const addBlock = (node: Node) => {
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      const el = node as HTMLElement;
      const tag = el.tagName.toLowerCase();
      if (tag === "table") {
        const rows: InstanceType<typeof DocxRow>[] = [];
        el.querySelectorAll(":scope > tbody > tr, :scope > thead > tr, :scope > tr").forEach((tr) => {
          const cells: InstanceType<typeof DocxCell>[] = [];
          tr.querySelectorAll(":scope > th, :scope > td").forEach((cell) => {
            const cellRuns = Array.from(cell.childNodes).flatMap((child) => toRuns(child));
            cells.push(new DocxCell({ children: [new Paragraph({ children: cellRuns.length ? cellRuns : [new TextRun("")] })] }));
          });
          if (cells.length) rows.push(new DocxRow({ children: cells }));
        });
        if (rows.length) children.push(new DocxTable({ width: { size: 100, type: WidthType.PERCENTAGE }, rows }));
      } else if (tag === "ul" || tag === "ol") {
        el.querySelectorAll(":scope > li").forEach((li, idx) => {
          const runs = Array.from(li.childNodes).filter((child) => !(child instanceof HTMLElement && ["ul", "ol"].includes(child.tagName.toLowerCase()))).flatMap((child) => toRuns(child));
          const content = tag === "ol" ? [new TextRun({ text: `${idx + 1}. ` }), ...runs] : runs;
          children.push(new Paragraph({ ...(tag === "ul" ? { bullet: { level: 0 } } : {}), children: content.length ? content : [new TextRun("")] }));
          li.querySelectorAll(":scope > ul > li, :scope > ol > li").forEach((nested) => addParagraph(nested as HTMLElement, { bullet: { level: 1 } }));
        });
      } else if (tag === "hr") {
        children.push(new Paragraph({ pageBreakBefore: /page-break-after:\s*always/i.test(el.getAttribute("style") || "") }));
      } else if (["p", "h1", "h2", "h3", "h4", "h5", "h6", "blockquote"].includes(tag)) {
        addParagraph(el, tag === "blockquote" ? { indent: { left: 720 } } : {});
      } else {
        Array.from(el.childNodes).forEach(addBlock);
      }
    };
    Array.from(dom.body.childNodes).forEach(addBlock);

      const doc = new Document({
      sections: [{
        properties: {
          page: {
            size: {
              width: Math.round((paperWidthMm / 25.4) * 1440),
              height: Math.round((paperHeightMm / 25.4) * 1440),
              orientation: orientation === "landscape" ? "landscape" : "portrait",
            },
            margin: {
              top: 1440,
              bottom: 1440,
              left: Math.max(0, Math.round(leftMargin * 15)),
              right: Math.max(0, Math.round(rightMargin * 15)),
            },
          },
          ...(showLineNumbers ? { lineNumbers: { countBy: 1, start: 1, restart: "continuous" } } : {}),
        },
        ...(showHeaderFooter ? { headers: { default: new Header({ children: [new Paragraph(headerText)] }) } } : {}),
        ...(showHeaderFooter || showPageNumbers ? {
          footers: {
            default: new Footer({ children: [new Paragraph({
              children: [
                ...(showHeaderFooter ? [new TextRun(footerText)] : []),
                ...(showPageNumbers ? [new TextRun(showHeaderFooter ? "   Page " : "Page "), new Run({ children: [PageNumber.CURRENT] })] : []),
              ],
            })] }),
          },
        } : {}),
        children: children.length ? children : [new Paragraph("")],
      }],
      });
      const blob = await Packer.toBlob(doc);
      downloadBlob(blob, `${docTitle.replace(/\.docx$/i, "").replace(/[^a-z0-9]+/gi, "_")}.docx`);
      setSavedLabel("Exported .docx");
    } catch (error) {
      console.error("DOCX export failed", error);
      setSavedLabel("DOCX export failed");
    }
  };

  const handleExportDocx = async () => {
    if (!editor || !activeDoc) return;
    const fullDocHtml = getDocTabs(activeDoc)
      .flatMap((tab) => getTabPages(tab))
      .join('<hr style="page-break-after: always;" />');
    await exportHtmlToDocx(activeDoc.title, fullDocHtml);
  };

  const handleDuplicateById = (id: string) => {
    const target = docs.find((d) => d.id === id);
    if (!target) return;
    const copy: LocalDocument = {
      ...target,
      id: `doc-${Date.now()}`,
      title: `Copy of ${target.title}`,
      updatedAt: Date.now(),
    };
    const next = [copy, ...docs];
    setDocs(next);
    setKV("hg_google_docs", next);
  };

  const handleRenameById = (id: string, newTitle: string) => {
    const next = docs.map((d) =>
      d.id === id ? { ...d, title: newTitle, updatedAt: Date.now() } : d
    );
    setDocs(next);
    setKV("hg_google_docs", next);
  };

  // VIEW A: Google Docs Front Page (Templates Gallery + 5-Column Recent Docs Grid)
  if (view === "home") {
    return (
      <DocsHome
        docs={docs}
        selectedDocId={activeDocId}
        onCreateFromTemplate={createFromTemplate}
        onOpenDoc={(id) => {
          const found = docs.find((d) => d.id === id);
          if (found) openDocument(found);
        }}
        onDeleteDoc={handleDeleteDoc}
        onDuplicateDoc={handleDuplicateById}
        onRenameDoc={handleRenameById}
        onExportDocxById={(id) => {
          const found = docs.find((d) => d.id === id);
          if (found) {
            const html = getDocTabs(found).flatMap((tab) => getTabPages(tab)).join('<hr style="page-break-after: always;" />');
            exportHtmlToDocx(found.title, html);
          }
        }}
        onImportDocx={handleImportDocx}
      />
    );
  }

  // VIEW B: Full Google Docs Document Editor
  return (
    <div
      className={
        isFullscreen
          ? "fixed inset-0 z-50 flex flex-col bg-[#F9FBFD] dark:bg-[#161718] overflow-hidden"
          : "h-full rounded-2xl border border-gray-200/80 dark:border-white/10 bg-[#F9FBFD] dark:bg-[#1a1b1c] shadow-xs flex flex-col overflow-hidden"
      }
    >
      {/* Multi-Document Switcher Strip (top pill below back arrow) */}
      <div className="pl-14 pr-4 pt-5 pb-2 bg-[#F9FBFD] dark:bg-[#161718] border-b border-gray-200/70 dark:border-white/10 shrink-0 print:hidden relative z-40">
        <div className="flex items-center gap-2 min-h-8 text-xs">
        <div ref={docPickerRef} className="relative flex items-center gap-1">
          {renamingActiveDoc ? (
            <input
              ref={activeDocTitleInputRef}
              type="text"
              value={docRenameDraft}
              onChange={(e) => setDocRenameDraft(e.target.value)}
              onBlur={commitActiveDocRename}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  commitActiveDocRename();
                } else if (e.key === "Escape") {
                  e.preventDefault();
                  setRenamingActiveDoc(false);
                }
              }}
              className="px-3 py-1 rounded-full bg-white dark:bg-[#232428] text-gray-900 dark:text-white border border-blue-500 focus:outline-none font-medium w-[220px]"
            />
          ) : (
            <>
              <button
                type="button"
                onClick={() => setDocPickerOpen((v) => !v)}
                onDoubleClick={(e) => {
                  e.preventDefault();
                  startRenamingActiveDoc();
                }}
                title="Click to switch documents · Double-click to rename"
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white dark:bg-[#232428] text-gray-900 dark:text-white shadow-2xs border border-gray-200 dark:border-white/15 font-medium max-w-[240px]"
              >
                <span className="truncate">{activeDoc?.title || "Untitled Document"}</span>
                <span className="text-[10px] text-gray-400 shrink-0">({docs.length})</span>
                <ChevronDown className="w-3.5 h-3.5 text-gray-500 shrink-0" />
              </button>
              <button
                type="button"
                onClick={startRenamingActiveDoc}
                title="Rename document"
                aria-label="Rename document"
                className="p-1.5 rounded-full text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-white/80 dark:hover:bg-white/10 transition-colors shrink-0"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          {docPickerOpen && (
            <div className="absolute left-0 top-full mt-1.5 w-72 max-h-64 overflow-y-auto rounded-xl bg-white dark:bg-[#252628] shadow-xl border border-gray-200 dark:border-white/10 p-1.5 z-50 space-y-0.5">
              {docs.map((d) => {
                const isCurr = d.id === activeDoc?.id;
                const isRenamingThis = renamingPickerDocId === d.id;
                return (
                  <div
                    key={d.id}
                    onClick={() => {
                      if (isRenamingThis) return;
                      openDocument(d);
                      setDocPickerOpen(false);
                    }}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors ${
                      isCurr
                        ? "bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-200 font-medium"
                        : "text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/10"
                    }`}
                  >
                    {isRenamingThis ? (
                      <input
                        autoFocus
                        type="text"
                        value={docRenameDraft}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => setDocRenameDraft(e.target.value)}
                        onBlur={() => {
                          const trimmed = docRenameDraft.trim();
                          if (trimmed) handleRenameById(d.id, trimmed);
                          setRenamingPickerDocId(null);
                        }}
                        onKeyDown={(e) => {
                          e.stopPropagation();
                          if (e.key === "Enter") {
                            e.preventDefault();
                            const trimmed = docRenameDraft.trim();
                            if (trimmed) handleRenameById(d.id, trimmed);
                            setRenamingPickerDocId(null);
                          } else if (e.key === "Escape") {
                            e.preventDefault();
                            setRenamingPickerDocId(null);
                          }
                        }}
                        className="flex-1 min-w-0 px-1.5 py-0.5 rounded bg-white dark:bg-[#1e1f20] text-gray-900 dark:text-white border border-blue-500 focus:outline-none text-xs"
                      />
                    ) : (
                      <span className="truncate">{d.title}</span>
                    )}
                    <div className="flex items-center gap-0.5 shrink-0">
                      {!isRenamingThis && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDocRenameDraft(d.title);
                            setRenamingPickerDocId(d.id);
                          }}
                          title="Rename document"
                          className="text-gray-400 hover:text-blue-600 p-0.5 leading-none"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                      )}
                      {docs.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteDoc(d.id);
                          }}
                          title="Close document"
                          className="text-gray-400 hover:text-red-500 px-1 leading-none"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => createFromTemplate(DOCS_TEMPLATES[0])}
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
            <span>Docs Home</span>
          </button>
          <button
            type="button"
            onClick={handleExportDocx}
            className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-semibold bg-[#1a73e8] hover:bg-[#1557b0] text-white"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export .DOCX</span>
          </button>
        </div>
        </div>
      </div>

      {/* Top Navbar (9 Menus) + Pill Toolbar */}
      <div className="flex flex-col gap-y-2 px-4 pt-2 pb-2 bg-[#F9FBFD] dark:bg-[#161718] border-b border-gray-200/70 dark:border-white/10 print:hidden relative z-30">
        <DocsNavbar
          title={activeDoc?.title || "Untitled Document"}
          onTitleChange={handleTitleChange}
          onRenameClick={startRenamingActiveDoc}
          onNewDocument={() => createFromTemplate(DOCS_TEMPLATES[0])}
          onMakeCopy={handleMakeCopy}
          onDeleteCurrent={() => activeDoc && handleDeleteDoc(activeDoc.id)}
          onOpenTemplates={() => setView("home")}
          onExportDocx={handleExportDocx}
          onImportDocx={handleImportDocx}
          savedLabel={savedLabel}
        />
        <DocsToolbar />
      </div>

      {/* Main Canvas Area with Optional Left Outline + Center Page + Right Margin Comments */}
      <div className="relative flex flex-1 min-h-0 overflow-x-auto bg-[#F9FBFD] dark:bg-[#161718] print:p-0 print:bg-white">
        {/* Left Floating Outline Toggle Button (matching Screenshot #3) */}
        {!showOutline && (
          <button
            onClick={() => setShowOutline(true)}
            title="Show document outline"
            className="hidden md:flex fixed md:sticky left-3 top-4 z-20 w-8 h-8 rounded-full bg-white dark:bg-[#252628] border border-gray-200 dark:border-white/10 shadow-xs items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-100 shrink-0 ml-3 mt-4 print:hidden"
          >
            <ListTree className="w-4 h-4" />
          </button>
        )}

        {/* Collapsible Left Document Tabs & Outline Sidebar (matching Google Docs screenshot) */}
        {showOutline && (
          <aside className="hidden lg:block w-[236px] shrink-0 bg-[#F9FBFD] dark:bg-[#1a1b1c] border-r border-gray-200/70 dark:border-white/10 px-3 py-3 space-y-3 overflow-y-auto print:hidden select-none">
            {/* Collapse arrow */}
            <button
              onClick={() => setShowOutline(false)}
              title="Hide document tabs"
              className="p-1.5 rounded-full hover:bg-gray-200/70 dark:hover:bg-white/10 text-gray-600 dark:text-gray-300"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            {/* Document tabs header + Add tab (+) */}
            <div className="flex items-center justify-between px-2 pt-1">
              <span className="text-xs font-medium text-gray-700 dark:text-gray-200">
                Document tabs
              </span>
              <button
                onClick={addTab}
                title="Add tab"
                className="p-1 rounded-full hover:bg-gray-200/80 dark:hover:bg-white/10 text-gray-600 dark:text-gray-300"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Tabs List + Nested Active Tab Heading Outline */}
            <div className="space-y-1">
              {activeTabs.map((tab) => {
                const isActive = tab.id === activeTab.id;
                return (
                  <div key={tab.id} className="space-y-1">
                    <div
                      onClick={() => switchTab(tab)}
                      className={`group relative flex items-center justify-between gap-2 px-3 py-2 rounded-full text-xs cursor-pointer  ${
                        isActive
                          ? "bg-[#D3E3FD] dark:bg-blue-500/25 text-[#041E49] dark:text-blue-200 font-semibold"
                          : "text-gray-700 dark:text-gray-300 hover:bg-gray-200/60 dark:hover:bg-white/5"
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className={`w-3.5 h-3.5 shrink-0 ${isActive ? "text-[#0B57D0] dark:text-blue-300" : "text-gray-500"}`} />
                        {renamingTabId === tab.id ? (
                          <input
                            autoFocus
                            value={renameDraft}
                            onChange={(e) => setRenameDraft(e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                renameTab(tab, renameDraft);
                                setRenamingTabId(null);
                              } else if (e.key === "Escape") {
                                setRenamingTabId(null);
                              }
                            }}
                            onBlur={() => {
                              renameTab(tab, renameDraft);
                              setRenamingTabId(null);
                            }}
                            className="min-w-0 w-full bg-white dark:bg-[#202124] px-1 py-0.5 rounded border border-blue-300 focus:outline-none"
                            aria-label="Rename document tab"
                          />
                        ) : (
                          <span className="truncate">{tab.title}</span>
                        )}
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenTabMenuId(openTabMenuId === tab.id ? null : tab.id);
                        }}
                        title="Tab options"
                        className="p-0.5 rounded-full hover:bg-black/10 dark:hover:bg-white/15 shrink-0"
                      >
                        <MoreVertical className="w-3.5 h-3.5" />
                      </button>

                      {/* Tab Options Popover */}
                      {openTabMenuId === tab.id && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute right-0 top-full mt-1 w-36 rounded-xl bg-white dark:bg-[#252628] shadow-xl border border-gray-200 dark:border-white/10 py-1 z-50 text-xs font-normal text-gray-700 dark:text-gray-200"
                        >
                          <button
                            onClick={() => {
                              setRenameDraft(tab.title);
                              setRenamingTabId(tab.id);
                              setOpenTabMenuId(null);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-gray-100 dark:hover:bg-white/10"
                          >
                            <Pencil className="w-3 h-3" /> Rename
                          </button>
                          <button
                            onClick={() => duplicateTab(tab)}
                            className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-gray-100 dark:hover:bg-white/10"
                          >
                            <Copy className="w-3 h-3" /> Duplicate
                          </button>
                          {activeTabs.length > 1 && (
                            <button
                              onClick={() => deleteTab(tab.id)}
                              className="w-full flex items-center gap-2 px-3 py-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10"
                            >
                              <Trash2 className="w-3 h-3" /> Delete
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Indented Live Heading Outline beneath the active tab */}
                    {isActive && headings.length > 0 && (
                      <ul className="pl-5 pr-2 py-1 space-y-1 text-[11.5px] text-gray-600 dark:text-gray-400">
                        {headings.map((h, i) => (
                          <li key={i}>
                            <button
                              onClick={() => scrollToHeading(h.text)}
                              style={{ paddingLeft: `${(h.level - 1) * 10}px` }}
                              className="w-full text-left truncate py-0.5 hover:text-blue-600 dark:hover:text-blue-400 "
                            >
                              {h.text}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>
        )}

        {/* Center Ruler + Paper Sheets */}
        <div
          ref={centerScrollRef}
          onScroll={() => {
            const container = centerScrollRef.current;
            if (!container || pageless) return;
            const mid = container.getBoundingClientRect().top + container.clientHeight * 0.35;
            let closest = 0;
            let bestDist = Infinity;
            pageRefs.current.forEach((node, idx) => {
              if (!node) return;
              const rect = node.getBoundingClientRect();
              const dist = Math.abs(rect.top - mid);
              if (rect.top <= mid && rect.bottom >= mid) {
                closest = idx;
                bestDist = -1;
              } else if (bestDist >= 0 && dist < bestDist) {
                bestDist = dist;
                closest = idx;
              }
            });
            setVisiblePageIdx(closest);
          }}
          className="flex-1 overflow-auto px-4 pb-10"
        >
          {showRuler && !pageless && <Ruler pageWidthPx={Math.round((paperWidthMm / 25.4) * 96)} />}

          <div
            className="mx-auto py-4 space-y-6 print:py-0 print:space-y-0 transition-transform origin-top"
            style={{
              width: pageWidthPx,
              transform: zoom !== 100 ? `scale(${zoom / 100})` : undefined,
            }}
          >
            {(pageless ? [currentPageHtml] : activePages).map((pageHtml, pageIdx) => {
              const isActivePage = pageless || pageIdx === safePageIdx;
              return (
                <div
                  key={`${activeTab.id}-page-${pageIdx}`}
                  ref={(el) => {
                    pageRefs.current[pageIdx] = el;
                  }}
                  onClick={() => {
                    if (!isActivePage) goToPage(pageIdx, false);
                  }}
                  className={
                    pageless
                      ? "w-full min-h-[900px]"
                      : `border shadow-xs print:border-0 print:shadow-none transition-shadow ${
                          isActivePage
                            ? "border-[#C7C7C7]"
                            : "border-[#E0E0E0] cursor-text hover:border-blue-300"
                        }`
                  }
                  style={{ backgroundColor: pageColor, minHeight: pageless ? undefined : pageHeightPx }}
                >
                  {/* Optional Running Header */}
                  {showHeaderFooter && (
                    <div className="px-14 pt-4 pb-2 border-b border-dashed border-gray-200 flex items-center justify-between text-[11px] text-gray-500">
                      <input
                        value={headerText}
                        onChange={(e) => setHeaderText(e.target.value)}
                        className="bg-transparent focus:outline-none w-full"
                        placeholder="Document Header..."
                      />
                    </div>
                  )}

                  {/* Optional Line Numbers + Editor Content (or clickable page preview) */}
                  {isActivePage ? (
                    <div className="relative flex">
                      {showLineNumbers && (
                        <div
                          className="w-10 shrink-0 relative text-right pr-2 text-[11px] font-mono text-gray-400 select-none border-r border-gray-100"
                          style={{ minHeight: editor?.view.dom.scrollHeight || 0 }}
                        >
                          {lineOffsets.map((top, i) => (
                            <div key={`${top}-${i}`} className="absolute right-2 leading-none" style={{ top }}>{i + 1}</div>
                          ))}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <EditorContent editor={editor} />
                      </div>
                    </div>
                  ) : (
                    <div
                      className="tiptap ProseMirror prose max-w-none focus:outline-none px-14 py-12 text-[#1f1f1f]"
                      style={{
                        paddingLeft: `${Math.max(16, leftMargin)}px`,
                        paddingRight: `${Math.max(16, rightMargin)}px`,
                      }}
                      dangerouslySetInnerHTML={{ __html: pageHtml }}
                    />
                  )}

                  {/* Optional Running Footer & Page Number */}
                  {(showHeaderFooter || showPageNumbers) && (
                    <div className="px-14 py-3 border-t border-dashed border-gray-200 flex items-center justify-between text-[11px] text-gray-500">
                      {showHeaderFooter ? (
                        <input
                          value={footerText}
                          onChange={(e) => setFooterText(e.target.value)}
                          className="bg-transparent focus:outline-none flex-1"
                          placeholder="Document Footer..."
                        />
                      ) : (
                        <span />
                      )}
                      {showPageNumbers && (
                        <span className="font-mono">
                          Page {pageIdx + 1} of {activePages.length}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Pages & Comments Sidebar */}
        {!pageless && (
          <aside className="hidden lg:flex w-56 shrink-0 flex-col border-l border-gray-200/70 dark:border-white/10 bg-white/80 dark:bg-[#1a1b1c] p-3 gap-3 print:hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-700 dark:text-gray-200">
                Pages ({activePages.length})
              </span>
              <button
                type="button"
                onClick={addPage}
                title="Add new page after current page"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 hover:bg-blue-100 text-[11px] font-medium"
              >
                <FilePlus2 className="w-3 h-3" /> Add
              </button>
            </div>

            <div className="flex items-center justify-between gap-1 pb-2 border-b border-gray-200/70 dark:border-white/10">
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => goToPage(Math.max(0, visiblePageIdx - 1))}
                  disabled={visiblePageIdx === 0}
                  title="Previous page"
                  className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-white/10 disabled:opacity-35"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => goToPage(Math.min(activePages.length - 1, visiblePageIdx + 1))}
                  disabled={visiblePageIdx >= activePages.length - 1}
                  title="Next page"
                  className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-white/10 disabled:opacity-35"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => movePage(-1)}
                  disabled={safePageIdx === 0}
                  title="Move page earlier"
                  className="p-1 rounded-lg bg-gray-100 dark:bg-white/10 hover:bg-gray-200 dark:hover:bg-white/15 disabled:opacity-35"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => movePage(1)}
                  disabled={safePageIdx >= activePages.length - 1}
                  title="Move page later"
                  className="p-1 rounded-lg bg-gray-100 dark:bg-white/10 hover:bg-gray-200 dark:hover:bg-white/15 disabled:opacity-35"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                {activePages.length > 1 && (
                  <button
                    type="button"
                    onClick={deleteCurrentPage}
                    title="Delete current page"
                    className="p-1 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5">
              {activePages.map((html, i) => {
                const isViewed = i === Math.min(visiblePageIdx, activePages.length - 1);
                const isEditing = i === safePageIdx;
                const preview = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() || "Empty page";
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => goToPage(i)}
                    className={`w-full text-left px-2.5 py-2 rounded-xl border transition-colors ${
                      isViewed || isEditing
                        ? "bg-blue-50/90 dark:bg-blue-500/15 border-blue-400/70 text-blue-800 dark:text-blue-200"
                        : "bg-white dark:bg-[#232428] border-gray-200/80 dark:border-white/10 text-gray-700 dark:text-gray-300 hover:border-gray-300 dark:hover:border-white/25"
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span>Page {i + 1}</span>
                      {isEditing && (
                        <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-blue-600 text-white">
                          Active
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[10.5px] text-gray-500 dark:text-gray-400 truncate">
                      {preview}
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>
        )}

        {/* Floating Right Margin Comments Panel */}
        {comments.length > 0 && (
          <aside className="hidden xl:block w-64 shrink-0 p-3 space-y-2.5 border-l border-gray-200/70 dark:border-white/10 bg-white/60 dark:bg-[#1e1f20]/60 print:hidden">
            <div className="text-xs font-semibold text-gray-600 dark:text-gray-300">
              Comments ({comments.length})
            </div>
            {comments.map((c) => (
              <div
                key={c.id}
                className={`p-3 rounded-xl border text-xs space-y-1.5 bg-white dark:bg-[#252628] shadow-2xs ${
                  c.resolved ? "opacity-55 border-emerald-200" : "border-gray-200 dark:border-white/10"
                }`}
              >
                <div className="text-[11px] italic text-gray-400 truncate">&ldquo;{c.quote}&rdquo;</div>
                <div className="text-gray-800 dark:text-gray-100">{c.text}</div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[10px] text-gray-400">{formatRelativeDate(c.createdAt)}</span>
                  <div className="flex gap-1">
                    <button
                      onClick={() => handleResolveComment(c.id)}
                      title="Resolve"
                      className="p-1 rounded hover:bg-emerald-50 text-emerald-600"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleRemoveComment(c.id)}
                      title="Delete"
                      className="p-1 rounded hover:bg-red-50 text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </aside>
        )}
      </div>

      {/* Modals for Find & Replace, Word Count, Page Setup, Version History, Symbols, Citations, Shortcuts, Details, Menu Search */}
      <DocsModals
        title={activeDoc?.title || "Untitled Document"}
        onAddComment={handleAddComment}
        onRestoreContent={(html) => {
          editor?.commands.setContent(html, true);
          extractHeadings(html);
        }}
        onExportDocx={handleExportDocx}
        onNewDocument={() => createFromTemplate(DOCS_TEMPLATES[0])}
      />
    </div>
  );
}
