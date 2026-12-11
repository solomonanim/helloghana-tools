"use client";

import React, { useEffect, useState } from "react";
import { Play, Pause, RotateCcw, Plus, Trash2, CalendarClock } from "lucide-react";
import type { ToolWorkspaceProps } from "../types";
import { getKV, setKV } from "@/lib/storage";

interface ClassSlot {
  id: string;
  day: string;
  time: string;
  course: string;
  venue: string;
}

const DEFAULT_SLOTS: ClassSlot[] = [
  { id: "t1", day: "Mon", time: "08:00 – 10:00", course: "CSM 251 Data Structures", venue: "SF 12" },
  { id: "t2", day: "Tue", time: "10:30 – 12:30", course: "MATH 253 Linear Algebra", venue: "Casely Hayford" },
  { id: "t3", day: "Wed", time: "13:00 – 15:00", course: "COE 255 Digital Lab", venue: "Engineering Lab 2" },
  { id: "t4", day: "Thu", time: "09:00 – 11:00", course: "STAT 259 Probability", venue: "Great Hall Annex" },
  { id: "t5", day: "Fri", time: "14:00 – 16:00", course: "Study Group & Past Questions", venue: "Main Library" },
];

export default function TimetablePomodoroTool({ onSaveProject }: ToolWorkspaceProps) {
  const [slots, setSlots] = useState<ClassSlot[]>(DEFAULT_SLOTS);
  const [newDay, setNewDay] = useState("Mon");
  const [newTime, setNewTime] = useState("16:00 – 17:30");
  const [newCourse, setNewCourse] = useState("");
  const [newVenue, setNewVenue] = useState("");

  // Pomodoro state
  const [pomoMode, setPomoMode] = useState<"focus" | "short" | "long">("focus");
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  // Exam countdown
  const [examName, setExamName] = useState("End of Semester Exams");
  const [examDate, setExamDate] = useState(() => {
    const d = new Date(Date.now() + 1000 * 60 * 60 * 24 * 18);
    return d.toISOString().slice(0, 10);
  });

  useEffect(() => {
    getKV<ClassSlot[] | null>("timetable_slots", null).then((s) => {
      if (s && s.length) setSlots(s);
    });
  }, []);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const switchPomo = (m: "focus" | "short" | "long") => {
    setPomoMode(m);
    setRunning(false);
    setSecondsLeft(m === "focus" ? 25 * 60 : m === "short" ? 5 * 60 : 15 * 60);
  };

  const addSlot = () => {
    if (!newCourse.trim()) return;
    const next = [
      ...slots,
      { id: `t-${Date.now()}`, day: newDay, time: newTime, course: newCourse.trim(), venue: newVenue.trim() || "TBD" },
    ];
    setSlots(next);
    setKV("timetable_slots", next);
    setNewCourse("");
    setNewVenue("");
    onSaveProject?.("Weekly Class Timetable", `${next.length} scheduled classes`);
  };

  const daysUntilExam = Math.max(
    0,
    Math.ceil((new Date(examDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
  );

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left: Pomodoro + Exam Countdown */}
      <div className="lg:col-span-5 space-y-4">
        <div className="bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 p-6 text-center space-y-4">
          <div className="flex justify-center gap-1.5">
            {[
              { id: "focus", label: "Focus 25m" },
              { id: "short", label: "Break 5m" },
              { id: "long", label: "Long 15m" },
            ].map((m) => (
              <button
                key={m.id}
                onClick={() => switchPomo(m.id as typeof pomoMode)}
                className={`px-3 py-1 rounded-full text-xs font-medium ${
                  pomoMode === m.id ? "bg-emerald-600 text-white" : "bg-gray-100 dark:bg-white/10"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="text-6xl font-bold font-mono tracking-tight text-gray-900 dark:text-white py-2">
            {mins}:{secs}
          </div>

          <div className="flex justify-center gap-2">
            <button
              onClick={() => setRunning((r) => !r)}
              className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white"
            >
              {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{running ? "Pause" : "Start Focus"}</span>
            </button>
            <button
              onClick={() => switchPomo(pomoMode)}
              className="p-2.5 rounded-full bg-gray-100 dark:bg-white/10 hover:bg-gray-200"
              title="Reset"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Exam Countdown */}
        <div className="bg-gradient-to-br from-blue-600 to-indigo-700 text-white rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium opacity-85 flex items-center gap-1.5">
              <CalendarClock className="w-4 h-4" /> Exam Countdown
            </span>
            <span className="text-2xl font-bold">{daysUntilExam} days</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              value={examName}
              onChange={(e) => setExamName(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl bg-white/15 text-xs placeholder:text-white/60 focus:outline-none"
            />
            <input
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl bg-white/15 text-xs focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Right: Weekly Class Timetable */}
      <div className="lg:col-span-7 bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 p-5 space-y-4">
        <h2 className="text-sm font-semibold">Weekly Campus Timetable</h2>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          <select
            value={newDay}
            onChange={(e) => setNewDay(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent text-xs"
          >
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          <input
            value={newTime}
            onChange={(e) => setNewTime(e.target.value)}
            placeholder="08:00 – 10:00"
            className="px-2.5 py-1.5 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent text-xs"
          />
          <input
            value={newCourse}
            onChange={(e) => setNewCourse(e.target.value)}
            placeholder="Course Name"
            className="px-2.5 py-1.5 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent text-xs"
          />
          <input
            value={newVenue}
            onChange={(e) => setNewVenue(e.target.value)}
            placeholder="Hall / Room"
            className="px-2.5 py-1.5 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent text-xs"
          />
          <button
            onClick={addSlot}
            className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-medium"
          >
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </div>

        <div className="space-y-2">
          {slots.map((s) => (
            <div key={s.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-gray-50 dark:bg-white/5">
              <div className="flex items-center gap-3 min-w-0">
                <span className="px-2.5 py-1 rounded-lg bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 text-xs font-semibold w-12 text-center shrink-0">
                  {s.day}
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{s.course}</div>
                  <div className="text-xs text-gray-500">{s.time} · {s.venue}</div>
                </div>
              </div>
              <button
                onClick={() => {
                  const next = slots.filter((x) => x.id !== s.id);
                  setSlots(next);
                  setKV("timetable_slots", next);
                }}
                className="text-gray-400 hover:text-red-500"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
