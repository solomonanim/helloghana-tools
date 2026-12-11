"use client";

import React, { useState } from "react";
import {
  List,
  LayoutGrid,
  ArrowDownAZ,
  ClipboardList,
  Trash2,
} from "lucide-react";

export interface FormQuestion {
  id: string;
  label: string;
  type: "short" | "paragraph" | "radio" | "checkbox" | "dropdown" | "file";
  required?: boolean;
  options?: string[];
  placeholder?: string;
}

export interface FormStep {
  id: string;
  navTitle: string;
  navSubtitle: string;
  heading: string;
  description: string;
  calloutTitle?: string;
  calloutBullets?: string[];
  videoTitle?: string;
  videoSubtitle?: string;
  notes?: string[];
  questions: FormQuestion[];
}

export interface FormResponseRow {
  id: string;
  submittedAt: number;
  answers: Record<string, string>;
}

export interface SavedForm {
  id: string;
  title: string;
  themeColor: string;
  steps: FormStep[];
  responses: FormResponseRow[];
  updatedAt: number;
}

export const FORM_TEMPLATES: {
  id: string;
  name: string;
  accent: string;
  build: () => FormStep[];
}[] = [
  {
    id: "blank",
    name: "Blank form",
    accent: "#273E34",
    build: () => [
      {
        id: "st-1",
        navTitle: "Overview",
        navSubtitle: "Tell us about yourself.",
        heading: "Student Information",
        description: "Please fill out the details below so we can process your submission accurately.",
        calloutTitle: "What you'll need to complete this form:",
        calloutBullets: ["Your full name & student ID", "Active email address or phone number"],
        videoTitle: "The process explained",
        videoSubtitle: "Watch the quick guide to understand what to consider when filling out this step.",
        notes: [
          "All fields marked required must be completed before continuing.",
          "Your responses are saved locally and can be exported anytime.",
        ],
        questions: [
          { id: "q-1", label: "Full Name", type: "short", required: true, placeholder: "e.g., Ama Boateng" },
          { id: "q-2", label: "Department / Programme", type: "short", placeholder: "e.g., BSc Computer Science" },
        ],
      },
      {
        id: "st-2",
        navTitle: "Details & Preferences",
        navSubtitle: "Share your specific responses.",
        heading: "Additional Details",
        description: "Select the options that best apply to you.",
        questions: [
          { id: "q-3", label: "Preferred Session", type: "radio", options: ["Morning (8am – 12pm)", "Afternoon (1pm – 5pm)", "Online / Remote"] },
          { id: "q-4", label: "Additional Comments", type: "paragraph", placeholder: "Share any questions or special requests..." },
        ],
      },
      {
        id: "st-3",
        navTitle: "Confirmation",
        navSubtitle: "Review and submit your form.",
        heading: "Final Review & Submission",
        description: "Double-check your answers and upload any supporting document if needed.",
        questions: [
          { id: "q-5", label: "Supporting Document (Optional)", type: "file" },
        ],
      },
    ],
  },
  {
    id: "tshirt",
    name: "T-Shirt Sign Up",
    accent: "#673AB7",
    build: () => [
      {
        id: "ts-1",
        navTitle: "Student Info",
        navSubtitle: "Name and hall of residence.",
        heading: "Hall Week T-Shirt Sign Up",
        description: "Reserve your official campus jersey before Friday's deadline.",
        questions: [
          { id: "q-ts1", label: "Full Name", type: "short", required: true },
          { id: "q-ts2", label: "Size", type: "radio", options: ["Small (S)", "Medium (M)", "Large (L)", "XL", "XXL"] },
        ],
      },
      {
        id: "ts-2",
        navTitle: "Pickup Details",
        navSubtitle: "Choose where to collect.",
        heading: "Collection & Payment Confirmation",
        description: "Let us know how you'd like to collect your shirt.",
        questions: [
          { id: "q-ts3", label: "Pickup Point", type: "dropdown", options: ["SRC Union Building", "Main Library Forecourt", "Hall Porter's Lodge"] },
        ],
      },
    ],
  },
  {
    id: "contact",
    name: "Contact Information",
    accent: "#0F9D58",
    build: () => [
      {
        id: "ct-1",
        navTitle: "Contact Details",
        navSubtitle: "Name, email, and phone.",
        heading: "Contact Information",
        description: "Share your contact details so the study group or club executive can reach you.",
        questions: [
          { id: "q-c1", label: "Full Name", type: "short", required: true },
          { id: "q-c2", label: "Email Address", type: "short", required: true },
          { id: "q-c3", label: "WhatsApp / Phone Number", type: "short" },
        ],
      },
    ],
  },
  {
    id: "rsvp",
    name: "RSVP",
    accent: "#1A73E8",
    build: () => [
      {
        id: "rv-1",
        navTitle: "Attendance",
        navSubtitle: "Confirm if you can make it.",
        heading: "Event RSVP",
        description: "We'd love to know if you will be joining us!",
        questions: [
          { id: "q-r1", label: "Can you attend?", type: "radio", options: ["Yes, I'll be there", "Maybe", "Sorry, can't make it"] },
          { id: "q-r2", label: "Full Name", type: "short", required: true },
        ],
      },
    ],
  },
  {
    id: "party",
    name: "Party Invite",
    accent: "#E91E63",
    build: () => [
      {
        id: "pt-1",
        navTitle: "Invite Details",
        navSubtitle: "Let us know you're coming.",
        heading: "End-of-Semester Hangout",
        description: "RSVP and suggest your favourite songs or snacks for the night!",
        questions: [
          { id: "q-p1", label: "Your Name", type: "short", required: true },
          { id: "q-p2", label: "Dietary / Snack Preference", type: "checkbox", options: ["Jollof & Chicken", "Waakye", "Vegetarian", "Soft Drinks"] },
        ],
      },
    ],
  },
  {
    id: "event",
    name: "Event Registration",
    accent: "#273E34",
    build: () => [
      {
        id: "ev-1",
        navTitle: "Attendee Profile",
        navSubtitle: "Register your seat.",
        heading: "Campus Tech Summit Registration",
        description: "Complete these quick steps to secure your free student pass.",
        calloutTitle: "Summit Highlights:",
        calloutBullets: ["Hands-on AI & Web Workshops", "Free Certificate of Participation"],
        questions: [
          { id: "q-e1", label: "Full Name", type: "short", required: true },
          { id: "q-e2", label: "Institution", type: "dropdown", options: ["University of Ghana (Legon)", "KNUST", "UCC", "Ashesi University", "Other"] },
        ],
      },
      {
        id: "ev-2",
        navTitle: "Track Selection",
        navSubtitle: "Pick your workshop track.",
        heading: "Choose Your Workshop Track",
        description: "Select the breakout session you want to attend.",
        questions: [
          { id: "q-e3", label: "Workshop Track", type: "radio", options: ["AI & Data Science", "UI/UX & Product Design", "Entrepreneurship & Startups"] },
        ],
      },
    ],
  },
];

interface FormsHomeProps {
  forms: SavedForm[];
  onCreateFromTemplate: (tplId: string) => void;
  onOpenForm: (id: string) => void;
  onDeleteForm: (id: string) => void;
}

export function FormsHome({
  forms,
  onCreateFromTemplate,
  onOpenForm,
  onDeleteForm,
}: FormsHomeProps) {
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortAlpha, setSortAlpha] = useState(false);

  const sorted = [...forms].sort((a, b) =>
    sortAlpha ? a.title.localeCompare(b.title) : b.updatedAt - a.updatedAt
  );

  return (
    <div className="rounded-2xl bg-white dark:bg-[#1e1f20] border border-gray-200/80 dark:border-white/10 shadow-sm overflow-hidden min-h-[620px]">
      {/* Top "Start a new form" Template Gallery */}
      <div className="bg-[#fafafa] dark:bg-[#1b1c1e] pl-14 pr-6 py-6 border-b border-gray-200/70 dark:border-white/10">
        <div className="w-full space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-gray-800 dark:text-gray-200">
              Start a new form
            </h2>
            <span className="text-xs text-gray-500">Template gallery ↕</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {FORM_TEMPLATES.map((tpl, idx) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onCreateFromTemplate(tpl.id)}
                className="group text-left space-y-1.5"
              >
                <div className="aspect-[4/3] rounded-lg bg-white dark:bg-[#1e1f20] border border-gray-200 dark:border-white/15 group-hover:border-[#673AB7] group-hover:shadow-md overflow-hidden  flex flex-col">
                  {idx === 0 ? (
                    <div className="flex-1 flex items-center justify-center">
                      <svg viewBox="0 0 36 36" className="w-10 h-10">
                        <path fill="#F59E0B" d="M16 6h4v10h10v4H20v10h-4V20H6v-4h10z" />
                      </svg>
                    </div>
                  ) : (
                    <>
                      <div className="h-5 w-full" style={{ backgroundColor: tpl.accent }} />
                      <div className="p-2.5 space-y-1.5 flex-1">
                        <div className="h-2 w-3/4 rounded bg-gray-200 dark:bg-white/15" />
                        <div className="h-1.5 w-1/2 rounded bg-gray-100 dark:bg-white/10" />
                        <div className="pt-1 space-y-1">
                          <div className="h-1.5 w-full rounded bg-gray-100 dark:bg-white/10" />
                          <div className="h-1.5 w-5/6 rounded bg-gray-100 dark:bg-white/10" />
                        </div>
                      </div>
                    </>
                  )}
                </div>
                <div className="text-xs font-medium text-gray-800 dark:text-gray-200 truncate">
                  {tpl.name}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Forms Section */}
      <div className="w-full px-6 py-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-gray-800 dark:text-gray-200">
            Recent forms
          </h3>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span className="hidden sm:inline px-2 py-1 rounded hover:bg-gray-100 dark:hover:bg-white/10">
              Owned by anyone ▾
            </span>
            <button
              type="button"
              onClick={() => setViewMode(viewMode === "grid" ? "list" : "grid")}
              title="Toggle grid/list"
              className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-white/10"
            >
              {viewMode === "grid" ? <List className="w-4 h-4" /> : <LayoutGrid className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setSortAlpha((v) => !v)}
              title="Sort A-Z"
              className={`p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 ${
                sortAlpha ? "text-[#673AB7] bg-purple-50 dark:bg-purple-500/15" : ""
              }`}
            >
              <ArrowDownAZ className="w-4 h-4" />
            </button>
          </div>
        </div>

        {viewMode === "grid" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {sorted.map((f) => (
              <div
                key={f.id}
                onClick={() => onOpenForm(f.id)}
                className="group rounded-xl border border-gray-200 dark:border-white/10 hover:border-[#673AB7] hover:shadow-md overflow-hidden cursor-pointer bg-white dark:bg-[#252628] "
              >
                <div className="h-32 bg-[#F5F4F0] dark:bg-[#1a1b1c] p-2.5 flex gap-2">
                  <div className="w-1/3 rounded-md p-1.5 space-y-1" style={{ backgroundColor: f.themeColor }}>
                    <div className="w-2.5 h-2.5 rounded-full bg-white/80" />
                    <div className="h-1 w-4/5 rounded bg-white/40" />
                    <div className="h-1 w-3/5 rounded bg-white/25" />
                  </div>
                  <div className="flex-1 rounded-md bg-white dark:bg-[#252628] p-2 space-y-1.5 shadow-2xs">
                    <div className="text-[10px] font-semibold text-gray-800 dark:text-gray-200 line-clamp-2">
                      {f.steps[0]?.heading || f.title}
                    </div>
                    <div className="h-1.5 w-3/4 rounded bg-gray-200 dark:bg-white/10" />
                    <div className="h-1.5 w-1/2 rounded bg-gray-100 dark:bg-white/10" />
                  </div>
                </div>
                <div className="px-3 py-2.5 flex items-center justify-between gap-2 border-t border-gray-100 dark:border-white/10">
                  <div className="min-w-0">
                    <div className="text-xs font-medium truncate">{f.title}</div>
                    <div className="text-[10px] text-gray-500 flex items-center gap-1 mt-0.5">
                      <ClipboardList className="w-3 h-3 text-[#673AB7]" />
                      <span>
                        {f.responses.length} response{f.responses.length === 1 ? "" : "s"} ·{" "}
                        {new Date(f.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteForm(f.id);
                    }}
                    title="Delete form"
                    className="opacity-0 group-hover:opacity-100 p-1 rounded-full hover:bg-red-50 text-gray-400 hover:text-red-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-white/10 rounded-xl border border-gray-200 dark:border-white/10 overflow-hidden">
            {sorted.map((f) => (
              <div
                key={f.id}
                onClick={() => onOpenForm(f.id)}
                className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-white/5 cursor-pointer text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <ClipboardList className="w-4 h-4 text-[#673AB7] shrink-0" />
                  <span className="font-medium truncate">{f.title}</span>
                </div>
                <div className="flex items-center gap-4 text-gray-500 shrink-0">
                  <span>{f.steps.length} steps · {f.responses.length} responses</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteForm(f.id);
                    }}
                    className="p-1 rounded hover:bg-red-50 hover:text-red-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
