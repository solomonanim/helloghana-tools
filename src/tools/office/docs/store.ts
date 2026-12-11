import { create } from "zustand";
import type { Editor } from "@tiptap/react";

export const LEFT_MARGIN_DEFAULT = 56;
export const RIGHT_MARGIN_DEFAULT = 56;

export const PAPER_SIZES = {
  A0: { label: "A0 (841 × 1189 mm)", widthMm: 841, heightMm: 1189 },
  A1: { label: "A1 (594 × 841 mm)", widthMm: 594, heightMm: 841 },
  A2: { label: "A2 (420 × 594 mm)", widthMm: 420, heightMm: 594 },
  A3: { label: "A3 (297 × 420 mm)", widthMm: 297, heightMm: 420 },
  A4: { label: "A4 (210 × 297 mm)", widthMm: 210, heightMm: 297 },
  A5: { label: "A5 (148 × 210 mm)", widthMm: 148, heightMm: 210 },
  A6: { label: "A6 (105 × 148 mm)", widthMm: 105, heightMm: 148 },
  B0: { label: "B0 (1000 × 1414 mm)", widthMm: 1000, heightMm: 1414 },
  B1: { label: "B1 (707 × 1000 mm)", widthMm: 707, heightMm: 1000 },
  B2: { label: "B2 (500 × 707 mm)", widthMm: 500, heightMm: 707 },
  B3: { label: "B3 (353 × 500 mm)", widthMm: 353, heightMm: 500 },
  B4: { label: "B4 (250 × 353 mm)", widthMm: 250, heightMm: 353 },
  B5: { label: "B5 (176 × 250 mm)", widthMm: 176, heightMm: 250 },
  B6: { label: "B6 (125 × 176 mm)", widthMm: 125, heightMm: 176 },
  Letter: { label: "Letter (8.5 × 11 in)", widthMm: 215.9, heightMm: 279.4 },
  Legal: { label: "Legal (8.5 × 14 in)", widthMm: 215.9, heightMm: 355.6 },
  Tabloid: { label: "Tabloid (11 × 17 in)", widthMm: 279.4, heightMm: 431.8 },
  Executive: { label: "Executive (7.25 × 10.5 in)", widthMm: 184.15, heightMm: 266.7 },
  Statement: { label: "Statement (5.5 × 8.5 in)", widthMm: 139.7, heightMm: 215.9 },
  Folio: { label: "Folio (8.5 × 13 in)", widthMm: 215.9, heightMm: 330.2 },
} as const;
export type PaperSize = keyof typeof PAPER_SIZES;

export interface DocComment {
  id: string;
  quote: string;
  text: string;
  createdAt: number;
  resolved?: boolean;
}

export interface DocVersion {
  id: string;
  label: string;
  content: string;
  createdAt: number;
}

export interface CopiedMarks {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  color?: string;
  highlight?: string;
  fontFamily?: string;
  fontSize?: string;
}

export type ActiveModal =
  | null
  | "find"
  | "wordCount"
  | "pageSetup"
  | "versionHistory"
  | "symbols"
  | "citations"
  | "comment"
  | "link"
  | "shortcuts"
  | "details"
  | "menuSearch";

interface DocsEditorState {
  editor: Editor | null;
  version: number;
  setEditor: (editor: Editor | null) => void;
  bump: () => void;

  // Layout & View settings
  leftMargin: number;
  rightMargin: number;
  setLeftMargin: (val: number) => void;
  setRightMargin: (val: number) => void;
  zoom: number;
  setZoom: (z: number) => void;
  showRuler: boolean;
  setShowRuler: (v: boolean) => void;
  showOutline: boolean;
  setShowOutline: (v: boolean) => void;
  showEquationBar: boolean;
  setShowEquationBar: (v: boolean) => void;
  pageless: boolean;
  setPageless: (v: boolean) => void;
  orientation: "portrait" | "landscape";
  setOrientation: (o: "portrait" | "landscape") => void;
  paperSize: PaperSize;
  setPaperSize: (size: PaperSize) => void;
  pageColor: string;
  setPageColor: (c: string) => void;
  mode: "editing" | "viewing";
  setMode: (m: "editing" | "viewing") => void;
  showHeaderFooter: boolean;
  setShowHeaderFooter: (v: boolean) => void;
  headerText: string;
  setHeaderText: (t: string) => void;
  footerText: string;
  setFooterText: (t: string) => void;
  showPageNumbers: boolean;
  setShowPageNumbers: (v: boolean) => void;
  showLineNumbers: boolean;
  setShowLineNumbers: (v: boolean) => void;
  isFullscreen: boolean;
  setIsFullscreen: (v: boolean) => void;

  // Voice & Speech
  isDictating: boolean;
  setIsDictating: (v: boolean) => void;
  isReadingAloud: boolean;
  setIsReadingAloud: (v: boolean) => void;

  // Comments & Versions
  comments: DocComment[];
  setComments: (comments: DocComment[]) => void;
  resolveComment: (id: string) => void;
  deleteComment: (id: string) => void;
  versions: DocVersion[];
  setVersions: (versions: DocVersion[]) => void;
  addVersion: (label: string, content: string) => void;

  // Modals
  activeModal: ActiveModal;
  setActiveModal: (m: ActiveModal) => void;
  pendingSelection: { from: number; to: number } | null;
  setPendingSelection: (selection: { from: number; to: number } | null) => void;

  // Format Painter & Formatting Marks
  copiedMarks: CopiedMarks | null;
  setCopiedMarks: (marks: CopiedMarks | null) => void;
  showFormattingMarks: boolean;
  setShowFormattingMarks: (v: boolean) => void;
}

export const useDocsEditorStore = create<DocsEditorState>((set) => ({
  editor: null,
  version: 0,
  setEditor: (editor) => set((s) => ({ editor, version: s.version + 1 })),
  bump: () => set((s) => ({ version: s.version + 1 })),

  leftMargin: LEFT_MARGIN_DEFAULT,
  rightMargin: RIGHT_MARGIN_DEFAULT,
  setLeftMargin: (leftMargin) => set({ leftMargin }),
  setRightMargin: (rightMargin) => set({ rightMargin }),

  zoom: 100,
  setZoom: (zoom) => set({ zoom }),
  showRuler: true,
  setShowRuler: (showRuler) => set({ showRuler }),
  showOutline: true,
  setShowOutline: (showOutline) => set({ showOutline }),
  showEquationBar: false,
  setShowEquationBar: (showEquationBar) => set({ showEquationBar }),
  pageless: false,
  setPageless: (pageless) => set({ pageless }),
  orientation: "portrait",
  setOrientation: (orientation) => set({ orientation }),
  paperSize: "A4",
  setPaperSize: (paperSize) => set({ paperSize }),
  pageColor: "#ffffff",
  setPageColor: (pageColor) => set({ pageColor }),
  mode: "editing",
  setMode: (mode) => set({ mode }),
  showHeaderFooter: false,
  setShowHeaderFooter: (showHeaderFooter) => set({ showHeaderFooter }),
  headerText: "Hello Ghana — Student Document",
  setHeaderText: (headerText) => set({ headerText }),
  footerText: "Prepared with Hello Ghana Docs",
  setFooterText: (footerText) => set({ footerText }),
  showPageNumbers: false,
  setShowPageNumbers: (showPageNumbers) => set({ showPageNumbers }),
  showLineNumbers: false,
  setShowLineNumbers: (showLineNumbers) => set({ showLineNumbers }),
  isFullscreen: false,
  setIsFullscreen: (isFullscreen) => set({ isFullscreen }),

  isDictating: false,
  setIsDictating: (isDictating) => set({ isDictating }),
  isReadingAloud: false,
  setIsReadingAloud: (isReadingAloud) => set({ isReadingAloud }),

  comments: [],
  setComments: (comments) => set({ comments }),
  resolveComment: (id) =>
    set((s) => ({
      comments: s.comments.map((c) => (c.id === id ? { ...c, resolved: !c.resolved } : c)),
    })),
  deleteComment: (id) =>
    set((s) => ({ comments: s.comments.filter((c) => c.id !== id) })),

  versions: [],
  setVersions: (versions) => set({ versions }),
  addVersion: (label, content) =>
    set((s) => ({
      versions: [
        { id: `ver-${Date.now()}`, label, content, createdAt: Date.now() },
        ...s.versions.slice(0, 14),
      ],
    })),

  activeModal: null,
  setActiveModal: (activeModal) => set({ activeModal }),
  pendingSelection: null,
  setPendingSelection: (pendingSelection) => set({ pendingSelection }),

  copiedMarks: null,
  setCopiedMarks: (copiedMarks) => set({ copiedMarks }),
  showFormattingMarks: false,
  setShowFormattingMarks: (showFormattingMarks) => set({ showFormattingMarks }),
}));
