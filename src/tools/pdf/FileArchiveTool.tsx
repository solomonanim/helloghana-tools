"use client";

import React, { useState } from "react";
import JSZip from "jszip";
import { Archive, FolderOpen, Download, RefreshCw, Upload, Trash2 } from "lucide-react";
import type { ToolWorkspaceProps } from "../types";
import { downloadBlob } from "@/lib/utils";

interface ExtractedEntry {
  name: string;
  size: number;
  getBlob: () => Promise<Blob>;
}

export default function FileArchiveTool({ onSaveProject }: ToolWorkspaceProps) {
  const [tab, setTab] = useState<"compress" | "extract" | "convert">("compress");
  const [packFiles, setPackFiles] = useState<File[]>([]);
  const [zipName, setZipName] = useState("Assignment_Submission.zip");
  const [extracted, setExtracted] = useState<ExtractedEntry[]>([]);
  const [sourceText, setSourceText] = useState(
    "# Lecture Notes: Data Structures\n\n- **Arrays**: O(1) index access\n- **Linked Lists**: O(1) insertion at head\n- **Hash Maps**: O(1) average lookup"
  );
  const [targetFormat, setTargetFormat] = useState<"html" | "txt" | "json">("html");
  const [status, setStatus] = useState("");

  const handleCompressZip = async () => {
    if (packFiles.length === 0) return;
    const zip = new JSZip();
    for (const f of packFiles) {
      zip.file(f.name, await f.arrayBuffer());
    }
    const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE" });
    downloadBlob(blob, zipName.endsWith(".zip") ? zipName : `${zipName}.zip`);
    setStatus(`Packed ${packFiles.length} file(s) into ${zipName}`);
    onSaveProject?.(zipName, `${packFiles.length} files compressed`);
  };

  const handleExtractZip = async (file: File) => {
    const zip = await JSZip.loadAsync(await file.arrayBuffer());
    const list: ExtractedEntry[] = [];
    zip.forEach((relativePath, entry) => {
      if (!entry.dir) {
        list.push({
          name: relativePath,
          size: 0,
          getBlob: () => entry.async("blob"),
        });
      }
    });
    setExtracted(list);
    setStatus(`Found ${list.length} file(s) inside ${file.name}`);
  };

  const convertedOutput = (() => {
    if (targetFormat === "html") {
      return sourceText
        .replace(/^# (.+)$/gm, "<h1>$1</h1>")
        .replace(/^## (.+)$/gm, "<h2>$1</h2>")
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/^- (.+)$/gm, "<li>$1</li>");
    }
    if (targetFormat === "txt") {
      return sourceText.replace(/[#*`_-]/g, "").trim();
    }
    return JSON.stringify(
      { lines: sourceText.split("\n").filter(Boolean), exportedBy: "Hello Ghana" },
      null,
      2
    );
  })();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 bg-white dark:bg-[#1e1f20] p-3.5 rounded-2xl border border-gray-200/80 dark:border-white/10">
        {[
          { id: "compress", label: "Create .ZIP Archive", icon: <Archive className="w-3.5 h-3.5" /> },
          { id: "extract", label: "Extract .ZIP", icon: <FolderOpen className="w-3.5 h-3.5" /> },
          { id: "convert", label: "Format Converter", icon: <RefreshCw className="w-3.5 h-3.5" /> },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as typeof tab)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium ${
              tab === t.id ? "bg-blue-600 text-white" : "bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-200"
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      <div className="bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 p-6 space-y-4">
        {tab === "compress" && (
          <>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 dark:border-white/15 rounded-2xl p-8 cursor-pointer hover:border-blue-400">
              <Upload className="w-7 h-7 text-gray-400 mb-2" />
              <span className="text-sm font-medium">Select files to compress into a .ZIP</span>
              <input
                type="file"
                multiple
                className="hidden"
                onChange={(e) => e.target.files && setPackFiles((prev) => [...prev, ...Array.from(e.target.files!)])}
              />
            </label>
            {packFiles.length > 0 && (
              <div className="space-y-1.5">
                {packFiles.map((f, idx) => (
                  <div key={idx} className="flex items-center justify-between px-3 py-2 rounded-xl bg-gray-50 dark:bg-white/5 text-xs">
                    <span className="truncate">{f.name} ({(f.size / 1024).toFixed(1)} KB)</span>
                    <button onClick={() => setPackFiles((p) => p.filter((_, i) => i !== idx))} className="text-red-500">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <input
                value={zipName}
                onChange={(e) => setZipName(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-gray-200 dark:border-white/10 text-xs bg-transparent"
              />
              <button
                disabled={packFiles.length === 0}
                onClick={handleCompressZip}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-semibold bg-blue-600 text-white disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" /> Download .ZIP
              </button>
            </div>
          </>
        )}

        {tab === "extract" && (
          <>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 dark:border-white/15 rounded-2xl p-8 cursor-pointer hover:border-blue-400">
              <FolderOpen className="w-7 h-7 text-gray-400 mb-2" />
              <span className="text-sm font-medium">Drop or select a .ZIP file to inspect &amp; extract</span>
              <input
                type="file"
                accept=".zip"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleExtractZip(e.target.files[0])}
              />
            </label>
            {extracted.length > 0 && (
              <div className="space-y-1.5">
                {extracted.map((entry, idx) => (
                  <div key={idx} className="flex items-center justify-between px-3 py-2 rounded-xl bg-gray-50 dark:bg-white/5 text-xs">
                    <span className="truncate font-mono">{entry.name}</span>
                    <button
                      onClick={async () => downloadBlob(await entry.getBlob(), entry.name.split("/").pop() || "file")}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-600 text-white"
                    >
                      <Download className="w-3 h-3" /> Extract
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {tab === "convert" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-medium text-gray-500">Source Markdown / Text</label>
              <textarea
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                rows={10}
                className="w-full rounded-xl border border-gray-200 dark:border-white/10 p-3 text-xs font-mono bg-gray-50 dark:bg-black/20 focus:outline-none"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-gray-500">Converted Output</label>
                <div className="flex gap-1">
                  {(["html", "txt", "json"] as const).map((fmt) => (
                    <button
                      key={fmt}
                      onClick={() => setTargetFormat(fmt)}
                      className={`px-2.5 py-0.5 rounded-full text-[11px] uppercase ${
                        targetFormat === fmt ? "bg-blue-600 text-white" : "bg-gray-100 dark:bg-white/10"
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                readOnly
                value={convertedOutput}
                rows={10}
                className="w-full rounded-xl border border-gray-200 dark:border-white/10 p-3 text-xs font-mono bg-gray-50 dark:bg-black/20"
              />
              <button
                onClick={() =>
                  downloadBlob(new Blob([convertedOutput], { type: "text/plain" }), `converted.${targetFormat}`)
                }
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-medium bg-blue-600 text-white"
              >
                <Download className="w-3.5 h-3.5" /> Download .{targetFormat}
              </button>
            </div>
          </div>
        )}

        {status && <div className="text-xs text-blue-600 dark:text-blue-400">{status}</div>}
      </div>
    </div>
  );
}
