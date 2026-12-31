"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Award,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Lock,
  Mail,
  Play,
  Plus,
  Printer,
  Send,
  Share2,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import type { ToolWorkspaceProps } from "../types";
import { getKV, setKV } from "@/lib/storage";
import { db } from "@/lib/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { cn, downloadBlob } from "@/lib/utils";
import {
  DEFAULT_EXAMS,
  QUESTION_TYPE_LABELS,
  SUBJECT_PRESETS,
  decodeSubmissionReceipt,
  encodeExamPayload,
  evaluateSubmission,
  getTotalExamMarks,
  type ExamQuestion,
  type ExamQuestionType,
  type ExamSubmission,
  type QuestionGradeOverride,
  type ScheduledExam,
} from "@/lib/examPlatform";
import { BluebookTestRunner } from "@/components/test/BluebookTestRunner";

export default function ExamSchedulerTool(_props: ToolWorkspaceProps) {
  const [exams, setExams] = useState<ScheduledExam[]>(DEFAULT_EXAMS);
  const [activeExamId, setActiveExamId] = useState<string>(DEFAULT_EXAMS[0].id);
  const [viewMode, setViewMode] = useState<"library" | "builder" | "exambook">("library");
  const [builderTab, setBuilderTab] = useState<"questions" | "publish" | "submissions">("questions");

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState("");
  const [importCode, setImportCode] = useState("");
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const [selectedSubId, setSelectedSubId] = useState<string | null>(null);
  const [aiMarking, setAiMarking] = useState(false);

  // Load saved exams + handle legacy ?exam=<id> query param
  useEffect(() => {
    const params =
      typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    const sharedExamId = params?.get("exam") || null;

    getKV<ScheduledExam[]>("hg_scheduled_exams", DEFAULT_EXAMS).then(async (saved) => {
      const rawList = Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_EXAMS;
      const normalizeExam = (e: ScheduledExam): ScheduledExam => ({
        ...e,
        subject: e.subject || e.courseCode || "General / Custom",
        resultsReleaseMode: e.resultsReleaseMode || "immediate",
        published: e.published ?? true,
        questions: Array.isArray(e.questions) ? e.questions : [],
        submissions: Array.isArray(e.submissions)
          ? e.submissions.map((s) => ({
              ...s,
              examId: s.examId || e.id,
              studentEmail: s.studentEmail || "",
              manualScore: s.manualScore ?? 0,
              totalScore: s.totalScore ?? s.autoScore ?? 0,
              status: s.status || "auto_graded",
            }))
          : [],
      });
      const list = rawList.map(normalizeExam);
      if (sharedExamId) {
        let match = list.find((e) => e.id === sharedExamId);
        if (!match && db) {
          try {
            const snap = await getDoc(doc(db, "shared_exams", sharedExamId));
            if (snap.exists()) match = snap.data() as ScheduledExam;
          } catch {
            // ignore
          }
        }
        if (match) {
          const merged = list.some((e) => e.id === match!.id) ? list : [match, ...list];
          setExams(merged);
          setActiveExamId(match.id);
          setViewMode("exambook");
          return;
        }
      }
      setExams(list);
      setActiveExamId(list[0].id);
    });
  }, []);

  const persistExams = (next: ScheduledExam[]) => {
    setExams(next);
    setKV("hg_scheduled_exams", next);
  };

  const activeExam = useMemo(
    () => exams.find((e) => e.id === activeExamId) || exams[0],
    [exams, activeExamId]
  );

  const updateActiveExam = (patch: Partial<ScheduledExam>) => {
    if (!activeExam) return;
    const next = exams.map((e) =>
      e.id === activeExam.id ? { ...e, ...patch, updatedAt: Date.now() } : e
    );
    persistExams(next);
  };

  const buildShareUrl = (exam: ScheduledExam): string => {
    if (typeof window === "undefined") return `/test/${exam.id}`;
    const token = encodeExamPayload(exam);
    return `${window.location.origin}/test/${encodeURIComponent(exam.id)}?d=${encodeURIComponent(token)}`;
  };

  const handleCopyShareLink = (exam: ScheduledExam) => {
    const url = buildShareUrl(exam);
    navigator.clipboard?.writeText(url);
    setCopiedId(exam.id);
    setTimeout(() => setCopiedId(null), 2000);
    if (db) {
      setDoc(doc(db, "shared_exams", exam.id), exam).catch(() => {});
    }
  };

  const handleDeviceShare = async (exam: ScheduledExam) => {
    const url = buildShareUrl(exam);
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${exam.title} (${exam.subject || exam.courseCode})`,
          text: `Take "${exam.title}" in Exambook Full-Screen mode (${exam.durationMinutes} min).${
            exam.accessCode ? ` Access Code: ${exam.accessCode}` : ""
          }`,
          url,
        });
        return;
      } catch {
        // fallback to copy
      }
    }
    handleCopyShareLink(exam);
  };

  const handleSendEmailInvites = () => {
    if (!activeExam) return;
    const parsed = emailInput
      .split(/[\s,;]+/)
      .map((s) => s.trim())
      .filter((s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s));
    const unique = Array.from(new Set([...(activeExam.invitedEmails || []), ...parsed]));
    updateActiveExam({ invitedEmails: unique, published: true });

    const url = buildShareUrl({ ...activeExam, published: true });
    const subject = encodeURIComponent(
      `Invitation: ${activeExam.title} (${activeExam.subject || activeExam.courseCode})`
    );
    const body = encodeURIComponent(
      `Hello,\n\nYou have been invited to take "${activeExam.title}" (${activeExam.subject}).\nDuration: ${activeExam.durationMinutes} minutes\n${
        activeExam.accessCode ? `Access Code: ${activeExam.accessCode}\n` : ""
      }\nClick the link below to open the full-screen Exambook testing platform:\n${url}\n\nBest regards,\n${activeExam.instructor}`
    );
    const to = parsed.join(",");
    window.open(`mailto:${encodeURIComponent(to)}?subject=${subject}&body=${body}`, "_blank");
    setEmailInput("");
  };

  const handleCreateExam = () => {
    const newExam: ScheduledExam = {
      id: `exam-${Date.now()}`,
      title: "Untitled Quiz / Assessment",
      subject: "Mathematics",
      courseCode: "QUIZ 101",
      instructor: "Instructor",
      instructions:
        "Answer all questions carefully. Full-screen Exambook Lockdown mode is active throughout the test.",
      durationMinutes: 30,
      startAt: "",
      endAt: "",
      passMarkPct: 50,
      accessCode: "",
      resultsReleaseMode: "immediate",
      requireFullscreen: true,
      blockCopyPaste: true,
      autoSubmitOnTimeout: true,
      published: false,
      invitedEmails: [],
      questions: [
        {
          id: `q-${Date.now()}`,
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
    persistExams([newExam, ...exams]);
    setActiveExamId(newExam.id);
    setViewMode("builder");
    setBuilderTab("questions");
  };

  const handleDeleteExam = (id: string) => {
    if (exams.length <= 1) return;
    const next = exams.filter((e) => e.id !== id);
    persistExams(next);
    if (activeExamId === id) setActiveExamId(next[0].id);
  };

  const handleAddQuestion = (type: ExamQuestionType) => {
    if (!activeExam) return;
    const q: ExamQuestion = {
      id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      type,
      prompt: "Enter question prompt here...",
      marks: type === "essay" ? 5 : 2,
      options:
        type === "mcq" || type === "multiple_select"
          ? ["Option A", "Option B", "Option C", "Option D"]
          : type === "truefalse"
          ? ["True", "False"]
          : undefined,
      correctAnswer: type === "mcq" ? "Option A" : type === "truefalse" ? "True" : "",
      correctAnswers: type === "multiple_select" ? ["Option A"] : undefined,
      numericTolerance: type === "numerical" ? 0 : undefined,
    };
    updateActiveExam({ questions: [...activeExam.questions, q] });
  };

  const handleUpdateQuestion = (qId: string, patch: Partial<ExamQuestion>) => {
    if (!activeExam) return;
    updateActiveExam({
      questions: activeExam.questions.map((q) => (q.id === qId ? { ...q, ...patch } : q)),
    });
  };

  const handleRemoveQuestion = (qId: string) => {
    if (!activeExam) return;
    updateActiveExam({
      questions: activeExam.questions.filter((q) => q.id !== qId),
    });
  };

  const handleSubmissionFromRunner = (sub: ExamSubmission) => {
    if (!activeExam) return;
    updateActiveExam({
      submissions: [sub, ...(activeExam.submissions || [])],
    });
  };

  const handleImportReceipt = () => {
    if (!activeExam || !importCode.trim()) return;
    const decoded = decodeSubmissionReceipt(importCode);
    if (!decoded) {
      setImportStatus("Invalid submission code. Please paste the full HG-SUB-... code.");
      return;
    }
    const alreadyExists = activeExam.submissions.some((s) => s.id === decoded.id);
    if (alreadyExists) {
      setImportStatus("This submission has already been imported.");
      return;
    }
    updateActiveExam({
      submissions: [decoded, ...activeExam.submissions],
    });
    setImportCode("");
    setSelectedSubId(decoded.id);
    setImportStatus(`Imported submission from ${decoded.studentName}.`);
  };

  const selectedSub = useMemo(
    () => activeExam?.submissions.find((s) => s.id === selectedSubId) || null,
    [activeExam, selectedSubId]
  );

  const handleUpdateGrade = (
    subId: string,
    qId: string,
    awardedMarks: number,
    feedback?: string
  ) => {
    if (!activeExam) return;
    const nextSubs = activeExam.submissions.map((sub) => {
      if (sub.id !== subId) return sub;
      const nextGrades: Record<string, QuestionGradeOverride> = {
        ...(sub.questionGrades || {}),
        [qId]: {
          awardedMarks: Math.max(0, awardedMarks),
          feedback: feedback ?? sub.questionGrades?.[qId]?.feedback,
        },
      };
      const evalRes = evaluateSubmission(activeExam, sub.answers, nextGrades);
      return {
        ...sub,
        autoScore: evalRes.autoScore,
        manualScore: evalRes.manualScore,
        totalScore: evalRes.totalScore,
        totalMarks: evalRes.totalMarks,
        questionGrades: nextGrades,
        status: "graded" as const,
      };
    });
    updateActiveExam({ submissions: nextSubs });
  };

  const handleUpdateTeacherFeedback = (subId: string, teacherFeedback: string) => {
    if (!activeExam) return;
    updateActiveExam({
      submissions: activeExam.submissions.map((s) =>
        s.id === subId ? { ...s, teacherFeedback, status: "graded" } : s
      ),
    });
  };

  const handleAiMarkSubjective = async (sub: ExamSubmission) => {
    if (!activeExam) return;
    setAiMarking(true);
    try {
      const nextGrades: Record<string, QuestionGradeOverride> = { ...(sub.questionGrades || {}) };
      for (const q of activeExam.questions) {
        if (q.type === "essay" || (q.type === "short" && !q.correctAnswer?.trim())) {
          const studentAns = (sub.answers[q.id] || "").trim();
          if (!studentAns) {
            nextGrades[q.id] = { awardedMarks: 0, feedback: "No answer provided." };
            continue;
          }
          try {
            const res = await fetch("/api/mark-scripts", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                subject: activeExam.subject || activeExam.title,
                markingScheme: q.markingGuide || q.prompt,
                studentScript: studentAns,
                maxScore: q.marks,
              }),
            });
            if (res.ok) {
              const data = await res.json();
              if (typeof data.score === "number") {
                nextGrades[q.id] = {
                  awardedMarks: Math.min(q.marks, Math.max(0, data.score)),
                  feedback: data.feedback || "AI-assisted grade",
                };
                continue;
              }
            }
          } catch {
            // fallback to rubric keyword heuristic below
          }
          const rubricWords = (q.markingGuide || q.prompt)
            .toLowerCase()
            .split(/\W+/)
            .filter((w) => w.length > 4);
          const ansLower = studentAns.toLowerCase();
          const hits = rubricWords.filter((w) => ansLower.includes(w)).length;
          const ratio = rubricWords.length > 0 ? Math.min(1, hits / Math.min(5, rubricWords.length)) : 0.6;
          nextGrades[q.id] = {
            awardedMarks: Math.round(ratio * q.marks * 2) / 2,
            feedback: "Suggested score based on rubric keyword coverage (review recommended).",
          };
        }
      }
      const evalRes = evaluateSubmission(activeExam, sub.answers, nextGrades);
      updateActiveExam({
        submissions: activeExam.submissions.map((s) =>
          s.id === sub.id
            ? {
                ...s,
                autoScore: evalRes.autoScore,
                manualScore: evalRes.manualScore,
                totalScore: evalRes.totalScore,
                totalMarks: evalRes.totalMarks,
                questionGrades: nextGrades,
                status: "graded",
              }
            : s
        ),
      });
    } finally {
      setAiMarking(false);
    }
  };

  const handleSendIndividualReport = (sub: ExamSubmission) => {
    if (!activeExam) return;
    const pct = sub.totalMarks > 0 ? Math.round((sub.totalScore / sub.totalMarks) * 100) : 0;
    const pass = pct >= activeExam.passMarkPct ? "PASSED" : "BELOW PASS MARK";
    const breakdown = activeExam.questions
      .map((q, i) => {
        const g = sub.questionGrades?.[q.id];
        return `Q${i + 1} (${g?.awardedMarks ?? 0}/${q.marks}): ${q.prompt}\n   Your Answer: ${
          sub.answers[q.id] || "(No answer)"
        }${g?.feedback ? `\n   Remark: ${g.feedback}` : ""}`;
      })
      .join("\n\n");

    const subject = encodeURIComponent(`Assessment Report: ${activeExam.title} — ${sub.studentName}`);
    const body = encodeURIComponent(
      `Hello ${sub.studentName},\n\nHere is your official report for "${activeExam.title}" (${activeExam.subject}):\n\nTotal Score: ${sub.totalScore} / ${sub.totalMarks} (${pct}% — ${pass})\nTime Used: ${Math.floor(sub.durationUsedSec / 60)}m ${sub.durationUsedSec % 60}s\nIntegrity Alerts: ${sub.violations}\n${
        sub.teacherFeedback ? `Instructor Feedback: ${sub.teacherFeedback}\n` : ""
      }\n--- Question Breakdown ---\n${breakdown}\n\nBest regards,\n${activeExam.instructor}`
    );
    window.open(
      `mailto:${encodeURIComponent(sub.studentEmail || "")}?subject=${subject}&body=${body}`,
      "_blank"
    );
    updateActiveExam({
      submissions: activeExam.submissions.map((s) =>
        s.id === sub.id ? { ...s, reportSentAt: Date.now() } : s
      ),
    });
  };

  const handleSendBulkEmailReports = () => {
    if (!activeExam || activeExam.submissions.length === 0) return;
    const emails = activeExam.submissions
      .map((s) => s.studentEmail)
      .filter((e) => e && e.includes("@"));
    const summaryRows = activeExam.submissions
      .map((s) => {
        const pct = s.totalMarks > 0 ? Math.round((s.totalScore / s.totalMarks) * 100) : 0;
        return `- ${s.studentName} (${s.studentId}): ${s.totalScore}/${s.totalMarks} (${pct}%) | Alerts: ${s.violations}`;
      })
      .join("\n");

    const subject = encodeURIComponent(`Results Released: ${activeExam.title} (${activeExam.courseCode})`);
    const body = encodeURIComponent(
      `Hello Class,\n\nResults for "${activeExam.title}" (${activeExam.subject}) have been finalized.\n\nSummary:\n${summaryRows}\n\nBest regards,\n${activeExam.instructor}`
    );
    window.open(
      `mailto:?bcc=${encodeURIComponent(emails.join(","))}&subject=${subject}&body=${body}`,
      "_blank"
    );
    updateActiveExam({
      submissions: activeExam.submissions.map((s) => ({ ...s, reportSentAt: Date.now() })),
    });
  };

  const handleExportCsv = () => {
    if (!activeExam) return;
    const header = [
      "Student Name",
      "Email",
      "Student ID",
      "Submitted At",
      "Duration (s)",
      "Auto Score",
      "Manual Score",
      "Total Score",
      "Total Marks",
      "Percentage",
      "Result",
      "Violations",
      "Status",
    ];
    const rows = activeExam.submissions.map((s) => {
      const pct = s.totalMarks > 0 ? Math.round((s.totalScore / s.totalMarks) * 100) : 0;
      return [
        `"${s.studentName.replace(/"/g, '""')}"`,
        `"${(s.studentEmail || "").replace(/"/g, '""')}"`,
        `"${s.studentId.replace(/"/g, '""')}"`,
        `"${new Date(s.submittedAt).toLocaleString()}"`,
        s.durationUsedSec,
        s.autoScore,
        s.manualScore,
        s.totalScore,
        s.totalMarks,
        `${pct}%`,
        pct >= activeExam.passMarkPct ? "PASS" : "FAIL",
        s.violations,
        s.status,
      ].join(",");
    });
    const csv = [header.join(","), ...rows].join("\n");
    downloadBlob(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
      `${activeExam.courseCode.replace(/\s+/g, "_")}_mark_sheet.csv`
    );
  };

  const handlePrintBulkReports = () => {
    if (!activeExam || activeExam.submissions.length === 0) return;
    const win = window.open("", "_blank", "width=900,height=700");
    if (!win) return;
    const cards = activeExam.submissions
      .map((s) => {
        const pct = s.totalMarks > 0 ? Math.round((s.totalScore / s.totalMarks) * 100) : 0;
        const pass = pct >= activeExam.passMarkPct ? "PASSED" : "BELOW PASS MARK";
        return `
          <div style="border:1px solid #cbd5e1;border-radius:12px;padding:20px;margin-bottom:20px;page-break-inside:avoid;">
            <h2 style="margin:0 0 4px 0;font-size:18px;">${activeExam.title} — Official Report Card</h2>
            <p style="margin:0 0 12px 0;color:#475569;font-size:13px;">${activeExam.subject} · ${activeExam.courseCode} · Instructor: ${activeExam.instructor}</p>
            <p style="margin:4px 0;font-size:14px;"><strong>Candidate:</strong> ${s.studentName} (${s.studentId}) · ${s.studentEmail || "No email"}</p>
            <p style="margin:4px 0;font-size:14px;"><strong>Score:</strong> ${s.totalScore} / ${s.totalMarks} (${pct}%) — <strong>${pass}</strong></p>
            <p style="margin:4px 0;font-size:13px;color:#475569;"><strong>Time Used:</strong> ${Math.floor(s.durationUsedSec / 60)}m ${s.durationUsedSec % 60}s · <strong>Integrity Alerts:</strong> ${s.violations}</p>
            ${s.teacherFeedback ? `<p style="margin:8px 0 0 0;font-size:13px;background:#f8fafc;padding:8px;border-radius:6px;"><strong>Feedback:</strong> ${s.teacherFeedback}</p>` : ""}
          </div>
        `;
      })
      .join("");
    win.document.write(`<html><head><title>${activeExam.title} - Reports</title></head><body style="font-family:system-ui,sans-serif;padding:24px;">${cards}</body></html>`);
    win.document.close();
    win.print();
  };

  const cohortStats = useMemo(() => {
    const subs = activeExam?.submissions || [];
    if (subs.length === 0) return { avgPct: 0, highPct: 0, passRate: 0, totalAlerts: 0 };
    const pcts = subs.map((s) =>
      s.totalMarks > 0 ? Math.round(((s.totalScore ?? s.autoScore ?? 0) / s.totalMarks) * 100) : 0
    );
    const avgPct = Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length);
    const highPct = Math.max(...pcts);
    const passed = pcts.filter((p) => p >= (activeExam?.passMarkPct ?? 50)).length;
    const passRate = Math.round((passed / pcts.length) * 100);
    const totalAlerts = subs.reduce((a, s) => a + (s.violations || 0), 0);
    return { avgPct, highPct, passRate, totalAlerts };
  }, [activeExam]);

  if (viewMode === "exambook" && activeExam) {
    return (
      <BluebookTestRunner
        exam={activeExam}
        onSubmitExam={handleSubmissionFromRunner}
        onExit={() => setViewMode("library")}
      />
    );
  }

  return (
    <div className="h-full overflow-y-auto overscroll-contain">
      <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-6 pb-12">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 dark:border-gray-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 uppercase tracking-wider">
            <Lock className="w-3.5 h-3.5" />
            <span>Exambook Quiz &amp; Exam Platform</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold mt-0.5">
            Exam Scheduler, Testing &amp; Grading Studio
          </h1>
          <p className="text-xs sm:text-sm text-gray-500">
            Build multi-subject quizzes, share full-screen distraction-free links (`/test/...`),
            auto-mark &amp; AI-grade scripts, and send individual or bulk reports.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode("library")}
            className={cn(
              "px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer",
              viewMode === "library"
                ? "bg-gray-900 text-white border-gray-900 dark:bg-white dark:text-gray-900"
                : "border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
            )}
          >
            All Quizzes ({exams.length})
          </button>
          <button
            type="button"
            onClick={handleCreateExam}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Quiz / Exam
          </button>
        </div>
      </div>

      {/* LIBRARY VIEW */}
      {viewMode === "library" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {exams.map((exam) => {
            const totalMarks = getTotalExamMarks(exam.questions);
            return (
              <div
                key={exam.id}
                className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 flex flex-col justify-between gap-4 shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 text-[11px] font-semibold">
                      {exam.subject || exam.courseCode}
                    </span>
                    <span className="text-[11px] font-medium text-gray-500">
                      {exam.durationMinutes} min · {exam.questions.length} Qs · {totalMarks} marks
                    </span>
                  </div>
                  <h3 className="font-bold text-base">{exam.title}</h3>
                  <p className="text-xs text-gray-500 mt-1">
                    {exam.courseCode} · {exam.instructor} · {exam.submissions.length} submission
                    {exam.submissions.length === 1 ? "" : "s"}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveExamId(exam.id);
                      setViewMode("builder");
                      setBuilderTab("questions");
                    }}
                    className="px-3 py-1.5 rounded-lg bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-xs font-semibold cursor-pointer"
                  >
                    Edit &amp; Grade
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveExamId(exam.id);
                      setViewMode("exambook");
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Preview Exambook
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyShareLink(exam)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-xs font-semibold cursor-pointer"
                  >
                    {copiedId === exam.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Share2 className="w-3.5 h-3.5" />
                    )}
                    {copiedId === exam.id ? "Link Copied!" : "Copy Test Link"}
                  </button>
                  {exams.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteExam(exam.id)}
                      title="Delete quiz"
                      className="ml-auto p-1.5 rounded-lg text-gray-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* BUILDER VIEW */}
      {viewMode === "builder" && activeExam && (
        <div className="space-y-5">
          {/* Sub-navigation tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-xl">
              {(
                [
                  { id: "questions", label: `1. Questions (${activeExam.questions.length})` },
                  { id: "publish", label: "2. Publish & Share Link" },
                  {
                    id: "submissions",
                    label: `3. Submissions & Reports (${activeExam.submissions.length})`,
                  },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setBuilderTab(t.id)}
                  className={cn(
                    "px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer",
                    builderTab === t.id
                      ? "bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm"
                      : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setViewMode("exambook")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              Test in Full-Screen Exambook
            </button>
          </div>

          {/* TAB 1: QUESTIONS & SUBJECT */}
          {builderTab === "questions" && (
            <div className="space-y-5">
              <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Quiz / Exam Title
                  </label>
                  <input
                    type="text"
                    value={activeExam.title}
                    onChange={(e) => updateActiveExam({ title: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-3 py-2 text-sm font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Subject</label>
                  <select
                    value={
                      SUBJECT_PRESETS.includes(activeExam.subject)
                        ? activeExam.subject
                        : "General / Custom"
                    }
                    onChange={(e) => updateActiveExam({ subject: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-3 py-2 text-sm"
                  >
                    {SUBJECT_PRESETS.map((subj) => (
                      <option key={subj} value={subj}>
                        {subj}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Course / Class Code
                  </label>
                  <input
                    type="text"
                    value={activeExam.courseCode}
                    onChange={(e) => updateActiveExam({ courseCode: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Instructor Name
                  </label>
                  <input
                    type="text"
                    value={activeExam.instructor}
                    onChange={(e) => updateActiveExam({ instructor: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Candidate Instructions
                  </label>
                  <input
                    type="text"
                    value={activeExam.instructions}
                    onChange={(e) => updateActiveExam({ instructions: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {/* Add Question Bar */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-gray-500 mr-1">Add Question:</span>
                {(Object.keys(QUESTION_TYPE_LABELS) as ExamQuestionType[]).map((qt) => (
                  <button
                    key={qt}
                    type="button"
                    onClick={() => handleAddQuestion(qt)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-xs font-medium cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-blue-600" />
                    {QUESTION_TYPE_LABELS[qt]}
                  </button>
                ))}
              </div>

              {/* Questions List */}
              <div className="space-y-4">
                {activeExam.questions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-gray-900 text-white text-xs font-bold">
                          Q{idx + 1}
                        </span>
                        <span className="text-xs font-semibold text-blue-600">
                          {QUESTION_TYPE_LABELS[q.type]}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="text-xs text-gray-500">Marks:</label>
                        <input
                          type="number"
                          min={1}
                          value={q.marks}
                          onChange={(e) =>
                            handleUpdateQuestion(q.id, { marks: Math.max(1, Number(e.target.value)) })
                          }
                          className="w-16 rounded-lg border border-gray-200 dark:border-gray-700 px-2 py-1 text-xs font-semibold text-center"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveQuestion(q.id)}
                          className="p-1 text-gray-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <textarea
                      rows={2}
                      value={q.prompt}
                      onChange={(e) => handleUpdateQuestion(q.id, { prompt: e.target.value })}
                      className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-3 py-2 text-sm font-medium"
                    />

                    {(q.type === "mcq" || q.type === "multiple_select") && (
                      <div className="space-y-2">
                        <div className="text-[11px] font-semibold text-gray-500">
                          Options (select correct answer{q.type === "multiple_select" ? "s" : ""}):
                        </div>
                        {(q.options || []).map((opt, oIdx) => {
                          const isCorrect =
                            q.type === "mcq"
                              ? q.correctAnswer === opt
                              : (q.correctAnswers || []).includes(opt);
                          return (
                            <div key={oIdx} className="flex items-center gap-2">
                              <input
                                type={q.type === "mcq" ? "radio" : "checkbox"}
                                name={`correct-${q.id}`}
                                checked={isCorrect}
                                onChange={() => {
                                  if (q.type === "mcq") {
                                    handleUpdateQuestion(q.id, { correctAnswer: opt });
                                  } else {
                                    const curr = q.correctAnswers || [];
                                    const next = curr.includes(opt)
                                      ? curr.filter((c) => c !== opt)
                                      : [...curr, opt];
                                    handleUpdateQuestion(q.id, { correctAnswers: next });
                                  }
                                }}
                              />
                              <input
                                type="text"
                                value={opt}
                                onChange={(e) => {
                                  const nextOpts = [...(q.options || [])];
                                  nextOpts[oIdx] = e.target.value;
                                  handleUpdateQuestion(q.id, { options: nextOpts });
                                }}
                                className="flex-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-transparent px-3 py-1.5 text-xs"
                              />
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {q.type === "truefalse" && (
                      <div className="flex items-center gap-3 text-xs">
                        <span className="font-semibold text-gray-500">Correct Answer:</span>
                        {["True", "False"].map((val) => (
                          <label key={val} className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="radio"
                              name={`tf-${q.id}`}
                              checked={q.correctAnswer === val}
                              onChange={() => handleUpdateQuestion(q.id, { correctAnswer: val })}
                            />
                            {val}
                          </label>
                        ))}
                      </div>
                    )}

                    {(q.type === "short" || q.type === "fill_blank") && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                            Expected Exact Answer (for Auto-Mark, optional for Short Answer)
                          </label>
                          <input
                            type="text"
                            value={q.correctAnswer || ""}
                            onChange={(e) =>
                              handleUpdateQuestion(q.id, { correctAnswer: e.target.value })
                            }
                            placeholder="Exact expected text..."
                            className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-transparent px-3 py-1.5 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                            Marking Guide / Rubric
                          </label>
                          <input
                            type="text"
                            value={q.markingGuide || ""}
                            onChange={(e) =>
                              handleUpdateQuestion(q.id, { markingGuide: e.target.value })
                            }
                            placeholder="Key points for manual/AI grading..."
                            className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-transparent px-3 py-1.5 text-xs"
                          />
                        </div>
                      </div>
                    )}

                    {q.type === "numerical" && (
                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                            Exact Value
                          </label>
                          <input
                            type="number"
                            step="any"
                            value={q.correctAnswer || ""}
                            onChange={(e) =>
                              handleUpdateQuestion(q.id, { correctAnswer: e.target.value })
                            }
                            className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-transparent px-3 py-1.5 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                            ± Tolerance
                          </label>
                          <input
                            type="number"
                            step="any"
                            value={q.numericTolerance ?? 0}
                            onChange={(e) =>
                              handleUpdateQuestion(q.id, {
                                numericTolerance: Number(e.target.value) || 0,
                              })
                            }
                            className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-transparent px-3 py-1.5 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                            Unit (e.g. Ω, m/s)
                          </label>
                          <input
                            type="text"
                            value={q.unit || ""}
                            onChange={(e) => handleUpdateQuestion(q.id, { unit: e.target.value })}
                            className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-transparent px-3 py-1.5 text-xs"
                          />
                        </div>
                      </div>
                    )}

                    {q.type === "essay" && (
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                          Essay Marking Scheme / Rubric (used for Manual &amp; AI Auto-Mark)
                        </label>
                        <input
                          type="text"
                          value={q.markingGuide || ""}
                          onChange={(e) =>
                            handleUpdateQuestion(q.id, { markingGuide: e.target.value })
                          }
                          placeholder="Describe key points and mark allocation..."
                          className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-transparent px-3 py-1.5 text-xs"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2: PUBLISH & SHARE */}
          {builderTab === "publish" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Settings */}
              <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
                <h3 className="font-bold text-sm flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                  Exam Timing, Access &amp; Exambook Lockdown
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Duration (minutes)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={activeExam.durationMinutes}
                      onChange={(e) =>
                        updateActiveExam({ durationMinutes: Math.max(1, Number(e.target.value)) })
                      }
                      className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Pass Mark (%)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={activeExam.passMarkPct}
                      onChange={(e) =>
                        updateActiveExam({
                          passMarkPct: Math.min(100, Math.max(1, Number(e.target.value))),
                        })
                      }
                      className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Optional Access Code
                    </label>
                    <input
                      type="text"
                      value={activeExam.accessCode || ""}
                      onChange={(e) => updateActiveExam({ accessCode: e.target.value })}
                      placeholder="Leave blank for open entry"
                      className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Results Release
                    </label>
                    <select
                      value={activeExam.resultsReleaseMode}
                      onChange={(e) =>
                        updateActiveExam({
                          resultsReleaseMode: e.target.value as "immediate" | "manual",
                        })
                      }
                      className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-3 py-2 text-sm"
                    >
                      <option value="immediate">Immediate (Objective Auto-Score)</option>
                      <option value="manual">Manual (Hold until Teacher Releases)</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  {[
                    {
                      key: "requireFullscreen" as const,
                      label: "Enforce Full-Screen Exambook Lockdown (alert on exit/tab switch)",
                    },
                    {
                      key: "blockCopyPaste" as const,
                      label: "Block Copy, Paste & Right-Click during test",
                    },
                    {
                      key: "autoSubmitOnTimeout" as const,
                      label: "Auto-Submit test when countdown reaches 00:00",
                    },
                  ].map((item) => (
                    <label key={item.key} className="flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={activeExam[item.key]}
                        onChange={(e) => updateActiveExam({ [item.key]: e.target.checked })}
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Publish & Share */}
              <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
                <h3 className="font-bold text-sm flex items-center gap-2">
                  <Share2 className="w-4 h-4 text-emerald-600" />
                  Publish &amp; Send Full-Screen Test Link
                </h3>
                <p className="text-xs text-gray-500">
                  Anyone who opens this link enters the distraction-free{" "}
                  <code>/test/{activeExam.id}</code> Exambook testing platform directly—with all
                  other Toolx menus removed.
                </p>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      updateActiveExam({ published: true });
                      handleCopyShareLink({ ...activeExam, published: true });
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    {copiedId === activeExam.id ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedId === activeExam.id ? "Test Link Copied!" : "Publish & Copy Link"}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeviceShare(activeExam)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-xs font-semibold cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    Device Share
                  </button>

                  <a
                    href={buildShareUrl(activeExam)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-xs font-semibold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open Test Page
                  </a>
                </div>

                <div className="pt-3 border-t border-gray-100 dark:border-gray-800 space-y-2">
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300">
                    Send Test Invites to Student Emails
                  </label>
                  <textarea
                    rows={3}
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="student1@school.edu.gh, student2@school.edu.gh"
                    className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleSendEmailInvites}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    Send Email Invites
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: SUBMISSIONS, GRADING & BULK REPORTS */}
          {builderTab === "submissions" && (
            <div className="space-y-5">
              {/* Cohort Analytics + Bulk Actions */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5">
                  <div className="text-[11px] text-gray-500">Submissions</div>
                  <div className="text-xl font-bold">{activeExam.submissions.length}</div>
                </div>
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5">
                  <div className="text-[11px] text-gray-500">Cohort Average</div>
                  <div className="text-xl font-bold text-blue-600">{cohortStats.avgPct}%</div>
                </div>
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5">
                  <div className="text-[11px] text-gray-500">Pass Rate</div>
                  <div className="text-xl font-bold text-emerald-600">{cohortStats.passRate}%</div>
                </div>
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5">
                  <div className="text-[11px] text-gray-500">Integrity Alerts</div>
                  <div className="text-xl font-bold text-amber-600">{cohortStats.totalAlerts}</div>
                </div>
              </div>

              {/* Bulk Report Bar + Cross-Device Import */}
              <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={activeExam.submissions.length === 0}
                    onClick={handleSendBulkEmailReports}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Send Bulk Email Reports
                  </button>
                  <button
                    type="button"
                    disabled={activeExam.submissions.length === 0}
                    onClick={handleExportCsv}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-40 text-xs font-semibold cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    Export Class CSV
                  </button>
                  <button
                    type="button"
                    disabled={activeExam.submissions.length === 0}
                    onClick={handlePrintBulkReports}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-40 text-xs font-semibold cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print Bulk Report Cards
                  </button>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <input
                    type="text"
                    value={importCode}
                    onChange={(e) => setImportCode(e.target.value)}
                    placeholder="Paste student HG-SUB-... receipt code"
                    className="flex-1 sm:w-64 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleImportReceipt}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-xs font-semibold cursor-pointer"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" />
                    Import
                  </button>
                </div>
                {importStatus && (
                  <div className="w-full text-xs text-blue-600 font-medium">{importStatus}</div>
                )}
              </div>

              {/* Submissions List + Grading Studio */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    Candidates ({activeExam.submissions.length})
                  </h4>
                  {activeExam.submissions.length === 0 ? (
                    <p className="text-xs text-gray-500 py-6 text-center">
                      No submissions yet. Share your test link to collect responses.
                    </p>
                  ) : (
                    activeExam.submissions.map((sub) => {
                      const pct =
                        sub.totalMarks > 0
                          ? Math.round((sub.totalScore / sub.totalMarks) * 100)
                          : 0;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => setSelectedSubId(sub.id)}
                          className={cn(
                            "w-full text-left p-3 rounded-xl border transition-colors cursor-pointer",
                            selectedSubId === sub.id
                              ? "border-blue-600 bg-blue-50/70 dark:bg-blue-950/30"
                              : "border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-xs truncate">
                              {sub.studentName}
                            </span>
                            <span className="text-xs font-bold text-blue-600">{pct}%</span>
                          </div>
                          <div className="text-[11px] text-gray-500 mt-0.5 flex justify-between">
                            <span>{sub.studentId}</span>
                            <span>
                              {sub.status === "pending_review" ? "Needs Review" : "Graded"}
                            </span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                {/* Selected Candidate Grading Studio */}
                <div className="lg:col-span-2 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5">
                  {!selectedSub ? (
                    <div className="text-center py-12 text-xs text-gray-500">
                      <Award className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                      Select a candidate on the left to inspect answers, auto-mark/grade scripts,
                      and send their report.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-100 dark:border-gray-800">
                        <div>
                          <h4 className="font-bold text-base">{selectedSub.studentName}</h4>
                          <p className="text-xs text-gray-500">
                            {selectedSub.studentEmail} · ID: {selectedSub.studentId} · Score:{" "}
                            <strong>
                              {selectedSub.totalScore}/{selectedSub.totalMarks}
                            </strong>{" "}
                            · Alerts: {selectedSub.violations}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={aiMarking}
                            onClick={() => handleAiMarkSubjective(selectedSub)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold cursor-pointer"
                          >
                            <Award className="w-3.5 h-3.5" />
                            {aiMarking ? "Marking..." : "AI Auto-Mark Written"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSendIndividualReport(selectedSub)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                          >
                            <Mail className="w-3.5 h-3.5" />
                            Send Report
                          </button>
                        </div>
                      </div>

                      <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                        {activeExam.questions.map((q, idx) => {
                          const g = selectedSub.questionGrades?.[q.id];
                          return (
                            <div
                              key={q.id}
                              className="rounded-xl border border-gray-200 dark:border-gray-800 p-3.5 space-y-2"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold">
                                  Q{idx + 1}. {q.prompt}
                                </span>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <input
                                    type="number"
                                    min={0}
                                    max={q.marks}
                                    step={0.5}
                                    value={g?.awardedMarks ?? 0}
                                    onChange={(e) =>
                                      handleUpdateGrade(
                                        selectedSub.id,
                                        q.id,
                                        Number(e.target.value)
                                      )
                                    }
                                    className="w-14 rounded-lg border border-gray-200 dark:border-gray-700 px-2 py-1 text-xs font-bold text-center"
                                  />
                                  <span className="text-xs text-gray-500">/ {q.marks}</span>
                                </div>
                              </div>
                              <div className="text-xs bg-gray-50 dark:bg-gray-800/60 rounded-lg p-2.5">
                                <span className="font-semibold text-gray-500">Answer: </span>
                                {selectedSub.answers[q.id] || (
                                  <span className="italic text-gray-400">No answer</span>
                                )}
                              </div>
                              {g?.feedback && (
                                <div className="text-[11px] text-purple-700 dark:text-purple-300">
                                  Remark: {g.feedback}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">
                          Overall Instructor Feedback
                        </label>
                        <textarea
                          rows={2}
                          value={selectedSub.teacherFeedback || ""}
                          onChange={(e) =>
                            handleUpdateTeacherFeedback(selectedSub.id, e.target.value)
                          }
                          placeholder="Write overall remarks to include in the student's report..."
                          className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-3 py-2 text-xs"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
      </div>
    </div>
  );
}
