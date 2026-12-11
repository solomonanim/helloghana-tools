"use client";

import React from "react";
import {
  X,
  Sun,
  Moon,
  Wifi,
  WifiOff,
  Trash2,
  HardDrive,
  Crown,
  ShieldCheck,
  LogOut,
  LogIn,
  User as UserIcon,
  Mail,
  CreditCard,
} from "lucide-react";
import type { AuthUser } from "./AuthModal";
import type { PlanId, PricingPlan } from "@/lib/admin";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  currentUser: AuthUser | null;
  currentUserPlan: PlanId;
  plans: PricingPlan[];
  isAdmin: boolean;
  onSignOut: () => void;
  onOpenAuth: () => void;
  onOpenBilling: () => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  dataSaver: boolean;
  onToggleDataSaver: () => void;
  isOffline: boolean;
  onClearData: () => void;
}

export function SettingsModal({
  open,
  onClose,
  currentUser,
  currentUserPlan,
  plans,
  isAdmin,
  onSignOut,
  onOpenAuth,
  onOpenBilling,
  theme,
  onToggleTheme,
  dataSaver,
  onToggleDataSaver,
  isOffline,
  onClearData,
}: SettingsModalProps) {
  if (!open) return null;

  const activePlan =
    plans.find((p) => p.id === (isAdmin ? "executive" : currentUserPlan)) || plans[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[490px] max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#1e1f20] shadow-2xl border border-black/5 dark:border-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-white/10">
          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
            {currentUser ? "Profile, Plan & Settings" : "Workspace Settings"}
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 text-gray-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* User Profile + Plan Section */}
          {currentUser ? (
            <div className="rounded-2xl bg-[#F8FAFC] dark:bg-white/5 border border-gray-200/80 dark:border-white/10 p-4 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {currentUser.photoURL ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={currentUser.photoURL}
                      alt={currentUser.name}
                      className="w-12 h-12 rounded-full object-cover border border-gray-200 dark:border-white/15 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white text-base font-bold flex items-center justify-center shrink-0 shadow-xs">
                      {currentUser.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                        {currentUser.name}
                      </span>
                      {isAdmin ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-[#fde293]/60 dark:bg-amber-400/20 text-amber-950 dark:text-amber-300">
                          <ShieldCheck className="w-3 h-3" /> Admin
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-medium bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                          Student
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 mt-0.5 truncate">
                      <Mail className="w-3 h-3 shrink-0" />
                      <span className="truncate">{currentUser.email}</span>
                    </div>
                    <div className="text-[10.5px] text-gray-400 font-mono mt-0.5 truncate">
                      UID: {currentUser.id}
                    </div>
                  </div>
                </div>
              </div>

              {/* Current Plan Details */}
              <div className="rounded-xl bg-white dark:bg-[#161718] border border-gray-200/80 dark:border-white/10 p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-900 dark:text-white">
                    <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span>{activePlan?.name || "Free"} Plan</span>
                    <span className="text-[10.5px] font-normal text-gray-500">
                      ({activePlan?.monthlyPriceGhs === 0 ? "Free forever" : `GH₵${activePlan?.monthlyPriceGhs}/mo`})
                    </span>
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                    {isAdmin
                      ? "Full Admin access to all tools & Management suite"
                      : `${activePlan?.includedToolIds.length || 0} tools unlocked · ${activePlan?.tagline || ""}`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenBilling}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#fde293] hover:bg-[#fbd56a] text-gray-900 shrink-0 "
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>{isAdmin ? "Manage Plans" : "View Plans"}</span>
                </button>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    onSignOut();
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 "
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-[#F8FAFC] dark:bg-white/5 border border-gray-200/80 dark:border-white/10 p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-white/10 text-gray-600 dark:text-gray-300 flex items-center justify-center shrink-0">
                  <UserIcon className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-medium text-gray-900 dark:text-white">
                    Guest Workspace
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    Sign in to sync projects and unlock your plan
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-[#fde293] hover:bg-[#fbd56a] text-gray-900 shrink-0 "
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign in</span>
              </button>
            </div>
          )}

          {/* Appearance */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {theme === "dark" ? (
                <Moon className="w-5 h-5 text-blue-400" />
              ) : (
                <Sun className="w-5 h-5 text-amber-500" />
              )}
              <div>
                <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  Appearance
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  Switch between Light and Dark mode
                </div>
              </div>
            </div>
            <button
              onClick={onToggleTheme}
              className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-gray-100 dark:bg-white/10 text-gray-800 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-white/15 "
            >
              {theme === "dark" ? "Dark Mode" : "Light Mode"}
            </button>
          </div>

          {/* Data-saver mode */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <HardDrive className="w-5 h-5 text-emerald-500" />
              <div>
                <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  Data-Saver Mode
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  Lazy-load heavy tools &amp; compress exports automatically
                </div>
              </div>
            </div>
            <button
              onClick={onToggleDataSaver}
              className={`w-11 h-6 rounded-full transition-colors p-0.5 ${
                dataSaver ? "bg-amber-400" : "bg-gray-300 dark:bg-gray-600"
              }`}
              aria-label="Toggle data saver"
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  dataSaver ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {/* Offline status */}
          <div className="flex items-center justify-between rounded-2xl bg-gray-50 dark:bg-white/5 px-4 py-3">
            <div className="flex items-center gap-2.5">
              {isOffline ? (
                <WifiOff className="w-4 h-4 text-amber-500" />
              ) : (
                <Wifi className="w-4 h-4 text-emerald-500" />
              )}
              <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                {isOffline
                  ? "Offline Mode — Core tools running locally"
                  : "Online — PWA Offline Cache Ready"}
              </span>
            </div>
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
              Zero-Install
            </span>
          </div>

          {/* Clear local IndexedDB */}
          <div className="pt-2 border-t border-gray-100 dark:border-white/10 flex items-center justify-between">
            <div className="text-xs text-gray-500 dark:text-gray-400">
              All drafts &amp; GPA records stay private in your browser.
            </div>
            <button
              onClick={onClearData}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 "
            >
              <Trash2 className="w-3.5 h-3.5" />
              Reset Data
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
