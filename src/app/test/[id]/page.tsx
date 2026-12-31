"use client";

import React, { use, useEffect, useState } from "react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { getKV, setKV } from "@/lib/storage";
import {
  DEFAULT_EXAMS,
  decodeExamPayload,
  type ExamSubmission,
  type ScheduledExam,
} from "@/lib/examPlatform";
import { BluebookTestRunner } from "@/components/test/BluebookTestRunner";

export default function StandaloneTestPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [exam, setExam] = useState<ScheduledExam | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadExam = async () => {
      try {
        const searchParams =
          typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
        const token = searchParams?.get("d");

        if (token) {
          const decoded = decodeExamPayload(token);
          if (decoded && active) {
            setExam(decoded);
            setLoading(false);
            return;
          }
        }

        const saved = await getKV<ScheduledExam[]>("hg_scheduled_exams", DEFAULT_EXAMS);
        const list = Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_EXAMS;
        let match = list.find((e) => e.id === id);

        if (!match && db) {
          try {
            const snap = await getDoc(doc(db, "shared_exams", id));
            if (snap.exists()) {
              match = snap.data() as ScheduledExam;
            }
          } catch {
            // Firestore closed or offline
          }
        }

        if (active) {
          setExam(match || null);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadExam();
    return () => {
      active = false;
    };
  }, [id]);

  const handleSubmitExam = async (submission: ExamSubmission) => {
    if (!exam) return;
    const saved = await getKV<ScheduledExam[]>("hg_scheduled_exams", DEFAULT_EXAMS);
    const list = Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_EXAMS;
    const exists = list.some((e) => e.id === exam.id);
    const updatedExam: ScheduledExam = {
      ...exam,
      submissions: [submission, ...(exam.submissions || [])],
      updatedAt: Date.now(),
    };
    const nextList = exists
      ? list.map((e) =>
          e.id === exam.id
            ? { ...e, submissions: [submission, ...(e.submissions || [])], updatedAt: Date.now() }
            : e
        )
      : [updatedExam, ...list];
    await setKV("hg_scheduled_exams", nextList);
    if (db) {
      setDoc(doc(db, "shared_exams", exam.id), updatedExam).catch(() => {});
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-slate-50 text-slate-600 text-sm font-medium">
        Loading Exambook Assessment...
      </div>
    );
  }

  if (!exam) {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center bg-slate-50 text-slate-800 p-6 text-center">
        <h1 className="text-xl font-bold mb-2">Assessment Not Found</h1>
        <p className="text-sm text-slate-500 max-w-md">
          This test link is invalid, expired, or missing its exam payload. Please ask your
          instructor to share the full test link again.
        </p>
      </div>
    );
  }

  return <BluebookTestRunner exam={exam} standalone onSubmitExam={handleSubmitExam} />;
}
