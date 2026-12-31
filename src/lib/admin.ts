import { initializeApp, getApps } from "firebase/app";
import {
  getAuth,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  signOut,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
} from "firebase/firestore";
import app, { auth, db } from "./firebase";

export const ADMIN_UIDS = ["CEm2kqHJ4eeWrrSINSeoFwLxNHq2"] as const;

export function isAdminUser(uid?: string | null): boolean {
  if (!uid) return false;
  return (ADMIN_UIDS as readonly string[]).includes(uid);
}

export type PlanId = "free" | "pro" | "executive";
export type BillingCycle = "monthly" | "quarterly" | "yearly";

export interface PricingPlan {
  id: PlanId;
  name: string;
  tagline: string;
  monthlyPriceGhs: number;
  quarterlyDiscountPct: number;
  yearlyDiscountPct: number;
  popular?: boolean;
  introLabel: string;
  sectionLabel: string;
  includedToolIds: string[];
}

export interface ManagedUser {
  uid: string;
  name: string;
  email: string;
  role: "admin" | "student";
  plan: PlanId;
  status: "active" | "suspended";
  createdAt: number;
  lastSignInAt: number;
  signInCount: number;
  provider: "email" | "google";
  device?: string;
  planSource?: "free" | "paystack" | "manual" | "admin-gift";
}

export interface SignInEvent {
  id: string;
  uid?: string;
  email: string;
  name?: string;
  timestamp: number;
  status: "success" | "failed" | "blocked-suspended" | "security-alert";
  method: "email" | "google" | "password-reset";
  device: string;
  note?: string;
}

export interface PaymentRecord {
  id: string;
  reference: string;
  uid: string;
  userName: string;
  userEmail: string;
  plan: PlanId;
  billingCycle: BillingCycle;
  amountGhs: number;
  channel: "Paystack" | "Mobile Money (Manual)" | "Bank Transfer" | "Admin Gift / Dash";
  status: "successful" | "failed" | "pending" | "gifted";
  createdAt: number;
  note?: string;
}

export const DEFAULT_PRICING_PLANS: PricingPlan[] = [
  {
    id: "free",
    name: "Free",
    tagline: "Free forever for essential student tools",
    monthlyPriceGhs: 0,
    quarterlyDiscountPct: 6,
    yearlyDiscountPct: 11,
    introLabel: "Our introductory plan:",
    sectionLabel: "Core Student Portal",
    includedToolIds: [
      "word-editor",
      "pdf-editor-studio",
      "pdf-toolkit",
      "gpa-calculator",
      "scientific-calculator",
      "timetable-pomodoro",
      "flashcards-quiz",
      "site-builder",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    tagline: "Billed monthly via Paystack",
    monthlyPriceGhs: 45,
    quarterlyDiscountPct: 6,
    yearlyDiscountPct: 11,
    popular: true,
    introLabel: "Everything in Free, and:",
    sectionLabel: "Office, Design & Writing",
    includedToolIds: [
      "word-editor",
      "slides-maker",
      "spreadsheet-studio",
      "forms-studio",
      "pdf-editor-studio",
      "pdf-toolkit",
      "file-archive",
      "image-processor",
      "document-scanner",
      "citation-paraphraser",
      "flashcards-quiz",
      "scientific-calculator",
      "gpa-calculator",
      "timetable-pomodoro",
      "cv-builder",
      "site-builder",
    ],
  },
  {
    id: "executive",
    name: "Executive",
    tagline: "Billed monthly via Paystack",
    monthlyPriceGhs: 120,
    quarterlyDiscountPct: 6,
    yearlyDiscountPct: 11,
    introLabel: "Everything in Pro, and:",
    sectionLabel: "AI Studio & Pro Creative Suite",
    includedToolIds: [
      "word-editor",
      "slides-maker",
      "spreadsheet-studio",
      "videos-studio",
      "graphics-studio",
      "forms-studio",
      "pdf-editor-studio",
      "pdf-toolkit",
      "file-archive",
      "media-trimmer",
      "graphix-studio",
      "image-processor",
      "document-scanner",
      "poster-studio",
      "plagiarism-checker",
      "citation-paraphraser",
      "flashcards-quiz",
      "scientific-calculator",
      "gpa-calculator",
      "timetable-pomodoro",
      "cv-builder",
      "site-builder",
    ],
  },
];

const LS_PLANS = "hg_admin_plans_v1";
const LS_USERS = "hg_admin_users_v1";
const LS_LOGS = "hg_admin_security_logs_v1";
const LS_PAYMENTS = "hg_admin_payments_v1";

function readLS<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLS<T>(key: string, value: T) {
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore quota errors
    }
  }
}

export function getCycleMonthlyPrice(plan: PricingPlan, cycle: BillingCycle): number {
  if (plan.monthlyPriceGhs <= 0) return 0;
  if (cycle === "quarterly") {
    return Math.round(plan.monthlyPriceGhs * (1 - plan.quarterlyDiscountPct / 100));
  }
  if (cycle === "yearly") {
    return Math.round(plan.monthlyPriceGhs * (1 - plan.yearlyDiscountPct / 100));
  }
  return plan.monthlyPriceGhs;
}

export function canAccessTool(
  toolId: string,
  userPlan: PlanId,
  isAdmin: boolean,
  plans: PricingPlan[]
): boolean {
  if (isAdmin) return true;
  const plan = plans.find((p) => p.id === userPlan) || plans[0];
  return plan ? plan.includedToolIds.includes(toolId) : true;
}

export function getRequiredPlanForTool(toolId: string, plans: PricingPlan[]): PricingPlan {
  const free = plans.find((p) => p.id === "free");
  if (free?.includedToolIds.includes(toolId)) return free;
  const pro = plans.find((p) => p.id === "pro");
  if (pro?.includedToolIds.includes(toolId)) return pro;
  return plans.find((p) => p.id === "executive") || plans[plans.length - 1];
}

// --- PRICING PLANS ---
export async function getPricingPlans(): Promise<PricingPlan[]> {
  try {
    const snap = await getDoc(doc(db, "settings", "pricing"));
    if (snap.exists()) {
      const data = snap.data() as { plans?: PricingPlan[] };
      if (data.plans && data.plans.length > 0) {
        writeLS(LS_PLANS, data.plans);
        return data.plans;
      }
    }
  } catch {
    // offline or rules pending
  }
  return readLS<PricingPlan[]>(LS_PLANS, DEFAULT_PRICING_PLANS);
}

export async function savePricingPlans(plans: PricingPlan[]): Promise<void> {
  writeLS(LS_PLANS, plans);
  try {
    await setDoc(doc(db, "settings", "pricing"), { plans, updatedAt: Date.now() }, { merge: true });
  } catch {
    // local copy already saved
  }
}

// --- USERS MANAGEMENT ---
export async function listManagedUsers(): Promise<ManagedUser[]> {
  let cloud: ManagedUser[] = [];
  try {
    const snap = await getDocs(collection(db, "users"));
    cloud = snap.docs.map((d) => {
      const raw = d.data() as Partial<ManagedUser>;
      const uid = raw.uid || d.id;
      return {
        uid,
        name: raw.name || raw.email?.split("@")[0] || "Student",
        email: raw.email || "",
        role: isAdminUser(uid) ? "admin" : raw.role || "student",
        plan: isAdminUser(uid) ? "executive" : raw.plan || "free",
        status: raw.status || "active",
        createdAt: typeof raw.createdAt === "number" ? raw.createdAt : Date.now(),
        lastSignInAt: typeof raw.lastSignInAt === "number" ? raw.lastSignInAt : Date.now(),
        signInCount: raw.signInCount || 1,
        provider: raw.provider || "email",
        device: raw.device || "Web Browser",
        planSource: raw.planSource || "free",
      };
    });
  } catch {
    // fallback to local
  }
  const local = readLS<ManagedUser[]>(LS_USERS, []);
  const merged = new Map<string, ManagedUser>();
  local.forEach((u) => merged.set(u.uid, u));
  cloud.forEach((u) => merged.set(u.uid, u));
  const list = Array.from(merged.values()).sort((a, b) => b.lastSignInAt - a.lastSignInAt);
  writeLS(LS_USERS, list);
  return list;
}

export async function getManagedUser(uid: string): Promise<ManagedUser | null> {
  try {
    const snap = await getDoc(doc(db, "users", uid));
    if (snap.exists()) {
      const raw = snap.data() as Partial<ManagedUser>;
      return {
        uid,
        name: raw.name || raw.email?.split("@")[0] || "Student",
        email: raw.email || "",
        role: isAdminUser(uid) ? "admin" : raw.role || "student",
        plan: isAdminUser(uid) ? "executive" : raw.plan || "free",
        status: raw.status || "active",
        createdAt: typeof raw.createdAt === "number" ? raw.createdAt : Date.now(),
        lastSignInAt: typeof raw.lastSignInAt === "number" ? raw.lastSignInAt : Date.now(),
        signInCount: raw.signInCount || 1,
        provider: raw.provider || "email",
        device: raw.device,
        planSource: raw.planSource || "free",
      };
    }
  } catch {
    // fallback to local
  }
  const local = readLS<ManagedUser[]>(LS_USERS, []);
  return local.find((u) => u.uid === uid) || null;
}

export async function upsertManagedUser(user: ManagedUser): Promise<void> {
  const local = readLS<ManagedUser[]>(LS_USERS, []);
  const next = [user, ...local.filter((u) => u.uid !== user.uid)];
  writeLS(LS_USERS, next);
  try {
    await setDoc(doc(db, "users", user.uid), user, { merge: true });
  } catch {
    // local persisted
  }
}

export async function deleteManagedUser(uid: string): Promise<void> {
  const local = readLS<ManagedUser[]>(LS_USERS, []);
  writeLS(LS_USERS, local.filter((u) => u.uid !== uid));
  try {
    await deleteDoc(doc(db, "users", uid));
  } catch {
    // ignore
  }
}

export async function adminCreateUserAccount(input: {
  name: string;
  email: string;
  password: string;
  plan: PlanId;
}): Promise<ManagedUser> {
  // Use a secondary Firebase App instance so creating a user never signs out the Admin!
  const secondaryName = "hg-admin-user-creator";
  const secondaryApp =
    getApps().find((a) => a.name === secondaryName) ||
    initializeApp(app.options, secondaryName);
  const secondaryAuth = getAuth(secondaryApp);

  const cred = await createUserWithEmailAndPassword(
    secondaryAuth,
    input.email.trim().toLowerCase(),
    input.password
  );
  await updateProfile(cred.user, { displayName: input.name.trim() });
  const uid = cred.user.uid;
  await signOut(secondaryAuth);

  const newUser: ManagedUser = {
    uid,
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    role: isAdminUser(uid) ? "admin" : "student",
    plan: input.plan,
    status: "active",
    createdAt: Date.now(),
    lastSignInAt: Date.now(),
    signInCount: 0,
    provider: "email",
    device: "Created by Admin",
    planSource: input.plan === "free" ? "free" : "admin-gift",
  };
  await upsertManagedUser(newUser);
  return newUser;
}

export async function adminSendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim().toLowerCase());
  await recordSignInEvent({
    email: email.trim().toLowerCase(),
    status: "security-alert",
    method: "password-reset",
    note: "Password reset link triggered by Admin",
  });
}

// --- LIVE SIGN-IN & SECURITY LOGS ---
export function getBrowserDeviceLabel(): string {
  if (typeof navigator === "undefined") return "Web Browser";
  const ua = navigator.userAgent;
  const os = ua.includes("Mac")
    ? "macOS"
    : ua.includes("Win")
    ? "Windows"
    : ua.includes("Android")
    ? "Android"
    : ua.includes("iPhone") || ua.includes("iPad")
    ? "iOS"
    : "Linux";
  const browser = ua.includes("Chrome")
    ? "Chrome"
    : ua.includes("Safari")
    ? "Safari"
    : ua.includes("Firefox")
    ? "Firefox"
    : "Browser";
  return `${browser} on ${os}`;
}

export async function recordSignInEvent(
  event: Omit<SignInEvent, "id" | "timestamp" | "device">
): Promise<SignInEvent> {
  const full: SignInEvent = {
    ...event,
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: Date.now(),
    device: getBrowserDeviceLabel(),
  };
  const local = readLS<SignInEvent[]>(LS_LOGS, []);
  writeLS(LS_LOGS, [full, ...local].slice(0, 100));
  try {
    await setDoc(doc(db, "security_logs", full.id), full);
  } catch {
    // local persisted
  }
  return full;
}

export async function listSignInEvents(): Promise<SignInEvent[]> {
  let cloud: SignInEvent[] = [];
  try {
    const q = query(collection(db, "security_logs"), orderBy("timestamp", "desc"));
    const snap = await getDocs(q);
    cloud = snap.docs.map((d) => d.data() as SignInEvent);
  } catch {
    // fallback to local
  }
  const local = readLS<SignInEvent[]>(LS_LOGS, []);
  const merged = new Map<string, SignInEvent>();
  local.forEach((e) => merged.set(e.id, e));
  cloud.forEach((e) => merged.set(e.id, e));
  return Array.from(merged.values())
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 100);
}

// --- PAYMENTS ---
export async function listPayments(): Promise<PaymentRecord[]> {
  let cloud: PaymentRecord[] = [];
  try {
    const q = query(collection(db, "payments"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    cloud = snap.docs.map((d) => d.data() as PaymentRecord);
  } catch {
    // fallback
  }
  const local = readLS<PaymentRecord[]>(LS_PAYMENTS, []);
  const merged = new Map<string, PaymentRecord>();
  local.forEach((p) => merged.set(p.id, p));
  cloud.forEach((p) => merged.set(p.id, p));
  return Array.from(merged.values()).sort((a, b) => b.createdAt - a.createdAt);
}

export async function recordPaymentAndAssignPlan(
  payment: Omit<PaymentRecord, "id" | "createdAt">
): Promise<PaymentRecord> {
  const full: PaymentRecord = {
    ...payment,
    id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: Date.now(),
  };
  const local = readLS<PaymentRecord[]>(LS_PAYMENTS, []);
  writeLS(LS_PAYMENTS, [full, ...local]);
  try {
    await setDoc(doc(db, "payments", full.id), full);
  } catch {
    // local persisted
  }

  // If successful or gifted, update the user's active plan immediately
  if (full.status === "successful" || full.status === "gifted") {
    const existing = await getManagedUser(full.uid);
    if (existing) {
      await upsertManagedUser({
        ...existing,
        plan: full.plan,
        planSource:
          full.channel === "Paystack"
            ? "paystack"
            : full.channel === "Admin Gift / Dash"
            ? "admin-gift"
            : "manual",
      });
    }
  }
  return full;
}
