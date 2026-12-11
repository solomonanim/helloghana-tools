"use client";

import React, { useEffect, useRef, useState } from "react";
import StudioHome from "@/components/StudioHome";
import {
  PDFDocument,
  StandardFonts,
  rgb,
  degrees,
  PageSizes,
} from "pdf-lib";
import {
  FileText,
  Upload,
  Search,
  Layers,
  Scissors,
  RotateCw,
  Droplets,
  Hash,
  PenTool,
  Type,
  Image as ImageIcon,
  Crop,
  Maximize2,
  ShieldCheck,
  Info,
  Stamp,
  EyeOff,
  FilePlus2,
  Download,
  Trash2,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  Wand2,
  RefreshCw,
} from "lucide-react";
import type { ToolWorkspaceProps } from "../types";
import { downloadBlob } from "@/lib/utils";

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

type PdfToolId =
  | "read"
  | "merge"
  | "split"
  | "reorganize"
  | "removePages"
  | "extractPages"
  | "rotate"
  | "crop"
  | "scalePages"
  | "addText"
  | "editText"
  | "addImage"
  | "watermark"
  | "addStamp"
  | "addPageNumbers"
  | "sign"
  | "redact"
  | "compress"
  | "imagesToPdf"
  | "textToPdf"
  | "changeMetadata"
  | "sanitize"
  | "getPdfInfo";

interface ToolSpec {
  id: PdfToolId;
  name: string;
  category: "Organize" | "Edit & Sign" | "Convert & Create" | "Security & Info";
  desc: string;
  icon: React.ReactNode;
}

const PDF_TOOLS: ToolSpec[] = [
  { id: "read", name: "View & Read PDF", category: "Organize", desc: "Inspect pages, preview, and chain edits", icon: <FileText className="w-4 h-4 text-red-500" /> },
  { id: "merge", name: "Merge PDFs", category: "Organize", desc: "Combine multiple PDFs into one document", icon: <Layers className="w-4 h-4 text-blue-600" /> },
  { id: "split", name: "Split PDF", category: "Organize", desc: "Split into separate PDFs by page ranges", icon: <Scissors className="w-4 h-4 text-orange-500" /> },
  { id: "reorganize", name: "Reorganize Pages", category: "Organize", desc: "Reorder, reverse, or duplicate PDF pages", icon: <RefreshCw className="w-4 h-4 text-indigo-600" /> },
  { id: "removePages", name: "Remove Pages", category: "Organize", desc: "Delete specific page numbers (e.g. 2, 4-5)", icon: <Trash2 className="w-4 h-4 text-red-600" /> },
  { id: "extractPages", name: "Extract Pages", category: "Organize", desc: "Pull selected pages into a new PDF", icon: <FilePlus2 className="w-4 h-4 text-emerald-600" /> },
  { id: "rotate", name: "Rotate Pages", category: "Organize", desc: "Rotate all or selected pages 90°/180°/270°", icon: <RotateCw className="w-4 h-4 text-cyan-600" /> },
  { id: "crop", name: "Crop Pages", category: "Organize", desc: "Trim margins from every page cleanly", icon: <Crop className="w-4 h-4 text-teal-600" /> },
  { id: "scalePages", name: "Scale Pages (A4/Letter)", category: "Organize", desc: "Normalize page dimensions to A4 or US Letter", icon: <Maximize2 className="w-4 h-4 text-violet-600" /> },

  { id: "addText", name: "Add Text", category: "Edit & Sign", desc: "Click anywhere on a PDF page to place new text", icon: <Type className="w-4 h-4 text-blue-600" /> },
  { id: "editText", name: "Edit Existing Text", category: "Edit & Sign", desc: "Select existing PDF text to replace or delete it", icon: <Type className="w-4 h-4 text-red-600" /> },
  { id: "addImage", name: "Add Image", category: "Edit & Sign", desc: "Place a PNG/JPG logo or photo onto a page", icon: <ImageIcon className="w-4 h-4 text-pink-600" /> },
  { id: "sign", name: "Sign PDF", category: "Edit & Sign", desc: "Draw your handwritten signature and stamp it", icon: <PenTool className="w-4 h-4 text-purple-600" /> },
  { id: "watermark", name: "Add Watermark", category: "Edit & Sign", desc: "Diagonal text watermark with opacity control", icon: <Droplets className="w-4 h-4 text-sky-600" /> },
  { id: "addStamp", name: "Add Stamp", category: "Edit & Sign", desc: "Stamp APPROVED, DRAFT, CONFIDENTIAL, PAID", icon: <Stamp className="w-4 h-4 text-rose-600" /> },
  { id: "addPageNumbers", name: "Add Page Numbers", category: "Edit & Sign", desc: "Number every page (1 / N) at top or bottom", icon: <Hash className="w-4 h-4 text-amber-600" /> },
  { id: "redact", name: "Redact Area", category: "Edit & Sign", desc: "Permanently cover sensitive text with blackout box", icon: <EyeOff className="w-4 h-4 text-gray-800 dark:text-gray-200" /> },

  { id: "imagesToPdf", name: "Images to PDF", category: "Convert & Create", desc: "Convert JPG/PNG images into a multi-page PDF", icon: <ImageIcon className="w-4 h-4 text-emerald-600" /> },
  { id: "textToPdf", name: "Text / Notes to PDF", category: "Convert & Create", desc: "Generate a formatted A4 PDF from plain text", icon: <FileText className="w-4 h-4 text-blue-500" /> },
  { id: "compress", name: "Optimize / Compress", category: "Convert & Create", desc: "Strip object streams & optimize PDF file size", icon: <Wand2 className="w-4 h-4 text-amber-600" /> },

  { id: "changeMetadata", name: "Edit Metadata", category: "Security & Info", desc: "Update PDF Title, Author, Subject & Keywords", icon: <Wand2 className="w-4 h-4 text-indigo-500" /> },
  { id: "sanitize", name: "Sanitize PDF", category: "Security & Info", desc: "Strip author, producer, dates & hidden metadata", icon: <ShieldCheck className="w-4 h-4 text-emerald-600" /> },
  { id: "getPdfInfo", name: "Get PDF Info", category: "Security & Info", desc: "Inspect page count, dimensions, title & size", icon: <Info className="w-4 h-4 text-blue-500" /> },
];

interface LoadedFile {
  id: string;
  name: string;
  bytes: Uint8Array;
  size: number;
  pageCount: number;
  url: string;
}

interface PdfTextAnnotation {
  id: string;
  page: number;
  xPct: number;
  yPct: number;
  text: string;
  fontSize: number;
  color: string;
  bold: boolean;
  isReplacement?: boolean;
  boxWidthPct?: number;
  boxHeightPct?: number;
  sourceTextId?: string;
  baselineY?: number;
  ascentRatio?: number;
  descentRatio?: number;
}

interface PdfRenderedText {
  id: string;
  text: string;
  left: number;
  top: number;
  width: number;
  height: number;
  fontSize: number;
  baselineY: number;
  ascentRatio: number;
  descentRatio: number;
}

interface PdfRenderedPage {
  page: number;
  width: number;
  height: number;
  scale: number;
  texts: PdfRenderedText[];
  image: string;
}

function PdfPageCanvas({
  page,
  activeTool,
  annotations,
  selectedTextId,
  onSelectText,
  onPlaceText,
  onSelectAnnotation,
  onUpdateAnnotation,
}: {
  page: PdfRenderedPage;
  activeTool: PdfToolId;
  annotations: PdfTextAnnotation[];
  selectedTextId: string | null;
  onSelectText: (text: PdfRenderedText, page: PdfRenderedPage) => void;
  onPlaceText: (e: React.MouseEvent<HTMLDivElement>, page: PdfRenderedPage) => void;
  onSelectAnnotation: (id: string) => void;
  onUpdateAnnotation: (id: string, text: string) => void;
}) {
  const pageAnnotations = annotations.filter((annotation) => annotation.page === page.page);
  const editing = activeTool === "editText";

  return (
    <div
      className="relative mx-auto mb-5 bg-white shadow-md border border-gray-200"
      style={{ width: page.width, height: page.height }}
    >
      {/* The raster page keeps the PDF appearance aligned with the selectable text layer. */}
      <img src={page.image} alt={`PDF page ${page.page}`} className="absolute inset-0 w-full h-full pointer-events-none select-none" draggable={false} />
      <div
        className={`absolute inset-0 ${activeTool === "addText" ? "cursor-crosshair" : editing ? "cursor-text" : "pointer-events-none"}`}
        onClick={(e) => onPlaceText(e, page)}
      >
        {page.texts.map((text) => {
          const replacement = pageAnnotations.find((annotation) => annotation.sourceTextId === text.id);
          return (
            <span
              key={text.id}
              onClick={(e) => {
                if (!editing) return;
                e.stopPropagation();
                onSelectText(text, page);
              }}
              className={`absolute whitespace-pre leading-none text-transparent ${editing ? "pointer-events-auto hover:bg-blue-100/70" : "pointer-events-none"} ${replacement ? "invisible" : ""}`}
              style={{ left: text.left, top: text.top, width: Math.max(text.width, 2), height: Math.max(text.height, 8), fontSize: text.fontSize }}
              title={editing ? "Click to edit or delete this text" : undefined}
            >
              {text.text}
            </span>
          );
        })}
        {editing && pageAnnotations.map((annotation) => {
          const isSelected = annotation.id === selectedTextId;
          return (
            <div
              key={annotation.id}
              onClick={(e) => { e.stopPropagation(); onSelectAnnotation(annotation.id); }}
              className={`absolute z-10 rounded ${annotation.isReplacement ? "bg-white" : "bg-white/90"} ${isSelected ? "ring-2 ring-blue-600" : "ring-1 ring-blue-400/70"}`}
              style={{
                left: `${annotation.xPct}%`,
                top: `${annotation.yPct}%`,
                width: annotation.isReplacement ? "max-content" : undefined,
                minWidth: annotation.isReplacement ? `${annotation.boxWidthPct ?? Math.max(6, annotation.text.length * 1.1)}%` : undefined,
                minHeight: annotation.isReplacement ? `${annotation.boxHeightPct ?? 2}%` : undefined,
                maxWidth: `calc(100% - ${annotation.xPct}%)`,
              }}
            >
              <input
                value={annotation.text}
                onChange={(e) => onUpdateAnnotation(annotation.id, e.target.value)}
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                style={{ fontSize: annotation.fontSize * page.scale, lineHeight: 1, color: annotation.color, fontWeight: annotation.bold ? 700 : 400, width: `${Math.max(3, annotation.text.length + 1)}ch`, padding: 0 }}
                className="min-w-[3ch] bg-transparent focus:outline-none"
                aria-label={annotation.isReplacement ? "Replace selected PDF text" : "Added PDF text"}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PdfDocumentPreview({
  file,
  activeTool,
  annotations,
  selectedTextId,
  onSelectText,
  onPlaceText,
  onSelectAnnotation,
  onUpdateAnnotation,
}: {
  file: LoadedFile;
  activeTool: PdfToolId;
  annotations: PdfTextAnnotation[];
  selectedTextId: string | null;
  onSelectText: (text: PdfRenderedText, page: PdfRenderedPage) => void;
  onPlaceText: (e: React.MouseEvent<HTMLDivElement>, page: PdfRenderedPage) => void;
  onSelectAnnotation: (id: string) => void;
  onUpdateAnnotation: (id: string, text: string) => void;
}) {
  const [pages, setPages] = useState<PdfRenderedPage[]>([]);
  const [error, setError] = useState("");
  const [loadingMessage, setLoadingMessage] = useState("Loading PDF…");
  const [containerWidth, setContainerWidth] = useState(900);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => {
      const nextWidth = entry.contentRect.width;
      setContainerWidth((previousWidth) => Math.abs(previousWidth - nextWidth) > 12 ? nextWidth : previousWidth);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    let loadingTask: { destroy?: () => Promise<void> } | null = null;
    let pdfWorker: Worker | null = null;
    let clearWorkerPort: (() => void) | null = null;
    setPages([]);
    setError("");
    setLoadingMessage("Preparing PDF viewer…");
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
        if (cancelled) return;
        setLoadingMessage("Opening PDF…");
        pdfWorker = new Worker("/pdf.worker.min.js", { type: "module" });
        pdfjs.GlobalWorkerOptions.workerPort = pdfWorker;
        clearWorkerPort = () => { pdfjs.GlobalWorkerOptions.workerPort = null; };
        const task = pdfjs.getDocument({ data: new Uint8Array(file.bytes) });
        loadingTask = task;
        const pdf = await task.promise;
        const rendered: PdfRenderedPage[] = [];
        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
          if (cancelled) return;
          setLoadingMessage(`Rendering page ${pageNum} of ${pdf.numPages}…`);
          const sourcePage = await pdf.getPage(pageNum);
          const baseViewport = sourcePage.getViewport({ scale: 1 });
          const scale = Math.min(1.6, Math.max(0.5, (containerWidth - 48) / baseViewport.width));
          const viewport = sourcePage.getViewport({ scale });
          const canvas = document.createElement("canvas");
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);
          const context = canvas.getContext("2d");
          if (!context) continue;
          await sourcePage.render({ canvasContext: context, viewport }).promise;
          const content = await sourcePage.getTextContent();
          const texts: PdfRenderedText[] = [];
          content.items.forEach((item, index) => {
            if (!("str" in item) || !item.str.trim()) return;
            const tx = pdfjs.Util.transform(viewport.transform, item.transform);
            const fontSize = Math.max(7, Math.hypot(tx[2], tx[3]));
            const height = Math.max(fontSize, 8);
            const style = content.styles[item.fontName];
            const ascentRatio = style?.ascent ?? 0.8;
            const descentRatio = style?.descent ?? -0.2;
            texts.push({
              id: `${pageNum}-${index}`,
              text: item.str,
              left: tx[4],
              top: tx[5] - fontSize * ascentRatio,
              width: Math.max(item.width * scale, 2),
              height: Math.max(fontSize * (ascentRatio - descentRatio), height),
              fontSize,
              baselineY: item.transform[5],
              ascentRatio,
              descentRatio,
            });
          });
          rendered.push({ page: pageNum, width: viewport.width, height: viewport.height, scale, texts, image: canvas.toDataURL("image/png") });
        }
        if (!cancelled) setPages(rendered);
      } catch (reason) {
        if (!cancelled) setError(reason instanceof Error ? reason.message : "Could not display this PDF.");
      }
    })();
    return () => {
      cancelled = true;
      void loadingTask?.destroy?.();
      pdfWorker?.terminate();
      clearWorkerPort?.();
    };
  }, [file, containerWidth]);

  return (
    <div ref={containerRef} className="flex-1 min-h-0 p-4 overflow-auto">
      {error ? <div className="p-6 text-sm text-red-600">{error}</div> : pages.length === 0 ? <div className="p-6 text-sm text-gray-500">{loadingMessage}</div> : (
        <div className="mx-auto w-fit">
          {pages.map((page) => (
            <PdfPageCanvas
              key={`${file.id}-${page.page}`}
              page={page}
              activeTool={activeTool}
              annotations={annotations}
              selectedTextId={selectedTextId}
              onSelectText={onSelectText}
              onPlaceText={onPlaceText}
              onSelectAnnotation={onSelectAnnotation}
              onUpdateAnnotation={onUpdateAnnotation}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function parsePageSelection(input: string, max: number): number[] {
  const out = new Set<number>();
  input
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .forEach((part) => {
      const m = part.match(/^(\d+)\s*-\s*(\d+)$/);
      if (m) {
        const a = Math.max(1, Math.min(max, parseInt(m[1], 10)));
        const b = Math.max(1, Math.min(max, parseInt(m[2], 10)));
        for (let i = Math.min(a, b); i <= Math.max(a, b); i++) out.add(i - 1);
      } else {
        const n = parseInt(part, 10);
        if (!Number.isNaN(n) && n >= 1 && n <= max) out.add(n - 1);
      }
    });
  return Array.from(out).sort((a, b) => a - b);
}

export default function PdfEditorStudioTool({ attachedFiles, onRegisterBackHandler, onRegisterHeaderActions }: ToolWorkspaceProps) {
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

  const [activeTool, setActiveTool] = useState<PdfToolId>("read");
  const [toolSearch, setToolSearch] = useState("");
  const [files, setFiles] = useState<LoadedFile[]>([]);
  const [activeFileIdx, setActiveFileIdx] = useState(0);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Tool parameters
  const [pageRange, setPageRange] = useState("1");
  const [rotateDeg, setRotateDeg] = useState<90 | 180 | 270>(90);
  const [cropMargin, setCropMargin] = useState(36);
  const [scaleTarget, setScaleTarget] = useState<"A4" | "Letter">("A4");
  const [overlayText, setOverlayText] = useState("Hello Ghana — Verified");
  const [overlayPage, setOverlayPage] = useState(1);
  const [overlayX, setOverlayX] = useState(60);
  const [overlayY, setOverlayY] = useState(700);
  const [overlaySize, setOverlaySize] = useState(18);
  const [wmText, setWmText] = useState("CONFIDENTIAL");
  const [wmOpacity, setWmOpacity] = useState(0.22);
  const [stampPreset, setStampPreset] = useState("APPROVED");
  const [numPosition, setNumPosition] = useState<"bottom-center" | "bottom-right" | "top-right">("bottom-center");
  const [redactBox, setRedactBox] = useState({ page: 1, x: 50, y: 650, w: 220, h: 36 });
  const [textDocTitle, setTextDocTitle] = useState("Student Notes");
  const [textDocBody, setTextDocBody] = useState("Paste or type your lecture notes here to export a clean A4 PDF document.");
  const [metaForm, setMetaForm] = useState({ title: "", author: "", subject: "", keywords: "" });
  const [pdfInfo, setPdfInfo] = useState<{ title: string; author: string; pages: number; dims: string; size: string } | null>(null);
  const [pageOrder, setPageOrder] = useState<number[]>([]);
  const [imageInsertFile, setImageInsertFile] = useState<File | null>(null);
  const [imagesQueue, setImagesQueue] = useState<File[]>([]);
  const [textAnnotations, setTextAnnotations] = useState<PdfTextAnnotation[]>([]);
  const [selectedTextId, setSelectedTextId] = useState<string | null>(null);

  // Signature Canvas
  const sigCanvasRef = useRef<HTMLCanvasElement>(null);
  const sigDrawingRef = useRef(false);

  const activeFile = files[activeFileIdx] || null;

  useEffect(() => {
    if (view !== "editor") {
      onRegisterHeaderActions?.(null);
      return;
    }
    onRegisterHeaderActions?.(
      <div className="flex items-center gap-2">
        {statusMsg && (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" /> {statusMsg}
          </span>
        )}
        <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-gray-100 dark:bg-white/10 hover:bg-gray-200 dark:hover:bg-white/15 cursor-pointer">
          <Upload className="w-3.5 h-3.5" /> Add PDF(s)
          <input
            type="file"
            accept=".pdf,application/pdf"
            multiple
            className="hidden"
            onChange={(e) => e.target.files && loadPdfFiles(Array.from(e.target.files))}
          />
        </label>
        {activeFile && (
          <button
            onClick={() => downloadBlob(new Blob([new Uint8Array(activeFile.bytes)], { type: "application/pdf" }), activeFile.name)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#fde293] hover:bg-[#fbd56a] text-gray-900"
          >
            <Download className="w-3.5 h-3.5" /> Download PDF
          </button>
        )}
      </div>
    );
    return () => onRegisterHeaderActions?.(null);
  }, [view, statusMsg, activeFile, onRegisterHeaderActions]);
  const activeSpec = PDF_TOOLS.find((t) => t.id === activeTool) || PDF_TOOLS[0];

  const notify = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 3500);
  };

  const loadPdfFiles = async (fileList: File[]) => {
    const loaded: LoadedFile[] = [];
    for (const f of fileList) {
      if (!/\.pdf$/i.test(f.name) && f.type !== "application/pdf") continue;
      const ab = await f.arrayBuffer();
      const bytes = new Uint8Array(ab);
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      const blob = new Blob([bytes], { type: "application/pdf" });
      loaded.push({
        id: `pdf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: f.name,
        bytes,
        size: bytes.byteLength,
        pageCount: doc.getPageCount(),
        url: URL.createObjectURL(blob),
      });
    }
    if (loaded.length > 0) {
      setFiles((prev) => {
        const next = [...prev, ...loaded];
        setActiveFileIdx(next.length - 1);
        return next;
      });
      notify(`Loaded ${loaded.length} PDF file(s)`);
    }
  };

  useEffect(() => {
    if (attachedFiles && attachedFiles.length > 0) {
      loadPdfFiles(attachedFiles);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attachedFiles]);

  useEffect(() => {
    if (!activeFile) {
      setPageOrder([]);
      setPdfInfo(null);
      return;
    }
    setPageOrder(Array.from({ length: activeFile.pageCount }, (_, i) => i));
    PDFDocument.load(activeFile.bytes, { ignoreEncryption: true }).then((doc) => {
      const p0 = doc.getPage(0);
      const { width, height } = p0 ? p0.getSize() : { width: 0, height: 0 };
      setMetaForm({
        title: doc.getTitle() || "",
        author: doc.getAuthor() || "",
        subject: doc.getSubject() || "",
        keywords: doc.getKeywords() || "",
      });
      setPdfInfo({
        title: doc.getTitle() || activeFile.name,
        author: doc.getAuthor() || "Unknown",
        pages: doc.getPageCount(),
        dims: `${Math.round(width)} × ${Math.round(height)} pt`,
        size: formatSize(activeFile.size),
      });
    });
  }, [activeFile]);

  const commitOutputPdf = async (outBytes: Uint8Array, outName: string) => {
    const doc = await PDFDocument.load(outBytes, { ignoreEncryption: true });
    const copy = new Uint8Array(outBytes);
    const blob = new Blob([copy], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const nf: LoadedFile = {
      id: `out-${Date.now()}`,
      name: outName,
      bytes: copy,
      size: copy.byteLength,
      pageCount: doc.getPageCount(),
      url,
    };
    setFiles((prev) => {
      const next = [...prev, nf];
      setActiveFileIdx(next.length - 1);
      return next;
    });
    downloadBlob(blob, outName);
    notify(`Done! Saved & downloaded ${outName}`);
  };

  const runActiveTool = async () => {
    setBusy(true);
    try {
      if (activeTool === "imagesToPdf") {
        if (imagesQueue.length === 0) {
          notify("Add at least one JPG or PNG image first.");
          return;
        }
        const out = await PDFDocument.create();
        for (const imgFile of imagesQueue) {
          const ab = await imgFile.arrayBuffer();
          const img = imgFile.type.includes("png") ? await out.embedPng(ab) : await out.embedJpg(ab);
          const page = out.addPage([img.width, img.height]);
          page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
        }
        await commitOutputPdf(await out.save(), "images-combined.pdf");
        return;
      }

      if (activeTool === "textToPdf") {
        const out = await PDFDocument.create();
        const font = await out.embedFont(StandardFonts.Helvetica);
        const bold = await out.embedFont(StandardFonts.HelveticaBold);
        let page = out.addPage(PageSizes.A4);
        const { height } = page.getSize();
        page.drawText(textDocTitle || "Document", { x: 50, y: height - 60, size: 18, font: bold, color: rgb(0.1, 0.1, 0.12) });
        let y = height - 95;
        for (const line of textDocBody.split("\n")) {
          const chunks = line.match(/.{1,85}(\s|$)/g) || [""];
          for (const ch of chunks) {
            if (y < 60) {
              page = out.addPage(PageSizes.A4);
              y = page.getSize().height - 60;
            }
            page.drawText(ch.trimEnd(), { x: 50, y, size: 11, font, color: rgb(0.15, 0.15, 0.18) });
            y -= 17;
          }
        }
        await commitOutputPdf(await out.save(), `${(textDocTitle || "notes").replace(/\s+/g, "_")}.pdf`);
        return;
      }

      if (activeTool === "merge") {
        if (files.length < 2) {
          notify("Upload at least 2 PDF files to merge.");
          return;
        }
        const merged = await PDFDocument.create();
        for (const f of files) {
          const src = await PDFDocument.load(f.bytes, { ignoreEncryption: true });
          const copied = await merged.copyPages(src, src.getPageIndices());
          copied.forEach((p) => merged.addPage(p));
        }
        await commitOutputPdf(await merged.save(), "merged-document.pdf");
        return;
      }

      if (!activeFile) {
        notify("Upload a PDF file first.");
        return;
      }

      const src = await PDFDocument.load(activeFile.bytes, { ignoreEncryption: true });
      const baseName = activeFile.name.replace(/\.pdf$/i, "");

      if (activeTool === "split" || activeTool === "extractPages") {
        const indices = parsePageSelection(pageRange, src.getPageCount());
        if (indices.length === 0) {
          notify("Enter valid page numbers (e.g. 1-3, 5).");
          return;
        }
        const out = await PDFDocument.create();
        const pages = await out.copyPages(src, indices);
        pages.forEach((p) => out.addPage(p));
        await commitOutputPdf(await out.save(), `${baseName}-extracted.pdf`);
        return;
      }

      if (activeTool === "removePages") {
        const toRemove = new Set(parsePageSelection(pageRange, src.getPageCount()));
        const keep = src.getPageIndices().filter((i) => !toRemove.has(i));
        if (keep.length === 0) {
          notify("Cannot remove all pages.");
          return;
        }
        const out = await PDFDocument.create();
        const pages = await out.copyPages(src, keep);
        pages.forEach((p) => out.addPage(p));
        await commitOutputPdf(await out.save(), `${baseName}-trimmed.pdf`);
        return;
      }

      if (activeTool === "reorganize") {
        const out = await PDFDocument.create();
        const pages = await out.copyPages(src, pageOrder);
        pages.forEach((p) => out.addPage(p));
        await commitOutputPdf(await out.save(), `${baseName}-reordered.pdf`);
        return;
      }

      if (activeTool === "rotate") {
        src.getPages().forEach((p) => {
          const curr = p.getRotation().angle;
          p.setRotation(degrees((curr + rotateDeg) % 360));
        });
        await commitOutputPdf(await src.save(), `${baseName}-rotated.pdf`);
        return;
      }

      if (activeTool === "crop") {
        src.getPages().forEach((p) => {
          const { width, height } = p.getSize();
          const m = Math.min(cropMargin, Math.min(width, height) / 3);
          p.setCropBox(m, m, width - m * 2, height - m * 2);
        });
        await commitOutputPdf(await src.save(), `${baseName}-cropped.pdf`);
        return;
      }

      if (activeTool === "scalePages") {
        const [tw, th] = scaleTarget === "A4" ? PageSizes.A4 : PageSizes.Letter;
        const out = await PDFDocument.create();
        for (const p of src.getPages()) {
          const embedded = await out.embedPage(p);
          const scale = Math.min(tw / embedded.width, th / embedded.height);
          const np = out.addPage([tw, th]);
          np.drawPage(embedded, {
            x: (tw - embedded.width * scale) / 2,
            y: (th - embedded.height * scale) / 2,
            xScale: scale,
            yScale: scale,
          });
        }
        await commitOutputPdf(await out.save(), `${baseName}-${scaleTarget}.pdf`);
        return;
      }

      if (activeTool === "addText" || activeTool === "editText") {
        const font = await src.embedFont(StandardFonts.Helvetica);
        const boldFont = await src.embedFont(StandardFonts.HelveticaBold);
        if (textAnnotations.length > 0) {
          for (const ann of textAnnotations) {
            const pIdx = Math.max(0, Math.min(src.getPageCount() - 1, ann.page - 1));
            const page = src.getPage(pIdx);
            const { width, height } = page.getSize();
            const px = (ann.xPct / 100) * width;
            const top = (ann.yPct / 100) * height;
            const py = ann.isReplacement && ann.baselineY !== undefined
              ? ann.baselineY
              : height - top - ann.fontSize * 0.8;
            const hex = ann.color.replace("#", "");
            const r = parseInt(hex.slice(0, 2) || "11", 16) / 255;
            const g = parseInt(hex.slice(2, 4) || "18", 16) / 255;
            const b = parseInt(hex.slice(4, 6) || "27", 16) / 255;
            if (ann.isReplacement) {
              const originalWidth = ((ann.boxWidthPct ?? 0) / 100) * width;
              const originalHeight = ((ann.boxHeightPct ?? 0) / 100) * height;
              const replacementWidth = ann.text.trim() ? font.widthOfTextAtSize(ann.text, ann.fontSize) + 6 : 0;
              // PDF.js text bounds track glyph metrics closely, so leave a small
              // margin to fully cover antialiased edge pixels in the source text.
              const coverPadding = Math.max(1.5, ann.fontSize * 0.08);
              const ascentRatio = ann.ascentRatio ?? 0.8;
              const descentRatio = ann.descentRatio ?? -0.2;
              const coverHeight = Math.max(originalHeight, ann.fontSize * (ascentRatio - descentRatio)) + coverPadding * 2;
              const coverY = ann.baselineY !== undefined
                ? ann.baselineY + Math.min(descentRatio, -0.05) * ann.fontSize - coverPadding
                : height - top - Math.max(originalHeight, ann.fontSize + 2) - coverPadding;
              page.drawRectangle({
                x: Math.max(0, px - coverPadding),
                y: Math.max(0, coverY),
                width: Math.max(originalWidth, replacementWidth, 8) + coverPadding * 2,
                height: coverHeight,
                color: rgb(1, 1, 1),
              });
            }
            if (ann.text.trim()) {
              page.drawText(ann.text, {
                x: Math.max(4, px),
                y: Math.max(4, py),
                size: ann.fontSize,
                font: ann.bold ? boldFont : font,
                color: rgb(r, g, b),
              });
            }
          }
          setTextAnnotations([]);
          setSelectedTextId(null);
        } else {
          const page = src.getPage(Math.max(0, Math.min(src.getPageCount() - 1, overlayPage - 1)));
          page.drawText(overlayText, { x: overlayX, y: overlayY, size: overlaySize, font: boldFont, color: rgb(0.1, 0.25, 0.7) });
        }
        await commitOutputPdf(await src.save(), `${baseName}-text-edited.pdf`);
        return;
      }

      if (activeTool === "addImage") {
        if (!imageInsertFile) {
          notify("Choose a PNG or JPG image to insert.");
          return;
        }
        const ab = await imageInsertFile.arrayBuffer();
        const img = imageInsertFile.type.includes("png") ? await src.embedPng(ab) : await src.embedJpg(ab);
        const page = src.getPage(Math.max(0, Math.min(src.getPageCount() - 1, overlayPage - 1)));
        const dims = img.scaleToFit(180, 140);
        page.drawImage(img, { x: overlayX, y: Math.max(40, overlayY - dims.height), width: dims.width, height: dims.height });
        await commitOutputPdf(await src.save(), `${baseName}-image.pdf`);
        return;
      }

      if (activeTool === "sign") {
        const canvas = sigCanvasRef.current;
        if (!canvas) return;
        const pngData = canvas.toDataURL("image/png");
        const img = await src.embedPng(pngData);
        const page = src.getPage(Math.max(0, Math.min(src.getPageCount() - 1, overlayPage - 1)));
        page.drawImage(img, { x: overlayX, y: Math.max(40, overlayY - 70), width: 180, height: 70 });
        await commitOutputPdf(await src.save(), `${baseName}-signed.pdf`);
        return;
      }

      if (activeTool === "watermark") {
        const font = await src.embedFont(StandardFonts.HelveticaBold);
        src.getPages().forEach((p) => {
          const { width, height } = p.getSize();
          p.drawText(wmText || "WATERMARK", {
            x: width * 0.18,
            y: height * 0.42,
            size: 48,
            font,
            color: rgb(0.75, 0.15, 0.15),
            rotate: degrees(40),
            opacity: wmOpacity,
          });
        });
        await commitOutputPdf(await src.save(), `${baseName}-watermarked.pdf`);
        return;
      }

      if (activeTool === "addStamp") {
        const font = await src.embedFont(StandardFonts.HelveticaBold);
        const page = src.getPage(Math.max(0, Math.min(src.getPageCount() - 1, overlayPage - 1)));
        const { width, height } = page.getSize();
        const sx = width - 210;
        const sy = height - 95;
        page.drawRectangle({ x: sx, y: sy, width: 170, height: 46, borderColor: rgb(0.8, 0.1, 0.1), borderWidth: 3, color: rgb(1, 0.95, 0.95), opacity: 0.9 });
        page.drawText(stampPreset, { x: sx + 18, y: sy + 16, size: 18, font, color: rgb(0.8, 0.1, 0.1) });
        await commitOutputPdf(await src.save(), `${baseName}-stamped.pdf`);
        return;
      }

      if (activeTool === "addPageNumbers") {
        const font = await src.embedFont(StandardFonts.Helvetica);
        const total = src.getPageCount();
        src.getPages().forEach((p, idx) => {
          const { width, height } = p.getSize();
          const label = `${idx + 1} / ${total}`;
          const x = numPosition === "bottom-center" ? width / 2 - 14 : width - 64;
          const y = numPosition === "top-right" ? height - 30 : 24;
          p.drawText(label, { x, y, size: 10, font, color: rgb(0.35, 0.35, 0.38) });
        });
        await commitOutputPdf(await src.save(), `${baseName}-numbered.pdf`);
        return;
      }

      if (activeTool === "redact") {
        const page = src.getPage(Math.max(0, Math.min(src.getPageCount() - 1, redactBox.page - 1)));
        page.drawRectangle({ x: redactBox.x, y: redactBox.y, width: redactBox.w, height: redactBox.h, color: rgb(0, 0, 0) });
        await commitOutputPdf(await src.save(), `${baseName}-redacted.pdf`);
        return;
      }

      if (activeTool === "compress") {
        const out = await src.save({ useObjectStreams: true });
        await commitOutputPdf(out, `${baseName}-optimized.pdf`);
        return;
      }

      if (activeTool === "changeMetadata") {
        src.setTitle(metaForm.title);
        src.setAuthor(metaForm.author);
        src.setSubject(metaForm.subject);
        src.setKeywords(metaForm.keywords.split(",").map((s) => s.trim()).filter(Boolean));
        await commitOutputPdf(await src.save(), `${baseName}-metadata.pdf`);
        return;
      }

      if (activeTool === "sanitize") {
        src.setTitle("");
        src.setAuthor("");
        src.setSubject("");
        src.setProducer("");
        src.setCreator("");
        src.setKeywords([]);
        await commitOutputPdf(await src.save(), `${baseName}-sanitized.pdf`);
        return;
      }
    } catch (err) {
      notify((err as { message?: string })?.message || "PDF operation failed.");
    } finally {
      setBusy(false);
    }
  };

  const categories = ["Organize", "Edit & Sign", "Convert & Create", "Security & Info"] as const;
  const filteredTools = PDF_TOOLS.filter(
    (t) =>
      t.name.toLowerCase().includes(toolSearch.toLowerCase()) ||
      t.desc.toLowerCase().includes(toolSearch.toLowerCase())
  );

  if (view === "home") {
    return (
      <StudioHome
        startLabel="Start a new PDF"
        blankLabel="Blank PDF"
        recentLabel="Recent PDFs"
        templates={[
          { id: "read", title: "Read & Inspect", subtitle: "Viewer", accentColor: "#2563EB" },
          { id: "merge", title: "Merge PDFs", subtitle: "Combine", accentColor: "#059669" },
          { id: "split", title: "Split & Extract", subtitle: "Pages", accentColor: "#D97706" },
          { id: "sign", title: "Sign & Stamp", subtitle: "Annotate", accentColor: "#7C3AED" },
          { id: "watermark", title: "Watermark", subtitle: "Protect", accentColor: "#DC2626" },
          { id: "compress", title: "Optimize PDF", subtitle: "Tools", accentColor: "#0891B2" },
        ]}
        items={files.map((f, idx) => ({
          id: String(idx),
          title: f.name,
          updatedAt: Date.now(),
          subtitle: `${f.pageCount} page(s)`,
        }))}
        onCreateBlank={() => {
          setActiveTool("read");
          setView("editor");
        }}
        onSelectTemplate={(tplId) => {
          setActiveTool(tplId as PdfToolId);
          setView("editor");
        }}
        onOpenItem={(id) => {
          setActiveFileIdx(Number(id) || 0);
          setView("editor");
        }}
        itemIcon={<FileText className="w-3.5 h-3.5 text-red-500" />}
        emptyRecentMessage="No PDFs loaded yet. Start from Blank PDF or choose a tool above."
      />
    );
  }

  return (
    <div className="rounded-2xl bg-white dark:bg-[#1e1f20] border border-gray-200/80 dark:border-white/10 shadow-sm flex flex-col overflow-hidden h-full">
      {/* Main 3-Pane Stirling-PDF Workbench */}
      <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-y-auto md:overflow-hidden">
        {/* Left Stirling Tool Catalog */}
        <aside className="w-full md:w-60 max-h-56 md:max-h-none shrink-0 border-b md:border-b-0 md:border-r border-gray-200/80 dark:border-white/10 bg-[#FAFBFD] dark:bg-[#1a1b1c] flex flex-col overflow-hidden">
          <div className="p-2.5 border-b border-gray-200/70 dark:border-white/10">
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#252628] border border-gray-200 dark:border-white/10">
              <Search className="w-3.5 h-3.5 text-gray-400" />
              <input
                value={toolSearch}
                onChange={(e) => setToolSearch(e.target.value)}
                placeholder="Search 22 PDF tools..."
                className="w-full bg-transparent text-xs focus:outline-none"
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-3">
            {categories.map((cat) => {
              const items = filteredTools.filter((t) => t.category === cat);
              if (items.length === 0) return null;
              return (
                <div key={cat} className="space-y-0.5">
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                    {cat}
                  </div>
                  {items.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setActiveTool(t.id)}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left text-xs  ${
                        activeTool === t.id
                          ? "bg-red-50 dark:bg-red-500/15 text-red-700 dark:text-red-300 font-semibold"
                          : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5"
                      }`}
                    >
                      {t.icon}
                      <span className="truncate">{t.name}</span>
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
        </aside>

        {/* Center Live PDF Preview + File Queue */}
        <div className="flex-1 flex flex-col min-w-0 bg-[#F1F3F4] dark:bg-[#131314] overflow-hidden">
          {/* Open PDF Tabs Bar */}
          {files.length > 0 && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-[#1e1f20] border-b border-gray-200/80 dark:border-white/10 overflow-x-auto text-xs shrink-0">
              {files.map((f, idx) => (
                <div
                  key={f.id}
                  onClick={() => setActiveFileIdx(idx)}
                  className={`flex items-center gap-2 px-3 py-1 rounded-lg cursor-pointer shrink-0 ${
                    idx === activeFileIdx
                      ? "bg-red-50 dark:bg-red-500/20 text-red-700 dark:text-red-300 font-semibold"
                      : "bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-gray-400"
                  }`}
                >
                  <span className="truncate max-w-[160px]">{f.name}</span>
                  <span className="text-[10px] opacity-70">{f.pageCount}p</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setFiles((prev) => prev.filter((_, i) => i !== idx));
                      setActiveFileIdx(Math.max(0, idx - 1));
                    }}
                    className="hover:text-red-600"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Interactive Text Editing Toolbar when Add/Edit Text is active */}
          {activeFile && (activeTool === "addText" || activeTool === "editText") && (
            <div className="flex flex-wrap items-center gap-2 px-3 py-2 bg-white dark:bg-[#1e1f20] border-b border-gray-200/80 dark:border-white/10 text-xs shrink-0">
              <span className={`font-medium ${activeTool === "editText" ? "text-red-600" : "text-blue-600"}`}>
                {activeTool === "editText" ? "Edit Existing Text" : "Add Text"}
              </span>
              <span className="text-[11px] text-gray-500">
                {activeTool === "editText" ? "Click existing text on the page to replace or delete it" : "Click the page where you want to place new text"}
              </span>
              {selectedTextId && (() => {
                const sel = textAnnotations.find((a) => a.id === selectedTextId);
                if (!sel) return null;
                return (
                  <div className="flex flex-wrap items-center gap-1.5 ml-auto">
                    <input
                      type="number"
                      min={8}
                      max={72}
                      value={sel.fontSize}
                      onChange={(e) => setTextAnnotations((prev) => prev.map((a) => a.id === sel.id ? { ...a, fontSize: Number(e.target.value) } : a))}
                      className="w-12 px-1.5 py-0.5 rounded border border-gray-200 dark:border-white/15 bg-transparent text-center"
                      title="Font size"
                    />
                    <button
                      type="button"
                      onClick={() => setTextAnnotations((prev) => prev.map((a) => a.id === sel.id ? { ...a, bold: !a.bold } : a))}
                      className={`px-2 py-0.5 rounded border font-bold ${sel.bold ? "bg-blue-600 text-white border-blue-600" : "border-gray-200 dark:border-white/15"}`}
                    >
                      B
                    </button>
                    <input
                      type="color"
                      value={sel.color}
                      onChange={(e) => setTextAnnotations((prev) => prev.map((a) => a.id === sel.id ? { ...a, color: e.target.value } : a))}
                      className="w-6 h-6 rounded cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (sel.isReplacement) {
                          setTextAnnotations((prev) => prev.map((a) => a.id === sel.id ? { ...a, text: "" } : a));
                        } else {
                          setTextAnnotations((prev) => prev.filter((a) => a.id !== sel.id));
                          setSelectedTextId(null);
                        }
                      }}
                      className="px-2 py-0.5 rounded bg-red-50 text-red-600 hover:bg-red-100"
                    >
                      {sel.isReplacement ? "Delete text" : "Remove"}
                    </button>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Viewer or Dropzone */}
          <div className="flex-1 min-h-0 flex flex-col">
            {activeFile ? (
              <PdfDocumentPreview
                file={activeFile}
                activeTool={activeTool}
                annotations={textAnnotations}
                selectedTextId={selectedTextId}
                onSelectText={(text, page) => {
                  const id = `replacement-${page.page}-${text.id}`;
                  const existing = textAnnotations.find((annotation) => annotation.sourceTextId === text.id && annotation.page === page.page);
                  if (existing) {
                    setSelectedTextId(existing.id);
                    return;
                  }
                  const annotation: PdfTextAnnotation = {
                    id,
                    sourceTextId: text.id,
                    page: page.page,
                    xPct: (text.left / page.width) * 100,
                    yPct: (text.top / page.height) * 100,
                    boxWidthPct: (text.width / page.width) * 100,
                    boxHeightPct: (text.height / page.height) * 100,
                    baselineY: text.baselineY,
                    ascentRatio: text.ascentRatio,
                    descentRatio: text.descentRatio,
                    text: text.text,
                    fontSize: text.fontSize / page.scale,
                    color: "#111827",
                    bold: false,
                    isReplacement: true,
                  };
                  setTextAnnotations((prev) => [...prev, annotation]);
                  setSelectedTextId(annotation.id);
                }}
                onPlaceText={(e, page) => {
                  if (activeTool !== "addText") return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const annotation: PdfTextAnnotation = {
                    id: `text-${Date.now()}`,
                    page: page.page,
                    xPct: ((e.clientX - rect.left) / rect.width) * 100,
                    yPct: ((e.clientY - rect.top) / rect.height) * 100,
                    text: overlayText || "New Text",
                    fontSize: overlaySize,
                    color: "#111827",
                    bold: false,
                  };
                  setTextAnnotations((prev) => [...prev, annotation]);
                  setSelectedTextId(annotation.id);
                }}
                onSelectAnnotation={setSelectedTextId}
                onUpdateAnnotation={(id, text) => setTextAnnotations((prev) => prev.map((annotation) => annotation.id === id ? { ...annotation, text } : annotation))}
              />
            ) : (
              <div className="flex-1 flex items-center justify-center p-6">
                <label className="w-full max-w-lg py-16 px-6 rounded-2xl border-2 border-dashed border-gray-300 dark:border-white/15 bg-white/80 dark:bg-[#1e1f20] hover:border-red-400 flex flex-col items-center justify-center gap-3 text-center cursor-pointer">
                  <div className="w-12 h-12 rounded-2xl bg-red-50 dark:bg-red-500/15 text-[#D93025] flex items-center justify-center">
                    <Upload className="w-6 h-6" />
                  </div>
                  <div className="text-sm font-semibold">Drop or click to upload PDF files</div>
                  <p className="text-xs text-gray-500 max-w-xs">
                    Merge, split, sign, watermark, redact, rotate, crop, number pages, or create PDFs from images &amp; notes — 100% locally.
                  </p>
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    multiple
                    className="hidden"
                    onChange={(e) => e.target.files && loadPdfFiles(Array.from(e.target.files))}
                  />
                </label>
              </div>
            )}
          </div>
        </div>

        {/* Right Tool Configuration & Execute Panel */}
        <aside className="w-72 shrink-0 border-l border-gray-200/80 dark:border-white/10 bg-white dark:bg-[#1e1f20] p-4 flex flex-col justify-between overflow-y-auto text-xs space-y-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              {activeSpec.icon}
              <h3 className="text-sm font-semibold">{activeSpec.name}</h3>
            </div>
            <p className="text-gray-500 leading-relaxed">{activeSpec.desc}</p>

            {/* Tool-specific controls */}
            {(activeTool === "split" || activeTool === "extractPages" || activeTool === "removePages") && (
              <div>
                <label className="text-gray-500">Page numbers (e.g., 1, 3-5)</label>
                <input value={pageRange} onChange={(e) => setPageRange(e.target.value)} className="mt-1 w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent" />
              </div>
            )}

            {activeTool === "reorganize" && pageOrder.length > 0 && (
              <div className="space-y-1.5 max-h-56 overflow-y-auto">
                <div className="text-gray-500">Click arrows to reorder pages:</div>
                {pageOrder.map((pIdx, pos) => (
                  <div key={`${pIdx}-${pos}`} className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-gray-50 dark:bg-white/5">
                    <span>Page {pIdx + 1}</span>
                    <div className="flex gap-1">
                      <button
                        disabled={pos === 0}
                        onClick={() => {
                          const copy = [...pageOrder];
                          [copy[pos - 1], copy[pos]] = [copy[pos], copy[pos - 1]];
                          setPageOrder(copy);
                        }}
                        className="p-1 rounded hover:bg-gray-200 disabled:opacity-30"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        disabled={pos === pageOrder.length - 1}
                        onClick={() => {
                          const copy = [...pageOrder];
                          [copy[pos + 1], copy[pos]] = [copy[pos], copy[pos + 1]];
                          setPageOrder(copy);
                        }}
                        className="p-1 rounded hover:bg-gray-200 disabled:opacity-30"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTool === "rotate" && (
              <div className="flex gap-1.5">
                {([90, 180, 270] as const).map((d) => (
                  <button
                    key={d}
                    onClick={() => setRotateDeg(d)}
                    className={`flex-1 py-2 rounded-xl border font-medium ${rotateDeg === d ? "border-red-500 bg-red-50 text-red-700" : "border-gray-200 dark:border-white/15"}`}
                  >
                    {d}°
                  </button>
                ))}
              </div>
            )}

            {activeTool === "crop" && (
              <div>
                <div className="flex justify-between text-gray-500"><span>Trim margin</span><span>{cropMargin} pt</span></div>
                <input type="range" min={10} max={120} value={cropMargin} onChange={(e) => setCropMargin(Number(e.target.value))} className="w-full accent-[#D93025] mt-1" />
              </div>
            )}

            {activeTool === "scalePages" && (
              <div className="flex gap-2">
                {(["A4", "Letter"] as const).map((sz) => (
                  <button key={sz} onClick={() => setScaleTarget(sz)} className={`flex-1 py-2 rounded-xl border font-medium ${scaleTarget === sz ? "border-red-500 bg-red-50 text-red-700" : "border-gray-200 dark:border-white/15"}`}>
                    {sz}
                  </button>
                ))}
              </div>
            )}

            {(activeTool === "addText" || activeTool === "addImage" || activeTool === "sign" || activeTool === "addStamp") && (
              <div className="space-y-2">
                {activeTool === "addText" && (
                  <input value={overlayText} onChange={(e) => setOverlayText(e.target.value)} placeholder="Text to add..." className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent" />
                )}
                {activeTool === "addImage" && (
                  <input type="file" accept="image/png,image/jpeg" onChange={(e) => setImageInsertFile(e.target.files?.[0] || null)} className="w-full text-[11px]" />
                )}
                {activeTool === "addStamp" && (
                  <select value={stampPreset} onChange={(e) => setStampPreset(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent">
                    {["APPROVED", "CONFIDENTIAL", "DRAFT", "PAID", "URGENT", "VERIFIED"].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                )}
                {activeTool === "sign" && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-gray-500">
                      <span>Draw signature below</span>
                      <button
                        onClick={() => {
                          const ctx = sigCanvasRef.current?.getContext("2d");
                          if (ctx && sigCanvasRef.current) ctx.clearRect(0, 0, sigCanvasRef.current.width, sigCanvasRef.current.height);
                        }}
                        className="text-red-500 hover:underline"
                      >
                        Clear
                      </button>
                    </div>
                    <canvas
                      ref={sigCanvasRef}
                      width={240}
                      height={90}
                      onPointerDown={(e) => {
                        const ctx = sigCanvasRef.current?.getContext("2d");
                        const rect = sigCanvasRef.current?.getBoundingClientRect();
                        if (!ctx || !rect) return;
                        sigDrawingRef.current = true;
                        ctx.beginPath();
                        ctx.lineWidth = 2.5;
                        ctx.strokeStyle = "#111827";
                        ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
                      }}
                      onPointerMove={(e) => {
                        if (!sigDrawingRef.current) return;
                        const ctx = sigCanvasRef.current?.getContext("2d");
                        const rect = sigCanvasRef.current?.getBoundingClientRect();
                        if (!ctx || !rect) return;
                        ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
                        ctx.stroke();
                      }}
                      onPointerUp={() => { sigDrawingRef.current = false; }}
                      className="w-full rounded-xl border border-gray-300 bg-white cursor-crosshair"
                    />
                  </div>
                )}
                <div className="grid grid-cols-3 gap-1.5">
                  <div><label className="text-[10px] text-gray-400">Page</label><input type="number" min={1} value={overlayPage} onChange={(e) => setOverlayPage(Number(e.target.value))} className="w-full px-2 py-1 rounded border border-gray-200 dark:border-white/15 bg-transparent" /></div>
                  <div><label className="text-[10px] text-gray-400">X</label><input type="number" value={overlayX} onChange={(e) => setOverlayX(Number(e.target.value))} className="w-full px-2 py-1 rounded border border-gray-200 dark:border-white/15 bg-transparent" /></div>
                  <div><label className="text-[10px] text-gray-400">Y</label><input type="number" value={overlayY} onChange={(e) => setOverlayY(Number(e.target.value))} className="w-full px-2 py-1 rounded border border-gray-200 dark:border-white/15 bg-transparent" /></div>
                </div>
                {activeTool === "addText" && (
                  <div><label className="text-[10px] text-gray-400">Font Size ({overlaySize}pt)</label><input type="range" min={10} max={48} value={overlaySize} onChange={(e) => setOverlaySize(Number(e.target.value))} className="w-full accent-[#D93025]" /></div>
                )}
              </div>
            )}

            {activeTool === "watermark" && (
              <div className="space-y-2">
                <input value={wmText} onChange={(e) => setWmText(e.target.value)} placeholder="Watermark text..." className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent" />
                <div>
                  <div className="flex justify-between text-gray-500"><span>Opacity</span><span>{Math.round(wmOpacity * 100)}%</span></div>
                  <input type="range" min={0.08} max={0.6} step={0.02} value={wmOpacity} onChange={(e) => setWmOpacity(Number(e.target.value))} className="w-full accent-[#D93025]" />
                </div>
              </div>
            )}

            {activeTool === "addPageNumbers" && (
              <select value={numPosition} onChange={(e) => setNumPosition(e.target.value as typeof numPosition)} className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent">
                <option value="bottom-center">Bottom Center</option>
                <option value="bottom-right">Bottom Right</option>
                <option value="top-right">Top Right</option>
              </select>
            )}

            {activeTool === "redact" && (
              <div className="grid grid-cols-2 gap-1.5">
                <div><label className="text-[10px] text-gray-400">Page</label><input type="number" min={1} value={redactBox.page} onChange={(e) => setRedactBox({ ...redactBox, page: Number(e.target.value) })} className="w-full px-2 py-1 rounded border border-gray-200 dark:border-white/15 bg-transparent" /></div>
                <div><label className="text-[10px] text-gray-400">X</label><input type="number" value={redactBox.x} onChange={(e) => setRedactBox({ ...redactBox, x: Number(e.target.value) })} className="w-full px-2 py-1 rounded border border-gray-200 dark:border-white/15 bg-transparent" /></div>
                <div><label className="text-[10px] text-gray-400">Y</label><input type="number" value={redactBox.y} onChange={(e) => setRedactBox({ ...redactBox, y: Number(e.target.value) })} className="w-full px-2 py-1 rounded border border-gray-200 dark:border-white/15 bg-transparent" /></div>
                <div><label className="text-[10px] text-gray-400">Width</label><input type="number" value={redactBox.w} onChange={(e) => setRedactBox({ ...redactBox, w: Number(e.target.value) })} className="w-full px-2 py-1 rounded border border-gray-200 dark:border-white/15 bg-transparent" /></div>
              </div>
            )}

            {activeTool === "imagesToPdf" && (
              <div className="space-y-2">
                <input type="file" accept="image/png,image/jpeg" multiple onChange={(e) => e.target.files && setImagesQueue(Array.from(e.target.files))} className="w-full text-[11px]" />
                {imagesQueue.length > 0 && <div className="text-emerald-600">{imagesQueue.length} image(s) queued</div>}
              </div>
            )}

            {activeTool === "textToPdf" && (
              <div className="space-y-2">
                <input value={textDocTitle} onChange={(e) => setTextDocTitle(e.target.value)} placeholder="Title" className="w-full px-3 py-1.5 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent" />
                <textarea rows={6} value={textDocBody} onChange={(e) => setTextDocBody(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent resize-none" />
              </div>
            )}

            {activeTool === "changeMetadata" && (
              <div className="space-y-2">
                <input value={metaForm.title} onChange={(e) => setMetaForm({ ...metaForm, title: e.target.value })} placeholder="Document Title" className="w-full px-3 py-1.5 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent" />
                <input value={metaForm.author} onChange={(e) => setMetaForm({ ...metaForm, author: e.target.value })} placeholder="Author" className="w-full px-3 py-1.5 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent" />
                <input value={metaForm.subject} onChange={(e) => setMetaForm({ ...metaForm, subject: e.target.value })} placeholder="Subject" className="w-full px-3 py-1.5 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent" />
                <input value={metaForm.keywords} onChange={(e) => setMetaForm({ ...metaForm, keywords: e.target.value })} placeholder="Keywords (comma-separated)" className="w-full px-3 py-1.5 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent" />
              </div>
            )}

            {activeTool === "getPdfInfo" && pdfInfo && (
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-white/5 space-y-1.5">
                <div><span className="text-gray-400">Title:</span> <strong>{pdfInfo.title}</strong></div>
                <div><span className="text-gray-400">Author:</span> {pdfInfo.author}</div>
                <div><span className="text-gray-400">Pages:</span> {pdfInfo.pages}</div>
                <div><span className="text-gray-400">Page Size:</span> {pdfInfo.dims}</div>
                <div><span className="text-gray-400">File Size:</span> {pdfInfo.size}</div>
              </div>
            )}
          </div>

          {activeTool !== "read" && activeTool !== "getPdfInfo" && (
            <button
              type="button"
              disabled={busy}
              onClick={runActiveTool}
              className="w-full py-2.5 rounded-full text-xs font-semibold bg-[#D93025] hover:bg-[#b91c1c] text-white disabled:opacity-50"
            >
              {busy ? "Processing PDF..." : `Run ${activeSpec.name}`}
            </button>
          )}
        </aside>
      </div>
    </div>
  );
}
