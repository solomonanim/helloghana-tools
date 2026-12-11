"use client";

import React, { useState } from "react";
import { ShieldCheck, AlertTriangle, Bot, Save, Loader2 } from "lucide-react";
import type { ToolWorkspaceProps } from "../types";

interface SentenceResult {
  text: string;
  similarity: number;
  aiScore: number;
  flag: "clean" | "review" | "high";
}

interface AnalysisResult {
  similarityPercent: number;
  aiProbability: number;
  readabilityGrade: number;
  wordCount: number;
  sentences: SentenceResult[];
  source: "api" | "local";
}

const SAMPLE_ESSAY = `Artificial intelligence and browser-based productivity tools are transforming higher education across Ghana. Furthermore, it is important to note that students frequently encounter barriers when software requires expensive licenses or heavy installations. In this study, we evaluated how client-side web applications improve assignment completion rates among undergraduate students at KNUST and the University of Ghana. Our findings demonstrate that lightweight offline-first tools significantly reduce technical friction during examination periods. Moreover, in conclusion, adopting accessible digital workspaces empowers learners to collaborate effectively regardless of hardware limitations.`;

const SAMPLE_REFERENCE = `Students frequently encounter barriers when software requires expensive licenses or heavy installations. Lightweight offline-first tools significantly reduce technical friction during examination periods.`;

function analyzeLocally(text: string, reference: string): AnalysisResult {
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const refWords = new Set(
    reference
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .split(/\s+/)
      .filter((w) => w.length > 3)
  );

  const aiMarkers = [
    "furthermore",
    "moreover",
    "it is important to note",
    "in conclusion",
    "transforming",
    "delve",
    "comprehensive",
    "significantly",
    "landscape",
  ];

  const results: SentenceResult[] = sentences.map((s) => {
    const words = s
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .split(/\s+/)
      .filter((w) => w.length > 3);
    const overlap = words.filter((w) => refWords.has(w)).length;
    const similarity = words.length ? Math.min(100, Math.round((overlap / words.length) * 100)) : 0;

    const lower = s.toLowerCase();
    const markerHits = aiMarkers.filter((m) => lower.includes(m)).length;
    const lenScore = s.split(/\s+/).length >= 16 && s.split(/\s+/).length <= 26 ? 25 : 10;
    const aiScore = Math.min(95, markerHits * 28 + lenScore);

    const flag: SentenceResult["flag"] =
      similarity >= 55 || aiScore >= 65 ? "high" : similarity >= 30 || aiScore >= 40 ? "review" : "clean";

    return { text: s, similarity, aiScore, flag };
  });

  const avgSim = results.length
    ? Math.round(results.reduce((a, b) => a + b.similarity, 0) / results.length)
    : 0;
  const avgAi = results.length
    ? Math.round(results.reduce((a, b) => a + b.aiScore, 0) / results.length)
    : 0;

  const allWords = text.trim().split(/\s+/).filter(Boolean);
  const syllables = allWords.reduce((acc, w) => acc + Math.max(1, (w.toLowerCase().match(/[aeiouy]{1,2}/g) || []).length), 0);
  const fkGrade =
    allWords.length && sentences.length
      ? Math.max(
          1,
          Math.min(
            18,
            Number((0.39 * (allWords.length / sentences.length) + 11.8 * (syllables / allWords.length) - 15.59).toFixed(1))
          )
        )
      : 0;

  return {
    similarityPercent: avgSim,
    aiProbability: avgAi,
    readabilityGrade: fkGrade,
    wordCount: allWords.length,
    sentences: results,
    source: "local",
  };
}

export default function PlagiarismCheckerTool({ onSaveProject }: ToolWorkspaceProps) {
  const [essay, setEssay] = useState(SAMPLE_ESSAY);
  const [reference, setReference] = useState(SAMPLE_REFERENCE);
  const [result, setResult] = useState<AnalysisResult>(() => analyzeLocally(SAMPLE_ESSAY, SAMPLE_REFERENCE));
  const [loading, setLoading] = useState(false);

  const runCheck = async () => {
    if (!essay.trim()) return;
    setLoading(true);
    try {
      const [plagRes, aiRes] = await Promise.all([
        fetch("/api/check-plagiarism", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: essay, reference }),
        }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch("/api/check-ai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: essay }),
        }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      ]);

      const local = analyzeLocally(essay, reference);
      setResult({
        ...local,
        similarityPercent: plagRes?.similarityPercent ?? local.similarityPercent,
        aiProbability: aiRes?.aiProbability ?? local.aiProbability,
        source: plagRes && aiRes ? "api" : "local",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricCard
          label="Similarity Score"
          value={`${result.similarityPercent}%`}
          tone={result.similarityPercent > 35 ? "red" : result.similarityPercent > 15 ? "amber" : "green"}
        />
        <MetricCard
          label="AI Probability"
          value={`${result.aiProbability}%`}
          tone={result.aiProbability > 55 ? "amber" : "blue"}
        />
        <MetricCard label="Readability Grade" value={`Grade ${result.readabilityGrade}`} tone="blue" />
        <MetricCard label="Word Count" value={String(result.wordCount)} tone="green" />
      </div>

      {/* Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">Student Essay / Draft</span>
            <div className="flex gap-2">
              <button
                onClick={runCheck}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold bg-teal-600 hover:bg-teal-700 text-white"
              >
                {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                <span>Analyze Text</span>
              </button>
              <button
                onClick={() =>
                  onSaveProject?.(
                    "Integrity Report",
                    `${result.similarityPercent}% similarity · ${result.aiProbability}% AI est.`
                  )
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium bg-gray-100 dark:bg-white/10"
              >
                <Save className="w-3.5 h-3.5" /> Save
              </button>
            </div>
          </div>
          <textarea
            value={essay}
            onChange={(e) => setEssay(e.target.value)}
            rows={9}
            className="w-full rounded-xl border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-black/20 p-3 text-sm leading-relaxed focus:outline-none"
          />
          <div>
            <label className="block text-[11px] font-medium text-gray-500 mb-1">
              Optional Reference / Source Passage (for local TF-IDF overlap comparison)
            </label>
            <textarea
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              rows={3}
              className="w-full rounded-xl border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-black/20 p-2.5 text-xs focus:outline-none"
            />
          </div>
        </div>

        {/* Highlighted Diagnostic Output */}
        <div className="bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 p-4 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold flex items-center gap-1.5">
                <Bot className="w-4 h-4 text-teal-500" /> Sentence-Level Breakdown
              </span>
              <span className="text-[11px] text-gray-400">
                Engine: {result.source === "api" ? "API + Local TF-IDF" : "Local Offline TF-IDF"}
              </span>
            </div>

            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {result.sentences.map((s, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-xl text-sm leading-relaxed border ${
                    s.flag === "high"
                      ? "bg-red-50/80 dark:bg-red-500/10 border-red-200 dark:border-red-500/30"
                      : s.flag === "review"
                      ? "bg-amber-50/80 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30"
                      : "bg-emerald-50/50 dark:bg-emerald-500/5 border-emerald-200/60 dark:border-emerald-500/20"
                  }`}
                >
                  <p>{s.text}</p>
                  <div className="mt-1.5 flex gap-3 text-[11px] text-gray-500 dark:text-gray-400">
                    <span>Overlap: {s.similarity}%</span>
                    <span>AI Signal: {s.aiScore}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200/70 dark:border-amber-500/25 text-xs text-amber-900 dark:text-amber-200">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              <strong>Diagnostic Disclaimer:</strong> Similarity and AI probability scores are statistical writing diagnostics to help you review citations and originality. They are not definitive proof of plagiarism or AI authorship.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "green" | "amber" | "red" | "blue";
}) {
  const colors = {
    green: "text-emerald-600 dark:text-emerald-400",
    amber: "text-amber-600 dark:text-amber-400",
    red: "text-red-600 dark:text-red-400",
    blue: "text-blue-600 dark:text-blue-400",
  };
  return (
    <div className="bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 p-4">
      <div className="text-xs text-gray-500">{label}</div>
      <div className={`text-2xl font-bold mt-1 ${colors[tone]}`}>{value}</div>
    </div>
  );
}
