"use client";

import React, { useEffect, useState } from "react";
import { PDFDocument, degrees, StandardFonts, rgb } from "pdf-lib";
import {
  Upload,
  Merge,
  Scissors,
  RotateCw,
  Image as ImageIcon,
  ArrowUp,
  ArrowDown,
  Trash2,
  Wand2,
  FileDown,
} from "lucide-react";
import type { ToolWorkspaceProps } from "../types";
import { downloadBlob } from "@/lib/utils";

interface PdfEntry {
  id: string;
  name: string;
  bytes: Uint8Array;
  pageCount: number;
}

export default function PdfToolkitTool({ attachedFiles, onSaveProject }: ToolWorkspaceProps) {
  const [mode, setMode] = useState<"merge" | "split" | "rotate" | "img2pdf">("merge");
  const [pdfs, setPdfs] = useState<PdfEntry[]>([]);
  const [images, setImages] = useState<File[]>([]);
  const [splitRange, setSplitRange] = useState("1-2");
  const [rotateAngle, setRotateAngle] = useState<90 | 180 | 270>(90);
  const [status, setStatus] = useState("Upload PDFs or generate a sample PDF to test immediately.");
  const [busy, setBusy] = useState(false);

  const loadPdfFiles = async (files: File[]) => {
    const added: PdfEntry[] = [];
    for (const file of files) {
      if (!file.name.toLowerCase().endsWith(".pdf")) continue;
      const bytes = new Uint8Array(await file.arrayBuffer());
      const doc = await PDFDocument.load(bytes);
      added.push({
        id: `${file.name}-${Date.now()}-${Math.random()}`,
        name: file.name,
        bytes,
        pageCount: doc.getPageCount(),
      });
    }
    if (added.length > 0) {
      setPdfs((prev) => [...prev, ...added]);
      setStatus(`Loaded ${added.length} PDF file(s).`);
    }
  };

  useEffect(() => {
    if (attachedFiles?.length) {
      loadPdfFiles(attachedFiles);
    }
  }, [attachedFiles]);

  const createSamplePdf = async () => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.HelveticaBold);
    for (let i = 1; i <= 3; i++) {
      const page = doc.addPage([595, 842]);
      page.drawText(`Hello Ghana — Sample Lecture Handout (Page ${i})`, {
        x: 50,
        y: 760,
        size: 18,
        font,
        color: rgb(0.1, 0.35, 0.78),
      });
      page.drawText("Zero-install client-side PDF processing powered by pdf-lib.", {
        x: 50,
        y: 720,
        size: 12,
        color: rgb(0.3, 0.3, 0.3),
      });
    }
    const bytes = await doc.save();
    setPdfs((prev) => [
      ...prev,
      {
        id: `sample-${Date.now()}`,
        name: `Sample_Handout_${prev.length + 1}.pdf`,
        bytes,
        pageCount: 3,
      },
    ]);
    setStatus("Created a 3-page sample PDF — try Merge, Split, or Rotate!");
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= pdfs.length) return;
    setPdfs((prev) => {
      const copy = [...prev];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      return copy;
    });
  };

  const handleMerge = async () => {
    if (pdfs.length === 0) return;
    setBusy(true);
    try {
      const merged = await PDFDocument.create();
      for (const entry of pdfs) {
        const src = await PDFDocument.load(entry.bytes);
        const pages = await merged.copyPages(src, src.getPageIndices());
        pages.forEach((p) => merged.addPage(p));
      }
      const out = await merged.save({ useObjectStreams: true });
      downloadBlob(new Blob([new Uint8Array(out)], { type: "application/pdf" }), "HelloGhana_Merged.pdf");
      setStatus(`Merged ${pdfs.length} PDF(s) (${merged.getPageCount()} pages total) with stream compression!`);
      onSaveProject?.("Merged Assignment PDF", `${merged.getPageCount()} pages merged locally`);
    } finally {
      setBusy(false);
    }
  };

  const handleSplit = async () => {
    const first = pdfs[0];
    if (!first) return;
    setBusy(true);
    try {
      const src = await PDFDocument.load(first.bytes);
      const outDoc = await PDFDocument.create();
      const [startStr, endStr] = splitRange.split("-");
      const start = Math.max(1, parseInt(startStr || "1", 10));
      const end = Math.min(src.getPageCount(), parseInt(endStr || String(start), 10));
      const indices: number[] = [];
      for (let i = start - 1; i < end; i++) indices.push(i);
      const copied = await outDoc.copyPages(src, indices);
      copied.forEach((p) => outDoc.addPage(p));
      const out = await outDoc.save({ useObjectStreams: true });
      downloadBlob(new Blob([new Uint8Array(out)], { type: "application/pdf" }), `Split_${start}-${end}_${first.name}`);
      setStatus(`Extracted pages ${start}–${end} from ${first.name}.`);
    } finally {
      setBusy(false);
    }
  };

  const handleRotate = async () => {
    const first = pdfs[0];
    if (!first) return;
    setBusy(true);
    try {
      const doc = await PDFDocument.load(first.bytes);
      doc.getPages().forEach((page) => {
        const current = page.getRotation().angle;
        page.setRotation(degrees((current + rotateAngle) % 360));
      });
      const out = await doc.save({ useObjectStreams: true });
      downloadBlob(new Blob([new Uint8Array(out)], { type: "application/pdf" }), `Rotated_${first.name}`);
      setStatus(`Rotated all ${doc.getPageCount()} pages by ${rotateAngle}°.`);
    } finally {
      setBusy(false);
    }
  };

  const handleImagesToPdf = async () => {
    if (images.length === 0) return;
    setBusy(true);
    try {
      const doc = await PDFDocument.create();
      for (const file of images) {
        const buf = await file.arrayBuffer();
        const isPng = file.type === "image/png" || file.name.toLowerCase().endsWith(".png");
        const img = isPng ? await doc.embedPng(buf) : await doc.embedJpg(buf);
        const page = doc.addPage([595, 842]);
        const scale = Math.min(535 / img.width, 782 / img.height, 1);
        const w = img.width * scale;
        const h = img.height * scale;
        page.drawImage(img, { x: (595 - w) / 2, y: (842 - h) / 2, width: w, height: h });
      }
      const out = await doc.save();
      downloadBlob(new Blob([new Uint8Array(out)], { type: "application/pdf" }), "HelloGhana_Notes_Scan.pdf");
      setStatus(`Converted ${images.length} image(s) into a single A4 PDF!`);
    } catch {
      setStatus("Please select standard JPG or PNG images.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Mode Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#1e1f20] p-3.5 rounded-2xl">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "merge", label: "Merge & Compress", icon: <Merge className="w-3.5 h-3.5" /> },
            { id: "split", label: "Split Pages", icon: <Scissors className="w-3.5 h-3.5" /> },
            { id: "rotate", label: "Rotate", icon: <RotateCw className="w-3.5 h-3.5" /> },
            { id: "img2pdf", label: "Images → PDF", icon: <ImageIcon className="w-3.5 h-3.5" /> },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setMode(tab.id as typeof mode)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium  ${
                mode === tab.id
                  ? "bg-red-600 text-white"
                  : "bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-200 hover:bg-gray-200"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        <button
          onClick={createSamplePdf}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 hover:bg-blue-100"
        >
          <Wand2 className="w-3.5 h-3.5" />
          <span>Generate Sample PDF</span>
        </button>
      </div>

      {/* Main Card */}
      <div className="bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 p-6 space-y-5">
        {mode !== "img2pdf" ? (
          <>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 dark:border-white/15 rounded-2xl p-8 cursor-pointer hover:border-blue-400 ">
              <Upload className="w-7 h-7 text-gray-400 mb-2" />
              <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                Click to select PDF files (100% private in-browser)
              </span>
              <span className="text-xs text-gray-400 mt-1">No files leave your device</span>
              <input
                type="file"
                accept=".pdf"
                multiple
                className="hidden"
                onChange={(e) => e.target.files && loadPdfFiles(Array.from(e.target.files))}
              />
            </label>

            {pdfs.length > 0 && (
              <div className="space-y-2">
                {pdfs.map((p, idx) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200/60 dark:border-white/10"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{p.name}</div>
                      <div className="text-xs text-gray-500">{p.pageCount} pages · {(p.bytes.length / 1024).toFixed(1)} KB</div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => moveItem(idx, -1)} className="p-1.5 rounded-lg hover:bg-gray-200 dark:hover:bg-white/10">
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => moveItem(idx, 1)} className="p-1.5 rounded-lg hover:bg-gray-200 dark:hover:bg-white/10">
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => setPdfs((prev) => prev.filter((_, i) => i !== idx))} className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Mode Controls */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-gray-100 dark:border-white/10">
              {mode === "split" && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-gray-500">Page range (e.g. 1-2):</span>
                  <input
                    value={splitRange}
                    onChange={(e) => setSplitRange(e.target.value)}
                    className="w-24 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-white/10 bg-transparent font-mono"
                  />
                </div>
              )}
              {mode === "rotate" && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-gray-500">Angle:</span>
                  {([90, 180, 270] as const).map((a) => (
                    <button
                      key={a}
                      onClick={() => setRotateAngle(a)}
                      className={`px-3 py-1 rounded-full ${
                        rotateAngle === a ? "bg-blue-600 text-white" : "bg-gray-100 dark:bg-white/10"
                      }`}
                    >
                      {a}°
                    </button>
                  ))}
                </div>
              )}
              <div className="text-xs text-gray-500 flex-1">{status}</div>
              <button
                disabled={busy || pdfs.length === 0}
                onClick={mode === "merge" ? handleMerge : mode === "split" ? handleSplit : handleRotate}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50"
              >
                <FileDown className="w-4 h-4" />
                <span>
                  {busy
                    ? "Processing..."
                    : mode === "merge"
                    ? "Merge & Download PDF"
                    : mode === "split"
                    ? "Extract Pages"
                    : "Rotate & Download"}
                </span>
              </button>
            </div>
          </>
        ) : (
          <>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 dark:border-white/15 rounded-2xl p-8 cursor-pointer hover:border-blue-400">
              <ImageIcon className="w-7 h-7 text-gray-400 mb-2" />
              <span className="text-sm font-medium">Select JPG / PNG photos of lecture notes</span>
              <input
                type="file"
                accept="image/png,image/jpeg"
                multiple
                className="hidden"
                onChange={(e) => e.target.files && setImages((prev) => [...prev, ...Array.from(e.target.files!)])}
              />
            </label>
            {images.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {images.map((img, i) => (
                  <span key={i} className="px-3 py-1 rounded-full text-xs bg-gray-100 dark:bg-white/10">
                    {img.name}
                  </span>
                ))}
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-500">{status}</span>
              <button
                disabled={busy || images.length === 0}
                onClick={handleImagesToPdf}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50"
              >
                <FileDown className="w-4 h-4" />
                <span>Convert {images.length} Image(s) to PDF</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
