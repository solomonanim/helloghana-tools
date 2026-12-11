"use client";

import React, { useEffect, useRef, useState } from "react";
import { Upload, Download, Wand2, Crop } from "lucide-react";
import type { ToolWorkspaceProps } from "../types";
import { downloadBlob } from "@/lib/utils";

const PRESETS = [
  { id: "passport", name: "Ghana Passport (35×45mm)", w: 413, h: 531 },
  { id: "wassce", name: "WASSCE / WAEC Exam Portal", w: 200, h: 240 },
  { id: "campus-id", name: "UG / KNUST Student ID", w: 300, h: 300 },
  { id: "nss", name: "NSS Portal Photo", w: 250, h: 300 },
  { id: "hd", name: "HD Presentation (1280×720)", w: 1280, h: 720 },
];

export default function ImageProcessorTool({ attachedFiles, onSaveProject }: ToolWorkspaceProps) {
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [width, setWidth] = useState(413);
  const [height, setHeight] = useState(531);
  const [format, setFormat] = useState<"image/jpeg" | "image/png" | "image/webp">("image/jpeg");
  const [quality, setQuality] = useState(0.88);
  const [bgFill, setBgFill] = useState("#ffffff");
  const [status, setStatus] = useState("Upload a photo or load a sample portrait to test Exam/Passport presets.");

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const loadFile = (file: File) => {
    const url = URL.createObjectURL(file);
    setImgSrc(url);
    setStatus(`Loaded "${file.name}" (${(file.size / 1024).toFixed(1)} KB)`);
  };

  useEffect(() => {
    const imgFile = attachedFiles?.find((f) => f.type.startsWith("image/"));
    if (imgFile) loadFile(imgFile);
  }, [attachedFiles]);

  const loadSamplePortrait = () => {
    const c = document.createElement("canvas");
    c.width = 500;
    c.height = 600;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#e0f2fe";
    ctx.fillRect(0, 0, 500, 600);
    ctx.fillStyle = "#1e3a8a";
    ctx.beginPath();
    ctx.arc(250, 220, 95, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(250, 480, 160, 140, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 24px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("SAMPLE STUDENT PHOTO", 250, 560);
    setImgSrc(c.toDataURL("image/png"));
    setStatus("Loaded sample portrait — click any Exam/Passport preset!");
  };

  useEffect(() => {
    if (!imgSrc || !canvasRef.current) return;
    const img = new Image();
    img.onload = () => {
      const canvas = canvasRef.current!;
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = bgFill;
      ctx.fillRect(0, 0, width, height);
      // Cover-crop centering
      const scale = Math.max(width / img.width, height / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, (width - dw) / 2, (height - dh) / 2, dw, dh);
    };
    img.src = imgSrc;
  }, [imgSrc, width, height, bgFill]);

  const handleExport = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ext = format === "image/png" ? "png" : format === "image/webp" ? "webp" : "jpg";
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const name = `HelloGhana_${width}x${height}.${ext}`;
        downloadBlob(blob, name);
        setStatus(`Exported ${name} (${(blob.size / 1024).toFixed(1)} KB)`);
        onSaveProject?.(name, `${width}×${height} ${ext.toUpperCase()}`);
      },
      format,
      quality
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-[#1e1f20] p-3.5 rounded-2xl border border-gray-200/80 dark:border-white/10">
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                setWidth(p.w);
                setHeight(p.h);
                setStatus(`Applied preset: ${p.name} (${p.w}×${p.h}px)`);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-medium  ${
                width === p.w && height === p.h
                  ? "bg-purple-600 text-white"
                  : "bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-200 hover:bg-gray-200"
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>
        <button
          onClick={loadSamplePortrait}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-[#fde293]/55 dark:bg-amber-400/20 text-amber-950 dark:text-amber-300"
        >
          <Wand2 className="w-3.5 h-3.5" /> Sample Photo
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Controls */}
        <div className="lg:col-span-5 bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 p-5 space-y-4">
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 dark:border-white/15 rounded-2xl p-6 cursor-pointer hover:border-purple-400">
            <Upload className="w-6 h-6 text-gray-400 mb-1.5" />
            <span className="text-xs font-medium">Upload JPG, PNG, WEBP</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && loadFile(e.target.files[0])}
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-gray-500">Width (px)</label>
              <input
                type="number"
                value={width}
                onChange={(e) => setWidth(Math.max(32, Number(e.target.value)))}
                className="mt-1 w-full px-3 py-1.5 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500">Height (px)</label>
              <input
                type="number"
                value={height}
                onChange={(e) => setHeight(Math.max(32, Number(e.target.value)))}
                className="mt-1 w-full px-3 py-1.5 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent text-sm"
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-gray-500">Output Format</label>
            <div className="mt-1.5 flex gap-2">
              {[
                { id: "image/jpeg", label: "JPG" },
                { id: "image/png", label: "PNG" },
                { id: "image/webp", label: "WEBP" },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFormat(f.id as typeof format)}
                  className={`px-3 py-1 rounded-full text-xs font-medium ${
                    format === f.id ? "bg-gray-900 dark:bg-white text-white dark:text-gray-900" : "bg-gray-100 dark:bg-white/10"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="flex justify-between text-xs text-gray-500">
              <span>Compression Quality</span>
              <span>{Math.round(quality * 100)}%</span>
            </label>
            <input
              type="range"
              min={0.2}
              max={1}
              step={0.05}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="w-full mt-1"
            />
          </div>

          <div className="flex items-center justify-between">
            <label className="text-xs text-gray-500">Background Fill</label>
            <input type="color" value={bgFill} onChange={(e) => setBgFill(e.target.value)} className="w-8 h-8 rounded cursor-pointer" />
          </div>

          <button
            disabled={!imgSrc}
            onClick={handleExport}
            className="w-full py-2.5 rounded-full text-xs font-semibold bg-[#fde293] hover:bg-[#fbd56a] text-gray-900 disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
          >
            <Download className="w-4 h-4" /> Download Resized Image
          </button>
          <p className="text-xs text-gray-500">{status}</p>
        </div>

        {/* Live Preview */}
        <div className="lg:col-span-7 bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 p-5 flex flex-col items-center justify-center min-h-[360px]">
          {imgSrc ? (
            <canvas ref={canvasRef} className="max-w-full max-h-[420px] rounded-xl shadow border border-gray-200 dark:border-white/10" />
          ) : (
            <div className="text-center text-gray-400 space-y-2">
              <Crop className="w-10 h-10 mx-auto opacity-40" />
              <p className="text-sm">Preview appears here</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
