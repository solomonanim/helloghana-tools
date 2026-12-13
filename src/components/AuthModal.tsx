"use client";

import React, { useState } from "react";
import {
  FileText,
  FileStack,
  GraduationCap,
  Eye,
  EyeOff,
  CheckCircle2,
  ArrowLeft,
  Loader2,
} from "lucide-react";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithPopup,
  updateProfile,
  signOut,
} from "firebase/auth";
import { auth, googleProvider } from "@/lib/firebase";
import { syncUserProfile } from "@/lib/cloudStorage";
import {
  getBrowserDeviceLabel,
  getManagedUser,
  isAdminUser,
  recordSignInEvent,
  upsertManagedUser,
} from "@/lib/admin";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  photoURL?: string | null;
}

type AuthMode = "login" | "signup" | "forgot";

interface AuthModalProps {
  open: boolean;
  initialMode?: AuthMode;
  actionLabel?: string;
  onClose: () => void;
  onSuccess: (user: AuthUser) => void;
}

function mapFirebaseError(err: unknown): string {
  const code = (err as { code?: string })?.code || "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Invalid email or password. Double-check your credentials or create an account.";
    case "auth/email-already-in-use":
      return "An account with this email already exists. Please sign in instead.";
    case "auth/weak-password":
      return "Password should be at least 6 characters.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a moment and try again.";
    case "auth/popup-closed-by-user":
      return "Google sign-in popup was closed before completing.";
    case "auth/unauthorized-domain":
      return "This domain is not yet added to Firebase Authorized Domains (add localhost in Firebase Console).";
    case "auth/operation-not-allowed":
      return "Enable Email/Password or Google sign-in under Firebase Console → Authentication → Sign-in method.";
    default:
      return (err as { message?: string })?.message || "Authentication failed. Please try again.";
  }
}

export function AuthModal({
  open,
  initialMode = "login",
  actionLabel,
  onClose,
  onSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resetSent, setResetSent] = useState(false);

  if (!open) return null;

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError("");
    setResetSent(false);
  };

  const verifyAndRecordLogin = async (
    uid: string,
    displayName: string,
    userEmail: string,
    provider: "email" | "google"
  ): Promise<boolean> => {
    const existing = await getManagedUser(uid);
    if (existing?.status === "suspended" && !isAdminUser(uid)) {
      await signOut(auth);
      await recordSignInEvent({
        uid,
        email: userEmail,
        name: displayName,
        status: "blocked-suspended",
        method: provider,
        note: "Suspended user attempted to sign in",
      });
      setError("Your account has been suspended by an administrator. Contact support for help.");
      return false;
    }

    await upsertManagedUser({
      uid,
      name: existing?.name || displayName,
      email: userEmail,
      role: isAdminUser(uid) ? "admin" : existing?.role || "student",
      plan: isAdminUser(uid) ? "executive" : existing?.plan || "free",
      status: "active",
      createdAt: existing?.createdAt || Date.now(),
      lastSignInAt: Date.now(),
      signInCount: (existing?.signInCount || 0) + 1,
      provider,
      device: getBrowserDeviceLabel(),
      planSource: existing?.planSource || "free",
    });

    await recordSignInEvent({
      uid,
      email: userEmail,
      name: existing?.name || displayName,
      status: "success",
      method: provider,
    });
    return true;
  };

  const handleGoogleSignIn = async () => {
    setError("");
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const u = cred.user;
      const displayName = u.displayName || u.email?.split("@")[0] || "Student";
      await syncUserProfile(u.uid, displayName, u.email || "");
      const ok = await verifyAndRecordLogin(u.uid, displayName, u.email || "", "google");
      if (!ok) return;
      onSuccess({
        id: u.uid,
        name: displayName,
        email: u.email || "",
        photoURL: u.photoURL,
      });
    } catch (err) {
      await recordSignInEvent({
        email: email || "google-oauth",
        status: "failed",
        method: "google",
        note: mapFirebaseError(err),
      });
      setError(mapFirebaseError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "forgot") {
        await sendPasswordResetEmail(auth, cleanEmail);
        setResetSent(true);
        return;
      }

      if (password.length < 6) {
        setError("Password must be at least 6 characters.");
        return;
      }

      if (mode === "signup") {
        const cleanName = name.trim();
        if (!cleanName) {
          setError("Please enter your full name.");
          return;
        }
        if (!acceptedTerms) {
          setError("Please accept the Terms of Use and Privacy Policy to continue.");
          return;
        }
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(cred.user, { displayName: cleanName });
        await syncUserProfile(cred.user.uid, cleanName, cleanEmail);
        await verifyAndRecordLogin(cred.user.uid, cleanName, cleanEmail, "email");
        onSuccess({
          id: cred.user.uid,
          name: cleanName,
          email: cleanEmail,
          photoURL: cred.user.photoURL,
        });
        return;
      }

      // Sign in with Email & Password
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      const u = cred.user;
      const displayName = u.displayName || cleanEmail.split("@")[0];
      await syncUserProfile(u.uid, displayName, u.email || cleanEmail);
      const ok = await verifyAndRecordLogin(u.uid, displayName, u.email || cleanEmail, "email");
      if (!ok) return;
      onSuccess({
        id: u.uid,
        name: displayName,
        email: u.email || cleanEmail,
        photoURL: u.photoURL,
      });
    } catch (err) {
      await recordSignInEvent({
        email: cleanEmail,
        status: "failed",
        method: mode === "forgot" ? "password-reset" : "email",
        note: mapFirebaseError(err),
      });
      setError(mapFirebaseError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[420px] rounded-[28px] bg-white dark:bg-[#1e1f20] shadow-2xl overflow-hidden border border-black/5 dark:border-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Signature sky-blue gradient top banner with 3 floating white rounded tiles */}
        <div className="relative h-36 bg-gradient-to-b from-[#4da3ff] via-[#7bbaff] to-[#c7e1ff] dark:from-[#1d4ed8] dark:via-[#2563eb] dark:to-[#1e3a8a] flex items-center justify-center gap-3.5 px-6 overflow-hidden">
          <div className="w-16 h-16 rounded-2xl bg-white shadow-lg flex flex-col items-center justify-center gap-1 -rotate-2">
            <FileText className="w-7 h-7 text-blue-600" />
            <span className="text-[9.5px] font-semibold text-gray-700">Office</span>
          </div>
          <div className="w-20 h-20 rounded-2xl bg-white shadow-xl flex flex-col items-center justify-center gap-1 z-10 scale-105">
            <FileStack className="w-8 h-8 text-red-500" />
            <span className="text-[10px] font-semibold text-gray-800">PDF &amp; Files</span>
          </div>
          <div className="w-16 h-16 rounded-2xl bg-white shadow-lg flex flex-col items-center justify-center gap-1 rotate-2">
            <GraduationCap className="w-7 h-7 text-emerald-600" />
            <span className="text-[9.5px] font-semibold text-gray-700">GPA / CWA</span>
          </div>
        </div>

        {/* Form Body */}
        <div className="p-6">
          {mode === "forgot" && resetSent ? (
            <div className="space-y-4 text-center py-2">
              <div className="w-11 h-11 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-[19px] font-medium text-gray-900 dark:text-gray-100">
                  Reset email sent
                </h2>
                <p className="mt-1.5 text-[13px] text-gray-600 dark:text-gray-400 leading-relaxed">
                  Check <strong className="text-gray-800 dark:text-gray-200">{email}</strong> for your Firebase password reset link.
                </p>
              </div>
              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className="px-5 py-2 rounded-full text-sm font-medium bg-[#a8c7fa] hover:bg-[#8ab4f8] text-[#041e49] "
                >
                  Back to sign in
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <h2 className="text-[20px] font-medium text-gray-900 dark:text-gray-100 leading-snug">
                  {mode === "login"
                    ? "Sign in to Hello Ghana"
                    : mode === "signup"
                    ? "Create your student account"
                    : "Reset your password"}
                </h2>
                <p className="mt-1 text-[13px] text-gray-600 dark:text-gray-400 leading-relaxed">
                  {mode === "forgot"
                    ? "Enter your email address and we'll send a password reset link."
                    : actionLabel
                    ? `Sign in or register to open ${actionLabel} and sync your work to the cloud.`
                    : "Access Docs, Slides, Sheets, Forms, Graphix, PDF & Campus tools — synced automatically."}
                </p>
              </div>

              {mode !== "forgot" && (
                <>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleGoogleSignIn}
                    className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#282a2c] hover:bg-gray-50 dark:hover:bg-[#323437] text-xs font-medium text-gray-800 dark:text-gray-100  disabled:opacity-50"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                    </svg>
                    <span>Continue with Google</span>
                  </button>

                  <div className="flex items-center gap-2 text-[11px] text-gray-400">
                    <div className="flex-1 h-px bg-gray-200 dark:bg-white/10" />
                    <span>or with email</span>
                    <div className="flex-1 h-px bg-gray-200 dark:bg-white/10" />
                  </div>
                </>
              )}

              <div className="space-y-2.5">
                {mode === "signup" && (
                  <div>
                    <label className="block text-[11.5px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                      Full name
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g., Ama Boateng"
                      autoFocus
                      className="w-full px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-[#282a2c] border border-gray-200 dark:border-white/10 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-[#4da3ff]/50"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[11.5px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                    Email address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@university.edu.gh"
                    autoFocus={mode !== "signup"}
                    className="w-full px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-[#282a2c] border border-gray-200 dark:border-white/10 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-[#4da3ff]/50"
                  />
                </div>

                {mode !== "forgot" && (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11.5px] font-medium text-gray-600 dark:text-gray-400">
                        Password
                      </label>
                      {mode === "login" && (
                        <button
                          type="button"
                          onClick={() => switchMode("forgot")}
                          className="text-[11.5px] font-medium text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="At least 6 characters"
                        className="w-full px-3.5 py-2 pr-10 rounded-xl bg-gray-50 dark:bg-[#282a2c] border border-gray-200 dark:border-white/10 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-[#4da3ff]/50"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        tabIndex={-1}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {mode === "signup" && (
                <label className="flex items-start gap-2 text-xs text-gray-600 dark:text-gray-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-0.5 accent-amber-500 rounded"
                  />
                  <span>
                    I agree to the{" "}
                    <a
                      href="/terms"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-amber-600 dark:text-amber-400 hover:underline"
                    >
                      Terms of Use
                    </a>{" "}
                    and{" "}
                    <a
                      href="/privacy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-amber-600 dark:text-amber-400 hover:underline"
                    >
                      Privacy Policy
                    </a>
                    .
                  </span>
                </label>
              )}

              {error && (
                <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 px-3 py-2 rounded-xl">
                  {error}
                </p>
              )}

              {/* Actions matching WelcomeModal's clean "Not now" + blue pill CTA */}
              <div className="pt-1 flex items-center justify-between gap-2">
                {mode === "forgot" ? (
                  <button
                    type="button"
                    onClick={() => switchMode("login")}
                    className="inline-flex items-center gap-1 text-xs font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Back to login
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => switchMode(mode === "login" ? "signup" : "login")}
                    className="text-xs font-medium text-amber-600 dark:text-amber-400 hover:underline"
                  >
                    {mode === "login" ? "Create account" : "Already have an account?"}
                  </button>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={onClose}
                    className="px-4 py-2 rounded-full text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 "
                  >
                    Not now
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-sm font-medium bg-[#fde293] hover:bg-[#fbd56a] text-gray-900  disabled:opacity-60"
                  >
                    {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>
                      {mode === "login"
                        ? "Sign in"
                        : mode === "signup"
                        ? "Sign up"
                        : "Send link"}
                    </span>
                  </button>
                </div>
              </div>

              <p className="pt-1 text-center text-[11px] text-gray-500 dark:text-gray-400">
                Before using Toolx - Hello Ghana, review our{" "}
                <a
                  href="/terms"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-amber-600 dark:text-amber-400 hover:underline"
                >
                  Terms of Service
                </a>{" "}
                and{" "}
                <a
                  href="/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-amber-600 dark:text-amber-400 hover:underline"
                >
                  Privacy Policy
                </a>
                .
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
