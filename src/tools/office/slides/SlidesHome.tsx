"use client";

import React, { useState } from "react";
import { Search, Trash2, Bot, ArrowUpDown, Presentation } from "lucide-react";
import { formatRelativeDate } from "@/lib/utils";
import { SLIDE_THEMES, createSlideFromLayout, type SlideData } from "./types";

export interface SavedPresentation {
  id: string;
  title: string;
  slides: SlideData[];
  updatedAt: number;
}

interface SlidesHomeProps {
  decks: SavedPresentation[];
  onOpenDeck: (deck: SavedPresentation) => void;
  onCreateFromTemplate: (title: string, slides: SlideData[]) => void;
  onDeleteDeck: (id: string) => void;
  onOpenNotesGenerator: () => void;
}

const HOME_TEMPLATES = [
  {
    id: "blank",
    label: "Blank presentation",
    subtitle: "",
    previewBg: "#ffffff",
    accent: "#1a73e8",
    isBlank: true,
    build: () => [createSlideFromLayout("title-body", SLIDE_THEMES[4])],
  },
  {
    id: "coral",
    label: "Simple Snacks",
    subtitle: "Coral minimal",
    previewBg: "#ffffff",
    accent: "#f05a5b",
    build: () => [
      createSlideFromLayout("title", SLIDE_THEMES[0]),
      createSlideFromLayout("title-body", SLIDE_THEMES[0]),
      createSlideFromLayout("section", SLIDE_THEMES[0]),
    ],
  },
  {
    id: "portfolio",
    label: "Student Portfolio",
    subtitle: "Academic deck",
    previewBg: "#0f172a",
    accent: "#38bdf8",
    build: () => [
      createSlideFromLayout("title", SLIDE_THEMES[1]),
      createSlideFromLayout("two-col", SLIDE_THEMES[1]),
      createSlideFromLayout("big-number", SLIDE_THEMES[1]),
    ],
  },
  {
    id: "big-idea",
    label: "Your big idea",
    subtitle: "Pitch deck",
    previewBg: "#ea580c",
    accent: "#ffffff",
    build: () => [
      {
        id: `bi-1-${Date.now()}`,
        background: "#ea580c",
        transition: "fade" as const,
        notes: "",
        elements: [
          { id: `bi-t-${Date.now()}`, type: "text" as const, x: 10, y: 28, w: 80, h: 28, text: "Making Presentations That Stick", fontSize: 40, bold: true, color: "#ffffff" },
          { id: `bi-s-${Date.now()}`, type: "text" as const, x: 10, y: 64, w: 70, h: 12, text: "Presented by Student Innovation Team", fontSize: 18, color: "#ffedd5" },
        ],
      },
      createSlideFromLayout("main-point", SLIDE_THEMES[4]),
    ],
  },
  {
    id: "science",
    label: "Science & Lab",
    subtitle: "STEM report",
    previewBg: "#064e3b",
    accent: "#34d399",
    build: () => [
      createSlideFromLayout("title", SLIDE_THEMES[3]),
      createSlideFromLayout("title-body", SLIDE_THEMES[3]),
      createSlideFromLayout("big-number", SLIDE_THEMES[3]),
    ],
  },
  {
    id: "knust",
    label: "Campus Seminar",
    subtitle: "KNUST Gold",
    previewBg: "#1c1917",
    accent: "#f59e0b",
    build: () => [
      createSlideFromLayout("title", SLIDE_THEMES[2]),
      createSlideFromLayout("two-col", SLIDE_THEMES[2]),
    ],
  },
];

export function SlidesHome({
  decks,
  onOpenDeck,
  onCreateFromTemplate,
  onDeleteDeck,
  onOpenNotesGenerator,
}: SlidesHomeProps) {
  const [query, setQuery] = useState("");
  const [sortAlpha, setSortAlpha] = useState(false);

  const visibleDecks = decks
    .filter((d) => d.title.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => (sortAlpha ? a.title.localeCompare(b.title) : b.updatedAt - a.updatedAt));

  return (
    <div className="bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 overflow-hidden shadow-xs">
      {/* Top Bar matching Google Slides Front Page */}
      <div className="flex flex-wrap items-center justify-between gap-3 pl-14 pr-5 pt-5 pb-3 border-b border-gray-100 dark:border-white/10">
        <div className="relative flex-1 max-w-lg">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search presentations..."
            className="w-full pl-9 pr-4 py-2 rounded-full bg-[#F0F4F8] dark:bg-white/10 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/30"
          />
        </div>

        <button
          onClick={onOpenNotesGenerator}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 hover:bg-amber-100"
        >
          <Bot className="w-3.5 h-3.5" />
          <span>Notes → Slides</span>
        </button>
      </div>

      {/* Start a new presentation — Template Gallery Strip */}
      <div className="bg-[#fafafa] dark:bg-[#1b1c1e] px-6 py-5">
        <div className="flex items-center justify-between mb-3.5">
          <h3 className="text-sm font-medium text-gray-800 dark:text-gray-200">
            Start a new presentation
          </h3>
          <span className="text-xs text-gray-500">Template gallery</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3.5">
          {HOME_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              onClick={() =>
                onCreateFromTemplate(
                  tpl.isBlank ? "Untitled presentation" : tpl.label,
                  tpl.build()
                )
              }
              className="group text-left flex flex-col gap-1.5"
            >
              <div
                className="aspect-video w-full rounded-md border border-gray-200 dark:border-white/15 overflow-hidden group-hover:border-amber-500 group-hover:shadow-md  flex items-center justify-center relative"
                style={{ backgroundColor: tpl.previewBg }}
              >
                {tpl.isBlank ? (
                  <svg width="34" height="34" viewBox="0 0 36 36">
                    <path fill="#F59E0B" d="M16 6h4v10h10v4H20v10h-4V20H6v-4h10z" />
                  </svg>
                ) : (
                  <div className="w-full h-full p-2.5 flex flex-col justify-center items-center text-center">
                    <div
                      className="w-4/5 h-3/4 rounded-sm flex items-center justify-center px-2 border"
                      style={{
                        backgroundColor: tpl.previewBg === "#ffffff" ? tpl.accent : "rgba(255,255,255,0.12)",
                        borderColor: tpl.accent,
                      }}
                    >
                      <span className="text-[10px] font-bold text-white leading-tight line-clamp-2">
                        {tpl.label}
                      </span>
                    </div>
                  </div>
                )}
              </div>
              <div>
                <div className="text-xs font-medium text-gray-800 dark:text-gray-200 truncate">
                  {tpl.label}
                </div>
                {tpl.subtitle && (
                  <div className="text-[10.5px] text-gray-400 truncate">{tpl.subtitle}</div>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Recent Presentations Grid */}
      <div className="px-6 py-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-gray-800 dark:text-gray-200">
            Recent presentations
          </h3>
          <button
            onClick={() => setSortAlpha((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            <span>{sortAlpha ? "A–Z" : "Last opened"}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {visibleDecks.map((deck) => {
            const firstSlide = deck.slides[0];
            return (
              <div
                key={deck.id}
                onClick={() => onOpenDeck(deck)}
                className="group rounded-xl border border-gray-200 dark:border-white/10 hover:border-amber-500 overflow-hidden bg-white dark:bg-[#252628] cursor-pointer  hover:shadow-md flex flex-col"
              >
                {/* Live 16:9 Slide 1 Preview */}
                <div
                  className="aspect-video w-full relative overflow-hidden border-b border-gray-100 dark:border-white/10"
                  style={{ backgroundColor: firstSlide?.background || "#ffffff" }}
                >
                  <div
                    className="origin-top-left pointer-events-none"
                    style={{ width: "960px", height: "540px", transform: "scale(0.22)" }}
                  >
                    {firstSlide?.elements.map((el) => {
                      const style: React.CSSProperties = {
                        position: "absolute",
                        left: `${el.x}%`,
                        top: `${el.y}%`,
                        width: `${el.w}%`,
                        height: `${el.h}%`,
                      };
                      if (el.type === "shape") {
                        return (
                          <div
                            key={el.id}
                            style={{
                              ...style,
                              backgroundColor: el.fill || "#f05a5b",
                              borderRadius: el.shapeKind === "circle" ? "9999px" : el.shapeKind === "rounded" ? "16px" : "0px",
                            }}
                          />
                        );
                      }
                      if (el.type === "text") {
                        return (
                          <div
                            key={el.id}
                            style={{
                              ...style,
                              fontSize: `${el.fontSize || 20}px`,
                              fontWeight: el.bold ? 700 : 400,
                              color: el.color || "#1f2937",
                              textAlign: el.align || "left",
                            }}
                            className="overflow-hidden"
                          >
                            {el.text}
                          </div>
                        );
                      }
                      return null;
                    })}
                  </div>
                </div>

                {/* Card Footer */}
                <div className="p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-gray-900 dark:text-gray-100 truncate">
                      {deck.title}
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] text-gray-400">
                      <Presentation className="w-3.5 h-3.5 text-[#FBBC04] shrink-0" />
                      <span>Opened {formatRelativeDate(deck.updatedAt)}</span>
                    </div>
                  </div>
                  {decks.length > 1 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteDeck(deck.id);
                      }}
                      title="Delete presentation"
                      className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-gray-400 hover:text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
