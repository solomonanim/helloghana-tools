"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Lock,
  Play,
  Plus,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import type { ToolWorkspaceProps } from "../types";
import { getKV, setKV } from "@/lib/storage";
import { db } from "@/lib/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { cn, downloadBlob } from "@/lib/utils";

export type ExamQuestionType = "mcq" | "truefalse" | "short" | "essay";

export interface ExamQuestion {
  id: string;
  type: ExamQuestionType;
  prompt: string;
  marks: number;
  options?: string[];
  correctAnswer?: string;
}

export interface ExamSubmission {
  id: string;
  studentName: string;
  studentId: string;
  submittedAt: number;
  durationUsedSec: number;
  autoScore: number;
  maxAutoScore: number;
  totalMarks: number;
  violations: number;
  violationLog: string[];
  answers: Record<string, string>;
}

export interface ScheduledExam {
  id: string;
  title: string;
  courseCode: string;
  instructor: string;
  instructions: string;
  durationMinutes: number;
  startAt: string; // ISO datetime-local or ""
  endAt: string; // ISO datetime-local or ""
  passMarkPct: number;
  requireFullscreen: boolean;
  blockCopyPaste: boolean;
  autoSubmitOnTimeout: boolean;
  questions: ExamQuestion[];
  submissions: ExamSubmission[];
  updatedAt: number;
}

const DEFAULT_EXAMS: ScheduledExam[] = [
  {
    id: "exam-wassce-core",
    title: "SHS 3 Core Mathematics & Science Mock",
    courseCode: "MATH 301 · MOCK",
    instructor: "Mr. Kwame Boateng",
    instructions:
      "Answer all questions. Once you start, your screen enters Full-Screen Bluebook Lockdown mode. Switching tabs, exiting full-screen, or copying text will pause the exam and log a violation.",
    durationMinutes: 45,
    startAt: "",
    endAt: "",
    passMarkPct: 50,
    requireFullscreen: true,
    blockCopyPaste: true,
    autoSubmitOnTimeout: true,
    questions: [
      {
        id: "eq-1",
        type: "mcq",
        prompt: "If 3x − 7 = 2x + 5, what is the value of x?",
        marks: 2,
        options: ["2", "10", "12", "-2"],
        correctAnswer: "12",
      },
      {
        id: "eq-2",
        type: "mcq",
        prompt: "Which organelle is responsible for cellular respiration (ATP synthesis) in eukaryotic cells?",
        marks: 2,
        options: ["Ribosome", "Mitochondrion", "Golgi apparatus", "Chloroplast"],
        correctAnswer: "Mitochondrion",
      },
      {
        id: "eq-3",
        type: "truefalse",
        prompt: "True or False: In Ghana, the Bank of Ghana is the sole authority mandated to issue the Ghana Cedi.",
        marks: 1,
        options: ["True", "False"],
        correctAnswer: "True",
      },
      {
        id: "eq-4",
        type: "short",
        prompt: "State Ohm's Law and write its mathematical formula.",
        marks: 3,
      },
      {
        id: "eq-5",
        type: "essay",
        prompt: "Briefly explain two ways digital tools can improve agricultural productivity for smallholder farmers in Ghana.",
        marks: 5,
      },
    ],
    submissions: [
      {
        id: "sub-sample-1",
        studentName: "Abena Mensah",
        studentId: "SHS-2026-0412",
        submittedAt: Date.now() - 1000 * 60 * 60 * 5,
        durationUsedSec: 1640,
        autoScore: 5,
        maxAutoScore: 5,
        totalMarks: 13,
        violations: 0,
        violationLog: [],
        answers: {
          "eq-1": "12",
          "eq-2": "Mitochondrion",
          "eq-3": "True",
          "eq-4": "V = IR; current is directly proportional to potential difference at constant temperature.",
        },
      },
    ],
    updatedAt: Date.now(),
  },
  {
    id: "exam-ug-cs",
    title: "CSCD 204: Data Structures Mid-Semester Test",
    courseCode: "CSCD 204",
    instructor: "Dr. Esi Armah",
    instructions:
      "Closed-book timed assessment. Full-screen lockdown is enforced throughout the test.",
    durationMinutes: 30,
    startAt: "",
    endAt: "",
    passMarkPct: 60,
    requireFullscreen: true,
    blockCopyPaste: true,
    autoSubmitOnTimeout: true,
    questions: [
      {
        id: "cs-1",
        type: "mcq",
        prompt: "What is the average-case time complexity of binary search on a sorted array of n elements?",
        marks: 2,
        options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
        correctAnswer: "O(log n)",
      },
      {
        id: "cs-2",
        type: "mcq",
        prompt: "Which data structure operates strictly on a Last-In, First-Out (LIFO) principle?",
        marks: 2,
        options: ["Queue", "Stack", "Hash Table", "Min-Heap"],
        correctAnswer: "Stack",
      },
      {
        id: "cs-3",
        type: "short",
        prompt: "Give one practical use case for a Hash Map in web applications.",
        marks: 3,
      },
    ],
    submissions: [],
    updatedAt: Date.now() - 86400000,
  },
];

function formatCountdown(sec: number): string {
  const s = Math.max(0, sec);
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

export default function ExamSchedulerTool(_props: ToolWorkspaceProps) {
  const [exams, setExams] = useState<ScheduledExam[]>(DEFAULT_EXAMS);
  const [activeExamId, setActiveExamId] = useState<string>(DEFAULT_EXAMS[0].id);
  const [viewMode, setViewMode] = useState<"library" | "builder" | "bluebook">("library");
  const [builderTab, setBuilderTab] = useState<"questions" | "schedule" | "submissions">("questions");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sharedExamMode, setSharedExamMode] = useState(false);

  // Bluebook Lockdown Exam Runner state
  const [examPhase, setExamPhase] = useState<"checkin" | "active" | "submitted">("checkin");
  const [studentName, setStudentName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [currentQIdx, setCurrentQIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flaggedIds, setFlaggedIds] = useState<string[]>([]);
  const [eliminatedOpts, setEliminatedOpts] = useState<Record<string, string[]>>({});
  const [timeLeftSec, setTimeLeftSec] = useState(0);
  const [showTimer, setShowTimer] = useState(true);
  const [navPopoverOpen, setNavPopoverOpen] = useState(false);
  const [lockdownPaused, setLockdownPaused] = useState(false);
  const [pauseReason, setPauseReason] = useState<string>("");
  const [violations, setViolations] = useState(0);
  const [violationLog, setViolationLog] = useState<string[]>([]);
  const [lastSubmission, setLastSubmission] = useState<ExamSubmission | null>(null);
  const startedAtRef = useRef<number>(0);

  // Load saved exams + handle ?exam=<id> shared URL
  useEffect(() => {
    const params =
      typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    const sharedExamId = params?.get("exam") || null;

    getKV<ScheduledExam[]>("hg_scheduled_exams", DEFAULT_EXAMS).then(async (saved) => {
      const list = Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_EXAMS;
      if (sharedExamId) {
        let match = list.find((e) => e.id === sharedExamId);
        if (!match && db) {
          try {
            const snap = await getDoc(doc(db, "shared_exams", sharedExamId));
            if (snap.exists()) {
              match = snap.data() as ScheduledExam;
            }
          } catch {
            // ignore offline fallback
          }
        }
        if (match) {
          const merged = list.some((e) => e.id === match!.id) ? list : [match, ...list];
          setExams(merged);
          setActiveExamId(match.id);
          setSharedExamMode(true);
          setViewMode("bluebook");
          setExamPhase("checkin");
          return;
        }
      }
      setExams(list);
      setActiveExamId(list[0].id);
    });
  }, []);

  const persistExams = useCallback((next: ScheduledExam[]) => {
    setExams(next);
    setKV("hg_scheduled_exams", next);
  }, []);

  const syncExamToCloud = useCallback(async (exam: ScheduledExam) => {
    if (!db) return;
    try {
      await setDoc(doc(db, "shared_exams", exam.id), exam);
    } catch {
      // local KV still works
    }
  }, []);

  const activeExam = useMemo(
    () => exams.find((e) => e.id === activeExamId) || exams[0],
    [exams, activeExamId]
  );

  const totalMarks = useMemo(
    () => activeExam.questions.reduce((acc, q) => acc + (Number(q.marks) || 0), 0),
    [activeExam]
  );

  const updateActiveExam = (patch: Partial<ScheduledExam>) => {
    const updated = exams.map((e) =>
      e.id === activeExam.id ? { ...e, ...patch, updatedAt: Date.now() } : e
    );
    persistExams(updated);
  };

  const handleCreateExam = () => {
    const created: ScheduledExam = {
      id: `exam-${Date.now().toString(36)}`,
      title: "Untitled Scheduled Exam",
      courseCode: "COURSE 101",
      instructor: "Instructor Name",
      instructions:
        "Answer all questions carefully. Full-screen lockdown mode is active for the entire exam duration.",
      durationMinutes: 30,
      startAt: "",
      endAt: "",
      passMarkPct: 50,
      requireFullscreen: true,
      blockCopyPaste: true,
      autoSubmitOnTimeout: true,
      questions: [
        {
          id: `eq-${Date.now()}`,
          type: "mcq",
          prompt: "Sample multiple-choice question?",
          marks: 2,
          options: ["Option A", "Option B", "Option C", "Option D"],
          correctAnswer: "Option A",
        },
      ],
      submissions: [],
      updatedAt: Date.now(),
    };
    const next = [created, ...exams];
    persistExams(next);
    setActiveExamId(created.id);
    setBuilderTab("questions");
    setViewMode("builder");
  };

  const handleCopyShareLink = async (exam: ScheduledExam) => {
    await syncExamToCloud(exam);
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/?tool=exam-scheduler&exam=${encodeURIComponent(exam.id)}`
        : "";
    if (url && navigator.clipboard) {
      await navigator.clipboard.writeText(url);
    }
    setCopiedId(exam.id);
    setTimeout(() => setCopiedId(null), 2200);
  };

  const submitBluebookExam = useCallback(
    async (autoSubmitted = false) => {
      let autoScore = 0;
      let maxAutoScore = 0;
      for (const q of activeExam.questions) {
        if ((q.type === "mcq" || q.type === "truefalse") && q.correctAnswer) {
          maxAutoScore += q.marks;
          if ((answers[q.id] || "").trim() === q.correctAnswer.trim()) {
            autoScore += q.marks;
          }
        }
      }
      const usedSec = Math.max(
        1,
        Math.round((Date.now() - (startedAtRef.current || Date.now())) / 1000)
      );
      const sub: ExamSubmission = {
        id: `sub-${Date.now().toString(36)}`,
        studentName: studentName.trim() || "Candidate",
        studentId: studentId.trim() || "N/A",
        submittedAt: Date.now(),
        durationUsedSec: usedSec,
        autoScore,
        maxAutoScore,
        totalMarks,
        violations,
        violationLog: autoSubmitted
          ? [...violationLog, `${new Date().toLocaleTimeString()} — Auto-submitted at time expiry`]
          : violationLog,
        answers,
      };
      const updatedExam: ScheduledExam = {
        ...activeExam,
        submissions: [sub, ...activeExam.submissions],
        updatedAt: Date.now(),
      };
      persistExams(exams.map((e) => (e.id === activeExam.id ? updatedExam : e)));
      await syncExamToCloud(updatedExam);
      setLastSubmission(sub);
      setLockdownPaused(false);
      setExamPhase("submitted");
      if (typeof document !== "undefined" && document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    },
    [activeExam, answers, exams, persistExams, studentId, studentName, syncExamToCloud, totalMarks, violationLog, violations]
  );

  // Countdown timer during active Bluebook exam
  useEffect(() => {
    if (viewMode !== "bluebook" || examPhase !== "active" || lockdownPaused) return;
    const timer = window.setInterval(() => {
      setTimeLeftSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          if (activeExam.autoSubmitOnTimeout) {
            submitBluebookExam(true);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [viewMode, examPhase, lockdownPaused, activeExam.autoSubmitOnTimeout, submitBluebookExam]);

  // Bluebook Lockdown Enforcement: fullscreen, tab switch, window blur, copy/paste, shortcuts
  useEffect(() => {
    if (viewMode !== "bluebook" || examPhase !== "active") return;

    const recordViolation = (reason: string) => {
      const stamp = new Date().toLocaleTimeString();
      setViolations((v) => v + 1);
      setViolationLog((prev) => [...prev, `${stamp} — ${reason}`]);
      setPauseReason(reason);
      setLockdownPaused(true);
    };

    const onFullscreenChange = () => {
      if (activeExam.requireFullscreen && !document.fullscreenElement) {
        recordViolation("Exited full-screen mode");
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        recordViolation("Switched browser tab or minimized window");
      }
    };

    const onWindowBlur = () => {
      recordViolation("Window focus lost (switched application)");
    };

    const onBlockClipboard = (e: Event) => {
      if (activeExam.blockCopyPaste) {
        e.preventDefault();
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (
        e.key === "F12" ||
        (mod && ["c", "v", "x", "p", "u", "f", "t", "n", "w", "r"].includes(key)) ||
        (mod && e.shiftKey && ["i", "j", "c"].includes(key))
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("blur", onWindowBlur);
    document.addEventListener("contextmenu", onContextMenu);
    document.addEventListener("copy", onBlockClipboard);
    document.addEventListener("cut", onBlockClipboard);
    document.addEventListener("paste", onBlockClipboard);
    window.addEventListener("keydown", onKeyDown, true);

    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("blur", onWindowBlur);
      document.removeEventListener("contextmenu", onContextMenu);
      document.removeEventListener("copy", onBlockClipboard);
      document.removeEventListener("cut", onBlockClipboard);
      document.removeEventListener("paste", onBlockClipboard);
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, [viewMode, examPhase, activeExam.requireFullscreen, activeExam.blockCopyPaste]);

  const enterFullscreenAndStart = async () => {
    if (activeExam.requireFullscreen && typeof document !== "undefined") {
      try {
        await document.documentElement.requestFullscreen();
      } catch {
        // fallback still runs full-viewport lockdown overlay
      }
    }
    startedAtRef.current = Date.now();
    setAnswers({});
    setFlaggedIds([]);
    setEliminatedOpts({});
    setViolations(0);
    setViolationLog([]);
    setLockdownPaused(false);
    setCurrentQIdx(0);
    setTimeLeftSec(activeExam.durationMinutes * 60);
    setExamPhase("active");
  };

  const resumeFullscreen = async () => {
    if (activeExam.requireFullscreen && typeof document !== "undefined") {
      try {
        if (!document.fullscreenElement) {
          await document.documentElement.requestFullscreen();
        }
      } catch {
        // continue if browser denies programmatic request
      }
    }
    setLockdownPaused(false);
  };

  const exportSubmissionsCsv = () => {
    const headers = [
      "Student Name",
      "Student ID",
      "Submitted At",
      "Duration (sec)",
      "Auto Score",
      "Max Auto Score",
      "Total Exam Marks",
      "Lockdown Violations",
    ];
    const rows = activeExam.submissions.map((s) =>
      [
        `"${s.studentName.replace(/"/g, '""')}"`,
        `"${s.studentId.replace(/"/g, '""')}"`,
        `"${new Date(s.submittedAt).toLocaleString()}"`,
        s.durationUsedSec,
        s.autoScore,
        s.maxAutoScore,
        s.totalMarks,
        s.violations,
      ].join(",")
    );
    const csv = [headers.join(","), ...rows].join("\n");
    downloadBlob(
      new Blob([csv], { type: "text/csv;charset=utf-8;" }),
      `${activeExam.courseCode.replace(/\s+/g, "_")}_submissions.csv`
    );
  };

  // =========================================================================
  // BLUEBOOK FULL-SCREEN LOCKDOWN EXAM VIEW
  // =========================================================================
  if (viewMode === "bluebook") {
    const q = activeExam.questions[currentQIdx];
    const now = Date.now();
    const startsLater = activeExam.startAt ? new Date(activeExam.startAt).getTime() > now : false;
    const endedAlready = activeExam.endAt ? new Date(activeExam.endAt).getTime() < now : false;

    return (
      <div className="fixed inset-0 z-[9999] bg-[#F5F7FA] dark:bg-[#111214] text-[#0A213F] dark:text-gray-100 flex flex-col select-none overflow-hidden">
        {/* PRE-EXAM CHECK-IN SCREEN */}
        {examPhase === "checkin" && (
          <div className="flex-1 overflow-y-auto flex items-center justify-center p-4 sm:p-8">
            <div className="w-full max-w-xl rounded-[28px] bg-white dark:bg-[#1e1f20] border border-gray-200/80 dark:border-white/10 shadow-2xl p-6 sm:p-9 space-y-6">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-black text-white">
                  <Lock className="w-3.5 h-3.5" />
                  Bluebook Exam Lockdown
                </span>
                {!sharedExamMode && (
                  <button
                    type="button"
                    onClick={() => setViewMode("builder")}
                    className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-gray-800 dark:hover:text-white"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back to Builder
                  </button>
                )}
              </div>

              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  {activeExam.courseCode} · {activeExam.instructor}
                </div>
                <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight">
                  {activeExam.title}
                </h1>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                  {activeExam.instructions}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-2xl bg-gray-50 dark:bg-white/5 p-3 border border-gray-200/70 dark:border-white/10">
                  <div className="text-[11px] text-gray-500">Duration</div>
                  <div className="text-base font-bold">{activeExam.durationMinutes} min</div>
                </div>
                <div className="rounded-2xl bg-gray-50 dark:bg-white/5 p-3 border border-gray-200/70 dark:border-white/10">
                  <div className="text-[11px] text-gray-500">Questions</div>
                  <div className="text-base font-bold">{activeExam.questions.length}</div>
                </div>
                <div className="rounded-2xl bg-gray-50 dark:bg-white/5 p-3 border border-gray-200/70 dark:border-white/10">
                  <div className="text-[11px] text-gray-500">Total Marks</div>
                  <div className="text-base font-bold">{totalMarks}</div>
                </div>
              </div>

              <div className="rounded-2xl bg-amber-50/90 dark:bg-amber-900/20 border border-amber-200/80 dark:border-amber-700/40 p-4 text-xs text-amber-950 dark:text-amber-200 space-y-1.5">
                <div className="font-semibold flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  Lockdown Rules Enforced
                </div>
                <ul className="list-disc pl-5 space-y-0.5 opacity-90">
                  <li>Your device enters full-screen mode immediately when you start.</li>
                  <li>Switching tabs, exiting full-screen, or changing windows pauses the exam and logs a violation.</li>
                  <li>Copy, paste, right-click, print, and developer shortcuts are disabled.</li>
                </ul>
              </div>

              {startsLater && (
                <div className="rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/40 p-3 text-xs text-blue-900 dark:text-blue-200">
                  Scheduled to open on {new Date(activeExam.startAt).toLocaleString()}.
                </div>
              )}
              {endedAlready && (
                <div className="rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/40 p-3 text-xs text-red-800 dark:text-red-200">
                  This exam schedule window closed on {new Date(activeExam.endAt).toLocaleString()}.
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-gray-600 dark:text-gray-300">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="e.g., Kwame Mensah"
                    className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-sm focus:outline-none focus:border-black dark:focus:border-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-600 dark:text-gray-300">
                    Student ID / Index Number *
                  </label>
                  <input
                    type="text"
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    placeholder="e.g., UG-10948271"
                    className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-sm focus:outline-none focus:border-black dark:focus:border-white"
                  />
                </div>
              </div>

              <button
                type="button"
                disabled={!studentName.trim() || !studentId.trim() || startsLater || endedAlready}
                onClick={enterFullscreenAndStart}
                className="w-full py-3.5 rounded-full bg-black hover:bg-neutral-800 disabled:opacity-45 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-md transition-colors"
              >
                <Lock className="w-4 h-4" />
                Enter Full-Screen &amp; Start Exam
              </button>
            </div>
          </div>
        )}

        {/* ACTIVE BLUEBOOK EXAM */}
        {examPhase === "active" && q && (
          <>
            {/* Top Bluebook Bar */}
            <header className="h-14 px-4 sm:px-8 bg-white dark:bg-[#1b1c1e] border-b border-gray-200 dark:border-white/10 flex items-center justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-gray-900 dark:text-gray-100 truncate">
                  {activeExam.courseCode}
                </div>
                <div className="text-xs text-gray-500 truncate">{activeExam.title}</div>
              </div>

              {/* Center Countdown Timer */}
              <div className="flex flex-col items-center">
                <div
                  className={cn(
                    "font-mono text-lg font-bold tracking-tight",
                    timeLeftSec < 60
                      ? "text-red-600 animate-pulse"
                      : timeLeftSec < 300
                        ? "text-amber-600"
                        : "text-gray-900 dark:text-white"
                  )}
                >
                  {showTimer ? formatCountdown(timeLeftSec) : "••:••"}
                </div>
                <button
                  type="button"
                  onClick={() => setShowTimer((v) => !v)}
                  className="text-[10px] text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 inline-flex items-center gap-1"
                >
                  {showTimer ? <EyeOff className="w-2.5 h-2.5" /> : <Eye className="w-2.5 h-2.5" />}
                  {showTimer ? "Hide" : "Show"}
                </button>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={cn(
                    "hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium",
                    violations > 0
                      ? "bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300"
                      : "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-300"
                  )}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {violations > 0 ? `${violations} Violation${violations > 1 ? "s" : ""}` : "Lockdown Active"}
                </span>
              </div>
            </header>

            {/* Question Workspace */}
            <main className="flex-1 overflow-y-auto px-4 sm:px-8 py-8 flex justify-center">
              <div className="w-full max-w-3xl space-y-6">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-gray-200 dark:border-white/10">
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-lg bg-black text-white text-xs font-bold flex items-center justify-center">
                      {currentQIdx + 1}
                    </span>
                    <span className="text-xs font-medium text-gray-500">
                      {q.marks} mark{q.marks > 1 ? "s" : ""} ·{" "}
                      {q.type === "mcq"
                        ? "Multiple Choice"
                        : q.type === "truefalse"
                          ? "True / False"
                          : q.type === "short"
                            ? "Short Answer"
                            : "Essay Response"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setFlaggedIds((prev) =>
                        prev.includes(q.id) ? prev.filter((id) => id !== q.id) : [...prev, q.id]
                      )
                    }
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border transition-colors",
                      flaggedIds.includes(q.id)
                        ? "bg-amber-50 dark:bg-amber-900/30 border-amber-400 text-amber-800 dark:text-amber-300"
                        : "border-gray-200 dark:border-white/15 text-gray-600 dark:text-gray-300 hover:bg-white"
                    )}
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    {flaggedIds.includes(q.id) ? "Marked for Review" : "Mark for Review"}
                  </button>
                </div>

                <h2 className="text-lg sm:text-xl font-medium leading-relaxed text-gray-900 dark:text-white">
                  {q.prompt}
                </h2>

                {(q.type === "mcq" || q.type === "truefalse") && q.options && (
                  <div className="space-y-2.5">
                    {q.options.map((opt, idx) => {
                      const letter = String.fromCharCode(65 + idx);
                      const selected = answers[q.id] === opt;
                      const eliminated = (eliminatedOpts[q.id] || []).includes(opt);
                      return (
                        <div key={opt} className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                            className={cn(
                              "flex-1 flex items-center gap-3.5 px-4 py-3.5 rounded-2xl border text-left transition-all",
                              selected
                                ? "bg-black/5 dark:bg-white/10 border-black ring-2 ring-black/15"
                                : "bg-white dark:bg-[#1e1f20] border-gray-200 dark:border-white/10 hover:border-gray-300",
                              eliminated && "opacity-45 line-through"
                            )}
                          >
                            <span
                              className={cn(
                                "w-7 h-7 rounded-full border text-xs font-bold flex items-center justify-center shrink-0",
                                selected
                                  ? "bg-black border-black text-white"
                                  : "border-gray-300 dark:border-white/25 text-gray-700 dark:text-gray-200"
                              )}
                            >
                              {letter}
                            </span>
                            <span className="text-sm sm:text-[15px]">{opt}</span>
                          </button>
                          <button
                            type="button"
                            title="Cross out option (Answer Eliminator)"
                            onClick={() =>
                              setEliminatedOpts((prev) => {
                                const cur = prev[q.id] || [];
                                return {
                                  ...prev,
                                  [q.id]: cur.includes(opt)
                                    ? cur.filter((x) => x !== opt)
                                    : [...cur, opt],
                                };
                              })
                            }
                            className="px-2.5 py-2 rounded-lg text-[11px] font-semibold text-gray-400 hover:text-gray-700 hover:bg-gray-200/70 dark:hover:bg-white/10"
                          >
                            {eliminated ? "Undo" : "Strike"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {q.type === "short" && (
                  <input
                    type="text"
                    value={answers[q.id] || ""}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    placeholder="Type your answer here..."
                    className="w-full px-4 py-3.5 rounded-2xl bg-white dark:bg-[#1e1f20] border border-gray-200 dark:border-white/15 text-sm focus:outline-none focus:border-black select-text"
                  />
                )}

                {q.type === "essay" && (
                  <textarea
                    rows={8}
                    value={answers[q.id] || ""}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    placeholder="Write your full response here..."
                    className="w-full px-4 py-3.5 rounded-2xl bg-white dark:bg-[#1e1f20] border border-gray-200 dark:border-white/15 text-sm leading-relaxed focus:outline-none focus:border-black select-text"
                  />
                )}
              </div>
            </main>

            {/* Bottom Bluebook Navigation Footer */}
            <footer className="relative h-16 px-4 sm:px-8 bg-white dark:bg-[#1b1c1e] border-t border-gray-200 dark:border-white/10 flex items-center justify-between shrink-0">
              <div className="text-xs font-medium text-gray-500 truncate max-w-[160px] sm:max-w-xs">
                {studentName} ({studentId})
              </div>

              {/* Question Navigator Popover Trigger */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNavPopoverOpen((v) => !v)}
                  className="px-4 py-2 rounded-full bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <span>
                    Question {currentQIdx + 1} of {activeExam.questions.length}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
                {navPopoverOpen && (
                  <div className="absolute bottom-12 left-1/2 -translate-x-1/2 w-72 rounded-2xl bg-white dark:bg-[#1e1f20] border border-gray-200 dark:border-white/15 shadow-2xl p-4 z-50">
                    <div className="text-xs font-semibold mb-3">Question Navigator</div>
                    <div className="grid grid-cols-5 gap-2">
                      {activeExam.questions.map((item, idx) => {
                        const answered = Boolean(answers[item.id]?.trim());
                        const flagged = flaggedIds.includes(item.id);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setCurrentQIdx(idx);
                              setNavPopoverOpen(false);
                            }}
                            className={cn(
                              "relative h-9 rounded-lg text-xs font-semibold border transition-colors",
                              idx === currentQIdx
                                ? "bg-black text-white border-black"
                                : answered
                                  ? "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-200 border-emerald-300"
                                  : "border-dashed border-gray-300 dark:border-white/20 text-gray-600 dark:text-gray-300"
                            )}
                          >
                            {idx + 1}
                            {flagged && (
                              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-500" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentQIdx === 0}
                  onClick={() => setCurrentQIdx((i) => Math.max(0, i - 1))}
                  className="px-3.5 py-2 rounded-full border border-gray-200 dark:border-white/15 text-xs font-semibold disabled:opacity-40 inline-flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Back
                </button>
                {currentQIdx < activeExam.questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentQIdx((i) => Math.min(activeExam.questions.length - 1, i + 1))
                    }
                    className="px-4 py-2 rounded-full bg-black text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => submitBluebookExam(false)}
                    className="px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    Submit Exam
                  </button>
                )}
              </div>
            </footer>

            {/* LOCKDOWN PAUSE OVERLAY ON FULLSCREEN EXIT / TAB SWITCH */}
            {lockdownPaused && (
              <div className="fixed inset-0 z-[10000] bg-black/85 backdrop-blur-md flex items-center justify-center p-6">
                <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#1e1f20] p-7 text-center space-y-4 shadow-2xl border border-red-300 dark:border-red-500/40">
                  <div className="w-12 h-12 rounded-2xl bg-red-50 dark:bg-red-900/30 text-red-600 mx-auto flex items-center justify-center">
                    <ShieldAlert className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                    Exam Paused — Lockdown Alert
                  </h3>
                  <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                    <strong>Reason:</strong> {pauseReason}.
                    <br />
                    This event has been logged (#{violations}). Return to full-screen mode to continue your exam.
                  </p>
                  <button
                    type="button"
                    onClick={resumeFullscreen}
                    className="w-full py-3 rounded-full bg-black hover:bg-neutral-800 text-white text-sm font-semibold"
                  >
                    Resume Full-Screen Exam
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* POST-EXAM SUBMITTED SCREEN */}
        {examPhase === "submitted" && lastSubmission && (
          <div className="flex-1 overflow-y-auto flex items-center justify-center p-6">
            <div className="w-full max-w-lg rounded-[28px] bg-white dark:bg-[#1e1f20] border border-gray-200/80 dark:border-white/10 shadow-2xl p-8 text-center space-y-5">
              <div className="w-14 h-14 rounded-full bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">Exam Submitted</h2>
                <p className="mt-1 text-sm text-gray-500">
                  {lastSubmission.studentName} ({lastSubmission.studentId})
                </p>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-2xl bg-gray-50 dark:bg-white/5 p-3">
                  <div className="text-[11px] text-gray-500">Objective Score</div>
                  <div className="text-base font-bold">
                    {lastSubmission.autoScore}/{lastSubmission.maxAutoScore}
                  </div>
                </div>
                <div className="rounded-2xl bg-gray-50 dark:bg-white/5 p-3">
                  <div className="text-[11px] text-gray-500">Time Used</div>
                  <div className="text-base font-bold">
                    {formatCountdown(lastSubmission.durationUsedSec)}
                  </div>
                </div>
                <div className="rounded-2xl bg-gray-50 dark:bg-white/5 p-3">
                  <div className="text-[11px] text-gray-500">Violations</div>
                  <div className="text-base font-bold">{lastSubmission.violations}</div>
                </div>
              </div>
              {!sharedExamMode && (
                <button
                  type="button"
                  onClick={() => {
                    setViewMode("builder");
                    setBuilderTab("submissions");
                    setExamPhase("checkin");
                  }}
                  className="px-6 py-2.5 rounded-full bg-black text-white text-xs font-semibold"
                >
                  Return to Exam Builder
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // LIBRARY & EXAM SCHEDULER BUILDER VIEW
  // =========================================================================
  return (
    <div className="w-full h-full flex flex-col bg-[#F8F9FA] dark:bg-[#131314] text-gray-900 dark:text-gray-100 overflow-hidden">
      {/* Top Bar */}
      <header className="px-4 sm:px-6 py-3 bg-white dark:bg-[#1e1f20] border-b border-gray-200/80 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          {viewMode === "builder" && (
            <button
              type="button"
              onClick={() => setViewMode("library")}
              className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-white/10"
              title="Back to Scheduled Exams"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div>
            <h1 className="text-base font-semibold flex items-center gap-2">
              <Lock className="w-4 h-4 text-gray-900 dark:text-gray-100" />
              Exam &amp; Test Scheduler
            </h1>
            <p className="text-[11px] text-gray-500">
              Schedule timed exams with shareable Bluebook full-screen lockdown links.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {viewMode === "builder" && (
            <>
              <button
                type="button"
                onClick={() => handleCopyShareLink(activeExam)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-[#fde293] hover:bg-[#fbd56a] text-gray-900"
              >
                {copiedId === activeExam.id ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    Link Copied!
                  </>
                ) : (
                  <>
                    <Share2 className="w-3.5 h-3.5" />
                    Share Exam Link
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setExamPhase("checkin");
                  setViewMode("bluebook");
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-black hover:bg-neutral-800 text-white"
              >
                <Play className="w-3.5 h-3.5" />
                Preview Bluebook
              </button>
            </>
          )}
          {viewMode === "library" && (
            <button
              type="button"
              onClick={handleCreateExam}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-black hover:bg-neutral-800 text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              Schedule New Exam
            </button>
          )}
        </div>
      </header>

      {/* LIBRARY VIEW */}
      {viewMode === "library" && (
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {exams.map((exam) => (
              <div
                key={exam.id}
                className="rounded-2xl bg-white dark:bg-[#1e1f20] border border-gray-200/80 dark:border-white/10 p-5 flex flex-col justify-between gap-4 hover:shadow-md transition-shadow"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#fde293]/60 dark:bg-amber-400/20 text-amber-950 dark:text-amber-300">
                      {exam.courseCode}
                    </span>
                    <span className="text-[11px] text-gray-400 inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {exam.durationMinutes} min
                    </span>
                  </div>
                  <h2 className="mt-2.5 text-base font-semibold leading-snug">{exam.title}</h2>
                  <p className="mt-1 text-xs text-gray-500 line-clamp-2">{exam.instructions}</p>
                  <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-gray-500">
                    <span>{exam.questions.length} questions</span>
                    <span>·</span>
                    <span>{exam.submissions.length} submissions</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-gray-100 dark:border-white/10 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveExamId(exam.id);
                      setBuilderTab("questions");
                      setViewMode("builder");
                    }}
                    className="px-3 py-1.5 rounded-full text-xs font-semibold bg-gray-100 dark:bg-white/10 hover:bg-gray-200"
                  >
                    Edit &amp; Schedule
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleCopyShareLink(exam)}
                      title="Copy Bluebook Exam Link"
                      className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 text-gray-600 dark:text-gray-300"
                    >
                      {copiedId === exam.id ? (
                        <Check className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveExamId(exam.id);
                        setExamPhase("checkin");
                        setViewMode("bluebook");
                      }}
                      title="Launch Bluebook Lockdown"
                      className="p-2 rounded-full bg-black text-white hover:bg-neutral-800"
                    >
                      <Play className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* BUILDER VIEW */}
      {viewMode === "builder" && (
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 max-w-4xl w-full mx-auto space-y-6">
          {/* Sub-tabs */}
          <div className="inline-flex items-center gap-1 p-1 rounded-full bg-gray-200/70 dark:bg-white/10">
            {(
              [
                { id: "questions", label: `Questions (${activeExam.questions.length})` },
                { id: "schedule", label: "Schedule & Lockdown" },
                { id: "submissions", label: `Submissions (${activeExam.submissions.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setBuilderTab(t.id)}
                className={cn(
                  "px-4 py-1.5 rounded-full text-xs font-semibold transition-colors",
                  builderTab === t.id
                    ? "bg-white dark:bg-[#252628] text-gray-900 dark:text-white shadow-2xs"
                    : "text-gray-600 dark:text-gray-300"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          {builderTab === "questions" && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-white dark:bg-[#1e1f20] border border-gray-200/80 dark:border-white/10 p-5 space-y-3">
                <input
                  type="text"
                  value={activeExam.title}
                  onChange={(e) => updateActiveExam({ title: e.target.value })}
                  className="w-full text-lg font-bold bg-transparent focus:outline-none border-b border-transparent focus:border-gray-300 pb-1"
                  placeholder="Exam Title"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={activeExam.courseCode}
                    onChange={(e) => updateActiveExam({ courseCode: e.target.value })}
                    className="px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-xs"
                    placeholder="Course Code (e.g. MATH 301)"
                  />
                  <input
                    type="text"
                    value={activeExam.instructor}
                    onChange={(e) => updateActiveExam({ instructor: e.target.value })}
                    className="px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-xs"
                    placeholder="Instructor Name"
                  />
                </div>
              </div>

              {activeExam.questions.map((q, qIdx) => (
                <div
                  key={q.id}
                  className="rounded-2xl bg-white dark:bg-[#1e1f20] border border-gray-200/80 dark:border-white/10 p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-gray-900 dark:text-gray-100">
                      Question {qIdx + 1}
                    </span>
                    <div className="flex items-center gap-2">
                      <select
                        value={q.type}
                        onChange={(e) => {
                          const nextType = e.target.value as ExamQuestionType;
                          const nextOpts =
                            nextType === "truefalse"
                              ? ["True", "False"]
                              : nextType === "mcq"
                                ? q.options && q.options.length >= 2
                                  ? q.options
                                  : ["Option A", "Option B", "Option C", "Option D"]
                                : undefined;
                          updateActiveExam({
                            questions: activeExam.questions.map((item) =>
                              item.id === q.id
                                ? { ...item, type: nextType, options: nextOpts }
                                : item
                            ),
                          });
                        }}
                        className="px-2.5 py-1 rounded-lg border border-gray-200 dark:border-white/15 bg-transparent text-xs"
                      >
                        <option value="mcq">Multiple Choice</option>
                        <option value="truefalse">True / False</option>
                        <option value="short">Short Answer</option>
                        <option value="essay">Essay</option>
                      </select>
                      <input
                        type="number"
                        min={1}
                        value={q.marks}
                        onChange={(e) =>
                          updateActiveExam({
                            questions: activeExam.questions.map((item) =>
                              item.id === q.id
                                ? { ...item, marks: Math.max(1, Number(e.target.value) || 1) }
                                : item
                            ),
                          })
                        }
                        className="w-16 px-2 py-1 rounded-lg border border-gray-200 dark:border-white/15 bg-transparent text-xs text-center"
                        title="Marks"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateActiveExam({
                            questions: activeExam.questions.filter((item) => item.id !== q.id),
                          })
                        }
                        className="p-1.5 rounded-lg text-gray-400 hover:text-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <textarea
                    rows={2}
                    value={q.prompt}
                    onChange={(e) =>
                      updateActiveExam({
                        questions: activeExam.questions.map((item) =>
                          item.id === q.id ? { ...item, prompt: e.target.value } : item
                        ),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-sm"
                    placeholder="Enter question prompt..."
                  />

                  {(q.type === "mcq" || q.type === "truefalse") && q.options && (
                    <div className="space-y-1.5">
                      {q.options.map((opt, optIdx) => (
                        <div key={optIdx} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name={`correct-${q.id}`}
                            checked={q.correctAnswer === opt}
                            onChange={() =>
                              updateActiveExam({
                                questions: activeExam.questions.map((item) =>
                                  item.id === q.id ? { ...item, correctAnswer: opt } : item
                                ),
                              })
                            }
                            title="Mark as correct answer"
                          />
                          <input
                            type="text"
                            value={opt}
                            onChange={(e) => {
                              const val = e.target.value;
                              updateActiveExam({
                                questions: activeExam.questions.map((item) =>
                                  item.id === q.id
                                    ? {
                                        ...item,
                                        options: item.options?.map((o, i) =>
                                          i === optIdx ? val : o
                                        ),
                                        correctAnswer:
                                          item.correctAnswer === opt ? val : item.correctAnswer,
                                      }
                                    : item
                                ),
                              });
                            }}
                            className="flex-1 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-transparent text-xs"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              <button
                type="button"
                onClick={() =>
                  updateActiveExam({
                    questions: [
                      ...activeExam.questions,
                      {
                        id: `eq-${Date.now()}`,
                        type: "mcq",
                        prompt: "New question prompt...",
                        marks: 2,
                        options: ["Option A", "Option B", "Option C", "Option D"],
                        correctAnswer: "Option A",
                      },
                    ],
                  })
                }
                className="w-full py-3 rounded-2xl border-2 border-dashed border-gray-300 dark:border-white/15 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:border-black flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                Add Question
              </button>
            </div>
          )}

          {builderTab === "schedule" && (
            <div className="rounded-2xl bg-white dark:bg-[#1e1f20] border border-gray-200/80 dark:border-white/10 p-6 space-y-4">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Calendar className="w-4 h-4 text-gray-900 dark:text-gray-100" />
                Exam Schedule &amp; Bluebook Lockdown Rules
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="text-gray-500">Duration (minutes)</label>
                  <input
                    type="number"
                    min={1}
                    value={activeExam.durationMinutes}
                    onChange={(e) =>
                      updateActiveExam({ durationMinutes: Math.max(1, Number(e.target.value) || 30) })
                    }
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent"
                  />
                </div>
                <div>
                  <label className="text-gray-500">Opens At (optional)</label>
                  <input
                    type="datetime-local"
                    value={activeExam.startAt}
                    onChange={(e) => updateActiveExam({ startAt: e.target.value })}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent"
                  />
                </div>
                <div>
                  <label className="text-gray-500">Closes At (optional)</label>
                  <input
                    type="datetime-local"
                    value={activeExam.endAt}
                    onChange={(e) => updateActiveExam({ endAt: e.target.value })}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-gray-500">Candidate Instructions</label>
                <textarea
                  rows={3}
                  value={activeExam.instructions}
                  onChange={(e) => updateActiveExam({ instructions: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent text-xs"
                />
              </div>
              <div className="space-y-2.5 pt-2 text-xs">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeExam.requireFullscreen}
                    onChange={(e) => updateActiveExam({ requireFullscreen: e.target.checked })}
                  />
                  <span>Enforce Full-Screen Bluebook Lockdown (pause &amp; log violation on exit)</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeExam.blockCopyPaste}
                    onChange={(e) => updateActiveExam({ blockCopyPaste: e.target.checked })}
                  />
                  <span>Disable Copy, Paste, Right-Click &amp; Print Shortcuts</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeExam.autoSubmitOnTimeout}
                    onChange={(e) => updateActiveExam({ autoSubmitOnTimeout: e.target.checked })}
                  />
                  <span>Auto-Submit Exam When Countdown Reaches 00:00</span>
                </label>
              </div>
            </div>
          )}

          {builderTab === "submissions" && (
            <div className="rounded-2xl bg-white dark:bg-[#1e1f20] border border-gray-200/80 dark:border-white/10 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  <Users className="w-4 h-4 text-gray-900 dark:text-gray-100" />
                  Candidate Submissions ({activeExam.submissions.length})
                </h3>
                {activeExam.submissions.length > 0 && (
                  <button
                    type="button"
                    onClick={exportSubmissionsCsv}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-gray-100 dark:bg-white/10 hover:bg-gray-200"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export CSV
                  </button>
                )}
              </div>
              {activeExam.submissions.length === 0 ? (
                <p className="text-xs text-gray-500 py-6 text-center">
                  No submissions yet. Share the exam link for candidates to take it in Bluebook Lockdown mode.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="text-gray-500 border-b border-gray-200 dark:border-white/10">
                      <tr>
                        <th className="py-2 pr-3">Candidate</th>
                        <th className="py-2 pr-3">ID</th>
                        <th className="py-2 pr-3">Objective Score</th>
                        <th className="py-2 pr-3">Time Used</th>
                        <th className="py-2">Violations</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                      {activeExam.submissions.map((s) => (
                        <tr key={s.id}>
                          <td className="py-2.5 pr-3 font-medium">{s.studentName}</td>
                          <td className="py-2.5 pr-3 text-gray-500">{s.studentId}</td>
                          <td className="py-2.5 pr-3 font-semibold">
                            {s.autoScore}/{s.maxAutoScore}
                          </td>
                          <td className="py-2.5 pr-3 text-gray-500">
                            {formatCountdown(s.durationUsedSec)}
                          </td>
                          <td className="py-2.5">
                            <span
                              className={cn(
                                "px-2 py-0.5 rounded-full text-[11px] font-semibold",
                                s.violations > 0
                                  ? "bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300"
                                  : "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300"
                              )}
                            >
                              {s.violations}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
