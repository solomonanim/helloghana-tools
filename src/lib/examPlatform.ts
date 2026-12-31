export type ExamQuestionType =
  | "mcq"
  | "multiple_select"
  | "truefalse"
  | "short"
  | "fill_blank"
  | "numerical"
  | "essay";

export interface ExamQuestion {
  id: string;
  type: ExamQuestionType;
  prompt: string;
  marks: number;
  options?: string[];
  correctAnswer?: string;
  correctAnswers?: string[]; // for multiple_select
  numericTolerance?: number; // for numerical
  unit?: string; // for numerical
  markingGuide?: string; // rubric for manual / AI grading
}

export interface QuestionGradeOverride {
  awardedMarks: number;
  feedback?: string;
}

export interface ExamSubmission {
  id: string;
  examId: string;
  studentName: string;
  studentEmail: string;
  studentId: string;
  submittedAt: number;
  durationUsedSec: number;
  autoScore: number;
  maxAutoScore: number;
  manualScore: number;
  totalScore: number;
  totalMarks: number;
  status: "auto_graded" | "pending_review" | "graded";
  violations: number;
  violationLog: string[];
  answers: Record<string, string>;
  questionGrades?: Record<string, QuestionGradeOverride>;
  teacherFeedback?: string;
  reportSentAt?: number;
}

export interface ScheduledExam {
  id: string;
  title: string;
  subject: string;
  courseCode: string;
  instructor: string;
  instructions: string;
  durationMinutes: number;
  startAt: string;
  endAt: string;
  passMarkPct: number;
  accessCode?: string;
  resultsReleaseMode: "immediate" | "manual";
  requireFullscreen: boolean;
  blockCopyPaste: boolean;
  autoSubmitOnTimeout: boolean;
  published: boolean;
  invitedEmails?: string[];
  questions: ExamQuestion[];
  submissions: ExamSubmission[];
  updatedAt: number;
}

export const SUBJECT_PRESETS = [
  "Mathematics",
  "Integrated Science",
  "English Language",
  "Social Studies",
  "Computer Science / ICT",
  "Physics",
  "Chemistry",
  "Biology",
  "Economics",
  "Business & Accounting",
  "General / Custom",
];

export const QUESTION_TYPE_LABELS: Record<ExamQuestionType, string> = {
  mcq: "Multiple Choice (MCQ)",
  multiple_select: "Multiple Select",
  truefalse: "True / False",
  short: "Short Answer",
  fill_blank: "Fill in the Blank",
  numerical: "Numerical (± Tolerance)",
  essay: "Essay / Long Answer",
};

export function isObjectiveQuestion(type: ExamQuestionType): boolean {
  return (
    type === "mcq" ||
    type === "multiple_select" ||
    type === "truefalse" ||
    type === "fill_blank" ||
    type === "numerical"
  );
}

export function getTotalExamMarks(questions: ExamQuestion[]): number {
  return questions.reduce((sum, q) => sum + Math.max(0, q.marks || 0), 0);
}

/**
 * Auto-marks objective questions (and exact-match short answers when correctAnswer is set).
 * Subjective questions (essay, or short answers without a key) are flagged for manual/AI review.
 */
export function evaluateSubmission(
  exam: ScheduledExam,
  answers: Record<string, string>,
  existingGrades?: Record<string, QuestionGradeOverride>
): {
  autoScore: number;
  maxAutoScore: number;
  manualScore: number;
  totalScore: number;
  totalMarks: number;
  needsManualReview: boolean;
  questionGrades: Record<string, QuestionGradeOverride>;
} {
  let autoScore = 0;
  let maxAutoScore = 0;
  let manualScore = 0;
  let needsManualReview = false;
  const questionGrades: Record<string, QuestionGradeOverride> = {
    ...(existingGrades || {}),
  };

  for (const q of exam.questions) {
    const rawAns = (answers[q.id] || "").trim();
    const override = existingGrades?.[q.id];

    if (override !== undefined) {
      if (isObjectiveQuestion(q.type) || (q.type === "short" && q.correctAnswer?.trim())) {
        maxAutoScore += q.marks;
        autoScore += override.awardedMarks;
      } else {
        manualScore += override.awardedMarks;
      }
      continue;
    }

    if (q.type === "mcq" || q.type === "truefalse") {
      maxAutoScore += q.marks;
      const isCorrect =
        !!q.correctAnswer &&
        rawAns.toLowerCase() === q.correctAnswer.trim().toLowerCase();
      const awarded = isCorrect ? q.marks : 0;
      autoScore += awarded;
      questionGrades[q.id] = { awardedMarks: awarded };
    } else if (q.type === "multiple_select") {
      maxAutoScore += q.marks;
      const expected = (q.correctAnswers || []).map((s) => s.trim().toLowerCase());
      let selected: string[] = [];
      try {
        const parsed = JSON.parse(rawAns || "[]");
        if (Array.isArray(parsed)) selected = parsed.map((s) => String(s).trim().toLowerCase());
      } catch {
        selected = rawAns
          ? rawAns.split(",").map((s) => s.trim().toLowerCase())
          : [];
      }
      let awarded = 0;
      if (expected.length > 0 && selected.length > 0) {
        const correctHits = selected.filter((s) => expected.includes(s)).length;
        const wrongHits = selected.filter((s) => !expected.includes(s)).length;
        const ratio = Math.max(0, (correctHits - wrongHits) / expected.length);
        awarded = Math.round(ratio * q.marks * 100) / 100;
      }
      autoScore += awarded;
      questionGrades[q.id] = { awardedMarks: awarded };
    } else if (q.type === "fill_blank") {
      maxAutoScore += q.marks;
      const expected = (q.correctAnswer || "").trim().toLowerCase();
      const awarded = expected && rawAns.toLowerCase() === expected ? q.marks : 0;
      autoScore += awarded;
      questionGrades[q.id] = { awardedMarks: awarded };
    } else if (q.type === "numerical") {
      maxAutoScore += q.marks;
      const expectedNum = Number(q.correctAnswer);
      const userNum = Number(rawAns);
      const tol = Math.abs(q.numericTolerance ?? 0);
      const awarded =
        rawAns !== "" &&
        !Number.isNaN(expectedNum) &&
        !Number.isNaN(userNum) &&
        Math.abs(userNum - expectedNum) <= tol
          ? q.marks
          : 0;
      autoScore += awarded;
      questionGrades[q.id] = { awardedMarks: awarded };
    } else if (q.type === "short" && q.correctAnswer?.trim()) {
      maxAutoScore += q.marks;
      const awarded =
        rawAns.toLowerCase() === q.correctAnswer.trim().toLowerCase() ? q.marks : 0;
      autoScore += awarded;
      questionGrades[q.id] = { awardedMarks: awarded };
    } else {
      needsManualReview = true;
      questionGrades[q.id] = { awardedMarks: 0 };
    }
  }

  const totalMarks = getTotalExamMarks(exam.questions);
  const totalScore = Math.round((autoScore + manualScore) * 100) / 100;
  return {
    autoScore: Math.round(autoScore * 100) / 100,
    maxAutoScore,
    manualScore: Math.round(manualScore * 100) / 100,
    totalScore,
    totalMarks,
    needsManualReview,
    questionGrades,
  };
}

/**
 * Encodes an exam (without existing submissions) into a URL-safe base64 string
 * so shared links work across devices even when cloud sync is disabled.
 */
export function encodeExamPayload(exam: ScheduledExam): string {
  const shareable: Omit<ScheduledExam, "submissions"> & { submissions: [] } = {
    ...exam,
    submissions: [],
  };
  const json = JSON.stringify(shareable);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeExamPayload(token: string): ScheduledExam | null {
  try {
    const padded = token.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((token.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as ScheduledExam;
    if (!parsed || !parsed.id || !Array.isArray(parsed.questions)) return null;
    return { ...parsed, submissions: parsed.submissions || [] };
  } catch {
    return null;
  }
}

export function encodeSubmissionReceipt(sub: ExamSubmission): string {
  const json = JSON.stringify(sub);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return "HG-SUB-" + btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeSubmissionReceipt(code: string): ExamSubmission | null {
  try {
    const clean = code.trim().replace(/^HG-SUB-/, "");
    const padded = clean.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((clean.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as ExamSubmission;
    if (!parsed || !parsed.id || !parsed.examId || !parsed.studentName) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function formatCountdown(sec: number): string {
  const s = Math.max(0, sec);
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

export const DEFAULT_EXAMS: ScheduledExam[] = [
  {
    id: "exam-wassce-core",
    title: "SHS 3 Core Mathematics & Science Mock",
    subject: "Mathematics",
    courseCode: "MATH 301 · MOCK",
    instructor: "Mr. Kwame Boateng",
    instructions:
      "Answer all questions. Once you start, your screen enters Full-Screen Exambook Lockdown mode. Switching tabs, exiting full-screen, or copying text will pause the exam and log a violation.",
    durationMinutes: 45,
    startAt: "",
    endAt: "",
    passMarkPct: 50,
    accessCode: "",
    resultsReleaseMode: "immediate",
    requireFullscreen: true,
    blockCopyPaste: true,
    autoSubmitOnTimeout: true,
    published: true,
    invitedEmails: [],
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
        prompt:
          "Which organelle is responsible for cellular respiration (ATP synthesis) in eukaryotic cells?",
        marks: 2,
        options: ["Ribosome", "Mitochondrion", "Golgi apparatus", "Chloroplast"],
        correctAnswer: "Mitochondrion",
      },
      {
        id: "eq-3",
        type: "truefalse",
        prompt:
          "True or False: In Ghana, the Bank of Ghana is the sole authority mandated to issue the Ghana Cedi.",
        marks: 1,
        options: ["True", "False"],
        correctAnswer: "True",
      },
      {
        id: "eq-4",
        type: "numerical",
        prompt:
          "Calculate the resistance R (in Ohms) if a circuit has voltage V = 12V and current I = 2.5A.",
        marks: 3,
        correctAnswer: "4.8",
        numericTolerance: 0.1,
        unit: "Ω",
        markingGuide: "Use R = V / I = 12 / 2.5 = 4.8 Ω",
      },
      {
        id: "eq-5",
        type: "essay",
        prompt:
          "Briefly explain two ways digital tools can improve agricultural productivity for smallholder farmers in Ghana.",
        marks: 5,
        markingGuide:
          "Award 2.5 marks each for two clear, relevant examples (e.g., weather forecasting/SMS alerts, mobile money market access, precision irrigation, crop disease detection).",
      },
    ],
    submissions: [
      {
        id: "sub-sample-1",
        examId: "exam-wassce-core",
        studentName: "Abena Mensah",
        studentEmail: "abena.mensah@example.edu.gh",
        studentId: "SHS-2026-0412",
        submittedAt: Date.now() - 1000 * 60 * 60 * 5,
        durationUsedSec: 1640,
        autoScore: 8,
        maxAutoScore: 8,
        manualScore: 4,
        totalScore: 12,
        totalMarks: 13,
        status: "graded",
        violations: 0,
        violationLog: [],
        answers: {
          "eq-1": "12",
          "eq-2": "Mitochondrion",
          "eq-3": "True",
          "eq-4": "4.8",
          "eq-5":
            "Digital weather alerts help farmers plan planting dates accurately, and mobile money platforms connect farmers directly to buyers for fair pricing.",
        },
        questionGrades: {
          "eq-1": { awardedMarks: 2 },
          "eq-2": { awardedMarks: 2 },
          "eq-3": { awardedMarks: 1 },
          "eq-4": { awardedMarks: 3 },
          "eq-5": { awardedMarks: 4, feedback: "Good practical examples for Ghana." },
        },
        teacherFeedback: "Strong performance overall. Keep it up!",
      },
    ],
    updatedAt: Date.now(),
  },
  {
    id: "exam-ug-cs",
    title: "CSCD 204: Data Structures Mid-Semester Test",
    subject: "Computer Science / ICT",
    courseCode: "CSCD 204",
    instructor: "Dr. Esi Armah",
    instructions:
      "Closed-book timed assessment. Full-screen lockdown is enforced throughout the test.",
    durationMinutes: 30,
    startAt: "",
    endAt: "",
    passMarkPct: 60,
    accessCode: "",
    resultsReleaseMode: "immediate",
    requireFullscreen: true,
    blockCopyPaste: true,
    autoSubmitOnTimeout: true,
    published: true,
    invitedEmails: [],
    questions: [
      {
        id: "cs-1",
        type: "mcq",
        prompt:
          "What is the average-case time complexity of binary search on a sorted array of n elements?",
        marks: 2,
        options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
        correctAnswer: "O(log n)",
      },
      {
        id: "cs-2",
        type: "multiple_select",
        prompt: "Select ALL data structures that provide O(1) average-case lookup or push/pop:",
        marks: 2,
        options: ["Hash Table", "Stack (Push/Pop)", "Linked List Search", "Binary Search Tree"],
        correctAnswers: ["Hash Table", "Stack (Push/Pop)"],
      },
      {
        id: "cs-3",
        type: "short",
        prompt: "Give one practical use case for a Hash Map in web applications.",
        marks: 3,
        markingGuide: "Accept caching, session/token lookup, frequency counting, indexing.",
      },
    ],
    submissions: [],
    updatedAt: Date.now() - 86400000,
  },
];
