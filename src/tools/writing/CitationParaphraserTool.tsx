"use client";

import React, { useState } from "react";
import { Copy, Bot, Plus, BookMarked } from "lucide-react";
import type { ToolWorkspaceProps } from "../types";

type CitationStyle = "APA" | "MLA" | "Harvard" | "Chicago" | "IEEE";

export default function CitationParaphraserTool({ onSaveProject }: ToolWorkspaceProps) {
  const [style, setStyle] = useState<CitationStyle>("APA");
  const [author, setAuthor] = useState("Mensah, K., & Osei, A.");
  const [year, setYear] = useState("2025");
  const [title, setTitle] = useState("Offline-First Web Workspaces for Ghanaian Higher Education");
  const [publisher, setPublisher] = useState("Journal of West African Educational Technology");
  const [url, setUrl] = useState("https://doi.org/10.1234/jwaet.2025.019");
  const [savedList, setSavedList] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  // Academic tone polisher
  const [casualText, setCasualText] = useState(
    "A lot of students don't have laptops with big storage, so they can't install big apps. This makes doing homework really hard and slow."
  );
  const [polishedText, setPolishedText] = useState("");

  const formattedCitation = (() => {
    switch (style) {
      case "APA":
        return `${author} (${year}). ${title}. ${publisher}. ${url}`;
      case "MLA":
        return `${author} "${title}." ${publisher}, ${year}, ${url}.`;
      case "Harvard":
        return `${author} (${year}) '${title}', ${publisher}. Available at: ${url}.`;
      case "Chicago":
        return `${author} "${title}." ${publisher} (${year}). ${url}.`;
      case "IEEE":
        return `[1] ${author}, "${title}," ${publisher}, ${year}. [Online]. Available: ${url}`;
    }
  })();

  const polishAcademicTone = () => {
    const replacements: [RegExp, string][] = [
      [/\ba lot of\b/gi, "a substantial number of"],
      [/\bdon't\b/gi, "do not"],
      [/\bcan't\b/gi, "are unable to"],
      [/\bwon't\b/gi, "will not"],
      [/\bbig\b/gi, "resource-intensive"],
      [/\breally hard\b/gi, "considerably challenging"],
      [/\bhomework\b/gi, "academic coursework"],
      [/\bget\b/gi, "obtain"],
      [/\bshows\b/gi, "demonstrates"],
      [/\bgood\b/gi, "effective"],
      [/\bbad\b/gi, "suboptimal"],
    ];
    let out = casualText;
    for (const [rx, rep] of replacements) {
      out = out.replace(rx, rep);
    }
    setPolishedText(out);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Citation Generator */}
      <div className="bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <BookMarked className="w-4 h-4 text-teal-600" /> Reference &amp; Citation Generator
          </h2>
          <div className="flex flex-wrap gap-1">
            {(["APA", "MLA", "Harvard", "Chicago", "IEEE"] as CitationStyle[]).map((s) => (
              <button
                key={s}
                onClick={() => setStyle(s)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium ${
                  style === s ? "bg-teal-600 text-white" : "bg-gray-100 dark:bg-white/10"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="sm:col-span-2">
            <label className="text-[11px] text-gray-500">Author(s)</label>
            <input value={author} onChange={(e) => setAuthor(e.target.value)} className="mt-1 w-full px-3 py-1.5 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent text-xs" />
          </div>
          <div>
            <label className="text-[11px] text-gray-500">Year</label>
            <input value={year} onChange={(e) => setYear(e.target.value)} className="mt-1 w-full px-3 py-1.5 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent text-xs" />
          </div>
        </div>
        <div>
          <label className="text-[11px] text-gray-500">Article / Book Title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 w-full px-3 py-1.5 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent text-xs" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="text-[11px] text-gray-500">Journal / Publisher</label>
            <input value={publisher} onChange={(e) => setPublisher(e.target.value)} className="mt-1 w-full px-3 py-1.5 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent text-xs" />
          </div>
          <div>
            <label className="text-[11px] text-gray-500">DOI / URL</label>
            <input value={url} onChange={(e) => setUrl(e.target.value)} className="mt-1 w-full px-3 py-1.5 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent text-xs" />
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-teal-50/70 dark:bg-teal-500/10 border border-teal-200/70 dark:border-teal-500/20 text-xs leading-relaxed">
          {formattedCitation}
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => {
              navigator.clipboard.writeText(formattedCitation);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-blue-600 text-white"
          >
            <Copy className="w-3.5 h-3.5" /> {copied ? "Copied!" : `Copy ${style}`}
          </button>
          <button
            onClick={() => {
              const next = [...savedList, formattedCitation];
              setSavedList(next);
              onSaveProject?.(`${style} Reference List`, `${next.length} citations saved`);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-gray-100 dark:bg-white/10"
          >
            <Plus className="w-3.5 h-3.5" /> Add to Bibliography
          </button>
        </div>

        {savedList.length > 0 && (
          <div className="pt-2 border-t border-gray-100 dark:border-white/10 space-y-1.5">
            <div className="text-[11px] font-medium text-gray-500">Bibliography ({savedList.length})</div>
            {savedList.map((item, idx) => (
              <div key={idx} className="text-xs p-2 rounded-lg bg-gray-50 dark:bg-white/5">
                {item}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Academic Tone Polisher & Paraphraser */}
      <div className="bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <Bot className="w-4 h-4 text-purple-600" /> Academic Tone Polisher
          </h2>
          <button
            onClick={polishAcademicTone}
            className="px-4 py-1.5 rounded-full text-xs font-semibold bg-purple-600 hover:bg-purple-700 text-white"
          >
            Polish Paragraph
          </button>
        </div>

        <div>
          <label className="text-[11px] text-gray-500">Draft Paragraph</label>
          <textarea
            value={casualText}
            onChange={(e) => setCasualText(e.target.value)}
            rows={5}
            className="mt-1 w-full rounded-xl border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-black/20 p-3 text-sm focus:outline-none"
          />
        </div>

        <div>
          <label className="text-[11px] text-gray-500">Formal Academic Version</label>
          <textarea
            readOnly
            value={polishedText || "Click 'Polish Paragraph' to convert casual phrasing into formal academic tone."}
            rows={5}
            className="mt-1 w-full rounded-xl border border-gray-200 dark:border-white/10 bg-purple-50/40 dark:bg-purple-500/10 p-3 text-sm leading-relaxed"
          />
        </div>
      </div>
    </div>
  );
}
