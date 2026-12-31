import { lazy } from "react";
import type { ToolCategoryId, ToolCategoryMeta, ToolDefinition } from "./types";

export const TOOL_CATEGORIES: ToolCategoryMeta[] = [
  {
    id: "office",
    name: "Office Suite",
    shortName: "Office",
    description: "Zero-install Docs, Slides, Sheets, Forms, Videos, Graphics & PDF Editor",
    color: "#1a73e8",
    dotColor: "#3b82f6",
  },
  {
    id: "pdf",
    name: "PDF & Converters",
    shortName: "PDF & Files",
    description: "Merge, split, compress, ZIP, and media tools",
    color: "#d93025",
    dotColor: "#ef4444",
  },
  {
    id: "design",
    name: "Image & Design",
    shortName: "Design",
    description: "Passport photos, OCR scanner, and campus posters",
    color: "#9334e6",
    dotColor: "#a855f7",
  },
  {
    id: "writing",
    name: "Integrity & Writing",
    shortName: "Writing",
    description: "Plagiarism, AI check, citations, and tone polish",
    color: "#0d9488",
    dotColor: "#14b8a6",
  },
  {
    id: "study",
    name: "Study & Calculators",
    shortName: "Study",
    description: "Flashcards, WASSCE quizzes, graphing & Periodic Table",
    color: "#ea580c",
    dotColor: "#f97316",
  },
  {
    id: "campus",
    name: "Campus & GPA",
    shortName: "Campus",
    description: "UG/KNUST/UCC/Ashesi GPA, Timetable & NSS CV",
    color: "#15803d",
    dotColor: "#22c55e",
  },
];

export const TOOL_REGISTRY: ToolDefinition[] = [
  // 1. Office Suite
  {
    id: "word-editor",
    name: "Document Editor",
    shortName: "Document Editor",
    category: "office",
    description: "Rich-text editor with Lab Report & Essay templates, tables, math, and .docx/.pdf export.",
    keywords: ["word", "docx", "document", "essay", "lab report", "letter", "write", "editor", "text"],
    badge: "DOCX",
    samplePrompt: "Open Document Editor with a Lab Report template",
    component: lazy(() => import("./office/WordEditorTool")),
  },
  {
    id: "slides-maker",
    name: "Slides Maker",
    shortName: "Slides Maker",
    category: "office",
    description: "Build decks with themes, speaker notes, paste-notes-to-slides, and .pptx export.",
    keywords: ["slides", "pptx", "powerpoint", "presentation", "deck", "notes to slides"],
    badge: "PPTX",
    samplePrompt: "Create a presentation from my lecture notes",
    component: lazy(() => import("./office/SlidesMakerTool")),
  },
  {
    id: "spreadsheet-studio",
    name: "Spreadsheet Studio",
    shortName: "Spreadsheets",
    category: "office",
    description: "Excel-compatible grid with SUM/AVERAGE/IF formulas, CSV/XLSX import & Chart.js graphs.",
    keywords: ["excel", "xlsx", "csv", "spreadsheet", "sheet", "chart", "formula", "table", "data"],
    badge: "XLSX",
    samplePrompt: "Open Spreadsheet Studio and plot a chart",
    component: lazy(() => import("./office/SpreadsheetStudioTool")),
  },
  {
    id: "videos-studio",
    name: "Videos Studio",
    shortName: "Videos",
    category: "office",
    description: "Create AI storyboards, record camera clips, convert Docs/Slides to narrated videos, and export .WebM.",
    keywords: ["vids", "videos", "video maker", "storyboard", "docs to video", "slides to video", "avatar", "record video"],
    badge: "VIDS",
    samplePrompt: "Create a narrated video from my lecture slides",
    component: lazy(() => import("./office/VideosStudioTool")),
  },
  {
    id: "graphics-studio",
    name: "Photo Studio",
    shortName: "Photo Studio",
    category: "office",
    description: "Create and edit photos, drawings, diagrams, shapes, and designs with .PNG/.JPG/.SVG export.",
    keywords: ["photo studio", "graphics", "drawings", "diagram", "vector", "shapes", "canvas", "svg", "flowchart"],
    badge: "PHOTO",
    samplePrompt: "Open Photo Studio to edit an image or create a design",
    component: lazy(() => import("./office/GraphicsStudioTool")),
  },
  {
    id: "forms-studio",
    name: "Forms Studio",
    shortName: "Forms",
    category: "office",
    description: "Build multi-step surveys & registration forms with stepper preview, share links, and CSV response export.",
    keywords: ["forms", "survey", "questionnaire", "rsvp", "registration", "feedback", "poll", "google forms"],
    badge: "FORMS",
    samplePrompt: "Create an event registration form with multi-step preview",
    component: lazy(() => import("./office/FormsStudioTool")),
  },
  {
    id: "pdf-editor-studio",
    name: "PDF Editor (Everything PDF)",
    shortName: "PDF Editor",
    category: "office",
    description: "Stirling-PDF inspired 22-in-1 PDF Editor: Merge, Split, Sign, Watermark, Redact, Stamp, Page Numbers, Rotate, Crop & Convert.",
    keywords: ["pdf editor", "stirling", "sign pdf", "watermark", "redact", "stamp", "page numbers", "merge pdf", "split pdf", "everything pdf"],
    badge: "PDF",
    samplePrompt: "Open Everything PDF Editor to sign, watermark, or merge PDFs",
    component: lazy(() => import("./office/PdfEditorStudioTool")),
  },
  {
    id: "invoice-maker",
    name: "GHS Invoice & Receipt Maker",
    shortName: "Invoices & MoMo",
    category: "office",
    description: "Create branded Ghanaian Cedi (₵) invoices & receipts with Mobile Money details, 15% VAT toggle, and PDF print.",
    keywords: ["invoice", "receipt", "momo", "mobile money", "ghs", "cedis", "billing", "vat", "business"],
    badge: "GHS",
    samplePrompt: "Create a GHS invoice with MTN MoMo payment details",
    component: lazy(() => import("./office/InvoiceMakerTool")),
  },

  // 2. PDF & File Utilities
  {
    id: "pdf-toolkit",
    name: "PDF Toolkit",
    shortName: "PDF Toolkit",
    category: "pdf",
    description: "Merge, split, rotate, reorder pages, compress size, and convert Images to PDF.",
    keywords: ["pdf", "merge", "split", "rotate", "compress", "reorder", "images to pdf", "combine"],
    badge: "Client-side",
    samplePrompt: "Merge my assignment PDFs and reorder pages",
    component: lazy(() => import("./pdf/PdfToolkitTool")),
  },
  {
    id: "file-archive",
    name: "File & Archive Tools",
    shortName: "ZIP & Convert",
    category: "pdf",
    description: "In-browser .zip extractor/compressor and document format converter (MD, HTML, TXT, JSON, CSV).",
    keywords: ["zip", "unzip", "archive", "extract", "compress", "convert", "converter", "file"],
    badge: "ZIP",
    samplePrompt: "Compress my project files into a ZIP archive",
    component: lazy(() => import("./pdf/FileArchiveTool")),
  },
  {
    id: "media-trimmer",
    name: "Audio / Video Trimmer",
    shortName: "Media Trimmer",
    category: "pdf",
    description: "Trim lecture recordings, compress clips, and extract clean audio tracks in-browser.",
    keywords: ["audio", "video", "trim", "cut", "mp3", "mp4", "extract audio", "ffmpeg", "recording"],
    badge: "Media",
    samplePrompt: "Trim my recorded lecture audio clip",
    component: lazy(() => import("./pdf/MediaTrimmerTool")),
  },

  // 3. Image Processing & Graphic Design Studio
  {
    id: "graphix-studio",
    name: "Graphix Studio (Vector & Pixel)",
    shortName: "Graphix",
    category: "design",
    description: "Affinity-style Vector, Pixel & Layout studio with artboards, pen/pencil paths, shapes, layers, Quick FX & PNG export.",
    keywords: ["graphix", "affinity", "vector", "pixel", "layout", "artboard", "layers", "shapes", "illustration", "design"],
    badge: "PRO",
    samplePrompt: "Open Graphix Studio with an A4 vector artboard",
    component: lazy(() => import("./design/GraphixStudioTool")),
  },
  {
    id: "image-processor",
    name: "Image Resizer & Passport Photo",
    shortName: "Image & Passport",
    category: "design",
    description: "Convert JPG/PNG/WEBP, batch compress, and 1-click WASSCE / Exam / Passport photo presets.",
    keywords: ["image", "resize", "crop", "convert", "jpg", "png", "webp", "heic", "passport", "photo", "compress"],
    badge: "Presets",
    samplePrompt: "Resize my photo to Ghana Passport / Exam dimensions",
    component: lazy(() => import("./design/ImageProcessorTool")),
  },
  {
    id: "document-scanner",
    name: "Whiteboard Scanner + OCR",
    shortName: "Scanner & OCR",
    category: "design",
    description: "Enhance whiteboard/notebook photos with high-contrast scan filters and extract text via OCR.",
    keywords: ["ocr", "scan", "scanner", "whiteboard", "notes", "extract text", "handwriting", "photo to text"],
    badge: "OCR",
    samplePrompt: "Scan my whiteboard photo and extract editable text",
    component: lazy(() => import("./design/DocumentScannerTool")),
  },
  {
    id: "poster-studio",
    name: "Poster & Diagram Studio",
    shortName: "Poster Studio",
    category: "design",
    description: "Canva-lite canvas for SRC campaign posters, campus event flyers, flowcharts & QR codes.",
    keywords: ["poster", "flyer", "src", "campaign", "design", "canva", "diagram", "flowchart", "qr", "qr code"],
    badge: "Canvas",
    samplePrompt: "Design an SRC campaign poster with a QR code",
    component: lazy(() => import("./design/PosterStudioTool")),
  },
  {
    id: "qr-code-studio",
    name: "QR Code Studio",
    shortName: "QR Code",
    category: "design",
    description: "Generate custom PNG/SVG QR codes for links, Wi-Fi, vCards, WhatsApp & MoMo, plus batch ZIP export and scanner.",
    keywords: ["qr", "qr code", "barcode", "wifi qr", "vcard", "whatsapp qr", "momo qr", "generator", "svg", "scan"],
    badge: "PNG/SVG",
    samplePrompt: "Generate a custom QR code for my website, Wi-Fi, or MoMo",
    component: lazy(() => import("./design/QrCodeStudioTool")),
  },
  {
    id: "site-builder",
    name: "SitePress AI (WordPress Builder)",
    shortName: "SitePress AI",
    category: "design",
    description: "AI-powered WordPress-style site builder with pages, Gutenberg blocks, CMS blog posts, themes, plugins, and HTML/ZIP export.",
    keywords: ["website", "site builder", "wordpress", "ai website", "landing page", "blog", "cms", "html", "web design"],
    badge: "AI SITE",
    samplePrompt: "Build a WordPress-style business or school website with AI",
    component: lazy(() => import("./design/SiteBuilderTool")),
  },

  // 4. Academic Integrity & Writing Suite
  {
    id: "plagiarism-checker",
    name: "Plagiarism & AI Checker",
    shortName: "Plagiarism & AI",
    category: "writing",
    description: "Split-view similarity %, AI probability, highlighted sentences, TF-IDF & readability metrics.",
    keywords: ["plagiarism", "ai", "detector", "check", "similarity", "integrity", "turnitin", "readability"],
    badge: "Analyzer",
    samplePrompt: "Check my essay for plagiarism and AI probability",
    component: lazy(() => import("./writing/PlagiarismCheckerTool")),
  },
  {
    id: "citation-paraphraser",
    name: "Citations & Paraphraser",
    shortName: "Citations",
    category: "writing",
    description: "Instant APA, MLA, Harvard, Chicago & IEEE reference generator + academic tone polisher.",
    keywords: ["citation", "cite", "apa", "mla", "harvard", "chicago", "ieee", "reference", "paraphrase", "bibliography"],
    badge: "APA/IEEE",
    samplePrompt: "Generate APA 7th edition citations and polish my paragraph",
    component: lazy(() => import("./writing/CitationParaphraserTool")),
  },

  // 5. Study, Revision & Math/Science Tools
  {
    id: "flashcards-quiz",
    name: "Flashcards & Quiz Engine",
    shortName: "Flashcards",
    category: "study",
    description: "Auto-generate flip cards & timed MCQ quizzes (WASSCE / University) from pasted lecture notes.",
    keywords: ["flashcard", "quiz", "mcq", "wassce", "study", "revise", "revision", "test", "exam", "notes"],
    badge: "WASSCE",
    samplePrompt: "Turn my lecture notes into WASSCE practice flashcards",
    component: lazy(() => import("./study/FlashcardsQuizTool")),
  },
  {
    id: "scientific-calculator",
    name: "Scientific & Graphing Calc",
    shortName: "Math & Science",
    category: "study",
    description: "Equation solver, live function plotter, unit/GHS currency converter & interactive Periodic Table.",
    keywords: ["calculator", "math", "graph", "plot", "equation", "periodic table", "chemistry", "unit", "ghs", "cedis", "currency"],
    badge: "STEM",
    samplePrompt: "Plot y = sin(x) * x and open the Periodic Table",
    component: lazy(() => import("./study/ScientificCalculatorTool")),
  },
  {
    id: "mark-scripts",
    name: "Mark Scripts",
    shortName: "Mark Scripts",
    category: "study",
    description: "Auto-mark exam & assignment scripts (MCQ, short answer, essay rubrics), annotate red-pen remarks, and export class CSV mark sheets.",
    keywords: ["mark scripts", "grading", "exam", "marking scheme", "rubric", "teacher", "lecturer", "scores", "assessment", "scripts"],
    badge: "MARK",
    samplePrompt: "Open Mark Scripts to grade student exam scripts",
    component: lazy(() => import("./study/MarkScriptsTool")),
  },
  {
    id: "exam-scheduler",
    name: "Exam & Test Scheduler",
    shortName: "Exam Scheduler",
    category: "study",
    description: "Schedule timed exams and share Exambook-style full-screen lockdown links that pause all other distractions.",
    keywords: ["exam", "test", "schedule", "exambook", "lockdown", "proctor", "quiz", "timed", "wassce", "assessment"],
    badge: "EXAM",
    samplePrompt: "Schedule a timed Exambook lockdown exam and generate a shareable link",
    component: lazy(() => import("./study/ExamSchedulerTool")),
  },

  // 6. Ghana Student Productivity Utilities
  {
    id: "gpa-calculator",
    name: "Ghana GPA / CWA Calculator",
    shortName: "GPA / CWA",
    category: "campus",
    description: "UG, KNUST, UCC & Ashesi 4.0 GPA and 100-pt CWA calculator with Target Grade Simulator.",
    keywords: ["gpa", "cwa", "knust", "ug", "legon", "ucc", "ashesi", "grade", "transcript", "first class", "semester"],
    badge: "UG · KNUST",
    samplePrompt: "Calculate my KNUST CWA and simulate target grades",
    component: lazy(() => import("./campus/GpaCalculatorTool")),
  },
  {
    id: "timetable-pomodoro",
    name: "Timetable & Pomodoro",
    shortName: "Timetable",
    category: "campus",
    description: "Weekly class schedule, exam countdown cards, and distraction-free Pomodoro focus timer.",
    keywords: ["timetable", "schedule", "class", "countdown", "exam", "pomodoro", "timer", "focus", "planner"],
    badge: "Focus",
    samplePrompt: "Open my weekly class timetable and start a 25m Pomodoro",
    component: lazy(() => import("./campus/TimetablePomodoroTool")),
  },
  {
    id: "cv-builder",
    name: "CV & NSS Cover Letter",
    shortName: "CV & NSS",
    category: "campus",
    description: "Build an academic/internship CV and Ghana National Service (NSS) cover letter with PDF export.",
    keywords: ["cv", "resume", "nss", "cover letter", "internship", "job", "application", "career"],
    badge: "NSS Ready",
    samplePrompt: "Build my internship CV and NSS cover letter",
    component: lazy(() => import("./campus/CvBuilderTool")),
  },
  {
    id: "lesson-notes",
    name: "GES Lesson Note Builder",
    shortName: "Lesson Notes",
    category: "campus",
    description: "Build NaCCA/GES-aligned weekly lesson plans with Strands, Indicators, TLMs, and Starter/Main/Plenary phases.",
    keywords: ["lesson note", "lesson plan", "ges", "nacca", "teacher", "nss", "strand", "indicator", "curriculum"],
    badge: "GES",
    samplePrompt: "Create a GES/NaCCA weekly lesson note",
    component: lazy(() => import("./campus/LessonNoteTool")),
  },
];

export function getToolById(id: string): ToolDefinition | undefined {
  return TOOL_REGISTRY.find((t) => t.id === id);
}

export function getToolsByCategory(category: ToolCategoryId): ToolDefinition[] {
  return TOOL_REGISTRY.filter((t) => t.category === category);
}

export function searchTools(query: string): ToolDefinition[] {
  const q = query.trim().toLowerCase();
  if (!q) return TOOL_REGISTRY;
  return TOOL_REGISTRY.filter(
    (t) =>
      t.name.toLowerCase().includes(q) ||
      t.shortName.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q) ||
      t.keywords.some((k) => k.toLowerCase().includes(q))
  );
}

/**
 * Smart intent router for the bottom/center prompt bar.
 * Matches user natural language or attached file extensions to the best tool.
 */
export function matchToolFromPrompt(
  prompt: string,
  files: File[] = []
): ToolDefinition | null {
  const q = prompt.trim().toLowerCase();

  if (q) {
    let bestTool: ToolDefinition | null = null;
    let bestScore = 0;

    for (const tool of TOOL_REGISTRY) {
      let score = 0;
      if (q.includes(tool.id.replace("-", " "))) score += 10;
      if (q.includes(tool.shortName.toLowerCase())) score += 8;
      if (q.includes(tool.name.toLowerCase())) score += 10;

      for (const kw of tool.keywords) {
        if (q.includes(kw.toLowerCase())) {
          score += kw.length > 4 ? 5 : 3;
        }
      }
      if (score > bestScore) {
        bestScore = score;
        bestTool = tool;
      }
    }

    if (bestTool && bestScore >= 3) {
      return bestTool;
    }
  }

  // Fallback: inspect attached file type
  if (files.length > 0) {
    const ext = files[0].name.split(".").pop()?.toLowerCase() || "";
    if (ext === "pdf") return getToolById("pdf-toolkit") ?? null;
    if (ext === "docx" || ext === "doc") return getToolById("word-editor") ?? null;
    if (ext === "xlsx" || ext === "xls" || ext === "csv") return getToolById("spreadsheet-studio") ?? null;
    if (ext === "pptx" || ext === "ppt") return getToolById("slides-maker") ?? null;
    if (ext === "zip") return getToolById("file-archive") ?? null;
    if (["png", "jpg", "jpeg", "webp", "heic"].includes(ext)) return getToolById("image-processor") ?? null;
    if (["mp3", "wav", "m4a", "mp4", "webm", "mov"].includes(ext)) return getToolById("media-trimmer") ?? null;
  }

  return null;
}
