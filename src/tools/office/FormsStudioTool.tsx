"use client";

import React, { useEffect, useState } from "react";
import {
  FileSpreadsheet,
  Plus,
  Trash2,
  Eye,
  Share2,
  Check,
  CheckCircle2,
  ClipboardList,
  Lock,
  Play,
  ArrowLeft,
  Download,
  Leaf,
} from "lucide-react";
import type { ToolWorkspaceProps } from "../types";
import { getKV, setKV } from "@/lib/storage";
import { db } from "@/lib/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { downloadBlob } from "@/lib/utils";
import {
  FormsHome,
  FORM_TEMPLATES,
  type FormQuestion,
  type FormStep,
  type SavedForm,
} from "./forms/FormsHome";

const THEME_SWATCHES = [
  { name: "Forest Green", color: "#273E34" },
  { name: "Royal Purple", color: "#4C1D95" },
  { name: "Deep Navy", color: "#1E3A5F" },
  { name: "Burgundy", color: "#5B1A26" },
  { name: "Charcoal", color: "#1F2937" },
];

const DEFAULT_FORMS: SavedForm[] = [
  {
    id: "frm-impact",
    title: "Student Support & Impact Assessment",
    themeColor: "#273E34",
    steps: [
      {
        id: "st-a1",
        navTitle: "Profile",
        navSubtitle: "Tell us about your student details.",
        heading: "Student Profile & Department",
        description: "Confirm your basic academic details so we can personalize the next steps.",
        questions: [
          { id: "qa-1", label: "Full Name", type: "short", required: true, placeholder: "e.g., Kwame Mensah" },
          { id: "qa-2", label: "University / School", type: "dropdown", options: ["University of Ghana (Legon)", "KNUST", "UCC", "Ashesi University", "UPSA"] },
        ],
      },
      {
        id: "st-a2",
        navTitle: "Eligibility",
        navSubtitle: "Information to confirm your identity.",
        heading: "Student Impact Assessment",
        description: "The next few questions determine your eligibility for the campus academic support grant and lab stipend for the semester.",
        calloutTitle: "This program provides semester support for eligible students:",
        calloutBullets: ["Up to ₵1,500 for books & lab materials", "Up to ₵2,000 for accommodation support"],
        videoTitle: "The process explained",
        videoSubtitle: "Watch the video to understand what to consider when filling out this step.",
        notes: [
          "Your support tier will be based on the academic and financial details you provide.",
          "Accurately report all required details to avoid processing delays.",
          "Take your time to review your records thoroughly before submitting.",
        ],
        questions: [
          { id: "qa-3", label: "Student Index Number", type: "short", required: true, placeholder: "e.g., UG-10948271" },
          { id: "qa-4", label: "Support Areas Needed", type: "checkbox", options: ["Lab Materials", "Textbooks", "Hostel Stipend", "Research Grant"] },
        ],
      },
      {
        id: "st-a3",
        navTitle: "Documents & Filing",
        navSubtitle: "Upload necessary documents and details.",
        heading: "Supporting Documents",
        description: "Attach your student ID or transcript summary and submit your application.",
        questions: [
          { id: "qa-5", label: "Upload Student ID / Transcript", type: "file" },
          { id: "qa-6", label: "Brief Statement of Purpose", type: "paragraph", placeholder: "Share how this support will help your studies..." },
        ],
      },
    ],
    responses: [
      {
        id: "r-1",
        submittedAt: Date.now() - 86400000,
        answers: {
          "Full Name": "Ama Boateng",
          "University / School": "KNUST",
          "Student Index Number": "KN-2049182",
          "Support Areas Needed": "Lab Materials, Textbooks",
        },
      },
    ],
    updatedAt: Date.now(),
  },
  {
    id: "frm-event",
    title: "Campus Tech Summit Registration",
    themeColor: "#1E3A5F",
    steps: FORM_TEMPLATES[5].build(),
    responses: [],
    updatedAt: Date.now() - 1000 * 60 * 60 * 24 * 3,
  },
];

export default function FormsStudioTool({ onRegisterBackHandler }: ToolWorkspaceProps) {
  const [view, setView] = useState<"home" | "editor" | "preview">("home");
  const [isSharedFillOnly, setIsSharedFillOnly] = useState(false);

  useEffect(() => {
    onRegisterBackHandler?.(() => {
      if (isSharedFillOnly) {
        return false;
      }
      if (view === "preview") {
        setView("editor");
        return true;
      }
      if (view === "editor") {
        setView("home");
        return true;
      }
      return false;
    });
    return () => onRegisterBackHandler?.(null);
  }, [view, isSharedFillOnly, onRegisterBackHandler]);
  const [editorTab, setEditorTab] = useState<"questions" | "responses">("questions");
  const [forms, setForms] = useState<SavedForm[]>(DEFAULT_FORMS);
  const [activeId, setActiveId] = useState(DEFAULT_FORMS[0].id);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [previewStepIdx, setPreviewStepIdx] = useState(1);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [savedLabel, setSavedLabel] = useState("Saved locally");

  useEffect(() => {
    const sharedFormId =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("form")
        : null;
    getKV<SavedForm[] | null>("hg_forms_items", null).then(async (saved) => {
      const list = saved && saved.length > 0 ? saved : DEFAULT_FORMS;
      if (saved && saved.length > 0) {
        setForms(saved);
      }
      if (sharedFormId) {
        let match = list.find((f) => f.id === sharedFormId);
        if (!match) {
          try {
            const snap = await getDoc(doc(db, "shared_forms", sharedFormId));
            if (snap.exists()) {
              match = snap.data() as SavedForm;
            }
          } catch {
            // ignore offline/network errors
          }
        }
        if (match) {
          setForms((prev) => (prev.some((f) => f.id === match!.id) ? prev : [match!, ...prev]));
          setActiveId(match.id);
          setPreviewStepIdx(0);
          setSubmitted(false);
          setIsSharedFillOnly(true);
          setView("preview");
          return;
        }
      }
      if (saved && saved.length > 0) {
        setActiveId(saved[0].id);
      }
    });
  }, []);

  const activeForm = forms.find((f) => f.id === activeId) || forms[0];

  const persist = (next: SavedForm[], label = "Saved locally") => {
    setForms(next);
    setKV("hg_forms_items", next);
    setSavedLabel(label);
    const curr = next.find((f) => f.id === activeId);
    if (curr) {
      setDoc(doc(db, "shared_forms", curr.id), curr).catch(() => {
        // ignore offline errors
      });
    }
  };

  const updateActiveForm = (updater: (f: SavedForm) => SavedForm, label = "Saved locally") => {
    persist(
      forms.map((f) => (f.id === activeForm.id ? { ...updater(f), updatedAt: Date.now() } : f)),
      label
    );
  };

  const handleCreateFromTemplate = (tplId: string) => {
    const tpl = FORM_TEMPLATES.find((t) => t.id === tplId) || FORM_TEMPLATES[0];
    const nf: SavedForm = {
      id: `frm-${Date.now()}`,
      title: tpl.id === "blank" ? "Untitled Form" : tpl.name,
      themeColor: tpl.accent,
      steps: tpl.build(),
      responses: [],
      updatedAt: Date.now(),
    };
    persist([nf, ...forms], "Created form");
    setActiveId(nf.id);
    setActiveStepIdx(0);
    setEditorTab("questions");
    setView("editor");
  };

  const handleCopyShareLink = () => {
    setDoc(doc(db, "shared_forms", activeForm.id), activeForm).catch(() => {
      // ignore offline errors
    });
    const url = `${window.location.origin}/?tool=forms-studio&form=${encodeURIComponent(activeForm.id)}`;
    navigator.clipboard.writeText(url);
    setSavedLabel("Shared link copied!");
  };

  const handleExportResponsesCsv = () => {
    const allLabels = activeForm.steps.flatMap((s) => s.questions.map((q) => q.label));
    const header = ["Submitted At", ...allLabels];
    const rows = activeForm.responses.map((r) => [
      new Date(r.submittedAt).toLocaleString(),
      ...allLabels.map((lbl) => `"${(r.answers[lbl] || "").replace(/"/g, '""')}"`),
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    downloadBlob(new Blob([csv], { type: "text/csv" }), `${activeForm.title}-responses.csv`);
  };

  if (view === "home") {
    return (
      <FormsHome
        forms={forms}
        onCreateFromTemplate={handleCreateFromTemplate}
        onOpenForm={(id) => {
          setActiveId(id);
          setActiveStepIdx(0);
          setEditorTab("questions");
          setView("editor");
        }}
        onDeleteForm={(id) => {
          const rem = forms.filter((f) => f.id !== id);
          if (rem.length > 0) {
            persist(rem, "Deleted form");
            setActiveId(rem[0].id);
          }
        }}
      />
    );
  }

  // PREVIEW & SHARED LINK VIEW (exact split-card forest-green stepper design from screenshot!)
  if (view === "preview") {
    const pStep = activeForm.steps[previewStepIdx] || activeForm.steps[0];
    const isLast = previewStepIdx >= activeForm.steps.length - 1;

    return (
      <div className="h-full flex flex-col gap-3">
        {/* Top Preview Banner (only shown to form owner/editor, hidden for shared respondents) */}
        {!isSharedFillOnly && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 rounded-2xl bg-white dark:bg-[#1e1f20] border border-gray-200 dark:border-white/10 text-xs">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setView("editor");
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gray-100 dark:bg-white/10 hover:bg-gray-200 font-medium"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Builder
              </button>
              <span className="text-gray-500">Live Preview &amp; Shared Link View</span>
            </div>
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-white font-medium"
              style={{ backgroundColor: activeForm.themeColor }}
            >
              <Share2 className="w-3.5 h-3.5" /> Copy Shared Link
            </button>
          </div>
        )}

        {/* Outer Soft Frame matching Screenshot */}
        <div className="flex-1 min-h-0 rounded-[28px] bg-[#F5F4F0] dark:bg-[#1c1d1e] p-3 sm:p-5 shadow-xl border border-gray-200/80 dark:border-white/10 flex flex-col md:flex-row gap-6 overflow-y-auto">
          {/* Left Deep Forest-Green Vertical Stepper Sidebar */}
          <aside
            className="w-full md:w-[290px] shrink-0 rounded-[22px] p-6 text-white flex flex-col justify-between relative overflow-hidden"
            style={{ backgroundColor: activeForm.themeColor }}
          >
            <div className="space-y-7 relative z-10">
              {/* Brand Leaf Badge */}
              <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
                <Leaf className="w-5 h-5 text-white" />
              </div>

              {/* Vertical Steps */}
              <div className="space-y-5 relative">
                <div className="absolute left-[9px] top-3 bottom-3 w-px border-l border-dashed border-white/25" />
                {activeForm.steps.map((st, idx) => {
                  const isDone = idx < previewStepIdx || submitted;
                  const isCurrent = idx === previewStepIdx && !submitted;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        setSubmitted(false);
                        setPreviewStepIdx(idx);
                      }}
                      className="w-full flex items-start gap-3.5 text-left group relative z-10"
                    >
                      <span
                        className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-all ${
                          isDone
                            ? "bg-white/30 text-white"
                            : isCurrent
                            ? "bg-white ring-4 ring-white/25"
                            : "border border-white/35 bg-transparent"
                        }`}
                      >
                        {isDone && <Check className="w-3 h-3" />}
                        {isCurrent && (
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: activeForm.themeColor }}
                          />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className={`text-xs font-semibold ${isCurrent ? "text-white" : "text-white/75 group-hover:text-white"}`}>
                          {st.navTitle}
                        </div>
                        <div className="text-[11px] text-white/55 leading-snug mt-0.5">
                          {st.navSubtitle}
                        </div>
                        {isCurrent && (
                          <div className="flex items-center gap-1 mt-2">
                            {activeForm.steps.map((_, d) => (
                              <span
                                key={d}
                                className={`h-1 rounded-full transition-all ${
                                  d === previewStepIdx ? "w-5 bg-white" : "w-1.5 bg-white/30"
                                }`}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom Sidebar Links */}
            <div className="pt-8 flex items-center justify-between text-[11px] text-white/80 relative z-10">
              {!isSharedFillOnly ? (
                <button
                  type="button"
                  onClick={() => setView("editor")}
                  className="hover:text-white inline-flex items-center gap-1"
                >
                  ← Go back
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => setSavedLabel("Help tip: Fill required fields and click Continue")}
                className="hover:text-white"
              >
                Need help?
              </button>
            </div>
          </aside>

          {/* Right Warm Cream Content Area */}
          <div className="flex-1 flex flex-col justify-center py-6 px-4 sm:px-10 max-w-2xl mx-auto w-full">
            {submitted ? (
              <div className="text-center space-y-4 py-12">
                <div
                  className="w-14 h-14 rounded-full mx-auto flex items-center justify-center text-white"
                  style={{ backgroundColor: activeForm.themeColor }}
                >
                  <Check className="w-7 h-7" />
                </div>
                <h2 className="text-2xl font-serif text-gray-900 dark:text-gray-100">
                  Response Recorded!
                </h2>
                <p className="text-xs text-gray-600 dark:text-gray-400 max-w-md mx-auto">
                  Thank you for completing <strong>{activeForm.title}</strong>. Your submission has been saved cleanly in the Responses tab.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setPreviewStepIdx(0);
                    setAnswers({});
                  }}
                  className="px-6 py-2.5 rounded-xl text-xs font-semibold text-white"
                  style={{ backgroundColor: activeForm.themeColor }}
                >
                  Submit another response
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="space-y-2">
                  <h1 className="text-2xl sm:text-[26px] font-serif text-gray-900 dark:text-gray-100 tracking-tight">
                    {pStep.heading}
                  </h1>
                  <p className="text-xs sm:text-[13px] text-gray-600 dark:text-gray-400 leading-relaxed">
                    {pStep.description}
                  </p>
                </div>

                {/* Optional Highlight Callout Box */}
                {pStep.calloutTitle && (
                  <div className="rounded-xl border border-gray-300/70 dark:border-white/10 bg-white/60 dark:bg-white/5 px-5 py-3.5 space-y-2 text-center">
                    <div className="text-xs font-medium text-gray-800 dark:text-gray-200">
                      {pStep.calloutTitle}
                    </div>
                    {pStep.calloutBullets && pStep.calloutBullets.length > 0 && (
                      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1 text-[11px] text-gray-600 dark:text-gray-400">
                        {pStep.calloutBullets.map((b, i) => (
                          <span key={i}>• {b}</span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Optional Explainer Video Card ("The process explained") */}
                {pStep.videoTitle && (
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center py-2 border-b border-gray-200/80 dark:border-white/10">
                    <div className="sm:col-span-7 space-y-2">
                      <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {pStep.videoTitle}
                      </div>
                      <p className="text-[11.5px] text-gray-500 leading-relaxed">
                        {pStep.videoSubtitle}
                      </p>
                      <button
                        type="button"
                        onClick={() => setVideoPlaying((v) => !v)}
                        className="px-3.5 py-1.5 rounded-lg bg-[#E6E5E0] dark:bg-white/10 hover:bg-[#dcdad4] text-xs font-medium text-gray-800 dark:text-gray-100"
                      >
                        {videoPlaying ? "Hide walkthrough" : "Watch video"}
                      </button>
                    </div>
                    <div className="sm:col-span-5">
                      <div
                        onClick={() => setVideoPlaying((v) => !v)}
                        className="aspect-video rounded-xl overflow-hidden cursor-pointer relative flex items-center justify-center shadow-md"
                        style={{
                          background: `linear-gradient(135deg, ${activeForm.themeColor}, #4b6b59)`,
                        }}
                      >
                        {videoPlaying ? (
                          <div className="p-3 text-center text-[11px] text-white/90">
                            Playing interactive walkthrough guide for <strong>{pStep.navTitle}</strong>...
                          </div>
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-black/55 text-white flex items-center justify-center">
                            <Play className="w-4 h-4 ml-0.5" />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Interactive Questions for this Step */}
                <div className="space-y-3.5">
                  {pStep.questions.map((q) => (
                    <div key={q.id} className="space-y-1.5">
                      <label className="block text-xs font-medium text-gray-800 dark:text-gray-200">
                        {q.label} {q.required && <span className="text-red-500">*</span>}
                      </label>
                      {q.type === "short" && (
                        <input
                          value={answers[q.label] || ""}
                          onChange={(e) => setAnswers((a) => ({ ...a, [q.label]: e.target.value }))}
                          placeholder={q.placeholder || "Type your answer..."}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#252628] border border-gray-300/80 dark:border-white/15 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-700/30"
                        />
                      )}
                      {q.type === "paragraph" && (
                        <textarea
                          rows={3}
                          value={answers[q.label] || ""}
                          onChange={(e) => setAnswers((a) => ({ ...a, [q.label]: e.target.value }))}
                          placeholder={q.placeholder || "Write your detailed response..."}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#252628] border border-gray-300/80 dark:border-white/15 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-700/30 resize-none"
                        />
                      )}
                      {q.type === "dropdown" && (
                        <select
                          value={answers[q.label] || ""}
                          onChange={(e) => setAnswers((a) => ({ ...a, [q.label]: e.target.value }))}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#252628] border border-gray-300/80 dark:border-white/15 text-xs focus:outline-none"
                        >
                          <option value="">Select an option...</option>
                          {(q.options || []).map((opt) => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </select>
                      )}
                      {q.type === "radio" && (
                        <div className="flex flex-wrap gap-2">
                          {(q.options || []).map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setAnswers((a) => ({ ...a, [q.label]: opt }))}
                              className={`px-3.5 py-2 rounded-xl border text-xs transition-all ${
                                answers[q.label] === opt
                                  ? "text-white border-transparent font-medium"
                                  : "bg-white dark:bg-[#252628] border-gray-300/80 dark:border-white/15 text-gray-700 dark:text-gray-200"
                              }`}
                              style={answers[q.label] === opt ? { backgroundColor: activeForm.themeColor } : undefined}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      )}
                      {q.type === "checkbox" && (
                        <div className="flex flex-wrap gap-2">
                          {(q.options || []).map((opt) => {
                            const list = (answers[q.label] || "").split(", ").filter(Boolean);
                            const checked = list.includes(opt);
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => {
                                  const next = checked ? list.filter((x) => x !== opt) : [...list, opt];
                                  setAnswers((a) => ({ ...a, [q.label]: next.join(", ") }));
                                }}
                                className={`px-3 py-1.5 rounded-xl border text-xs transition-all ${
                                  checked
                                    ? "text-white border-transparent font-medium"
                                    : "bg-white dark:bg-[#252628] border-gray-300/80 dark:border-white/15 text-gray-700 dark:text-gray-200"
                                }`}
                                style={checked ? { backgroundColor: activeForm.themeColor } : undefined}
                              >
                                {checked ? "✓ " : ""}{opt}
                              </button>
                            );
                          })}
                        </div>
                      )}
                      {q.type === "file" && (
                        <input
                          type="file"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) setAnswers((a) => ({ ...a, [q.label]: f.name }));
                          }}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#252628] border border-dashed border-gray-300 dark:border-white/15 text-xs"
                        />
                      )}
                    </div>
                  ))}
                </div>

                {/* Optional Important Notes Bullets */}
                {pStep.notes && pStep.notes.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <div className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                      Important Notes
                    </div>
                    <ul className="space-y-1 text-[11px] text-gray-600 dark:text-gray-400">
                      {pStep.notes.map((n, i) => (
                        <li key={i}>• {n}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Back & Continue / Submit Buttons */}
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    type="button"
                    disabled={previewStepIdx === 0}
                    onClick={() => setPreviewStepIdx((i) => Math.max(0, i - 1))}
                    className="py-2.5 rounded-xl bg-[#E4E3DF] dark:bg-white/10 hover:bg-[#dad8d3] text-xs font-medium text-gray-800 dark:text-gray-200 disabled:opacity-45"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!isLast) {
                        setPreviewStepIdx((i) => i + 1);
                      } else {
                        updateActiveForm(
                          (f) => ({
                            ...f,
                            responses: [
                              { id: `resp-${Date.now()}`, submittedAt: Date.now(), answers },
                              ...f.responses,
                            ],
                          }),
                          "New response saved"
                        );
                        setSubmitted(true);
                      }
                    }}
                    className="py-2.5 rounded-xl text-xs font-semibold text-white hover:opacity-95"
                    style={{ backgroundColor: activeForm.themeColor }}
                  >
                    {isLast ? "Submit" : "Continue"}
                  </button>
                </div>

                {/* Encryption Trust Footer */}
                <div className="flex items-center justify-center gap-1.5 text-[11px] text-gray-500 pt-1">
                  <Lock className="w-3 h-3" />
                  <span>We use Bank-level, 256-bit encryption to keep your data safe.</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // FORM BUILDER MODE
  const step = activeForm.steps[activeStepIdx] || activeForm.steps[0];

  const updateStep = (patch: Partial<FormStep>) => {
    updateActiveForm((f) => ({
      ...f,
      steps: f.steps.map((s, i) => (i === activeStepIdx ? { ...s, ...patch } : s)),
    }));
  };

  const addQuestion = (type: FormQuestion["type"]) => {
    const q: FormQuestion = {
      id: `q-${Date.now()}`,
      label: "Untitled Question",
      type,
      options: type === "radio" || type === "checkbox" || type === "dropdown" ? ["Option 1", "Option 2", "Option 3"] : undefined,
    };
    updateStep({ questions: [...step.questions, q] });
  };

  return (
    <div className="h-full rounded-2xl bg-white dark:bg-[#1e1f20] border border-gray-200/80 dark:border-white/10 shadow-sm flex flex-col overflow-hidden min-h-0">
      {/* Builder Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pl-14 pr-4 py-2.5 border-b border-gray-200/80 dark:border-white/10 bg-[#FAFBFD] dark:bg-[#1a1b1c]">
        {/* Center Questions / Responses Tabs */}
        <div className="flex items-center gap-1 bg-gray-100 dark:bg-white/10 p-1 rounded-full text-xs">
          <button
            onClick={() => setEditorTab("questions")}
            className={`px-3.5 py-1 rounded-full font-medium ${editorTab === "questions" ? "bg-white dark:bg-[#252628] shadow-2xs text-gray-900 dark:text-white" : "text-gray-500"}`}
          >
            Questions
          </button>
          <button
            onClick={() => setEditorTab("responses")}
            className={`px-3.5 py-1 rounded-full font-medium ${editorTab === "responses" ? "bg-white dark:bg-[#252628] shadow-2xs text-gray-900 dark:text-white" : "text-gray-500"}`}
          >
            Responses ({activeForm.responses.length})
          </button>
        </div>

        {/* Right Theme Swatches + Preview + Share */}
        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1">
            {THEME_SWATCHES.map((t) => (
              <button
                key={t.name}
                title={t.name}
                onClick={() => updateActiveForm((f) => ({ ...f, themeColor: t.color }), `Theme: ${t.name}`)}
                className={`w-5 h-5 rounded-full border-2 ${activeForm.themeColor === t.color ? "border-gray-900 dark:border-white scale-110" : "border-transparent"}`}
                style={{ backgroundColor: t.color }}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setPreviewStepIdx(Math.min(activeStepIdx, activeForm.steps.length - 1));
              setSubmitted(false);
              setView("preview");
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-gray-100 dark:bg-white/10 hover:bg-gray-200"
          >
            <Eye className="w-3.5 h-3.5" /> Preview
          </button>
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold text-white"
            style={{ backgroundColor: activeForm.themeColor }}
          >
            <Share2 className="w-3.5 h-3.5" /> Share Link
          </button>
        </div>
      </div>

      {editorTab === "questions" ? (
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12">
          {/* Left Steps List */}
          <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-gray-200/80 dark:border-white/10 p-4 space-y-2 bg-[#FAFBFD] dark:bg-[#1a1b1c]">
            <div className="flex items-center justify-between text-xs font-semibold text-gray-500 uppercase tracking-wider">
              <span>Form Steps</span>
              <button
                type="button"
                onClick={() => {
                  const ns: FormStep = {
                    id: `st-${Date.now()}`,
                    navTitle: `Step ${activeForm.steps.length + 1}`,
                    navSubtitle: "Provide additional details.",
                    heading: `Step ${activeForm.steps.length + 1}`,
                    description: "Fill out the fields below.",
                    questions: [{ id: `q-${Date.now()}`, label: "New Question", type: "short" }],
                  };
                  updateActiveForm((f) => ({ ...f, steps: [...f.steps, ns] }), "Added step");
                  setActiveStepIdx(activeForm.steps.length);
                }}
                className="inline-flex items-center gap-1 text-purple-600 hover:underline normal-case font-medium"
              >
                <Plus className="w-3.5 h-3.5" /> Add Step
              </button>
            </div>
            <div className="space-y-1.5">
              {activeForm.steps.map((s, idx) => (
                <div
                  key={s.id}
                  onClick={() => setActiveStepIdx(idx)}
                  className={`group flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl cursor-pointer text-xs  ${
                    idx === activeStepIdx
                      ? "text-white font-medium shadow-xs"
                      : "bg-white dark:bg-[#252628] border border-gray-200/70 dark:border-white/10 hover:border-gray-300"
                  }`}
                  style={idx === activeStepIdx ? { backgroundColor: activeForm.themeColor } : undefined}
                >
                  <div className="min-w-0">
                    <div className="truncate">{idx + 1}. {s.navTitle}</div>
                    <div className={`text-[10px] truncate ${idx === activeStepIdx ? "text-white/75" : "text-gray-400"}`}>
                      {s.questions.length} question{s.questions.length === 1 ? "" : "s"}
                    </div>
                  </div>
                  {activeForm.steps.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        updateActiveForm((f) => ({ ...f, steps: f.steps.filter((_, i) => i !== idx) }), "Deleted step");
                        setActiveStepIdx(Math.max(0, idx - 1));
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-black/15"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </aside>

          {/* Right Step & Questions Editor */}
          <div className="lg:col-span-9 p-5 space-y-5 overflow-y-auto">
            <div className="p-4 rounded-2xl border border-gray-200 dark:border-white/10 space-y-3 bg-[#FAFBFD] dark:bg-[#252628]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-gray-500">Sidebar Step Name</label>
                  <input
                    value={step.navTitle}
                    onChange={(e) => updateStep({ navTitle: e.target.value })}
                    className="mt-1 w-full px-3 py-1.5 rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#1e1f20]"
                  />
                </div>
                <div>
                  <label className="text-gray-500">Sidebar Subtitle</label>
                  <input
                    value={step.navSubtitle}
                    onChange={(e) => updateStep({ navSubtitle: e.target.value })}
                    className="mt-1 w-full px-3 py-1.5 rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#1e1f20]"
                  />
                </div>
              </div>
              <input
                value={step.heading}
                onChange={(e) => updateStep({ heading: e.target.value })}
                className="w-full text-lg font-serif font-semibold bg-transparent focus:outline-none border-b border-gray-200 dark:border-white/10 pb-1"
              />
              <textarea
                rows={2}
                value={step.description}
                onChange={(e) => updateStep({ description: e.target.value })}
                className="w-full text-xs text-gray-600 dark:text-gray-300 bg-transparent focus:outline-none resize-none"
              />
            </div>

            {/* Questions List */}
            <div className="h-full flex flex-col gap-3">
              {step.questions.map((q, qi) => (
                <div key={q.id} className="p-4 rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#252628] space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      value={q.label}
                      onChange={(e) => {
                        const qs = step.questions.map((x, i) => (i === qi ? { ...x, label: e.target.value } : x));
                        updateStep({ questions: qs });
                      }}
                      className="flex-1 min-w-[200px] font-medium px-2.5 py-1.5 rounded-lg bg-gray-50 dark:bg-white/5 focus:outline-none"
                    />
                    <select
                      value={q.type}
                      onChange={(e) => {
                        const nt = e.target.value as FormQuestion["type"];
                        const qs = step.questions.map((x, i) =>
                          i === qi
                            ? { ...x, type: nt, options: nt === "radio" || nt === "checkbox" || nt === "dropdown" ? x.options || ["Option 1", "Option 2"] : undefined }
                            : x
                        );
                        updateStep({ questions: qs });
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-transparent"
                    >
                      <option value="short">Short answer</option>
                      <option value="paragraph">Paragraph</option>
                      <option value="radio">Multiple choice</option>
                      <option value="checkbox">Checkboxes</option>
                      <option value="dropdown">Dropdown</option>
                      <option value="file">File upload</option>
                    </select>
                    <label className="inline-flex items-center gap-1 text-gray-500">
                      <input
                        type="checkbox"
                        checked={Boolean(q.required)}
                        onChange={(e) => {
                          const qs = step.questions.map((x, i) => (i === qi ? { ...x, required: e.target.checked } : x));
                          updateStep({ questions: qs });
                        }}
                      />
                      Required
                    </label>
                    <button
                      type="button"
                      onClick={() => updateStep({ questions: step.questions.filter((_, i) => i !== qi) })}
                      className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {(q.type === "radio" || q.type === "checkbox" || q.type === "dropdown") && (
                    <input
                      value={(q.options || []).join(", ")}
                      onChange={(e) => {
                        const opts = e.target.value.split(",").map((s) => s.trim()).filter(Boolean);
                        const qs = step.questions.map((x, i) => (i === qi ? { ...x, options: opts } : x));
                        updateStep({ questions: qs });
                      }}
                      placeholder="Comma-separated options: Option 1, Option 2, Option 3"
                      className="w-full px-3 py-1.5 rounded-lg border border-gray-200 dark:border-white/10 bg-transparent text-[11px] text-gray-500"
                    />
                  )}
                </div>
              ))}
            </div>

            {/* Add Question Bar */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs text-gray-500">Add field:</span>
              {(["short", "paragraph", "radio", "checkbox", "dropdown", "file"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => addQuestion(t)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs bg-gray-100 dark:bg-white/10 hover:bg-gray-200 capitalize"
                >
                  <Plus className="w-3 h-3" /> {t}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* Responses Tab */
        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">{activeForm.responses.length} Collected Response{activeForm.responses.length === 1 ? "" : "s"}</h3>
            <button
              type="button"
              onClick={handleExportResponsesCsv}
              disabled={activeForm.responses.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#0F9D58] text-white disabled:opacity-45"
            >
              <Download className="w-3.5 h-3.5" /> Export .CSV
            </button>
          </div>
          {activeForm.responses.length === 0 ? (
            <div className="py-16 text-center text-xs text-gray-500 border border-dashed border-gray-200 dark:border-white/10 rounded-2xl">
              No responses yet. Click <strong>Preview</strong> to test submitting this form!
            </div>
          ) : (
            <div className="space-y-2.5">
              {activeForm.responses.map((r) => (
                <div key={r.id} className="p-4 rounded-xl border border-gray-200 dark:border-white/10 bg-[#FAFBFD] dark:bg-[#252628] text-xs space-y-1.5">
                  <div className="text-[10px] text-gray-400">{new Date(r.submittedAt).toLocaleString()}</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {Object.entries(r.answers).map(([k, v]) => (
                      <div key={k}>
                        <span className="text-gray-500">{k}: </span>
                        <span className="font-medium">{v}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
