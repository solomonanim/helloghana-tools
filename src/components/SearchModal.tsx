"use client";

import React, { useEffect, useRef, useState } from "react";
import { Search, X, Bot } from "lucide-react";
import { TOOL_REGISTRY, searchTools } from "@/tools/registry";
import type { SavedProject } from "@/lib/storage";
import { formatRelativeDate } from "@/lib/utils";

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  projects: SavedProject[];
  onSelectTool: (toolId: string) => void;
  onSelectProject: (project: SavedProject) => void;
}

export function SearchModal({
  open,
  onClose,
  projects,
  onSelectTool,
  onSelectProject,
}: SearchModalProps) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const filteredProjects = projects.filter(
    (p) =>
      !query.trim() ||
      p.title.toLowerCase().includes(query.toLowerCase()) ||
      (p.preview && p.preview.toLowerCase().includes(query.toLowerCase()))
  );

  const filteredTools = query.trim() ? searchTools(query) : TOOL_REGISTRY.slice(0, 6);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[560px] rounded-3xl bg-white dark:bg-[#1e1f20] shadow-2xl border border-black/5 dark:border-white/10 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top search input row matching screenshot #4 */}
        <div className="flex items-center gap-3 px-6 py-4 border-b border-gray-100 dark:border-white/10">
          <Search className="w-5 h-5 text-gray-500 dark:text-gray-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tools, calculators, or saved projects..."
            className="w-full bg-transparent text-[15px] text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:outline-none"
          />
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 text-gray-500 dark:text-gray-400 "
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable results list */}
        <div className="max-h-[420px] overflow-y-auto px-4 py-3 space-y-4">
          {filteredProjects.length > 0 && (
            <div>
              <div className="px-2 pb-1.5 text-xs font-medium text-gray-400 dark:text-gray-500">
                Recent
              </div>
              <div className="space-y-0.5">
                {filteredProjects.map((project) => (
                  <button
                    key={project.id}
                    onClick={() => {
                      onSelectProject(project);
                      onClose();
                    }}
                    className="w-full flex items-center justify-between gap-4 px-3 py-2.5 rounded-xl text-left hover:bg-gray-100/80 dark:hover:bg-white/5  group"
                  >
                    <span className="text-[14px] text-gray-800 dark:text-gray-200 truncate font-normal group-hover:text-black dark:group-hover:text-white">
                      {project.title}
                    </span>
                    <span className="text-xs text-gray-400 dark:text-gray-500 shrink-0">
                      {formatRelativeDate(project.updatedAt)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="px-2 pb-1.5 text-xs font-medium text-gray-400 dark:text-gray-500">
              {query.trim() ? "Matching Tools" : "Quick-Launch Tools"}
            </div>
            <div className="space-y-0.5">
              {filteredTools.map((tool) => (
                <button
                  key={tool.id}
                  onClick={() => {
                    onSelectTool(tool.id);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left hover:bg-gray-100/80 dark:hover:bg-white/5 "
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Bot className="w-4 h-4 text-blue-500 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[14px] text-gray-800 dark:text-gray-200 font-medium truncate">
                        {tool.name}
                      </div>
                      <div className="text-xs text-gray-400 dark:text-gray-500 truncate">
                        {tool.description}
                      </div>
                    </div>
                  </div>
                  {tool.badge && (
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#fde293]/55 dark:bg-amber-400/20 text-amber-950 dark:text-amber-300 shrink-0">
                      {tool.badge}
                    </span>
                  )}
                </button>
              ))}
              {filteredTools.length === 0 && filteredProjects.length === 0 && (
                <div className="py-8 text-center text-sm text-gray-400">
                  No tools or projects matched &ldquo;{query}&rdquo;
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
