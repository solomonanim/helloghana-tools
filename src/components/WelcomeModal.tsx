"use client";

import React from "react";
import { FileText, FileStack, GraduationCap } from "lucide-react";

interface WelcomeModalProps {
  open: boolean;
  onClose: () => void;
  onExplore: () => void;
}

export function WelcomeModal({ open, onClose, onExplore }: WelcomeModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[420px] rounded-[28px] bg-white dark:bg-[#1e1f20] shadow-2xl overflow-hidden border border-black/5 dark:border-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Signature sky-blue gradient top banner with 3 floating white rounded tiles (matching Screenshot #1) */}
        <div className="relative h-48 bg-gradient-to-b from-[#4da3ff] via-[#7bbaff] to-[#c7e1ff] dark:from-[#1d4ed8] dark:via-[#2563eb] dark:to-[#1e3a8a] flex items-center justify-center gap-4 px-6 overflow-hidden">
          <div className="w-20 h-20 rounded-2xl bg-white shadow-lg flex flex-col items-center justify-center gap-1 -rotate-2">
            <FileText className="w-9 h-9 text-blue-600" />
            <span className="text-[10px] font-semibold text-gray-700">Office</span>
          </div>
          <div className="w-24 h-24 rounded-2xl bg-white shadow-xl flex flex-col items-center justify-center gap-1 z-10 scale-105">
            <FileStack className="w-10 h-10 text-red-500" />
            <span className="text-[11px] font-semibold text-gray-800">PDF & Files</span>
          </div>
          <div className="w-20 h-20 rounded-2xl bg-white shadow-lg flex flex-col items-center justify-center gap-1 rotate-2">
            <GraduationCap className="w-9 h-9 text-emerald-600" />
            <span className="text-[10px] font-semibold text-gray-700">GPA / CWA</span>
          </div>
        </div>

        {/* Body matching Screenshot #1 */}
        <div className="p-6">
          <h2 className="text-[20px] font-medium text-gray-900 dark:text-gray-100 leading-snug">
            All your student tools in one zero-install workspace
          </h2>
          <p className="mt-2.5 text-[13.5px] text-gray-600 dark:text-gray-400 leading-relaxed">
            Skip heavy desktop software. Edit DOCX &amp; PPTX, merge PDFs, scan
            whiteboards with OCR, check plagiarism, and calculate UG/KNUST GPA
            right in your browser — even offline.
          </p>

          <div className="mt-6 flex items-center justify-end gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-full text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 "
            >
              Not now
            </button>
            <button
              onClick={onExplore}
              className="px-5 py-2 rounded-full text-sm font-medium bg-[#a8c7fa] hover:bg-[#8ab4f8] text-[#041e49] "
            >
              Try it
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
