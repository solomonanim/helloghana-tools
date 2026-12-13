"use client";

import React from "react";
import { Download, FileText, FileStack, GraduationCap, MonitorSmartphone } from "lucide-react";

interface WelcomeModalProps {
  open: boolean;
  onClose: () => void;
  onExplore: () => void;
  canInstallNative?: boolean;
  onInstallNative?: () => void;
}

export function WelcomeModal({
  open,
  onClose,
  onExplore,
  canInstallNative = false,
  onInstallNative,
}: WelcomeModalProps) {
  if (!open) return null;

  const isIos =
    typeof navigator !== "undefined" &&
    /iphone|ipad|ipod/i.test(navigator.userAgent);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[420px] rounded-[28px] bg-white dark:bg-[#1e1f20] shadow-2xl overflow-hidden border border-black/5 dark:border-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-44 bg-gradient-to-b from-[#4da3ff] via-[#7bbaff] to-[#c7e1ff] dark:from-[#1d4ed8] dark:via-[#2563eb] dark:to-[#1e3a8a] flex items-center justify-center gap-4 px-6 overflow-hidden">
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

        <div className="p-6">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 text-[11px] font-semibold mb-2.5">
            <MonitorSmartphone className="w-3.5 h-3.5" />
            <span>Install Hello Ghana App (PWA)</span>
          </div>

          <h2 className="text-[20px] font-semibold text-gray-900 dark:text-gray-100 leading-snug">
            Install on your device for instant offline access
          </h2>
          <p className="mt-2 text-[13px] text-gray-600 dark:text-gray-400 leading-relaxed">
            {canInstallNative
              ? "Install Hello Ghana as a standalone desktop or mobile app. Works offline and launches straight from your home screen or dock."
              : isIos
              ? "In Safari, tap the Share button at the bottom of your screen, then choose \"Add to Home Screen\"."
              : "Click the Install icon in your browser's address bar (or open browser menu → \"Install Hello Ghana\") to add it to your device."}
          </p>

          <div className="mt-6 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10"
            >
              Not now
            </button>
            {canInstallNative && onInstallNative ? (
              <button
                type="button"
                onClick={onInstallNative}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-sm font-semibold bg-[#0a0a0a] dark:bg-white text-white dark:text-[#0a0a0a] hover:opacity-90"
              >
                <Download className="w-4 h-4" />
                <span>Install App</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onExplore}
                className="px-5 py-2 rounded-full text-sm font-medium bg-[#a8c7fa] hover:bg-[#8ab4f8] text-[#041e49]"
              >
                Got it
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
