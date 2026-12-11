"use client";

import React, { useState } from "react";
import {
  List,
  LayoutGrid,
  ArrowDownAZ,
  FolderOpen,
  Shapes,
  Trash2,
  Plus,
} from "lucide-react";

export interface GraphicElement {
  id: string;
  type: "rect" | "rounded" | "ellipse" | "triangle" | "star" | "arrow" | "text" | "image" | "line";
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
  text?: string;
  fontSize?: number;
  textColor?: string;
  bold?: boolean;
  italic?: boolean;
  src?: string;
  rotation?: number;
  opacity?: number;
}

export interface SavedGraphic {
  id: string;
  title: string;
  width: number;
  height: number;
  bg: string; // "transparent" or hex
  elements: GraphicElement[];
  updatedAt: number;
}

interface GraphicsHomeProps {
  graphics: SavedGraphic[];
  onCreateBlank: () => void;
  onImportImage: (f: File) => void;
  onOpenGraphic: (id: string) => void;
  onDeleteGraphic: (id: string) => void;
}

export function GraphicsHome({
  graphics,
  onCreateBlank,
  onImportImage,
  onOpenGraphic,
  onDeleteGraphic,
}: GraphicsHomeProps) {
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortAlpha, setSortAlpha] = useState(false);

  const sorted = [...graphics].sort((a, b) =>
    sortAlpha ? a.title.localeCompare(b.title) : b.updatedAt - a.updatedAt
  );

  return (
    <div className="rounded-2xl bg-white dark:bg-[#1e1f20] border border-gray-200/80 dark:border-white/10 shadow-sm overflow-hidden min-h-[600px]">
      {/* Top "Start a new image" Section matching screenshot */}
      <div className="bg-[#fafafa] dark:bg-[#1b1c1e] pl-14 pr-6 py-7 border-b border-gray-200/70 dark:border-white/10">
        <div className="w-full space-y-4">
          <h2 className="text-sm font-medium text-gray-700 dark:text-gray-200">
            Start a new image
          </h2>

          <div className="flex flex-wrap items-start gap-4">
            <button
              type="button"
              onClick={onCreateBlank}
              className="group text-left space-y-1.5"
            >
              <div className="w-40 h-28 rounded-lg bg-white dark:bg-[#1e1f20] border border-gray-200 dark:border-white/15 group-hover:border-gray-400 dark:group-hover:border-white/30 group-hover:shadow-md  flex items-center justify-center">
                <Plus className="w-10 h-10 text-gray-600 dark:text-gray-300" />
              </div>
              <div className="text-xs font-medium text-gray-700 dark:text-gray-200">
                Blank image
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Recent Images Section */}
      <div className="w-full px-6 py-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-gray-800 dark:text-gray-200">
            Recent images
          </h3>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span className="hidden sm:inline px-2 py-1 rounded hover:bg-gray-100 dark:hover:bg-white/10">
              Owned by anyone ▾
            </span>
            <button
              type="button"
              onClick={() => setViewMode(viewMode === "grid" ? "list" : "grid")}
              title="Toggle grid/list view"
              className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-white/10"
            >
              {viewMode === "grid" ? <List className="w-4 h-4" /> : <LayoutGrid className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setSortAlpha((v) => !v)}
              title="Sort A-Z"
              className={`p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 ${
                sortAlpha ? "text-[#EA4335] bg-red-50 dark:bg-red-500/15" : ""
              }`}
            >
              <ArrowDownAZ className="w-4 h-4" />
            </button>
            <label
              title="Open image file"
              className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 cursor-pointer"
            >
              <FolderOpen className="w-4 h-4" />
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.[0]) onImportImage(e.target.files[0]);
                }}
              />
            </label>
          </div>
        </div>

        {sorted.length === 0 ? (
          <div className="rounded-xl border border-gray-200/80 dark:border-white/10 py-14 text-center space-y-1">
            <div className="text-sm font-medium text-gray-700 dark:text-gray-200">
              No images yet
            </div>
            <p className="text-xs text-gray-500">
              Create a new image above to get started
            </p>
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {sorted.map((g) => (
              <div
                key={g.id}
                onClick={() => onOpenGraphic(g.id)}
                className="group rounded-xl border border-gray-200 dark:border-white/10 hover:border-[#EA4335] hover:shadow-md overflow-hidden cursor-pointer bg-white dark:bg-[#252628] "
              >
                <div
                  className="aspect-[4/3] relative overflow-hidden flex items-center justify-center"
                  style={{
                    backgroundColor: g.bg === "transparent" ? "#f8fafc" : g.bg,
                    backgroundImage:
                      g.bg === "transparent"
                        ? "linear-gradient(45deg, #e5e7eb 25%, transparent 25%), linear-gradient(-45deg, #e5e7eb 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e5e7eb 75%), linear-gradient(-45deg, transparent 75%, #e5e7eb 75%)"
                        : undefined,
                    backgroundSize: "12px 12px",
                    backgroundPosition: "0 0, 0 6px, 6px -6px, -6px 0px",
                  }}
                >
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-white/85 dark:bg-black/50 text-gray-700 dark:text-gray-200">
                    {g.elements.length} layer{g.elements.length === 1 ? "" : "s"}
                  </span>
                </div>
                <div className="px-3 py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-medium truncate">{g.title}</div>
                    <div className="text-[10px] text-gray-500 flex items-center gap-1 mt-0.5">
                      <Shapes className="w-3 h-3 text-[#EA4335]" />
                      <span>{new Date(g.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteGraphic(g.id);
                    }}
                    title="Delete image"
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
            {sorted.map((g) => (
              <div
                key={g.id}
                onClick={() => onOpenGraphic(g.id)}
                className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-white/5 cursor-pointer text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Shapes className="w-4 h-4 text-[#EA4335] shrink-0" />
                  <span className="font-medium truncate">{g.title}</span>
                </div>
                <div className="flex items-center gap-4 text-gray-500 shrink-0">
                  <span>{g.width}×{g.height}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteGraphic(g.id);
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
