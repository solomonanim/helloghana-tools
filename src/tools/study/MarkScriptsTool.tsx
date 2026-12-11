"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Download,
  FileText,
  Image as ImageIcon,
  Loader2,
  Plus,
  Printer,
  Trash2,
  Upload,
  XCircle,
} from "lucide-react";
import type { ToolWorkspaceProps } from "../types";
import { downloadBlob } from "@/lib/utils";

type QuestionType = "mcq" | "short" | "essay";

interface SchemeQuestion {
  id: string;
  label: string;
  type: QuestionType;
  maxMarks: number;
  expected: string;
  rubricNote: string;
}

interface GradedQuestionResult {
  questionId: string;
  studentAnswer: string;
  awarded: number;
  maxMarks: number;
  matchedKeywords: string[];
  missedKeywords: string[];
  remark: string;
  xPct: number;
  yPct: number;
}

interface StudentScript {
  id: string;
  studentName: string;
  indexNumber: string;
  rawText: string;
  imageDataUrl?: string;
  mimeType?: string;
  overallRemark: string;
  provider?: "gemini-2.5-flash" | "local";
  isMarking?: boolean;
  results: GradedQuestionResult[];
}

const DEFAULT_SCHEME: SchemeQuestion[] = [
  {
    id: "q1",
    label: "Q1 (MCQ)",
    type: "mcq",
    maxMarks: 2,
    expected: "B",
    rubricNote: "Accra became the capital of the Gold Coast in 1877.",
  },
  {
    id: "q2",
    label: "Q2 (Short Answer)",
    type: "short",
    maxMarks: 4,
    expected: "independence, 1957, Kwame Nkrumah, March",
    rubricNote: "1 mark per key historical fact mentioned.",
  },
  {
    id: "q3",
    label: "Q3 (Essay / Theory)",
    type: "essay",
    maxMarks: 6,
    expected: "photosynthesis, sunlight, chlorophyll, carbon dioxide, glucose, oxygen",
    rubricNote: "Award up to 6 marks for explaining inputs, chlorophyll, and outputs.",
  },
];

const SAMPLE_SCRIPT_TEXT = `Q1: B
Q2: Ghana gained independence on 6th March 1957 under Dr. Kwame Nkrumah.
Q3: Photosynthesis is the process where green plants use sunlight and chlorophyll to convert carbon dioxide and water into glucose and oxygen.`;

function parseQuickScheme(text: string): SchemeQuestion[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const parsed: SchemeQuestion[] = [];
  lines.forEach((line, idx) => {
    // Match e.g. "Q1 (2 marks): B" or "1. (5) photosynthesis, sunlight"
    const m = line.match(/^(?:q(?:uestion)?\s*)?(\d+)?\s*(?:\((\d+)\s*(?:marks?|pts?)?\))?\s*[:.\-]?\s*(.+)$/i);
    if (!m) return;
    const qNum = m[1] || String(idx + 1);
    const marks = m[2] ? Math.max(1, parseInt(m[2], 10)) : 2;
    const expected = m[3].trim();
    const isMcq = /^[A-E]$/i.test(expected);
    parsed.push({
      id: `q-${Date.now()}-${idx}`,
      label: `Q${qNum} (${isMcq ? "MCQ" : "Answer"})`,
      type: isMcq ? "mcq" : expected.includes(",") ? "short" : "essay",
      maxMarks: marks,
      expected,
      rubricNote: "",
    });
  });
  return parsed;
}

function parseQuestionAnswers(rawText: string, scheme: SchemeQuestion[]): Record<string, string> {
  const answers: Record<string, string> = {};
  const lines = rawText.split(/\r?\n/);
  let currentIdx = -1;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const match = trimmed.match(/^(?:question\s*|q\s*)?(\d+)\s*[:.)\-]\s*(.*)$/i);
    if (match) {
      const qNum = parseInt(match[1], 10);
      if (qNum >= 1 && qNum <= scheme.length) {
        currentIdx = qNum - 1;
        answers[scheme[currentIdx].id] = match[2].trim();
        continue;
      }
    }
    if (currentIdx >= 0) {
      const qId = scheme[currentIdx].id;
      answers[qId] = answers[qId] ? `${answers[qId]} ${trimmed}` : trimmed;
    }
  }

  if (Object.keys(answers).length === 0 && rawText.trim() && scheme.length === 1) {
    answers[scheme[0].id] = rawText.trim();
  }
  return answers;
}

function estimateQuestionPositions(
  rawText: string,
  scheme: SchemeQuestion[]
): Record<string, { xPct: number; yPct: number }> {
  const positions: Record<string, { xPct: number; yPct: number }> = {};
  const lines = rawText.split(/\r?\n/);
  let currentQId: string | null = null;
  let cursorY = 166;
  const pageH = 1100;
  const maxChars = 56; // matches ~520px wrap width at 17px Georgia italic

  for (const line of lines) {
    const trimmed = line.trim();
    const match = trimmed.match(/^(?:question\s*|q\s*)?(\d+)\s*[:.)\-]\s*(.*)$/i);
    if (match) {
      const qNum = parseInt(match[1], 10);
      if (qNum >= 1 && qNum <= scheme.length) {
        currentQId = scheme[qNum - 1].id;
      }
    }

    const wrappedCount = Math.max(1, Math.ceil(Math.max(1, trimmed.length) / maxChars));
    const endLineY = cursorY + (wrappedCount - 1) * 34;
    if (currentQId) {
      positions[currentQId] = {
        xPct: 84,
        yPct: Math.min(92, Math.max(14, Math.round((endLineY / pageH) * 100))),
      };
    }
    cursorY += wrappedCount * 34 + 10;
  }

  return positions;
}

function autoGradeScript(rawText: string, scheme: SchemeQuestion[]): GradedQuestionResult[] {
  const parsed = parseQuestionAnswers(rawText, scheme);
  const trackedPositions = estimateQuestionPositions(rawText, scheme);
  const count = Math.max(1, scheme.length);

  let lastAssignedY = 12;
  return scheme.map((q, idx) => {
    const studentAns = (parsed[q.id] || "").trim();
    const tracked = trackedPositions[q.id];
    let defaultYPct = tracked
      ? tracked.yPct
      : Math.min(88, Math.round(20 + (idx * 55) / count));
    if (defaultYPct < lastAssignedY + 6) {
      defaultYPct = Math.min(92, lastAssignedY + 6);
    }
    lastAssignedY = defaultYPct;
    const defaultXPct = tracked ? tracked.xPct : 84;

    if (q.type === "mcq") {
      const expectedClean = q.expected.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
      const studentClean = studentAns.trim().toUpperCase().replace(/^ANSWER\s*[:\-]?\s*/, "").charAt(0);
      const isCorrect = Boolean(expectedClean && studentClean && expectedClean === studentClean);
      return {
        questionId: q.id,
        studentAnswer: studentAns,
        awarded: isCorrect ? q.maxMarks : 0,
        maxMarks: q.maxMarks,
        matchedKeywords: isCorrect ? [q.expected.trim()] : [],
        missedKeywords: isCorrect ? [] : [q.expected.trim()],
        remark: isCorrect ? "Correct" : `Ans: ${q.expected.trim()}`,
        xPct: defaultXPct,
        yPct: defaultYPct,
      };
    }

    const keywords = q.expected
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean);

    if (keywords.length === 0) {
      return {
        questionId: q.id,
        studentAnswer: studentAns,
        awarded: studentAns ? q.maxMarks : 0,
        maxMarks: q.maxMarks,
        matchedKeywords: [],
        missedKeywords: [],
        remark: studentAns ? "Good" : "Missing",
        xPct: defaultXPct,
        yPct: defaultYPct,
      };
    }

    const lowerAns = studentAns.toLowerCase();
    const matched = keywords.filter((kw) => lowerAns.includes(kw.toLowerCase()));
    const missed = keywords.filter((kw) => !lowerAns.includes(kw.toLowerCase()));
    const ratio = matched.length / keywords.length;
    const rawScore = Math.round(ratio * q.maxMarks * 2) / 2;
    const awarded = Math.min(q.maxMarks, Math.max(0, rawScore));

    return {
      questionId: q.id,
      studentAnswer: studentAns,
      awarded,
      maxMarks: q.maxMarks,
      matchedKeywords: matched,
      missedKeywords: missed,
      remark:
        matched.length === keywords.length
          ? "Very Good!"
          : matched.length > 0
            ? `${matched.length}/${keywords.length} pts`
            : "Incomplete",
      xPct: defaultXPct,
      yPct: defaultYPct,
    };
  });
}

function getGradeBadge(pct: number): { grade: string; remark: string; color: string } {
  if (pct >= 80) return { grade: "A", remark: "Very Good!", color: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300" };
  if (pct >= 70) return { grade: "B+", remark: "Good!", color: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300" };
  if (pct >= 60) return { grade: "B", remark: "Good effort", color: "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300" };
  if (pct >= 50) return { grade: "C", remark: "Fair", color: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300" };
  if (pct >= 40) return { grade: "D", remark: "Needs work", color: "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300" };
  return { grade: "F", remark: "See me", color: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300" };
}

function drawHumanRedPenMarks(
  canvas: HTMLCanvasElement,
  script: StudentScript,
  scheme: SchemeQuestion[],
  totalMax: number,
  examTitle: string
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const paintOverlay = (
    width: number,
    height: number,
    trackedAnchors?: Record<string, { x: number; y: number }>
  ) => {
    const scale = Math.max(0.75, width / 900);
    const redInk = "#c81e1e";
    const total = script.results.reduce((s, r) => s + (Number(r.awarded) || 0), 0);
    const pct = totalMax > 0 ? Math.round((total / totalMax) * 100) : 0;
    const autoRemark = script.overallRemark || getGradeBadge(pct).remark;

    // 1. Hand-drawn style circled total score in top-right header (above first ruled line)
    const cx = width * 0.87;
    const cy = height * 0.07;
    const rx = 44 * scale;
    const ry = 29 * scale;

    ctx.save();
    ctx.strokeStyle = redInk;
    ctx.fillStyle = redInk;
    ctx.lineWidth = 3 * scale;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Slightly organic double-stroke hand-drawn oval
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, -0.08, 0.15, Math.PI * 2 + 0.35);
    ctx.stroke();
    ctx.lineWidth = 1.6 * scale;
    ctx.beginPath();
    ctx.ellipse(cx + 2 * scale, cy - 1 * scale, rx * 0.96, ry * 0.94, -0.05, 0.4, Math.PI * 1.9);
    ctx.stroke();

    // Fraction score inside circle
    ctx.font = `italic bold ${Math.round(23 * scale)}px Georgia, serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(total), cx, cy - 11 * scale);

    // Fraction bar
    ctx.lineWidth = 2.2 * scale;
    ctx.beginPath();
    ctx.moveTo(cx - 22 * scale, cy);
    ctx.lineTo(cx + 22 * scale, cy - 2 * scale);
    ctx.stroke();

    ctx.fillText(String(totalMax), cx, cy + 13 * scale);

    // Teacher remark + date tucked neatly beside/below the circle, above the answers
    ctx.save();
    ctx.translate(cx - 58 * scale, cy + 8 * scale);
    ctx.rotate(-0.07);
    ctx.textAlign = "right";
    ctx.font = `italic bold ${Math.round(18 * scale)}px Georgia, serif`;
    ctx.fillText(autoRemark, 0, -6 * scale);
    ctx.font = `italic ${Math.round(12.5 * scale)}px Georgia, serif`;
    ctx.fillText(new Date().toLocaleDateString("en-GB"), 0, 14 * scale);
    ctx.restore();

    // 2. Per-question red-pen ticks / crosses + circled marks anchored to each answer
    let prevMarkY = 0;
    script.results.forEach((res) => {
      const anchor = trackedAnchors?.[res.questionId];
      let qx = anchor ? anchor.x : (res.xPct / 100) * width;
      let qy = anchor ? anchor.y : (res.yPct / 100) * height;
      // Ensure Q1 never collides with the top-right total score stamp
      const headerSafeY = cy + ry + 32 * scale;
      if (qy < headerSafeY && qx > width * 0.72) {
        qy = headerSafeY;
      }
      const minGap = 62 * scale;
      if (prevMarkY > 0 && qy < prevMarkY + minGap) {
        qy = Math.min(height - 36 * scale, prevMarkY + minGap);
      }
      prevMarkY = qy;

      const isGood = res.awarded >= res.maxMarks * 0.5;

      // Red check tick or cross beside the circled mark
      ctx.strokeStyle = redInk;
      ctx.lineWidth = 3 * scale;
      if (isGood) {
        ctx.beginPath();
        ctx.moveTo(qx - 50 * scale, qy - 2 * scale);
        ctx.lineTo(qx - 40 * scale, qy + 10 * scale);
        ctx.lineTo(qx - 22 * scale, qy - 16 * scale);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(qx - 48 * scale, qy - 10 * scale);
        ctx.lineTo(qx - 30 * scale, qy + 10 * scale);
        ctx.moveTo(qx - 30 * scale, qy - 10 * scale);
        ctx.lineTo(qx - 48 * scale, qy + 10 * scale);
        ctx.stroke();
      }

      // Circled question score (e.g. 2/2 or 4/4)
      ctx.lineWidth = 2.2 * scale;
      ctx.beginPath();
      ctx.ellipse(qx, qy, 24 * scale, 18 * scale, -0.06, 0, Math.PI * 2.1);
      ctx.stroke();

      ctx.font = `italic bold ${Math.round(17 * scale)}px Georgia, serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`${res.awarded}/${res.maxMarks}`, qx, qy);

      // Short red teacher note tucked neatly below the circle so it never overlaps handwriting
      if (res.remark) {
        ctx.font = `italic ${Math.round(12.5 * scale)}px Georgia, serif`;
        ctx.textAlign = "center";
        ctx.fillText(res.remark, qx - 8 * scale, qy + 27 * scale);
      }
    });

    ctx.restore();
  };

  if (script.imageDataUrl) {
    const img = new window.Image();
    img.onload = () => {
      const targetW = Math.min(1200, Math.max(760, img.naturalWidth || 900));
      const ratio = (img.naturalHeight || 1100) / (img.naturalWidth || 850);
      const targetH = Math.round(targetW * ratio);
      canvas.width = targetW;
      canvas.height = targetH;
      ctx.clearRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);
      paintOverlay(targetW, targetH);
    };
    img.src = script.imageDataUrl;
    return;
  }

  // Fallback lined notebook paper for pasted text / docx scripts
  const w = 850;
  const h = 1100;
  canvas.width = w;
  canvas.height = h;
  ctx.fillStyle = "#fdfcf7";
  ctx.fillRect(0, 0, w, h);

  // Notebook horizontal ruled lines & red margin line
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1;
  for (let y = 140; y < h - 40; y += 34) {
    ctx.beginPath();
    ctx.moveTo(40, y);
    ctx.lineTo(w - 40, y);
    ctx.stroke();
  }
  ctx.strokeStyle = "#fca5a5";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(95, 40);
  ctx.lineTo(95, h - 40);
  ctx.stroke();

  // Header info on paper
  ctx.fillStyle = "#1e293b";
  ctx.font = "bold 20px Georgia, serif";
  ctx.fillText(examTitle, 110, 72);
  ctx.font = "16px Georgia, serif";
  ctx.fillText(`Name: ${script.studentName}   |   Index: ${script.indexNumber}`, 110, 106);

  // Student text lines + exact spatial tracking per question
  ctx.fillStyle = "#1e3a8a";
  ctx.font = "italic 17px Georgia, serif";
  const textLines = script.rawText.split(/\r?\n/);
  const trackedAnchors: Record<string, { x: number; y: number }> = {};
  let activeQId: string | null = null;
  let cursorY = 166;
  for (const line of textLines) {
    const trimmed = line.trim();
    const qMatch = trimmed.match(/^(?:question\s*|q\s*)?(\d+)\s*[:.)\-]\s*(.*)$/i);
    if (qMatch) {
      const qNum = parseInt(qMatch[1], 10);
      if (qNum >= 1 && qNum <= scheme.length) {
        activeQId = scheme[qNum - 1].id;
      }
    }

    const words = line.split(/\s+/);
    let current = "";
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > 500) {
        ctx.fillText(current, 110, cursorY);
        if (activeQId) {
          trackedAnchors[activeQId] = { x: w * 0.84, y: cursorY - 4 };
        }
        cursorY += 34;
        current = word;
      } else {
        current = test;
      }
    }
    if (current) {
      ctx.fillText(current, 110, cursorY);
      if (activeQId) {
        trackedAnchors[activeQId] = { x: w * 0.84, y: cursorY - 4 };
      }
      cursorY += 34;
    }
    cursorY += 10;
  }

  paintOverlay(w, h, trackedAnchors);
}

async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function renderPdfFirstPageToImage(arrayBuffer: ArrayBuffer): Promise<{ dataUrl: string; text: string }> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.js";
  const doc = await pdfjs.getDocument({ data: arrayBuffer }).promise;
  const pagesText: string[] = [];
  let firstPageUrl = "";

  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    pagesText.push(content.items.map((it: any) => it.str || "").join(" "));
    if (p === 1) {
      const viewport = page.getViewport({ scale: 1.6 });
      const offscreen = document.createElement("canvas");
      offscreen.width = viewport.width;
      offscreen.height = viewport.height;
      const ctx = offscreen.getContext("2d");
      if (ctx) {
        await page.render({ canvasContext: ctx, viewport }).promise;
        firstPageUrl = offscreen.toDataURL("image/png");
      }
    }
  }
  return { dataUrl: firstPageUrl, text: pagesText.join("\n") };
}

export default function MarkScriptsTool({ onSaveProject }: ToolWorkspaceProps) {
  const [examTitle, setExamTitle] = useState("Mid-Semester Assessment — General Studies");
  const [scheme, setScheme] = useState<SchemeQuestion[]>(DEFAULT_SCHEME);
  const [quickSchemeText, setQuickSchemeText] = useState("");
  const [scripts, setScripts] = useState<StudentScript[]>(() => [
    {
      id: "stu-1",
      studentName: "Kwame Mensah",
      indexNumber: "UEB/2025/0142",
      rawText: SAMPLE_SCRIPT_TEXT,
      overallRemark: "Very Good!",
      provider: "local",
      results: autoGradeScript(SAMPLE_SCRIPT_TEXT, DEFAULT_SCHEME),
    },
  ]);
  const [activeScriptId, setActiveScriptId] = useState<string>("stu-1");
  const [newStudentName, setNewStudentName] = useState("");
  const [newIndexNum, setNewIndexNum] = useState("");
  const [newScriptText, setNewScriptText] = useState("");
  const [tab, setTab] = useState<"mark" | "scheme" | "results">("mark");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isProcessingBatch, setIsProcessingBatch] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const schemeFileRef = useRef<HTMLInputElement>(null);
  const markedCanvasRef = useRef<HTMLCanvasElement>(null);

  const totalMax = useMemo(
    () => scheme.reduce((sum, q) => sum + (Number(q.maxMarks) || 0), 0),
    [scheme]
  );

  const activeScript = scripts.find((s) => s.id === activeScriptId) || scripts[0] || null;

  useEffect(() => {
    if (tab !== "mark" || !activeScript || !markedCanvasRef.current) return;
    drawHumanRedPenMarks(markedCanvasRef.current, activeScript, scheme, totalMax, examTitle);
  }, [tab, activeScript, scheme, totalMax, examTitle]);

  const getScriptTotal = (s: StudentScript) =>
    s.results.reduce((sum, r) => sum + (Number(r.awarded) || 0), 0);

  const regradeAllLocal = (nextScheme: SchemeQuestion[]) => {
    setScripts((prev) =>
      prev.map((s) => ({
        ...s,
        results: autoGradeScript(s.rawText, nextScheme),
      }))
    );
  };

  const gradeSingleWithAi = async (
    script: StudentScript,
    activeScheme: SchemeQuestion[]
  ): Promise<StudentScript> => {
    try {
      const response = await fetch("/api/mark-scripts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scheme: activeScheme,
          schemeSummary: quickSchemeText,
          rawText: script.rawText,
          imageBase64: script.imageDataUrl || "",
          mimeType: script.mimeType || "image/jpeg",
        }),
      });
      if (response.ok) {
        const data = await response.json();
        if (!data.fallback && Array.isArray(data.results) && data.results.length > 0) {
          const mappedResults: GradedQuestionResult[] = activeScheme.map((q, idx) => {
            const found = data.results.find((r: any) => r.questionId === q.id) || data.results[idx];
            return {
              questionId: q.id,
              studentAnswer: found?.studentAnswer || "",
              awarded: Math.max(0, Math.min(q.maxMarks, Number(found?.awarded ?? 0))),
              maxMarks: q.maxMarks,
              matchedKeywords: found?.isCorrect ? [q.expected || "Correct"] : [],
              missedKeywords: found?.isCorrect ? [] : [q.expected || "Review"],
              remark: found?.remark || "",
              xPct: Number(found?.xPct) || 78,
              yPct: Number(found?.yPct) || Math.min(88, Math.round(24 + (idx * 62) / Math.max(1, activeScheme.length))),
            };
          });
          return {
            ...script,
            studentName: data.studentName || script.studentName,
            indexNumber: data.indexNumber || script.indexNumber,
            overallRemark: data.overallRemark || "Good!",
            provider: "gemini-2.5-flash",
            isMarking: false,
            results: mappedResults,
          };
        }
      }
    } catch {
      // fall through to local grading
    }

    const localResults = autoGradeScript(script.rawText, activeScheme);
    const tot = localResults.reduce((s, r) => s + r.awarded, 0);
    const max = activeScheme.reduce((s, q) => s + q.maxMarks, 0);
    const pct = max > 0 ? Math.round((tot / max) * 100) : 0;
    return {
      ...script,
      overallRemark: getGradeBadge(pct).remark,
      provider: "local",
      isMarking: false,
      results: localResults,
    };
  };

  const handleUploadScripts = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsProcessingBatch(true);
    setStatusMsg(`Reading & marking ${files.length} uploaded paper(s)...`);
    const added: StudentScript[] = [];

    for (const file of Array.from(files)) {
      const lower = file.name.toLowerCase();
      const cleanName = file.name.replace(/\.[^.]+$/, "");
      let rawText = "";
      let imageDataUrl: string | undefined;
      let mimeType = file.type || "image/jpeg";

      try {
        if (file.type.startsWith("image/") || /\.(jpg|jpeg|png|webp)$/i.test(lower)) {
          imageDataUrl = await fileToDataUrl(file);
          // Run local Tesseract OCR so fallback grading works even without API key
          try {
            const Tesseract = await import("tesseract.js");
            const ocr = await Tesseract.recognize(imageDataUrl, "eng");
            rawText = ocr.data.text || "";
          } catch {
            rawText = "";
          }
        } else if (lower.endsWith(".pdf")) {
          const buf = await file.arrayBuffer();
          const pdfOut = await renderPdfFirstPageToImage(buf);
          imageDataUrl = pdfOut.dataUrl || undefined;
          mimeType = "image/png";
          rawText = pdfOut.text;
        } else if (lower.endsWith(".docx")) {
          const mammoth = await import("mammoth");
          const res = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
          rawText = res.value;
        } else {
          rawText = await file.text();
        }
      } catch {
        // ignore single file read error
      }

      const draft: StudentScript = {
        id: `stu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        studentName: cleanName,
        indexNumber: `ID-${1000 + scripts.length + added.length + 1}`,
        rawText,
        imageDataUrl,
        mimeType,
        overallRemark: "Marking...",
        isMarking: true,
        results: autoGradeScript(rawText, scheme),
      };

      const graded = await gradeSingleWithAi(draft, scheme);
      added.push(graded);
    }

    if (added.length > 0) {
      setScripts((prev) => [...prev, ...added]);
      setActiveScriptId(added[0].id);
      setStatusMsg(`Marked ${added.length} paper(s) with red-pen annotations.`);
      onSaveProject?.(examTitle, `${scripts.length + added.length} marked scripts`);
    } else {
      setStatusMsg("No readable files were found.");
    }
    setIsProcessingBatch(false);
  };

  const handleMarkAllPapers = async () => {
    setIsProcessingBatch(true);
    setStatusMsg("Re-marking all uploaded scripts...");
    const updated: StudentScript[] = [];
    for (const s of scripts) {
      updated.push(await gradeSingleWithAi(s, scheme));
    }
    setScripts(updated);
    setIsProcessingBatch(false);
    setStatusMsg(`Completed marking ${updated.length} script(s).`);
  };

  const handleAddScript = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newScriptText.trim()) return;
    setIsProcessingBatch(true);
    const name = newStudentName.trim() || `Student ${scripts.length + 1}`;
    const idx = newIndexNum.trim() || `ID-${1000 + scripts.length + 1}`;
    const draft: StudentScript = {
      id: `stu-${Date.now()}`,
      studentName: name,
      indexNumber: idx,
      rawText: newScriptText,
      overallRemark: "Good!",
      results: autoGradeScript(newScriptText, scheme),
    };
    const graded = await gradeSingleWithAi(draft, scheme);
    setScripts((prev) => [...prev, graded]);
    setActiveScriptId(graded.id);
    setNewStudentName("");
    setNewIndexNum("");
    setNewScriptText("");
    setIsProcessingBatch(false);
    setStatusMsg(`Marked script for ${name}`);
    onSaveProject?.(examTitle, `${scripts.length + 1} marked scripts`);
  };

  const handleUploadSchemeFile = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    let text = "";
    const lower = file.name.toLowerCase();
    if (lower.endsWith(".docx")) {
      const mammoth = await import("mammoth");
      const res = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
      text = res.value;
    } else if (lower.endsWith(".pdf")) {
      const out = await renderPdfFirstPageToImage(await file.arrayBuffer());
      text = out.text;
    } else {
      text = await file.text();
    }
    if (text.trim()) {
      setQuickSchemeText(text.trim());
      const parsed = parseQuickScheme(text);
      if (parsed.length > 0) {
        setScheme(parsed);
        regradeAllLocal(parsed);
        setStatusMsg(`Loaded ${parsed.length} question(s) from ${file.name}`);
      } else {
        setStatusMsg(`Loaded marking notes from ${file.name}`);
      }
    }
  };

  const handleApplyQuickScheme = () => {
    const parsed = parseQuickScheme(quickSchemeText);
    if (parsed.length > 0) {
      setScheme(parsed);
      regradeAllLocal(parsed);
      setStatusMsg(`Updated marking scheme (${parsed.length} questions)`);
    }
  };

  const addQuestion = () => {
    const nextNum = scheme.length + 1;
    const next: SchemeQuestion[] = [
      ...scheme,
      {
        id: `q-${Date.now()}`,
        label: `Q${nextNum} (Short Answer)`,
        type: "short",
        maxMarks: 5,
        expected: "",
        rubricNote: "",
      },
    ];
    setScheme(next);
    regradeAllLocal(next);
  };

  const updateQuestion = (id: string, patch: Partial<SchemeQuestion>) => {
    const next = scheme.map((q) => (q.id === id ? { ...q, ...patch } : q));
    setScheme(next);
    regradeAllLocal(next);
  };

  const removeQuestion = (id: string) => {
    if (scheme.length <= 1) return;
    const next = scheme.filter((q) => q.id !== id);
    setScheme(next);
    regradeAllLocal(next);
  };

  const updateAwardedScore = (
    scriptId: string,
    questionId: string,
    patch: Partial<GradedQuestionResult>
  ) => {
    setScripts((prev) =>
      prev.map((s) => {
        if (s.id !== scriptId) return s;
        return {
          ...s,
          results: s.results.map((r) =>
            r.questionId === questionId
              ? {
                  ...r,
                  ...patch,
                  awarded:
                    patch.awarded !== undefined
                      ? Math.max(0, Math.min(r.maxMarks, patch.awarded))
                      : r.awarded,
                }
              : r
          ),
        };
      })
    );
  };

  const handleDownloadMarkedPng = () => {
    if (!markedCanvasRef.current || !activeScript) return;
    markedCanvasRef.current.toBlob((blob) => {
      if (blob) {
        downloadBlob(blob, `${activeScript.studentName.replace(/\s+/g, "_")}_Marked.png`);
      }
    }, "image/png");
  };

  const handleExportCsv = () => {
    const header = [
      "Student Name",
      "Index Number",
      ...scheme.map((q) => `${q.label} (/${q.maxMarks})`),
      `Total (/${totalMax})`,
      "Percentage",
      "Grade",
    ];
    const rows = scripts.map((s) => {
      const total = getScriptTotal(s);
      const pct = totalMax > 0 ? Math.round((total / totalMax) * 100) : 0;
      const { grade } = getGradeBadge(pct);
      return [
        `"${s.studentName.replace(/"/g, '""')}"`,
        `"${s.indexNumber.replace(/"/g, '""')}"`,
        ...scheme.map((q) => {
          const found = s.results.find((r) => r.questionId === q.id);
          return String(found?.awarded ?? 0);
        }),
        String(total),
        `${pct}%`,
        grade,
      ].join(",");
    });
    const csv = [header.join(","), ...rows].join("\n");
    downloadBlob(
      new Blob([csv], { type: "text/csv;charset=utf-8;" }),
      `${examTitle.replace(/\s+/g, "_")}_Marks.csv`
    );
  };

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 p-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <input
            type="text"
            value={examTitle}
            onChange={(e) => setExamTitle(e.target.value)}
            className="text-base font-semibold bg-transparent border-b border-transparent focus:border-blue-500 focus:outline-none text-gray-900 dark:text-white min-w-[240px]"
          />
          <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300">
            Total: {totalMax} marks · {scripts.length} script(s)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "mark", label: "Mark Scripts" },
              { id: "scheme", label: "Marking Scheme" },
              { id: "results", label: "Class Mark Sheet" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
                tab === t.id
                  ? "bg-orange-600 text-white"
                  : "bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-200"
              }`}
            >
              {t.label}
            </button>
          ))}
          <button
            type="button"
            disabled={isProcessingBatch}
            onClick={handleMarkAllPapers}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-red-600 hover:bg-red-700 text-white disabled:opacity-50"
          >
            {isProcessingBatch ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
            Mark All Papers
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-200"
          >
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/40 px-4 py-2 text-xs text-emerald-800 dark:text-emerald-200 flex items-center justify-between print:hidden">
          <span>{statusMsg}</span>
          <button type="button" onClick={() => setStatusMsg(null)} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {/* TAB 1: MARK SCRIPTS */}
      {tab === "mark" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left Column: Batch Upload, Script List & Quick Paste */}
          <div className="lg:col-span-4 space-y-4 print:hidden">
            <div className="bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Student Papers ({scripts.length})
                </h3>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 text-xs font-semibold hover:bg-red-100"
                >
                  <Upload className="w-3.5 h-3.5" /> Upload Photos / PDFs
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*,.pdf,.docx,.txt"
                  className="hidden"
                  onChange={(e) => {
                    handleUploadScripts(e.target.files);
                    e.target.value = "";
                  }}
                />
              </div>

              <p className="text-[11px] text-gray-500">
                Upload any number of handwritten paper photos (JPG/PNG), PDFs, or DOCX/TXT files. Each paper is marked in red ink directly on the sheet.
              </p>

              <div className="space-y-1.5 max-h-60 overflow-y-auto">
                {scripts.map((s) => {
                  const total = getScriptTotal(s);
                  const pct = totalMax > 0 ? Math.round((total / totalMax) * 100) : 0;
                  const { grade, color } = getGradeBadge(pct);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setActiveScriptId(s.id)}
                      className={`w-full text-left px-3 py-2 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                        activeScript?.id === s.id
                          ? "border-red-500 bg-red-50/50 dark:bg-red-900/20"
                          : "border-gray-200/70 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-white/5"
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {s.imageDataUrl ? (
                          <ImageIcon className="w-3.5 h-3.5 text-red-500 shrink-0" />
                        ) : (
                          <FileText className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate">{s.studentName}</div>
                          <div className="text-[11px] text-gray-500 truncate">{s.indexNumber}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-xs font-bold text-red-600 dark:text-red-400">
                          {total}/{totalMax}
                        </span>
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${color}`}>
                          {grade}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Marking Scheme Box */}
            <div className="bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Quick Marking Guide
                </h3>
                <button
                  type="button"
                  onClick={() => schemeFileRef.current?.click()}
                  className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Upload file
                </button>
                <input
                  ref={schemeFileRef}
                  type="file"
                  accept=".txt,.docx,.pdf"
                  className="hidden"
                  onChange={(e) => {
                    handleUploadSchemeFile(e.target.files);
                    e.target.value = "";
                  }}
                />
              </div>
              <textarea
                rows={3}
                value={quickSchemeText}
                onChange={(e) => setQuickSchemeText(e.target.value)}
                placeholder={"Q1 (2): B\nQ2 (4): independence, 1957, Nkrumah\nQ3 (6): photosynthesis, sunlight, chlorophyll"}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-xs focus:outline-none focus:border-red-500"
              />
              <button
                type="button"
                onClick={handleApplyQuickScheme}
                className="w-full py-1.5 rounded-full bg-gray-900 dark:bg-white dark:text-gray-900 text-white text-xs font-medium"
              >
                Apply Marking Guide
              </button>
            </div>

            {/* Paste Text Script */}
            <form
              onSubmit={handleAddScript}
              className="bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 p-4 space-y-2.5"
            >
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Or Paste Text Script
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={newStudentName}
                  onChange={(e) => setNewStudentName(e.target.value)}
                  placeholder="Student Name"
                  className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-transparent text-xs focus:outline-none focus:border-orange-500"
                />
                <input
                  type="text"
                  value={newIndexNum}
                  onChange={(e) => setNewIndexNum(e.target.value)}
                  placeholder="Index Number"
                  className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-transparent text-xs focus:outline-none focus:border-orange-500"
                />
              </div>
              <textarea
                rows={4}
                value={newScriptText}
                onChange={(e) => setNewScriptText(e.target.value)}
                placeholder={"Q1: B\nQ2: Ghana gained independence in 1957..."}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-xs focus:outline-none focus:border-orange-500"
              />
              <button
                type="submit"
                disabled={isProcessingBatch}
                className="w-full py-2 rounded-full bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Auto-Mark Script
              </button>
            </form>
          </div>

          {/* Right Column: Human-Marked Paper Canvas + Score Editor */}
          <div className="lg:col-span-8 space-y-4">
            {activeScript ? (
              <>
                {/* Marked Paper Canvas */}
                <div className="bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
                    <div>
                      <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                        Marked Paper — {activeScript.studentName}
                      </h2>
                      <p className="text-[11px] text-gray-500">
                        Red-pen marks, circled total, and teacher remarks rendered directly on the paper
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={activeScript.overallRemark}
                        onChange={(e) =>
                          setScripts((prev) =>
                            prev.map((s) =>
                              s.id === activeScript.id ? { ...s, overallRemark: e.target.value } : s
                            )
                          )
                        }
                        placeholder="Overall remark..."
                        className="px-3 py-1 rounded-full border border-red-200 dark:border-red-800/50 text-xs text-red-700 dark:text-red-300 bg-transparent w-36"
                      />
                      <button
                        type="button"
                        onClick={handleDownloadMarkedPng}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
                      >
                        <Download className="w-3.5 h-3.5" /> Download Marked PNG
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl overflow-hidden border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-black/30 flex justify-center">
                    <canvas
                      ref={markedCanvasRef}
                      className="max-w-full h-auto block"
                    />
                  </div>
                </div>

                {/* Per-Question Breakdown & Nudge Controls */}
                <div className="bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 p-5 space-y-3 print:hidden">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Question Scores &amp; Mark Positions
                  </h3>
                  {activeScript.results.map((res) => {
                    const q = scheme.find((item) => item.id === res.questionId);
                    if (!q) return null;
                    const isFull = res.awarded >= res.maxMarks;
                    return (
                      <div
                        key={res.questionId}
                        className="rounded-xl border border-gray-200/80 dark:border-white/10 p-3 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {isFull ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            ) : (
                              <XCircle className="w-4 h-4 text-red-500 shrink-0" />
                            )}
                            <span className="text-xs font-bold">{q.label}</span>
                          </div>
                          <div className="flex items-center gap-2 text-[11px]">
                            <label className="text-gray-400">
                              Y%
                              <input
                                type="number"
                                min={10}
                                max={95}
                                value={res.yPct}
                                onChange={(e) =>
                                  updateAwardedScore(activeScript.id, res.questionId, {
                                    yPct: Number(e.target.value) || 30,
                                  })
                                }
                                className="ml-1 w-12 px-1 py-0.5 rounded border border-gray-200 dark:border-white/15 bg-transparent text-center"
                              />
                            </label>
                            <input
                              type="number"
                              step="0.5"
                              min={0}
                              max={res.maxMarks}
                              value={res.awarded}
                              onChange={(e) =>
                                updateAwardedScore(activeScript.id, res.questionId, {
                                  awarded: parseFloat(e.target.value) || 0,
                                })
                              }
                              className="w-14 px-2 py-0.5 rounded border border-red-300 dark:border-red-700 text-center text-xs font-bold text-red-600 dark:text-red-400 bg-transparent"
                            />
                            <span className="text-gray-500">/ {res.maxMarks}</span>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <span className="text-gray-500 truncate max-w-[380px]">
                            {res.studentAnswer || "Read from paper"}
                          </span>
                          <input
                            type="text"
                            value={res.remark}
                            onChange={(e) =>
                              updateAwardedScore(activeScript.id, res.questionId, {
                                remark: e.target.value,
                              })
                            }
                            placeholder="Red-pen note..."
                            className="px-2 py-0.5 rounded border border-gray-200 dark:border-white/10 bg-transparent text-xs text-red-600 dark:text-red-300"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 p-12 text-center text-sm text-gray-500">
                <FileText className="w-8 h-8 mx-auto mb-2 opacity-40" />
                Upload student paper photos, PDFs, or paste text to start marking.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: MARKING SCHEME */}
      {tab === "scheme" && (
        <div className="bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold">Marking Scheme &amp; Answer Key</h2>
              <p className="text-xs text-gray-500">
                Define each question&apos;s max marks and expected answer/rubric keywords.
              </p>
            </div>
            <button
              type="button"
              onClick={addQuestion}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-orange-600 text-white text-xs font-medium"
            >
              <Plus className="w-3.5 h-3.5" /> Add Question
            </button>
          </div>

          <div className="space-y-3">
            {scheme.map((q) => (
              <div
                key={q.id}
                className="rounded-xl border border-gray-200/80 dark:border-white/10 p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-start"
              >
                <div className="md:col-span-3">
                  <label className="text-[11px] text-gray-400 block mb-1">Label</label>
                  <input
                    type="text"
                    value={q.label}
                    onChange={(e) => updateQuestion(q.id, { label: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-transparent text-xs"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="text-[11px] text-gray-400 block mb-1">Type</label>
                  <select
                    value={q.type}
                    onChange={(e) => updateQuestion(q.id, { type: e.target.value as QuestionType })}
                    className="w-full px-2 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-white dark:bg-[#252628] text-xs"
                  >
                    <option value="mcq">MCQ</option>
                    <option value="short">Short Answer</option>
                    <option value="essay">Essay / Rubric</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="text-[11px] text-gray-400 block mb-1">Max Marks</label>
                  <input
                    type="number"
                    min={1}
                    value={q.maxMarks}
                    onChange={(e) => updateQuestion(q.id, { maxMarks: Number(e.target.value) || 1 })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-transparent text-xs"
                  />
                </div>
                <div className="md:col-span-4">
                  <label className="text-[11px] text-gray-400 block mb-1">
                    {q.type === "mcq" ? "Correct Option" : "Expected Keywords / Answer"}
                  </label>
                  <input
                    type="text"
                    value={q.expected}
                    onChange={(e) => updateQuestion(q.id, { expected: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-transparent text-xs"
                  />
                </div>
                <div className="md:col-span-1 flex justify-end pt-5">
                  <button
                    type="button"
                    onClick={() => removeQuestion(q.id)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-red-500"
                    title="Remove question"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: CLASS MARK SHEET */}
      {tab === "results" && (
        <div className="bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 p-6 overflow-x-auto">
          <h2 className="text-base font-semibold mb-4">Class Mark Sheet — {examTitle}</h2>
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-200 dark:border-white/10 text-gray-500">
                <th className="py-2 pr-3">Student</th>
                <th className="py-2 pr-3">Index No.</th>
                {scheme.map((q) => (
                  <th key={q.id} className="py-2 pr-3">
                    {q.label} (/{q.maxMarks})
                  </th>
                ))}
                <th className="py-2 pr-3">Total (/{totalMax})</th>
                <th className="py-2 pr-3">%</th>
                <th className="py-2">Grade</th>
              </tr>
            </thead>
            <tbody>
              {scripts.map((s) => {
                const total = getScriptTotal(s);
                const pct = totalMax > 0 ? Math.round((total / totalMax) * 100) : 0;
                const { grade, color } = getGradeBadge(pct);
                return (
                  <tr
                    key={s.id}
                    onClick={() => {
                      setActiveScriptId(s.id);
                      setTab("mark");
                    }}
                    className="border-b border-gray-100 dark:border-white/5 hover:bg-gray-50 dark:hover:bg-white/5 cursor-pointer"
                  >
                    <td className="py-2.5 pr-3 font-medium">{s.studentName}</td>
                    <td className="py-2.5 pr-3 text-gray-500">{s.indexNumber}</td>
                    {scheme.map((q) => {
                      const found = s.results.find((r) => r.questionId === q.id);
                      return (
                        <td key={q.id} className="py-2.5 pr-3">
                          {found?.awarded ?? 0}
                        </td>
                      );
                    })}
                    <td className="py-2.5 pr-3 font-bold">{total}</td>
                    <td className="py-2.5 pr-3">{pct}%</td>
                    <td className="py-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${color}`}>
                        {grade}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
