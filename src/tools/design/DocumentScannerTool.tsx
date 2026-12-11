"use client";

import React, { useEffect, useRef, useState } from "react";
import { Upload, ScanText, Copy, Download, Wand2, Loader2 } from "lucide-react";
import type { ToolWorkspaceProps } from "../types";
import { downloadBlob } from "@/lib/utils";

export default function DocumentScannerTool({ onSaveProject }: ToolWorkspaceProps) {
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [highContrast, setHighContrast] = useState(true);
  const [contrast, setContrast] = useState(145);
  const [extractedText, setExtractedText] = useState("");
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [copied, setCopied] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const loadSampleWhiteboard = () => {
    const c = document.createElement("canvas");
    c.width = 760;
    c.height = 420;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#f1f5f9";
    ctx.fillRect(0, 0, 760, 420);
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 30px sans-serif";
    ctx.fillText("PHYSICS 101 - NEWTON'S LAWS", 48, 80);
    ctx.font = "22px sans-serif";
    ctx.fillText("1. Law of Inertia: F_net = 0 => constant velocity", 48, 150);
    ctx.fillText("2. Force = Mass x Acceleration (F = m * a)", 48, 210);
    ctx.fillText("3. Action and Reaction are equal and opposite.", 48, 270);
    ctx.fillText("Exam Date: Friday 10:00 AM - Great Hall", 48, 340);
    setImgSrc(c.toDataURL("image/png"));
  };

  useEffect(() => {
    if (!imgSrc || !canvasRef.current) return;
    const img = new Image();
    img.onload = () => {
      const canvas = canvasRef.current!;
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.filter = highContrast
        ? `grayscale(100%) contrast(${contrast}%) brightness(108%)`
        : `contrast(${contrast}%)`;
      ctx.drawImage(img, 0, 0);
    };
    img.src = imgSrc;
  }, [imgSrc, highContrast, contrast]);

  const runOcr = async () => {
    if (!canvasRef.current) return;
    setOcrLoading(true);
    setOcrProgress(10);
    try {
      const Tesseract = await import("tesseract.js");
      const dataUrl = canvasRef.current.toDataURL("image/png");
      const result = await Tesseract.recognize(dataUrl, "eng", {
        logger: (m) => {
          if (m.status === "recognizing text" && typeof m.progress === "number") {
            setOcrProgress(Math.round(m.progress * 100));
          }
        },
      });
      const text = result.data.text.trim();
      setExtractedText(text || "No text detected. Try increasing contrast.");
      onSaveProject?.("Scanned Lecture Notes OCR", text.slice(0, 60));
    } catch {
      setExtractedText("OCR failed to initialize. Ensure internet access on first run to cache the English language model.");
    } finally {
      setOcrLoading(false);
    }
  };

  const downloadScan = () => {
    canvasRef.current?.toBlob((blob) => {
      if (blob) downloadBlob(blob, "HelloGhana_Clean_Scan.png");
    }, "image/png");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#1e1f20] p-3.5 rounded-2xl border border-gray-200/80 dark:border-white/10">
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#fde293] hover:bg-[#fbd56a] text-gray-900 cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> Upload Whiteboard / Notes
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) setImgSrc(URL.createObjectURL(f));
              }}
            />
          </label>
          <button
            onClick={loadSampleWhiteboard}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-purple-50 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300"
          >
            <Wand2 className="w-3.5 h-3.5" /> Sample Whiteboard
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={highContrast}
              onChange={(e) => setHighContrast(e.target.checked)}
            />
            <span>B&amp;W Scan Filter</span>
          </label>
          <div className="flex items-center gap-1.5">
            <span>Contrast</span>
            <input
              type="range"
              min={80}
              max={240}
              value={contrast}
              onChange={(e) => setContrast(Number(e.target.value))}
              className="w-24"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 p-4 flex flex-col justify-between min-h-[340px]">
          <div className="flex-1 flex items-center justify-center">
            {imgSrc ? (
              <canvas ref={canvasRef} className="max-w-full max-h-[340px] rounded-xl border border-gray-200 dark:border-white/10" />
            ) : (
              <p className="text-sm text-gray-400">Upload a photo or click &ldquo;Sample Whiteboard&rdquo;</p>
            )}
          </div>
          <div className="flex items-center justify-between pt-4 mt-4 border-t border-gray-100 dark:border-white/10">
            <button
              disabled={!imgSrc}
              onClick={downloadScan}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-gray-100 dark:bg-white/10 disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" /> Save Clean Scan
            </button>
            <button
              disabled={!imgSrc || ocrLoading}
              onClick={runOcr}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold bg-[#fde293] hover:bg-[#fbd56a] text-gray-900 disabled:opacity-50"
            >
              {ocrLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ScanText className="w-3.5 h-3.5" />}
              <span>{ocrLoading ? `Extracting (${ocrProgress}%)...` : "Extract Text (OCR)"}</span>
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 p-4 flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-gray-700 dark:text-gray-200">Extracted Editable Text</span>
            <button
              disabled={!extractedText}
              onClick={() => {
                navigator.clipboard.writeText(extractedText);
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs bg-gray-100 dark:bg-white/10 disabled:opacity-40"
            >
              <Copy className="w-3 h-3" /> {copied ? "Copied!" : "Copy"}
            </button>
          </div>
          <textarea
            value={extractedText}
            onChange={(e) => setExtractedText(e.target.value)}
            rows={13}
            placeholder="OCR extracted text from your whiteboard or textbook page will appear here..."
            className="flex-1 w-full rounded-xl border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-black/20 p-3 text-sm leading-relaxed focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
