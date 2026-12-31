"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Maximize2,
  Play,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import {
  encodeSubmissionReceipt,
  evaluateSubmission,
  formatCountdown,
  getTotalExamMarks,
  QUESTION_TYPE_LABELS,
  type ExamSubmission,
  type ScheduledExam,
} from "@/lib/examPlatform";
import { cn } from "@/lib/utils";

interface BluebookTestRunnerProps {
  exam: ScheduledExam;
  standalone?: boolean;
  onSubmitExam: (submission: ExamSubmission) => Promise<void> | void;
  onExit?: () => void;
}

export function BluebookTestRunner({
  exam,
  standalone = false,
  onSubmitExam,
  onExit,
}: BluebookTestRunnerProps) {
  const [phase, setPhase] = useState<"checkin" | "active" | "submitted">("checkin");
  const [studentName, setStudentName] = useState("");
  const [studentEmail, setStudentEmail] = useState("");
  const [studentId, setStudentId] = useState("");
  const [accessCodeInput, setAccessCodeInput] = useState("");
  const [checkinError, setCheckinError] = useState<string | null>(null);

  const [currentQIdx, setCurrentQIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flaggedIds, setFlaggedIds] = useState<string[]>([]);
  const [eliminatedOpts, setEliminatedOpts] = useState<Record<string, string[]>>({});
  const [timeLeftSec, setTimeLeftSec] = useState(exam.durationMinutes * 60);
  const [showTimer, setShowTimer] = useState(true);
  const [navPopoverOpen, setNavPopoverOpen] = useState(false);

  const [lockdownPaused, setLockdownPaused] = useState(false);
  const [pauseReason, setPauseReason] = useState("");
  const [violations, setViolations] = useState(0);
  const [violationLog, setViolationLog] = useState<string[]>([]);
  const [lastSubmission, setLastSubmission] = useState<ExamSubmission | null>(null);
  const [copiedReceipt, setCopiedReceipt] = useState(false);

  const startedAtRef = useRef<number>(0);
  const submittedRef = useRef<boolean>(false);

  const totalMarks = useMemo(() => getTotalExamMarks(exam.questions), [exam.questions]);
  const currentQ = exam.questions[currentQIdx];

  const triggerViolation = useCallback((reason: string) => {
    const stamp = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    setViolations((v) => v + 1);
    setViolationLog((prev) => [...prev, `[${stamp}] ${reason}`]);
    setPauseReason(reason);
    setLockdownPaused(true);
  }, []);

  const submitNow = useCallback(async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;

    const evalRes = evaluateSubmission(exam, answers);
    const usedSec = Math.max(
      1,
      Math.round((Date.now() - (startedAtRef.current || Date.now())) / 1000)
    );

    const submission: ExamSubmission = {
      id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      examId: exam.id,
      studentName: studentName.trim(),
      studentEmail: studentEmail.trim(),
      studentId: studentId.trim() || "N/A",
      submittedAt: Date.now(),
      durationUsedSec: usedSec,
      autoScore: evalRes.autoScore,
      maxAutoScore: evalRes.maxAutoScore,
      manualScore: evalRes.manualScore,
      totalScore: evalRes.totalScore,
      totalMarks: evalRes.totalMarks,
      status: evalRes.needsManualReview ? "pending_review" : "auto_graded",
      violations,
      violationLog,
      answers,
      questionGrades: evalRes.questionGrades,
    };

    await onSubmitExam(submission);
    setLastSubmission(submission);
    setPhase("submitted");
    setLockdownPaused(false);
    if (typeof document !== "undefined" && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  }, [answers, exam, onSubmitExam, studentEmail, studentId, studentName, violationLog, violations]);

  // Countdown timer
  useEffect(() => {
    if (phase !== "active") return;
    const timer = window.setInterval(() => {
      setTimeLeftSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          if (exam.autoSubmitOnTimeout) {
            submitNow();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, exam.autoSubmitOnTimeout, submitNow]);

  // Bluebook Lockdown listeners
  useEffect(() => {
    if (phase !== "active") return;

    const onVisibility = () => {
      if (document.hidden) {
        triggerViolation("Switched browser tab or minimized window");
      }
    };
    const onBlur = () => {
      triggerViolation("Window lost focus");
    };
    const onFullscreenChange = () => {
      if (exam.requireFullscreen && !document.fullscreenElement && !submittedRef.current) {
        triggerViolation("Exited Full-Screen Exambook mode");
      }
    };
    const onCopyPaste = (e: ClipboardEvent) => {
      if (exam.blockCopyPaste) {
        e.preventDefault();
        triggerViolation(`Attempted ${e.type} during locked exam`);
      }
    };
    const onContextMenu = (e: MouseEvent) => {
      if (exam.blockCopyPaste) e.preventDefault();
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("copy", onCopyPaste);
    document.addEventListener("paste", onCopyPaste);
    document.addEventListener("cut", onCopyPaste);
    document.addEventListener("contextmenu", onContextMenu);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("copy", onCopyPaste);
      document.removeEventListener("paste", onCopyPaste);
      document.removeEventListener("cut", onCopyPaste);
      document.removeEventListener("contextmenu", onContextMenu);
    };
  }, [phase, exam.requireFullscreen, exam.blockCopyPaste, triggerViolation]);

  // Keyboard shortcuts inspired by test/components/respondent/QuestionSlide.tsx
  useEffect(() => {
    if (phase !== "active" || lockdownPaused || !currentQ) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const active = document.activeElement as HTMLElement | null;
      if (active?.tagName === "TEXTAREA" || active?.tagName === "INPUT") {
        if (e.key === "Enter" && active.tagName === "INPUT") {
          e.preventDefault();
          if (currentQIdx < exam.questions.length - 1) setCurrentQIdx((i) => i + 1);
        }
        return;
      }

      if (currentQ.type === "mcq" && currentQ.options) {
        const idx = e.key.toUpperCase().charCodeAt(0) - 65;
        if (idx >= 0 && idx < currentQ.options.length) {
          const val = currentQ.options[idx];
          setAnswers((prev) => ({ ...prev, [currentQ.id]: val }));
        }
      } else if (currentQ.type === "truefalse") {
        if (e.key.toLowerCase() === "t") {
          setAnswers((prev) => ({ ...prev, [currentQ.id]: "True" }));
        } else if (e.key.toLowerCase() === "f") {
          setAnswers((prev) => ({ ...prev, [currentQ.id]: "False" }));
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [phase, lockdownPaused, currentQ, currentQIdx, exam.questions.length]);

  const handleStartExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckinError(null);
    if (!studentName.trim() || !studentEmail.trim()) {
      setCheckinError("Please enter your full name and email address to begin.");
      return;
    }
    if (
      exam.accessCode?.trim() &&
      accessCodeInput.trim().toLowerCase() !== exam.accessCode.trim().toLowerCase()
    ) {
      setCheckinError("Invalid access code. Please check with your instructor.");
      return;
    }

    submittedRef.current = false;
    startedAtRef.current = Date.now();
    setTimeLeftSec(exam.durationMinutes * 60);
    setAnswers({});
    setFlaggedIds([]);
    setEliminatedOpts({});
    setViolations(0);
    setViolationLog([]);
    setCurrentQIdx(0);
    setLockdownPaused(false);

    setPhase("active");

    if (exam.requireFullscreen && document.documentElement.requestFullscreen) {
      try {
        Promise.resolve(document.documentElement.requestFullscreen()).catch(() => {});
      } catch {
        // Allow starting if browser blocks fullscreen API
      }
    }
  };

  const handleResumeFullscreen = async () => {
    if (exam.requireFullscreen && document.documentElement.requestFullscreen) {
      try {
        await document.documentElement.requestFullscreen();
      } catch {
        // ignore
      }
    }
    setLockdownPaused(false);
  };

  const toggleMultiSelect = (qId: string, option: string) => {
    setAnswers((prev) => {
      let current: string[] = [];
      try {
        const parsed = JSON.parse(prev[qId] || "[]");
        if (Array.isArray(parsed)) current = parsed;
      } catch {
        current = [];
      }
      const next = current.includes(option)
        ? current.filter((v) => v !== option)
        : [...current, option];
      return { ...prev, [qId]: JSON.stringify(next) };
    });
  };

  const toggleEliminate = (qId: string, option: string) => {
    setEliminatedOpts((prev) => {
      const list = prev[qId] || [];
      const next = list.includes(option) ? list.filter((o) => o !== option) : [...list, option];
      return { ...prev, [qId]: next };
    });
  };

  const toggleFlag = (qId: string) => {
    setFlaggedIds((prev) => (prev.includes(qId) ? prev.filter((id) => id !== qId) : [...prev, qId]));
  };

  const answeredCount = exam.questions.filter((q) => {
    const val = (answers[q.id] || "").trim();
    return val !== "" && val !== "[]";
  }).length;

  const progressPct =
    exam.questions.length > 0 ? Math.round(((currentQIdx + 1) / exam.questions.length) * 100) : 0;

  // 1. CHECK-IN GATE (Full-screen distraction-free entry)
  if (phase === "checkin") {
    return (
      <div className="fixed inset-0 z-50 h-[100dvh] overflow-y-auto overscroll-contain bg-slate-50 text-slate-900 p-3 sm:p-8 flex flex-col">
        <div className="w-full max-w-2xl mx-auto my-auto rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden shrink-0">
          <div className="bg-slate-900 text-white px-4 py-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-blue-300 mb-1.5">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>Exambook Secure Testing</span>
                {exam.subject && <span>· {exam.subject}</span>}
              </div>
              <h1 className="text-lg sm:text-2xl font-bold leading-snug">{exam.title}</h1>
              <p className="text-xs text-slate-300 mt-1">
                {exam.courseCode} · Instructor: {exam.instructor}
              </p>
            </div>
            {!standalone && onExit && (
              <button
                type="button"
                onClick={onExit}
                className="self-start sm:self-auto px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Exit Preview
              </button>
            )}
          </div>

          <form onSubmit={handleStartExam} className="p-4 sm:p-8 space-y-4 sm:space-y-5">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <div className="text-[11px] uppercase tracking-wide text-slate-500 font-medium">
                  Duration
                </div>
                <div className="text-lg font-bold text-slate-900 mt-0.5">
                  {exam.durationMinutes} min
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <div className="text-[11px] uppercase tracking-wide text-slate-500 font-medium">
                  Questions
                </div>
                <div className="text-lg font-bold text-slate-900 mt-0.5">
                  {exam.questions.length}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <div className="text-[11px] uppercase tracking-wide text-slate-500 font-medium">
                  Total Marks
                </div>
                <div className="text-lg font-bold text-slate-900 mt-0.5">{totalMarks}</div>
              </div>
            </div>

            {exam.instructions && (
              <div className="rounded-xl bg-blue-50 border border-blue-200 p-4 text-xs sm:text-sm text-blue-950 leading-relaxed">
                <div className="font-semibold mb-1 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                  Exam Instructions &amp; Lockdown Rules
                </div>
                {exam.instructions}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="e.g., Kwame Mensah"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={studentEmail}
                  onChange={(e) => setStudentEmail(e.target.value)}
                  placeholder="e.g., kwame@university.edu.gh"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Student / Candidate ID
                </label>
                <input
                  type="text"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="e.g., UG-10948271"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              {exam.accessCode?.trim() ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Exam Access Code <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={accessCodeInput}
                    onChange={(e) => setAccessCodeInput(e.target.value)}
                    placeholder="Enter instructor access code"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              ) : null}
            </div>

            {checkinError && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-xs font-medium text-red-700">
                {checkinError}
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 text-sm flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4" />
              Enter Full-Screen &amp; Start Test
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 2. SUBMITTED / THANK YOU SCREEN
  if (phase === "submitted" && lastSubmission) {
    const receiptCode = encodeSubmissionReceipt(lastSubmission);
    const pct =
      lastSubmission.totalMarks > 0
        ? Math.round((lastSubmission.totalScore / lastSubmission.totalMarks) * 100)
        : 0;
    const mailtoBody = encodeURIComponent(
      `Hello ${exam.instructor || "Instructor"},\n\nI have completed "${exam.title}" (${exam.courseCode}).\n\nCandidate: ${lastSubmission.studentName}\nEmail: ${lastSubmission.studentEmail}\nID: ${lastSubmission.studentId}\nDuration: ${Math.floor(lastSubmission.durationUsedSec / 60)}m ${lastSubmission.durationUsedSec % 60}s\nObjective Score: ${lastSubmission.autoScore}/${lastSubmission.maxAutoScore}\nViolations: ${lastSubmission.violations}\n\n--- PASTE THIS SUBMISSION CODE IN TOOLX ---\n${receiptCode}\n---`
    );

    return (
      <div className="fixed inset-0 z-50 h-[100dvh] overflow-y-auto overscroll-contain bg-slate-50 text-slate-900 flex flex-col p-3 sm:p-8">
        <div className="w-full max-w-xl mx-auto my-auto rounded-2xl border border-slate-200 bg-white shadow-xl p-5 sm:p-8 text-center space-y-5 shrink-0">
          <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Assessment Submitted!</h2>
            <p className="text-sm text-slate-500 mt-1">
              {exam.title} · {lastSubmission.studentName} ({lastSubmission.studentId})
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 text-left">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <div className="text-[11px] text-slate-500">Objective Score</div>
              <div className="text-lg font-bold text-slate-900">
                {exam.resultsReleaseMode === "immediate"
                  ? `${lastSubmission.autoScore} / ${lastSubmission.maxAutoScore}`
                  : "Pending"}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <div className="text-[11px] text-slate-500">Time Used</div>
              <div className="text-lg font-bold text-slate-900">
                {Math.floor(lastSubmission.durationUsedSec / 60)}m{" "}
                {lastSubmission.durationUsedSec % 60}s
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <div className="text-[11px] text-slate-500">Integrity Alerts</div>
              <div
                className={cn(
                  "text-lg font-bold",
                  lastSubmission.violations > 0 ? "text-amber-600" : "text-emerald-600"
                )}
              >
                {lastSubmission.violations}
              </div>
            </div>
          </div>

          {exam.resultsReleaseMode === "immediate" &&
            lastSubmission.status === "auto_graded" && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-sm font-medium text-emerald-800">
                Final Score: {lastSubmission.totalScore} / {lastSubmission.totalMarks} ({pct}%) —{" "}
                {pct >= exam.passMarkPct ? "PASSED" : "BELOW PASS MARK"}
              </div>
            )}

          {lastSubmission.status === "pending_review" && (
            <div className="rounded-xl bg-blue-50 border border-blue-200 p-3 text-xs text-blue-900">
              Your written/essay responses are queued for instructor review. Your full report will be
              sent to <strong>{lastSubmission.studentEmail}</strong>.
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-left space-y-2.5">
            <div className="text-xs font-semibold text-slate-700">
              Send Submission Receipt to Instructor
            </div>
            <p className="text-[11px] text-slate-500">
              Taking this test on your own device? Email or copy your encrypted submission receipt
              so your teacher can import and mark it immediately.
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href={`mailto:?subject=${encodeURIComponent(`Exam Submission: ${exam.title} — ${lastSubmission.studentName}`)}&body=${mailtoBody}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
              >
                <Mail className="w-3.5 h-3.5" />
                Email Receipt to Teacher
              </a>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(receiptCode);
                  setCopiedReceipt(true);
                  setTimeout(() => setCopiedReceipt(false), 2000);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                {copiedReceipt ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedReceipt ? "Copied!" : "Copy Submission Code"}
              </button>
            </div>
          </div>

          {!standalone && onExit && (
            <button
              type="button"
              onClick={onExit}
              className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
            >
              Return to Exam Builder
            </button>
          )}
        </div>
      </div>
    );
  }

  // 3. ACTIVE FULL-SCREEN BLUEBOOK RUNNER
  return (
    <div
      className={cn(
        "fixed inset-0 z-50 h-[100dvh] flex flex-col bg-white text-slate-900",
        exam.blockCopyPaste && "select-none"
      )}
    >
      {/* Top Progress Bar (from test/components/respondent/ProgressBar.tsx) */}
      <div className="h-1 w-full bg-slate-200">
        <div
          className="h-full bg-blue-600 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Bluebook Top Header */}
      <header className="h-14 border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 bg-white shrink-0">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-blue-600 uppercase tracking-wide truncate">
            {exam.subject || exam.courseCode} · {studentName}
          </div>
          <div className="text-sm font-bold text-slate-900 truncate">{exam.title}</div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Timer */}
          <div
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-sm font-mono font-bold",
              timeLeftSec <= 300
                ? "bg-red-50 border-red-200 text-red-700"
                : "bg-slate-50 border-slate-200 text-slate-800"
            )}
          >
            <Clock className="w-4 h-4" />
            <span>{showTimer ? formatCountdown(timeLeftSec) : "••:••"}</span>
            <button
              type="button"
              onClick={() => setShowTimer((s) => !s)}
              title={showTimer ? "Hide timer" : "Show timer"}
              className="ml-1 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              {showTimer ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Violations badge */}
          <div
            className={cn(
              "hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border",
              violations > 0
                ? "bg-amber-50 border-amber-200 text-amber-800"
                : "bg-emerald-50 border-emerald-200 text-emerald-700"
            )}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>{violations} alerts</span>
          </div>

          {exam.requireFullscreen && (
            <button
              type="button"
              onClick={handleResumeFullscreen}
              title="Enter Full-Screen"
              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* Main Question Stage */}
      <main className="flex-1 min-h-0 overflow-y-auto overscroll-contain flex flex-col px-4 py-6 sm:px-8 sm:py-8">
        {currentQ && (
          <div className="w-full max-w-3xl mx-auto my-auto space-y-5 sm:space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-md bg-slate-900 text-white text-xs font-bold">
                  Question {currentQIdx + 1} of {exam.questions.length}
                </span>
                <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 text-xs font-medium">
                  {QUESTION_TYPE_LABELS[currentQ.type]} · {currentQ.marks} mark
                  {currentQ.marks === 1 ? "" : "s"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => toggleFlag(currentQ.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer",
                  flaggedIds.includes(currentQ.id)
                    ? "bg-amber-50 border-amber-300 text-amber-800"
                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                )}
              >
                <Bookmark className="w-3.5 h-3.5" />
                {flaggedIds.includes(currentQ.id) ? "Flagged" : "Mark for Review"}
              </button>
            </div>

            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
              {currentQ.prompt}
            </h2>

            {/* Question Input by Type */}
            {currentQ.type === "mcq" && (
              <div className="space-y-2.5">
                {(currentQ.options || []).map((opt, idx) => {
                  const letter = String.fromCharCode(65 + idx);
                  const selected = answers[currentQ.id] === opt;
                  const eliminated = (eliminatedOpts[currentQ.id] || []).includes(opt);
                  return (
                    <div key={idx} className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [currentQ.id]: opt }))
                        }
                        className={cn(
                          "flex-1 text-left px-4 py-3.5 rounded-xl border-2 transition-all flex items-center gap-3 cursor-pointer",
                          selected
                            ? "border-blue-600 bg-blue-50 text-blue-950 font-semibold"
                            : "border-slate-200 hover:border-slate-300 bg-white",
                          eliminated && "opacity-45 line-through"
                        )}
                      >
                        <span
                          className={cn(
                            "w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0",
                            selected
                              ? "bg-blue-600 text-white"
                              : "bg-slate-100 text-slate-700"
                          )}
                        >
                          {letter}
                        </span>
                        <span className="text-sm sm:text-base">{opt}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleEliminate(currentQ.id, opt)}
                        title="Eliminate option"
                        className="px-2.5 py-2 rounded-lg border border-slate-200 text-[11px] font-medium text-slate-500 hover:bg-slate-100 cursor-pointer"
                      >
                        {eliminated ? "Undo" : "Strike"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {currentQ.type === "multiple_select" && (
              <div className="space-y-2.5">
                <p className="text-xs text-slate-500">Select all that apply:</p>
                {(currentQ.options || []).map((opt, idx) => {
                  let selectedList: string[] = [];
                  try {
                    const parsed = JSON.parse(answers[currentQ.id] || "[]");
                    if (Array.isArray(parsed)) selectedList = parsed;
                  } catch {
                    selectedList = [];
                  }
                  const checked = selectedList.includes(opt);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => toggleMultiSelect(currentQ.id, opt)}
                      className={cn(
                        "w-full text-left px-4 py-3.5 rounded-xl border-2 transition-all flex items-center gap-3 cursor-pointer",
                        checked
                          ? "border-blue-600 bg-blue-50 text-blue-950 font-semibold"
                          : "border-slate-200 hover:border-slate-300 bg-white"
                      )}
                    >
                      <span
                        className={cn(
                          "w-5 h-5 rounded border flex items-center justify-center shrink-0",
                          checked
                            ? "bg-blue-600 border-blue-600 text-white"
                            : "border-slate-300 bg-white"
                        )}
                      >
                        {checked && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <span className="text-sm sm:text-base">{opt}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {currentQ.type === "truefalse" && (
              <div className="grid grid-cols-2 gap-3">
                {["True", "False"].map((opt) => {
                  const selected = answers[currentQ.id] === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [currentQ.id]: opt }))}
                      className={cn(
                        "py-4 px-5 rounded-xl border-2 text-base font-bold transition-all cursor-pointer",
                        selected
                          ? "border-blue-600 bg-blue-50 text-blue-900"
                          : "border-slate-200 hover:border-slate-300 bg-white text-slate-700"
                      )}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            )}

            {(currentQ.type === "short" || currentQ.type === "fill_blank") && (
              <div>
                <input
                  type="text"
                  value={answers[currentQ.id] || ""}
                  onChange={(e) =>
                    setAnswers((prev) => ({ ...prev, [currentQ.id]: e.target.value }))
                  }
                  placeholder={
                    currentQ.type === "fill_blank"
                      ? "Type the missing word or phrase..."
                      : "Type your short answer..."
                  }
                  className="w-full rounded-xl border-2 border-slate-200 focus:border-blue-600 px-4 py-3.5 text-base focus:outline-none"
                />
              </div>
            )}

            {currentQ.type === "numerical" && (
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  step="any"
                  value={answers[currentQ.id] || ""}
                  onChange={(e) =>
                    setAnswers((prev) => ({ ...prev, [currentQ.id]: e.target.value }))
                  }
                  placeholder="Enter numerical value..."
                  className="w-full max-w-xs rounded-xl border-2 border-slate-200 focus:border-blue-600 px-4 py-3.5 text-base font-mono focus:outline-none"
                />
                {currentQ.unit && (
                  <span className="px-3 py-2 rounded-lg bg-slate-100 text-slate-700 font-semibold text-sm">
                    {currentQ.unit}
                  </span>
                )}
              </div>
            )}

            {currentQ.type === "essay" && (
              <div className="space-y-2">
                <textarea
                  rows={7}
                  value={answers[currentQ.id] || ""}
                  onChange={(e) =>
                    setAnswers((prev) => ({ ...prev, [currentQ.id]: e.target.value }))
                  }
                  placeholder="Write your detailed response here..."
                  className="w-full rounded-xl border-2 border-slate-200 focus:border-blue-600 p-4 text-sm sm:text-base leading-relaxed focus:outline-none"
                />
                <div className="text-xs text-slate-500 flex justify-between">
                  <span>
                    Words:{" "}
                    {(answers[currentQ.id] || "")
                      .trim()
                      .split(/\s+/)
                      .filter(Boolean).length}
                  </span>
                  <span>Characters: {(answers[currentQ.id] || "").length}</span>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Bottom Navigation Bar */}
      <footer className="h-16 border-t border-slate-200 px-3 sm:px-6 flex items-center justify-between gap-2 bg-white shrink-0 relative">
        <button
          type="button"
          disabled={currentQIdx === 0}
          onClick={() => setCurrentQIdx((i) => Math.max(0, i - 1))}
          className="inline-flex items-center gap-1 px-3 sm:px-4 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 disabled:opacity-40 hover:bg-slate-50 cursor-pointer shrink-0"
        >
          <ChevronLeft className="w-4 h-4" />
          <span className="hidden xs:inline sm:inline">Back</span>
        </button>

        <div className="relative min-w-0">
          <button
            type="button"
            onClick={() => setNavPopoverOpen((o) => !o)}
            className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs sm:text-sm font-semibold text-slate-800 cursor-pointer"
          >
            <span className="sm:hidden">
              {currentQIdx + 1}/{exam.questions.length} ({answeredCount})
            </span>
            <span className="hidden sm:inline">
              Question {currentQIdx + 1} / {exam.questions.length} ({answeredCount} answered)
            </span>
            <ChevronDown className="w-4 h-4 shrink-0" />
          </button>

          {navPopoverOpen && (
            <div className="absolute bottom-14 left-1/2 -translate-x-1/2 w-72 rounded-2xl border border-slate-200 bg-white shadow-xl p-4 z-50">
              <div className="text-xs font-bold text-slate-700 mb-2.5">Question Navigator</div>
              <div className="grid grid-cols-5 gap-2">
                {exam.questions.map((q, idx) => {
                  const isAns = (answers[q.id] || "").trim() !== "" && answers[q.id] !== "[]";
                  const isFlag = flaggedIds.includes(q.id);
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setCurrentQIdx(idx);
                        setNavPopoverOpen(false);
                      }}
                      className={cn(
                        "h-9 rounded-lg text-xs font-bold border relative cursor-pointer",
                        idx === currentQIdx
                          ? "border-blue-600 bg-blue-600 text-white"
                          : isAns
                          ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                          : "border-slate-200 bg-white text-slate-700"
                      )}
                    >
                      {idx + 1}
                      {isFlag && (
                        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-500" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {currentQIdx < exam.questions.length - 1 ? (
          <button
            type="button"
            onClick={() => setCurrentQIdx((i) => Math.min(exam.questions.length - 1, i + 1))}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={submitNow}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            Submit Test
          </button>
        )}
      </footer>

      {/* Lockdown Pause Overlay */}
      {lockdownPaused && (
        <div className="fixed inset-0 z-[60] bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-2xl bg-white p-6 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Exambook Lockdown Alert</h3>
            <p className="text-sm text-slate-600">
              {pauseReason}. This event has been recorded in your exam integrity log (Total alerts:{" "}
              <strong>{violations}</strong>).
            </p>
            <button
              type="button"
              onClick={handleResumeFullscreen}
              className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
            >
              Return to Full-Screen &amp; Resume
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
