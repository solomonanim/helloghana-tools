export type SlideElementType = "text" | "shape" | "image" | "table";

export type ShapeKind =
  | "rect"
  | "rounded"
  | "circle"
  | "line"
  | "framed-card"
  | "arrow-right"
  | "arrow-left"
  | "triangle"
  | "callout"
  | "star";

export interface SlideElement {
  id: string;
  type: SlideElementType;
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  w: number; // percentage 0..100
  h: number; // percentage 0..100
  text?: string;
  fontFamily?: string;
  fontSize?: number; // px on 960x540 stage
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  letterSpacing?: number;
  lineHeight?: number;
  highlightColor?: string;
  align?: "left" | "center" | "right" | "justify";
  valign?: "top" | "middle" | "bottom";
  color?: string;
  fill?: string;
  borderColor?: string;
  borderWidth?: number;
  borderStyle?: "solid" | "dashed" | "dotted" | "double";
  borderRadius?: number;
  rotate?: number;
  flipX?: boolean;
  flipY?: boolean;
  shapeKind?: ShapeKind;
  src?: string; // for image
  rows?: string[][]; // for table
}

export const FONT_FAMILIES = [
  "Arial",
  "Inter",
  "Georgia",
  "Times New Roman",
  "Courier New",
  "Trebuchet MS",
  "Verdana",
] as const;

export type SlideTransition = "none" | "fade" | "slide" | "zoom";

export interface SlideComment {
  id: string;
  text: string;
  author: string;
  createdAt: number;
  resolved?: boolean;
}

export interface SlideData {
  id: string;
  background: string;
  transition: SlideTransition;
  notes: string;
  skipped?: boolean;
  comments?: SlideComment[];
  elements: SlideElement[];
}

export interface DeckTheme {
  id: string;
  name: string;
  bg: string;
  accent: string;
  text: string;
  muted: string;
}

export const SLIDE_THEMES: DeckTheme[] = [
  { id: "coral", name: "Coral Studio", bg: "#ffffff", accent: "#f05a5b", text: "#1f2937", muted: "#6b7280" },
  { id: "ghana-blue", name: "Hello Ghana Blue", bg: "#0f172a", accent: "#38bdf8", text: "#f8fafc", muted: "#94a3b8" },
  { id: "knust-gold", name: "KNUST Gold", bg: "#1c1917", accent: "#f59e0b", text: "#fafaf9", muted: "#a8a29e" },
  { id: "emerald", name: "Campus Emerald", bg: "#064e3b", accent: "#34d399", text: "#ecfdf5", muted: "#a7f3d0" },
  { id: "academic", name: "Clean Academic", bg: "#f8fafc", accent: "#1a73e8", text: "#0f172a", muted: "#475569" },
];

export const DEFAULT_DECK_SLIDES: SlideData[] = [
  {
    id: "sl-1",
    background: "#ffffff",
    transition: "fade",
    notes: "Welcome the class and introduce your presentation topic.",
    elements: [
      {
        id: "el-card",
        type: "shape",
        shapeKind: "framed-card",
        x: 30,
        y: 12,
        w: 40,
        h: 76,
        fill: "#f05a5b",
        borderColor: "#ffffff",
      },
      {
        id: "el-title",
        type: "text",
        x: 31,
        y: 38,
        w: 38,
        h: 18,
        text: "Simple Snacks",
        fontSize: 36,
        bold: true,
        align: "center",
        color: "#ffffff",
      },
      {
        id: "el-sub",
        type: "text",
        x: 34,
        y: 66,
        w: 32,
        h: 10,
        text: "By Your Name",
        fontSize: 22,
        bold: true,
        align: "center",
        color: "#ffffff",
      },
    ],
  },
  {
    id: "sl-2",
    background: "#ffffff",
    transition: "slide",
    notes: "Explain the background and core motivation behind the project.",
    elements: [
      {
        id: "el-2-h",
        type: "text",
        x: 7,
        y: 10,
        w: 80,
        h: 12,
        text: "About this presentation",
        fontSize: 32,
        bold: true,
        align: "left",
        color: "#f05a5b",
      },
      {
        id: "el-2-b",
        type: "text",
        x: 7,
        y: 26,
        w: 84,
        h: 52,
        text: "• Built directly in Hello Ghana Slides with zero desktop installs.\n• Click any text box or shape on the canvas to edit or drag it.\n• Export to Microsoft PowerPoint (.pptx), PDF, PNG, JPG, or SVG anytime.",
        fontSize: 20,
        align: "left",
        color: "#374151",
      },
      {
        id: "el-2-bar",
        type: "shape",
        shapeKind: "rect",
        x: 7,
        y: 88,
        w: 86,
        h: 1.5,
        fill: "#f05a5b",
      },
    ],
  },
  {
    id: "sl-3",
    background: "#f05a5b",
    transition: "zoom",
    notes: "Section divider slide before diving into key findings.",
    elements: [
      {
        id: "el-3-t",
        type: "text",
        x: 15,
        y: 40,
        w: 70,
        h: 18,
        text: "Key Highlights",
        fontSize: 44,
        bold: true,
        align: "center",
        color: "#ffffff",
      },
    ],
  },
  {
    id: "sl-4",
    background: "#ffffff",
    transition: "fade",
    notes: "Walk through the two-column comparison.",
    elements: [
      {
        id: "el-4-right",
        type: "shape",
        shapeKind: "rect",
        x: 52,
        y: 0,
        w: 48,
        h: 100,
        fill: "#f05a5b",
      },
      {
        id: "el-4-left-t",
        type: "text",
        x: 6,
        y: 34,
        w: 40,
        h: 16,
        text: "Project Summary",
        fontSize: 34,
        bold: true,
        align: "left",
        color: "#f05a5b",
      },
      {
        id: "el-4-left-s",
        type: "text",
        x: 6,
        y: 52,
        w: 40,
        h: 16,
        text: "Clean split layout ready for campus presentations & group projects.",
        fontSize: 16,
        align: "left",
        color: "#4b5563",
      },
      {
        id: "el-4-right-b",
        type: "text",
        x: 57,
        y: 22,
        w: 38,
        h: 58,
        text: "Key Takeaways\n\n• 100% browser-based\n• Instant .pptx export\n• Works offline in IndexedDB\n• Drag, resize & style freely",
        fontSize: 20,
        align: "left",
        color: "#ffffff",
      },
    ],
  },
];

export function createSlideFromLayout(layout: string, theme: DeckTheme): SlideData {
  const id = `sl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  if (layout === "title") {
    return {
      id,
      background: theme.bg,
      transition: "fade",
      notes: "",
      elements: [
        { id: `fc-${Date.now()}`, type: "shape", shapeKind: "framed-card", x: 30, y: 12, w: 40, h: 76, fill: theme.accent, borderColor: "#ffffff" },
        { id: `t1-${Date.now()}`, type: "text", x: 31, y: 38, w: 38, h: 18, text: "Presentation Title", fontSize: 34, bold: true, align: "center", color: "#ffffff" },
        { id: `t2-${Date.now()}`, type: "text", x: 34, y: 66, w: 32, h: 10, text: "Subtitle / Author", fontSize: 20, bold: true, align: "center", color: "#ffffff" },
      ],
    };
  }
  if (layout === "section") {
    return {
      id,
      background: theme.accent,
      transition: "fade",
      notes: "",
      elements: [
        {
          id: `e-${Date.now()}`,
          type: "text",
          x: 12,
          y: 38,
          w: 76,
          h: 22,
          text: "Section Title",
          fontSize: 44,
          bold: true,
          align: "center",
          color: "#ffffff",
        },
      ],
    };
  }
  if (layout === "two-col") {
    return {
      id,
      background: theme.bg,
      transition: "fade",
      notes: "",
      elements: [
        { id: `e1-${Date.now()}`, type: "text", x: 6, y: 8, w: 88, h: 12, text: "Comparison / Two Columns", fontSize: 30, bold: true, color: theme.accent },
        { id: `e2-${Date.now()}`, type: "text", x: 6, y: 26, w: 41, h: 60, text: "Column 1\n• Point A\n• Point B", fontSize: 18, color: theme.text },
        { id: `e3-${Date.now()}`, type: "text", x: 52, y: 26, w: 41, h: 60, text: "Column 2\n• Point C\n• Point D", fontSize: 18, color: theme.text },
      ],
    };
  }
  if (layout === "title-only") {
    return {
      id,
      background: theme.bg,
      transition: "fade",
      notes: "",
      elements: [
        { id: `e1-${Date.now()}`, type: "text", x: 7, y: 10, w: 86, h: 14, text: "Slide Title", fontSize: 36, bold: true, color: theme.accent },
      ],
    };
  }
  if (layout === "main-point") {
    return {
      id,
      background: "#334155",
      transition: "fade",
      notes: "",
      elements: [
        { id: `e1-${Date.now()}`, type: "text", x: 10, y: 34, w: 80, h: 30, text: "One big takeaway statement goes here.", fontSize: 40, bold: true, align: "left", color: "#ffffff" },
      ],
    };
  }
  if (layout === "big-number") {
    return {
      id,
      background: theme.bg,
      transition: "fade",
      notes: "",
      elements: [
        { id: `e1-${Date.now()}`, type: "text", x: 15, y: 24, w: 70, h: 30, text: "98%", fontSize: 72, bold: true, align: "center", color: theme.accent },
        { id: `e2-${Date.now()}`, type: "text", x: 15, y: 60, w: 70, h: 16, text: "Key metric or survey result description", fontSize: 22, align: "center", color: theme.muted },
      ],
    };
  }
  if (layout === "blank") {
    return { id, background: theme.bg, transition: "fade", notes: "", elements: [] };
  }
  // Default: Title & Body
  return {
    id,
    background: theme.bg,
    transition: "fade",
    notes: "",
    elements: [
      { id: `e1-${Date.now()}`, type: "text", x: 7, y: 10, w: 86, h: 14, text: "Click to add title", fontSize: 32, bold: true, color: theme.accent },
      { id: `e2-${Date.now()}`, type: "text", x: 7, y: 28, w: 86, h: 56, text: "• Click to add bullet points\n• Drag any box to reposition\n• Use the toolbar to add shapes or images", fontSize: 20, color: theme.text },
    ],
  };
}
