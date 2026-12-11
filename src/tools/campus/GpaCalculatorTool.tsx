"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2, Target, GraduationCap, Save } from "lucide-react";
import type { ToolWorkspaceProps } from "../types";
import { getKV, setKV } from "@/lib/storage";

type UniversitySystem = "KNUST" | "UG" | "UCC" | "Ashesi";

interface CourseRow {
  id: string;
  code: string;
  credits: number;
  score: number; // 0-100 for KNUST, or mapped to grade point for 4.0 systems
}

const DEFAULT_COURSES: CourseRow[] = [
  { id: "c1", code: "CSM 251 — Data Structures", credits: 3, score: 82 },
  { id: "c2", code: "MATH 253 — Linear Algebra", credits: 3, score: 74 },
  { id: "c3", code: "COE 255 — Digital Systems", credits: 3, score: 78 },
  { id: "c4", code: "ENG 257 — Technical Writing", credits: 2, score: 85 },
  { id: "c5", code: "STAT 259 — Probability", credits: 3, score: 69 },
];

function scoreTo4Point(score: number, uni: UniversitySystem): { letter: string; gp: number } {
  if (uni === "UG") {
    if (score >= 80) return { letter: "A", gp: 4.0 };
    if (score >= 75) return { letter: "B+", gp: 3.5 };
    if (score >= 70) return { letter: "B", gp: 3.0 };
    if (score >= 65) return { letter: "C+", gp: 2.5 };
    if (score >= 60) return { letter: "C", gp: 2.0 };
    if (score >= 55) return { letter: "D+", gp: 1.5 };
    if (score >= 50) return { letter: "D", gp: 1.0 };
    if (score >= 45) return { letter: "E", gp: 0.5 };
    return { letter: "F", gp: 0.0 };
  }
  if (uni === "Ashesi") {
    if (score >= 85) return { letter: "A+", gp: 4.0 };
    if (score >= 80) return { letter: "A", gp: 4.0 };
    if (score >= 75) return { letter: "B+", gp: 3.5 };
    if (score >= 70) return { letter: "B", gp: 3.0 };
    if (score >= 65) return { letter: "C+", gp: 2.5 };
    if (score >= 60) return { letter: "C", gp: 2.0 };
    if (score >= 55) return { letter: "D+", gp: 1.5 };
    if (score >= 50) return { letter: "D", gp: 1.0 };
    return { letter: "E", gp: 0.0 };
  }
  // UCC 4.0 scale
  if (score >= 80) return { letter: "A", gp: 4.0 };
  if (score >= 75) return { letter: "B+", gp: 3.5 };
  if (score >= 70) return { letter: "B", gp: 3.0 };
  if (score >= 65) return { letter: "C+", gp: 2.5 };
  if (score >= 60) return { letter: "C", gp: 2.0 };
  if (score >= 55) return { letter: "D+", gp: 1.5 };
  if (score >= 50) return { letter: "D", gp: 1.0 };
  return { letter: "E", gp: 0.0 };
}

export default function GpaCalculatorTool({ onSaveProject }: ToolWorkspaceProps) {
  const [uni, setUni] = useState<UniversitySystem>("KNUST");
  const [courses, setCourses] = useState<CourseRow[]>(DEFAULT_COURSES);

  // Target Grade Simulator
  const [prevCredits, setPrevCredits] = useState(45);
  const [prevAvg, setPrevAvg] = useState(68.5);
  const [targetAvg, setTargetAvg] = useState(72.0);
  const [remainingCredits, setRemainingCredits] = useState(30);

  useEffect(() => {
    getKV<{ uni: UniversitySystem; courses: CourseRow[] } | null>("gpa_state", null).then((s) => {
      if (s && s.courses.length) {
        setUni(s.uni);
        setCourses(s.courses);
      }
    });
  }, []);

  const persist = (nextUni: UniversitySystem, nextCourses: CourseRow[]) => {
    setKV("gpa_state", { uni: nextUni, courses: nextCourses });
  };

  const totalCredits = courses.reduce((a, c) => a + (Number(c.credits) || 0), 0);

  const semesterResult = (() => {
    if (totalCredits === 0) return 0;
    if (uni === "KNUST") {
      const weighted = courses.reduce((a, c) => a + c.score * c.credits, 0);
      return Number((weighted / totalCredits).toFixed(2));
    }
    const weighted = courses.reduce((a, c) => a + scoreTo4Point(c.score, uni).gp * c.credits, 0);
    return Number((weighted / totalCredits).toFixed(2));
  })();

  const classification = (() => {
    if (uni === "KNUST") {
      if (semesterResult >= 70) return "First Class Honours";
      if (semesterResult >= 60) return "Second Class (Upper Division)";
      if (semesterResult >= 50) return "Second Class (Lower Division)";
      if (semesterResult >= 45) return "Pass";
      return "Below Pass";
    }
    if (semesterResult >= 3.6) return "First Class Honours";
    if (semesterResult >= 3.0) return "Second Class (Upper Division)";
    if (semesterResult >= 2.0) return "Second Class (Lower Division)";
    if (semesterResult >= 1.5) return "Third Class / Pass";
    return "Probation / Fail";
  })();

  const requiredNextAvg =
    remainingCredits > 0
      ? Number(
          (((targetAvg * (prevCredits + remainingCredits)) - prevAvg * prevCredits) / remainingCredits).toFixed(2)
        )
      : 0;

  const maxScale = uni === "KNUST" ? 100 : 4.0;

  const updateCourse = (id: string, patch: Partial<CourseRow>) => {
    const next = courses.map((c) => (c.id === id ? { ...c, ...patch } : c));
    setCourses(next);
    persist(uni, next);
  };

  const addCourse = () => {
    const next = [...courses, { id: `c-${Date.now()}`, code: "NEW 101 — Elective", credits: 3, score: 75 }];
    setCourses(next);
    persist(uni, next);
  };

  return (
    <div className="space-y-4">
      {/* University Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#1e1f20] p-3.5 rounded-2xl border border-gray-200/80 dark:border-white/10">
        <div className="flex flex-wrap gap-1.5">
          {(["KNUST", "UG", "UCC", "Ashesi"] as UniversitySystem[]).map((u) => (
            <button
              key={u}
              onClick={() => {
                setUni(u);
                persist(u, courses);
                if (u === "KNUST") {
                  setPrevAvg(68.5);
                  setTargetAvg(72.0);
                } else {
                  setPrevAvg(3.35);
                  setTargetAvg(3.6);
                }
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium ${
                uni === u ? "bg-emerald-600 text-white" : "bg-gray-100 dark:bg-white/10"
              }`}
            >
              {u === "KNUST" ? "KNUST (100-pt CWA)" : `${u} (4.0 GPA)`}
            </button>
          ))}
        </div>

        <button
          onClick={() =>
            onSaveProject?.(
              `${uni} ${uni === "KNUST" ? "CWA" : "GPA"} Plan`,
              `${semesterResult} / ${maxScale} · ${classification}`
            )
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-blue-600 text-white"
        >
          <Save className="w-3.5 h-3.5" /> Save Calculation
        </button>
      </div>

      {/* Hero Summary Card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2 bg-gradient-to-br from-emerald-600 to-teal-700 text-white rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4 shadow-sm">
          <div>
            <div className="text-xs uppercase tracking-wider opacity-80 flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4" />
              {uni} Semester {uni === "KNUST" ? "CWA" : "GPA"}
            </div>
            <div className="text-4xl font-bold mt-1">
              {semesterResult} <span className="text-lg font-normal opacity-80">/ {maxScale}</span>
            </div>
            <div className="mt-1 text-sm font-medium text-emerald-100">{classification}</div>
          </div>
          <div className="text-right">
            <div className="text-xs opacity-80">Total Credits</div>
            <div className="text-2xl font-bold">{totalCredits}</div>
          </div>
        </div>

        {/* Target Grade Simulator */}
        <div className="bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 p-4 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
            <Target className="w-4 h-4" /> Target Grade Simulator
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <label>
              <span className="text-gray-500">Current {uni === "KNUST" ? "CWA" : "GPA"}</span>
              <input type="number" step="0.1" value={prevAvg} onChange={(e) => setPrevAvg(Number(e.target.value))} className="mt-0.5 w-full px-2 py-1 rounded-lg border border-gray-200 dark:border-white/10 bg-transparent" />
            </label>
            <label>
              <span className="text-gray-500">Credits Done</span>
              <input type="number" value={prevCredits} onChange={(e) => setPrevCredits(Number(e.target.value))} className="mt-0.5 w-full px-2 py-1 rounded-lg border border-gray-200 dark:border-white/10 bg-transparent" />
            </label>
            <label>
              <span className="text-gray-500">Target {uni === "KNUST" ? "CWA" : "GPA"}</span>
              <input type="number" step="0.1" value={targetAvg} onChange={(e) => setTargetAvg(Number(e.target.value))} className="mt-0.5 w-full px-2 py-1 rounded-lg border border-gray-200 dark:border-white/10 bg-transparent" />
            </label>
            <label>
              <span className="text-gray-500">Credits Left</span>
              <input type="number" value={remainingCredits} onChange={(e) => setRemainingCredits(Number(e.target.value))} className="mt-0.5 w-full px-2 py-1 rounded-lg border border-gray-200 dark:border-white/10 bg-transparent" />
            </label>
          </div>
          <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-500/15 text-xs">
            Need{" "}
            <strong className={requiredNextAvg > maxScale ? "text-red-600" : "text-blue-700 dark:text-blue-300"}>
              {requiredNextAvg}
            </strong>{" "}
            avg over remaining {remainingCredits} credits.
            {requiredNextAvg > maxScale && " (Exceeds max scale!)"}
          </div>
        </div>
      </div>

      {/* Courses Table */}
      <div className="bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold">Semester Courses</span>
          <button onClick={addCourse} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium bg-gray-100 dark:bg-white/10 hover:bg-gray-200">
            <Plus className="w-3.5 h-3.5" /> Add Course
          </button>
        </div>

        <div className="space-y-2">
          {courses.map((c) => {
            const gpInfo = scoreTo4Point(c.score, uni);
            return (
              <div key={c.id} className="grid grid-cols-12 gap-2 items-center p-2 rounded-xl bg-gray-50 dark:bg-white/5">
                <input
                  value={c.code}
                  onChange={(e) => updateCourse(c.id, { code: e.target.value })}
                  className="col-span-6 sm:col-span-6 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#1e1f20] border border-gray-200 dark:border-white/10 text-xs"
                />
                <input
                  type="number"
                  min={1}
                  max={6}
                  value={c.credits}
                  onChange={(e) => updateCourse(c.id, { credits: Number(e.target.value) })}
                  title="Credit Hours"
                  className="col-span-2 px-2 py-1.5 rounded-lg bg-white dark:bg-[#1e1f20] border border-gray-200 dark:border-white/10 text-xs text-center"
                />
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={c.score}
                  onChange={(e) => updateCourse(c.id, { score: Math.min(100, Math.max(0, Number(e.target.value))) })}
                  title="Mark (%)"
                  className="col-span-2 px-2 py-1.5 rounded-lg bg-white dark:bg-[#1e1f20] border border-gray-200 dark:border-white/10 text-xs text-center font-mono"
                />
                <div className="col-span-1 text-center text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  {uni === "KNUST" ? `${c.score}%` : gpInfo.letter}
                </div>
                <button
                  onClick={() => {
                    const next = courses.filter((x) => x.id !== c.id);
                    setCourses(next);
                    persist(uni, next);
                  }}
                  className="col-span-1 flex justify-center text-gray-400 hover:text-red-500"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
