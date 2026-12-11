"use client";

import React, { useState } from "react";
import { BookOpen, Copy, Check, Printer, RotateCcw } from "lucide-react";
import type { ToolWorkspaceProps } from "../types";

interface LessonNoteState {
  school: string;
  teacherName: string;
  subject: string;
  classLevel: string;
  termWeek: string;
  duration: string;
  strand: string;
  subStrand: string;
  contentStandard: string;
  indicator: string;
  coreCompetencies: string;
  tlms: string;
  starter: string;
  mainActivity: string;
  plenary: string;
  homework: string;
}

const DEFAULT_NOTE: LessonNoteState = {
  school: "Accra High School / District Basic School",
  teacherName: "Ama Serwaa Mensah",
  subject: "Integrated Science",
  classLevel: "Basic 8 / JHS 2",
  termWeek: "Term 2 · Week 4",
  duration: "60 minutes",
  strand: "Diversity of Matter",
  subStrand: "Materials & Mixtures",
  contentStandard: "B8.1.1.2 Demonstrate understanding of mixtures and methods of separation.",
  indicator: "B8.1.1.2.1 Perform simple experiments to separate mixtures using filtration and evaporation.",
  coreCompetencies: "Critical Thinking & Problem Solving, Collaboration & Communication",
  tlms: "Beakers, filter paper, funnel, salt, sand, water, Bunsen burner / spirit lamp",
  starter: "Ask learners to share everyday examples of mixtures they see at home or in the market (e.g. gari and beans, muddy water).",
  mainActivity:
    "1. Group learners into teams of 4.\n2. Guide learners to mix sand and salt in water, then separate sand using filtration.\n3. Evaporate the filtrate to recover salt crystals and record observations.",
  plenary: "Learners summarize the difference between filtration and evaporation and answer 3 quick oral check questions.",
  homework: "List 5 mixtures found at home and state one method to separate each.",
};

export default function LessonNoteTool({ onSaveProject }: ToolWorkspaceProps) {
  const [note, setNote] = useState<LessonNoteState>(DEFAULT_NOTE);
  const [copied, setCopied] = useState(false);

  const update = (key: keyof LessonNoteState, value: string) => {
    setNote((prev) => ({ ...prev, [key]: value }));
    onSaveProject?.(`${note.subject} — ${note.classLevel}`, `${note.termWeek} Lesson Note`);
  };

  const handleCopy = async () => {
    const text = `GES / NaCCA LESSON PLAN
School: ${note.school}
Teacher: ${note.teacherName} | Subject: ${note.subject} | Class: ${note.classLevel}
${note.termWeek} | Duration: ${note.duration}
Strand: ${note.strand} | Sub-Strand: ${note.subStrand}
Content Standard: ${note.contentStandard}
Indicator: ${note.indicator}
Core Competencies: ${note.coreCompetencies}
TLMs: ${note.tlms}

Phase 1 (Starter): ${note.starter}
Phase 2 (Main Activity): ${note.mainActivity}
Phase 3 (Plenary): ${note.plenary}
Homework: ${note.homework}`;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 p-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-2.5">
          <BookOpen className="w-5 h-5 text-emerald-600" />
          <div>
            <h2 className="text-sm font-semibold">GES / NaCCA Lesson Note Builder</h2>
            <p className="text-xs text-gray-500">Standardized weekly lesson plan for Ghanaian Basic &amp; SHS teachers</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gray-100 dark:bg-white/10 text-xs font-medium"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "Copied" : "Copy Text"}
          </button>
          <button
            type="button"
            onClick={() => setNote(DEFAULT_NOTE)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gray-100 dark:bg-white/10 text-xs font-medium"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Sample
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
          >
            <Printer className="w-3.5 h-3.5" /> Print / Save PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 p-5 space-y-3 print:hidden">
          <div className="grid grid-cols-2 gap-2.5">
            {(
              [
                ["school", "School"],
                ["teacherName", "Teacher / Facilitator"],
                ["subject", "Subject"],
                ["classLevel", "Class / Level"],
                ["termWeek", "Term & Week"],
                ["duration", "Duration"],
                ["strand", "Strand"],
                ["subStrand", "Sub-Strand"],
              ] as [keyof LessonNoteState, string][]
            ).map(([key, label]) => (
              <div key={key}>
                <label className="block text-[11px] text-gray-500 mb-1">{label}</label>
                <input
                  type="text"
                  value={note[key]}
                  onChange={(e) => update(key, e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-transparent text-xs focus:outline-none focus:border-emerald-500"
                />
              </div>
            ))}
          </div>
          {(
            [
              ["contentStandard", "Content Standard", 2],
              ["indicator", "Performance Indicator", 2],
              ["coreCompetencies", "Core Competencies", 2],
              ["tlms", "Teaching & Learning Materials (TLMs)", 2],
              ["starter", "Phase 1: Starter (10 mins)", 2],
              ["mainActivity", "Phase 2: Main Learning Activity (35 mins)", 4],
              ["plenary", "Phase 3: Plenary & Assessment (15 mins)", 2],
              ["homework", "Homework / Assignment", 2],
            ] as [keyof LessonNoteState, string, number][]
          ).map(([key, label, rows]) => (
            <div key={key}>
              <label className="block text-[11px] text-gray-500 mb-1">{label}</label>
              <textarea
                rows={rows}
                value={note[key]}
                onChange={(e) => update(key, e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-transparent text-xs focus:outline-none focus:border-emerald-500"
              />
            </div>
          ))}
        </div>

        {/* Printable Lesson Plan Sheet */}
        <div className="lg:col-span-7 bg-white text-gray-900 rounded-2xl border border-gray-200 p-8 space-y-5 shadow-xs print:border-0 print:shadow-none">
          <div className="border-b-2 border-emerald-700 pb-3 flex items-start justify-between gap-4">
            <div>
              <div className="text-[11px] uppercase tracking-wider font-bold text-emerald-700">
                Ghana Education Service · NaCCA Lesson Plan
              </div>
              <h1 className="text-xl font-bold mt-0.5">{note.subject} — {note.classLevel}</h1>
              <div className="text-xs text-gray-600">{note.school} · Facilitator: {note.teacherName}</div>
            </div>
            <div className="text-right text-xs text-gray-600 shrink-0">
              <div className="font-semibold">{note.termWeek}</div>
              <div>{note.duration}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs bg-gray-50 p-3.5 rounded-xl">
            <div><strong>Strand:</strong> {note.strand}</div>
            <div><strong>Sub-Strand:</strong> {note.subStrand}</div>
            <div className="col-span-2"><strong>Content Standard:</strong> {note.contentStandard}</div>
            <div className="col-span-2"><strong>Indicator:</strong> {note.indicator}</div>
            <div className="col-span-2"><strong>Core Competencies:</strong> {note.coreCompetencies}</div>
            <div className="col-span-2"><strong>TLMs:</strong> {note.tlms}</div>
          </div>

          <div className="space-y-3 text-xs leading-relaxed">
            <div className="border rounded-xl p-3.5">
              <div className="font-bold text-emerald-800 mb-1">Phase 1: Starter</div>
              <p className="whitespace-pre-line">{note.starter}</p>
            </div>
            <div className="border rounded-xl p-3.5">
              <div className="font-bold text-emerald-800 mb-1">Phase 2: Main Learning Activity</div>
              <p className="whitespace-pre-line">{note.mainActivity}</p>
            </div>
            <div className="border rounded-xl p-3.5">
              <div className="font-bold text-emerald-800 mb-1">Phase 3: Plenary &amp; Reflection</div>
              <p className="whitespace-pre-line">{note.plenary}</p>
            </div>
            <div className="border rounded-xl p-3.5 bg-amber-50/50">
              <div className="font-bold text-gray-800 mb-1">Homework</div>
              <p className="whitespace-pre-line">{note.homework}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
