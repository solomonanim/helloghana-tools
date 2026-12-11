"use client";

import React, { useEffect, useState } from "react";
import {
  Users,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  Pencil,
  KeyRound,
  Ban,
  CheckCircle2,
  Trash2,
  RefreshCw,
  CreditCard,
  Receipt,
  Gift,
  Search,
  X,
  Check,
  Zap,
  FileText,
  Layers,
  AlertTriangle,
} from "lucide-react";
import {
  type BillingCycle,
  type ManagedUser,
  type PaymentRecord,
  type PlanId,
  type PricingPlan,
  type SignInEvent,
  adminCreateUserAccount,
  adminSendPasswordReset,
  deleteManagedUser,
  getCycleMonthlyPrice,
  listManagedUsers,
  listPayments,
  listSignInEvents,
  recordPaymentAndAssignPlan,
  savePricingPlans,
  upsertManagedUser,
} from "@/lib/admin";
import { TOOL_REGISTRY } from "@/tools/registry";
import { getKV, setKV } from "@/lib/storage";
import {
  DEFAULT_UPCOMING_EVENTS,
  type CommunityEvent,
} from "../CommunityHubView";
import { Calendar, Pin } from "lucide-react";

export type AdminSection = "users" | "pricing" | "payments" | "events";

interface AdminManagementViewProps {
  section: AdminSection;
  isAdmin: boolean;
  currentUserId?: string;
  currentUserName?: string;
  currentUserEmail?: string;
  currentUserPlan: PlanId;
  plans: PricingPlan[];
  onPlansUpdated: (plans: PricingPlan[]) => void;
  onUserPlanChanged?: (uid: string, plan: PlanId) => void;
  onSelectSection: (s: AdminSection) => void;
  onRequireAuth?: () => void;
}

export function AdminManagementView({
  section,
  isAdmin,
  currentUserId,
  currentUserName,
  currentUserEmail,
  currentUserPlan,
  plans,
  onPlansUpdated,
  onUserPlanChanged,
  onSelectSection,
  onRequireAuth,
}: AdminManagementViewProps) {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [logs, setLogs] = useState<SignInEvent[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Users state
  const [userSearch, setUserSearch] = useState("");
  const [securityOnly, setSecurityOnly] = useState(false);
  const [createUserOpen, setCreateUserOpen] = useState(false);
  const [newUserForm, setNewUserForm] = useState({ name: "", email: "", password: "", plan: "free" as PlanId });
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [events, setEvents] = useState<CommunityEvent[]>(DEFAULT_UPCOMING_EVENTS);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [evTitle, setEvTitle] = useState("");
  const [evDesc, setEvDesc] = useState("");
  const [evDate, setEvDate] = useState("");
  const [evFormat, setEvFormat] = useState("Online & Campus");
  const [evGradient, setEvGradient] = useState("from-amber-400 via-yellow-300 to-orange-300");
  const [evPinned, setEvPinned] = useState(false);

  useEffect(() => {
    getKV<CommunityEvent[]>("hg_community_events", DEFAULT_UPCOMING_EVENTS).then((saved: CommunityEvent[]) => {
      if (Array.isArray(saved)) setEvents(saved);
    });
  }, []);

  const persistEvents = (next: CommunityEvent[], msg: string) => {
    setEvents(next);
    setKV("hg_community_events", next);
    setToast(msg);
  };

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evTitle.trim() || !evDate.trim()) return;
    if (editingEventId) {
      const next = events.map((ev) =>
        ev.id === editingEventId
          ? {
              ...ev,
              title: evTitle.trim(),
              desc: evDesc.trim(),
              date: evDate.trim(),
              format: evFormat.trim() || "Online",
              gradient: evGradient,
              pinned: evPinned,
            }
          : ev
      );
      persistEvents(next, "Event updated");
    } else {
      const created: CommunityEvent = {
        id: `ev-${Date.now()}`,
        title: evTitle.trim(),
        desc: evDesc.trim(),
        date: evDate.trim(),
        format: evFormat.trim() || "Online",
        gradient: evGradient,
        pinned: evPinned,
      };
      persistEvents([created, ...events], "Event created");
    }
    setEditingEventId(null);
    setEvTitle("");
    setEvDesc("");
    setEvDate("");
    setEvFormat("Online & Campus");
    setEvPinned(false);
  };

  // Pricing state
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("monthly");
  const [editingPlans, setEditingPlans] = useState(false);
  const [draftPlans, setDraftPlans] = useState<PricingPlan[]>(plans);

  // Payments state
  const [payFilter, setPayFilter] = useState<"all" | "successful" | "failed" | "pending" | "gifted">("all");
  const [grantOpen, setGrantOpen] = useState(false);
  const [grantForm, setGrantForm] = useState({
    uid: "",
    plan: "pro" as PlanId,
    billingCycle: "monthly" as BillingCycle,
    channel: "Admin Gift / Dash" as PaymentRecord["channel"],
    amountGhs: 0,
    status: "gifted" as PaymentRecord["status"],
    note: "",
  });

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    setDraftPlans(plans);
  }, [plans]);

  const refreshData = async () => {
    setLoading(true);
    try {
      const [u, l, p] = await Promise.all([
        listManagedUsers(),
        listSignInEvents(),
        listPayments(),
      ]);
      setUsers(u);
      setLogs(l);
      setPayments(p);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      refreshData();
    }
  }, [isAdmin, section]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserForm.name.trim() || !newUserForm.email.trim() || newUserForm.password.length < 6) {
      showToast("Enter name, valid email, and a 6+ char password.");
      return;
    }
    try {
      setLoading(true);
      await adminCreateUserAccount(newUserForm);
      setCreateUserOpen(false);
      setNewUserForm({ name: "", email: "", password: "", plan: "free" });
      await refreshData();
      showToast("User account created in Firebase Auth & Firestore.");
    } catch (err) {
      showToast((err as { message?: string })?.message || "Failed to create user.");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleSuspend = async (u: ManagedUser) => {
    if (u.role === "admin") {
      showToast("Cannot suspend the primary Admin account.");
      return;
    }
    const nextStatus = u.status === "suspended" ? "active" : "suspended";
    await upsertManagedUser({ ...u, status: nextStatus });
    await refreshData();
    showToast(`${u.name} is now ${nextStatus}.`);
  };

  const handleSendPasswordReset = async (u: ManagedUser) => {
    try {
      await adminSendPasswordReset(u.email);
      await refreshData();
      showToast(`Password reset email sent to ${u.email}.`);
    } catch (err) {
      showToast((err as { message?: string })?.message || "Could not send password reset email.");
    }
  };

  const handleDeleteUser = async (u: ManagedUser) => {
    if (u.role === "admin") {
      showToast("Cannot delete the primary Admin account.");
      return;
    }
    if (!window.confirm(`Remove ${u.name} (${u.email}) from user directory?`)) return;
    await deleteManagedUser(u.uid);
    await refreshData();
    showToast(`Deleted ${u.name}.`);
  };

  const handleSavePlans = async () => {
    await savePricingPlans(draftPlans);
    onPlansUpdated(draftPlans);
    setEditingPlans(false);
    showToast("Pricing plans & tool access saved!");
  };

  const handleStudentCheckout = async (plan: PricingPlan) => {
    if (!currentUserId || !currentUserEmail) {
      if (onRequireAuth) {
        onRequireAuth();
      } else {
        showToast("Please sign in first to upgrade your plan.");
      }
      return;
    }
    const price = getCycleMonthlyPrice(plan, billingCycle);
    const total =
      billingCycle === "yearly" ? price * 12 : billingCycle === "quarterly" ? price * 3 : price;
    const ref = `PSK-${Date.now().toString(36).toUpperCase()}`;
    await recordPaymentAndAssignPlan({
      reference: ref,
      uid: currentUserId,
      userName: currentUserName || "Student",
      userEmail: currentUserEmail,
      plan: plan.id,
      billingCycle,
      amountGhs: total,
      channel: "Paystack",
      status: "successful",
      note: `Paystack ${billingCycle} upgrade to ${plan.name}`,
    });
    onUserPlanChanged?.(currentUserId, plan.id);
    if (isAdmin) await refreshData();
    showToast(`Upgraded to ${plan.name} plan (Ref: ${ref})!`);
  };

  const handleRecordManualOrGift = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = users.find((u) => u.uid === grantForm.uid);
    if (!target) {
      showToast("Please select a user.");
      return;
    }
    const ref =
      grantForm.channel === "Admin Gift / Dash"
        ? `GIFT-${Date.now().toString(36).toUpperCase()}`
        : `MAN-${Date.now().toString(36).toUpperCase()}`;

    await recordPaymentAndAssignPlan({
      reference: ref,
      uid: target.uid,
      userName: target.name,
      userEmail: target.email,
      plan: grantForm.plan,
      billingCycle: grantForm.billingCycle,
      amountGhs: Number(grantForm.amountGhs) || 0,
      channel: grantForm.channel,
      status: grantForm.status,
      note: grantForm.note.trim() || undefined,
    });
    onUserPlanChanged?.(target.uid, grantForm.plan);
    setGrantOpen(false);
    await refreshData();
    showToast(`Assigned ${grantForm.plan.toUpperCase()} plan to ${target.name}!`);
  };

  const filteredUsers = users.filter(
    (u) =>
      u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.plan.toLowerCase().includes(userSearch.toLowerCase())
  );

  const filteredLogs = securityOnly
    ? logs.filter((l) => l.status !== "success")
    : logs;

  const filteredPayments =
    payFilter === "all" ? payments : payments.filter((p) => p.status === payFilter);

  const totalRevenue = payments
    .filter((p) => p.status === "successful")
    .reduce((sum, p) => sum + p.amountGhs, 0);

  return (
    <div className="rounded-2xl bg-white dark:bg-[#1e1f20] border border-gray-200/80 dark:border-white/10 shadow-sm flex flex-col overflow-hidden min-h-full">
      {/* Top Toast */}
      {toast && (
        <div className="fixed top-16 right-6 z-[110] flex items-center gap-2 px-4 py-2 rounded-full bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-xs font-medium shadow-xl">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 dark:text-emerald-600" />
          <span>{toast}</span>
        </div>
      )}

      {/* Admin Sub-Navigation Header (only shown to Admin) */}
      {isAdmin && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-gray-200/80 dark:border-white/10 bg-[#FAFBFD] dark:bg-[#1a1b1c]">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 bg-gray-100 dark:bg-white/10 p-1 rounded-full text-xs">
              {(
                [
                  { id: "users", label: "Users & Security", icon: <Users className="w-3.5 h-3.5" /> },
                  { id: "pricing", label: "Pricing & Plans", icon: <CreditCard className="w-3.5 h-3.5" /> },
                  { id: "payments", label: "Payments", icon: <Receipt className="w-3.5 h-3.5" /> },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  onClick={() => onSelectSection(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-medium  ${
                    section === t.id
                      ? "bg-white dark:bg-[#252628] text-gray-900 dark:text-white shadow-2xs"
                      : "text-gray-500 hover:text-gray-800 dark:hover:text-gray-200"
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={refreshData}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs bg-gray-100 dark:bg-white/10 hover:bg-gray-200"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
          </button>
        </div>
      )}

      {/* ==================== SECTION 1: USERS & SECURITY ==================== */}
      {section === "users" && isAdmin && (
        <div className="p-5 space-y-6 overflow-y-auto flex-1">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl border border-gray-200/80 dark:border-white/10 bg-[#FAFBFD] dark:bg-[#252628]">
              <div className="text-xs text-gray-500">Total Users</div>
              <div className="text-2xl font-bold mt-1">{users.length}</div>
            </div>
            <div className="p-4 rounded-2xl border border-gray-200/80 dark:border-white/10 bg-[#FAFBFD] dark:bg-[#252628]">
              <div className="text-xs text-gray-500">Paid / Gifted Plans</div>
              <div className="text-2xl font-bold mt-1 text-amber-600 dark:text-amber-400">
                {users.filter((u) => u.plan !== "free").length}
              </div>
            </div>
            <div className="p-4 rounded-2xl border border-gray-200/80 dark:border-white/10 bg-[#FAFBFD] dark:bg-[#252628]">
              <div className="text-xs text-gray-500">Suspended</div>
              <div className="text-2xl font-bold mt-1 text-amber-600">
                {users.filter((u) => u.status === "suspended").length}
              </div>
            </div>
            <div className="p-4 rounded-2xl border border-gray-200/80 dark:border-white/10 bg-[#FAFBFD] dark:bg-[#252628]">
              <div className="text-xs text-gray-500">Security Alerts</div>
              <div className="text-2xl font-bold mt-1 text-red-600">
                {logs.filter((l) => l.status !== "success").length}
              </div>
            </div>
          </div>

          {/* Search + Create User */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-gray-50 dark:bg-[#252628] flex-1 min-w-[220px] max-w-md">
              <Search className="w-4 h-4 text-gray-400" />
              <input
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search users by name, email, or plan..."
                className="w-full bg-transparent text-xs focus:outline-none"
              />
            </div>
            <button
              onClick={() => setCreateUserOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#fde293] hover:bg-[#fbd56a] text-gray-900"
            >
              <UserPlus className="w-3.5 h-3.5" /> Create New User
            </button>
          </div>

          {/* Users Table */}
          <div className="rounded-2xl border border-gray-200 dark:border-white/10 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 dark:bg-[#252628] text-gray-500 border-b border-gray-200 dark:border-white/10">
                <tr>
                  <th className="px-4 py-3 font-medium">User</th>
                  <th className="px-4 py-3 font-medium">Plan</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Last Sign-in</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-white/10">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-gray-400">
                      No users found yet. New sign-ups appear here automatically.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => (
                    <tr key={u.uid} className="hover:bg-gray-50/70 dark:hover:bg-white/5">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
                          <span>{u.name}</span>
                          {u.role === "admin" && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] bg-[#fde293]/60 text-amber-950 font-semibold">
                              ADMIN
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-gray-500">{u.email}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                            u.plan === "executive"
                              ? "bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300"
                              : u.plan === "pro"
                              ? "bg-[#fde293]/60 text-amber-950 dark:bg-amber-400/20 dark:text-amber-300"
                              : "bg-gray-100 text-gray-700 dark:bg-white/10 dark:text-gray-300"
                          }`}
                        >
                          {u.plan}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${
                            u.status === "suspended"
                              ? "bg-red-100 text-red-700"
                              : "bg-emerald-100 text-emerald-700"
                          }`}
                        >
                          {u.status === "suspended" ? "Suspended" : "Active"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-500">
                        <div>{new Date(u.lastSignInAt).toLocaleString()}</div>
                        <div className="text-[10px] text-gray-400">{u.device || u.provider}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setEditingUser(u)}
                            title="Edit user & plan"
                            className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-white/10 text-gray-600 dark:text-gray-300"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleSendPasswordReset(u)}
                            title="Send password reset email"
                            className="p-1.5 rounded-lg hover:bg-[#fde293]/40 text-amber-600"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleToggleSuspend(u)}
                            title={u.status === "suspended" ? "Reactivate account" : "Suspend account"}
                            className={`p-1.5 rounded-lg ${
                              u.status === "suspended"
                                ? "hover:bg-emerald-50 text-emerald-600"
                                : "hover:bg-amber-50 text-amber-600"
                            }`}
                          >
                            <Ban className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteUser(u)}
                            title="Delete user"
                            className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Live Sign-Ins & Security Issues Feed */}
          <div className="rounded-2xl border border-gray-200 dark:border-white/10 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-red-500" />
                <h3 className="text-sm font-semibold">Live Sign-Ins &amp; Security Monitor</h3>
              </div>
              <label className="inline-flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={securityOnly}
                  onChange={(e) => setSecurityOnly(e.target.checked)}
                  className="accent-red-600"
                />
                <span>Show security issues only</span>
              </label>
            </div>

            {filteredLogs.length === 0 ? (
              <div className="py-6 text-center text-xs text-gray-400">
                No {securityOnly ? "security alerts" : "sign-in events"} recorded yet.
              </div>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-white/10 max-h-60 overflow-y-auto text-xs">
                {filteredLogs.map((ev) => (
                  <div key={ev.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                          ev.status === "success"
                            ? "bg-emerald-100 text-emerald-700"
                            : ev.status === "failed"
                            ? "bg-red-100 text-red-700"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {ev.status === "blocked-suspended"
                          ? "Blocked (Suspended)"
                          : ev.status === "security-alert"
                          ? "Security Event"
                          : ev.status}
                      </span>
                      <span className="font-medium truncate">{ev.email}</span>
                      {ev.note && <span className="text-gray-500 truncate">— {ev.note}</span>}
                    </div>
                    <div className="text-[11px] text-gray-400 shrink-0">
                      {ev.device} · {new Date(ev.timestamp).toLocaleTimeString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== SECTION 2: BILLING & PLANS (MATCHING SCREENSHOT!) ==================== */}
      {section === "pricing" && (
        <div className="p-6 sm:p-8 space-y-6 overflow-y-auto flex-1 bg-white dark:bg-[#1e1f20]">
          {/* Header Row matching Screenshot */}
          <div className="flex flex-wrap items-center justify-between gap-4 max-w-6xl mx-auto">
            <div className="space-y-1.5">
              <h1 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">
                Billing &amp; Plans
              </h1>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fde293]/55 dark:bg-amber-400/20 text-amber-950 dark:text-amber-300 text-xs font-medium">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span className="capitalize">
                  {currentUserPlan} · {billingCycle} (Active)
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Monthly / Quarterly -6% / Yearly -11% Pill Switcher */}
              <div className="inline-flex items-center p-1 rounded-xl bg-[#F3F4F6] dark:bg-[#252628] border border-gray-200/80 dark:border-white/10 text-xs">
                {(
                  [
                    { id: "monthly", label: "Monthly" },
                    { id: "quarterly", label: "Quarterly", badge: "-6%" },
                    { id: "yearly", label: "Yearly", badge: "-11%" },
                  ] as const
                ).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setBillingCycle(c.id)}
                    className={`px-3.5 py-1.5 rounded-lg font-medium  inline-flex items-center gap-1.5 ${
                      billingCycle === c.id
                        ? "bg-white dark:bg-[#1e1f20] text-gray-900 dark:text-white shadow-xs"
                        : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
                    }`}
                  >
                    <span>{c.label}</span>
                    {"badge" in c && (
                      <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                        {c.badge}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => (editingPlans ? handleSavePlans() : setEditingPlans(true))}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#fde293] hover:bg-[#fbd56a] text-gray-900"
                >
                  {editingPlans ? <Check className="w-3.5 h-3.5" /> : <Pencil className="w-3.5 h-3.5" />}
                  <span>{editingPlans ? "Save Plans" : "Edit Prices & Tools"}</span>
                </button>
              )}
            </div>
          </div>

          {/* 3-Column Pricing Cards Grid matching Screenshot */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 max-w-6xl mx-auto">
            {(editingPlans ? draftPlans : plans).map((plan, idx) => {
              const isCurrent = currentUserPlan === plan.id;
              const price = getCycleMonthlyPrice(plan, billingCycle);
              return (
                <div
                  key={plan.id}
                  className={`rounded-2xl p-6 flex flex-col justify-between transition-all bg-white dark:bg-[#252628] ${
                    isCurrent
                      ? "border-2 border-[#60A5FA] shadow-sm"
                      : "border border-gray-200 dark:border-white/10"
                  }`}
                >
                  <div className="space-y-5">
                    {/* Top Plan Title + Badge */}
                    <div className="flex items-center justify-between">
                      {editingPlans ? (
                        <input
                          value={plan.name}
                          onChange={(e) =>
                            setDraftPlans((prev) =>
                              prev.map((p, i) => (i === idx ? { ...p, name: e.target.value } : p))
                            )
                          }
                          className="text-base font-semibold bg-gray-50 dark:bg-[#1e1f20] px-2 py-0.5 rounded border border-gray-200 dark:border-white/15 w-36"
                        />
                      ) : (
                        <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                          {plan.name}
                        </h2>
                      )}
                      {isCurrent ? (
                        <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">Current plan</span>
                      ) : plan.popular ? (
                        <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">Most popular</span>
                      ) : null}
                    </div>

                    {/* Price Display */}
                    <div>
                      {editingPlans ? (
                        <div className="flex items-center gap-2">
                          <span className="text-lg font-bold">GH₵</span>
                          <input
                            type="number"
                            min={0}
                            value={plan.monthlyPriceGhs}
                            onChange={(e) =>
                              setDraftPlans((prev) =>
                                prev.map((p, i) =>
                                  i === idx ? { ...p, monthlyPriceGhs: Math.max(0, Number(e.target.value)) } : p
                                )
                              )
                            }
                            className="w-28 text-2xl font-bold px-2 py-1 rounded-lg border border-gray-200 dark:border-white/15 bg-gray-50 dark:bg-[#1e1f20]"
                          />
                          <span className="text-xs text-gray-500">/month</span>
                        </div>
                      ) : (
                        <div className="flex items-baseline gap-1">
                          <span className="text-4xl font-bold tracking-tight text-gray-900 dark:text-white">
                            {price === 0 ? "Free" : `GH₵${price}`}
                          </span>
                          {price > 0 && (
                            <span className="text-sm text-gray-500 font-medium">/month</span>
                          )}
                        </div>
                      )}
                      <p className="text-xs text-gray-500 mt-1.5">
                        {price === 0
                          ? plan.tagline
                          : `Billed ${billingCycle} via Paystack`}
                      </p>
                    </div>

                    {/* CTA Button */}
                    <button
                      type="button"
                      disabled={isCurrent || editingPlans}
                      onClick={() => handleStudentCheckout(plan)}
                      className={`w-full py-2.5 rounded-full text-xs font-semibold  ${
                        isCurrent
                          ? "bg-[#EFF2F5] dark:bg-white/10 text-gray-400 cursor-default"
                          : plan.popular
                          ? "bg-[#fde293] hover:bg-[#fbd56a] text-gray-900 shadow-sm"
                          : "bg-[#EFF2F5] dark:bg-white/10 hover:bg-[#e2e7ed] text-gray-900 dark:text-white"
                      }`}
                    >
                      {isCurrent ? "Current Plan" : `Get ${plan.name}`}
                    </button>

                    {/* Included Tools List (or Admin Tool Checkboxes when editing!) */}
                    <div className="pt-2 border-t border-gray-100 dark:border-white/10 space-y-3">
                      <div className="text-xs text-gray-500">{plan.introLabel}</div>
                      <div className="text-[11px] font-medium text-gray-400">{plan.sectionLabel}</div>

                      {editingPlans ? (
                        <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                          {TOOL_REGISTRY.map((tool) => {
                            const checked = plan.includedToolIds.includes(tool.id);
                            return (
                              <label
                                key={tool.id}
                                className="flex items-center gap-2 text-xs text-gray-700 dark:text-gray-200 cursor-pointer py-0.5"
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => {
                                    setDraftPlans((prev) =>
                                      prev.map((p, i) => {
                                        if (i !== idx) return p;
                                        const nextIds = checked
                                          ? p.includedToolIds.filter((id) => id !== tool.id)
                                          : [...p.includedToolIds, tool.id];
                                        return { ...p, includedToolIds: nextIds };
                                      })
                                    );
                                  }}
                                  className="accent-amber-500"
                                />
                                <span className="truncate">{tool.name}</span>
                              </label>
                            );
                          })}
                        </div>
                      ) : (
                        <ul className="space-y-2.5 text-xs text-gray-800 dark:text-gray-200">
                          {plan.includedToolIds.slice(0, 7).map((tid) => {
                            const tool = TOOL_REGISTRY.find((t) => t.id === tid);
                            if (!tool) return null;
                            return (
                              <li key={tid} className="flex items-center gap-2.5">
                                {plan.id === "free" ? (
                                  <FileText className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                                ) : plan.id === "pro" ? (
                                  <Layers className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                                ) : (
                                  <Zap className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                                )}
                                <span className="font-medium">{tool.name}</span>
                              </li>
                            );
                          })}
                          {plan.includedToolIds.length > 7 && (
                            <li className="text-[11px] text-gray-500 pl-6">
                              + {plan.includedToolIds.length - 7} more tools included
                            </li>
                          )}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Paystack Footer matching Screenshot */}
          <p className="max-w-6xl mx-auto text-xs text-gray-400">
            Prices are shown in Ghana Cedis (GH₵) and processed securely via Paystack. Plan upgrades and renewals take effect immediately upon payment verification.
          </p>
        </div>
      )}

      {/* ==================== SECTION 3: PAYMENTS & PLAN GIFTING ==================== */}
      {section === "events" && isAdmin && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-gray-200/80 dark:border-white/10 bg-white dark:bg-[#1e1f20] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <h3 className="text-sm font-semibold">
                  {editingEventId ? "Edit Upcoming Event" : "Create Upcoming Event"}
                </h3>
              </div>
              {editingEventId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingEventId(null);
                    setEvTitle("");
                    setEvDesc("");
                    setEvDate("");
                    setEvPinned(false);
                  }}
                  className="text-xs text-gray-500 hover:text-gray-800 dark:hover:text-gray-200"
                >
                  Cancel edit
                </button>
              )}
            </div>
            <form onSubmit={handleSaveEvent} className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                required
                value={evTitle}
                onChange={(e) => setEvTitle(e.target.value)}
                placeholder="Event title (e.g., KNUST Tech Workshop)"
                className="px-3 py-2 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent text-xs outline-none focus:border-amber-400"
              />
              <input
                required
                value={evDate}
                onChange={(e) => setEvDate(e.target.value)}
                placeholder="Date & time (e.g., Friday, Dec 18, 2026 at 4:00 PM GMT)"
                className="px-3 py-2 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent text-xs outline-none focus:border-amber-400"
              />
              <input
                value={evFormat}
                onChange={(e) => setEvFormat(e.target.value)}
                placeholder="Format (e.g., Online & Campus, Virtual, In-Person)"
                className="px-3 py-2 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent text-xs outline-none focus:border-amber-400"
              />
              <select
                value={evGradient}
                onChange={(e) => setEvGradient(e.target.value)}
                className="px-3 py-2 rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#252628] text-xs outline-none"
              >
                <option value="from-amber-400 via-yellow-300 to-orange-300">Yellow / Amber Banner</option>
                <option value="from-emerald-400 via-teal-300 to-cyan-300">Emerald / Teal Banner</option>
                <option value="from-violet-400 via-purple-300 to-indigo-300">Violet / Indigo Banner</option>
                <option value="from-rose-400 via-pink-300 to-orange-300">Rose / Coral Banner</option>
              </select>
              <textarea
                rows={2}
                value={evDesc}
                onChange={(e) => setEvDesc(e.target.value)}
                placeholder="Short event description..."
                className="md:col-span-2 px-3 py-2 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent text-xs outline-none focus:border-amber-400 resize-none"
              />
              <div className="md:col-span-2 flex items-center justify-between pt-1">
                <label className="inline-flex items-center gap-2 text-xs text-gray-700 dark:text-gray-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={evPinned}
                    onChange={(e) => setEvPinned(e.target.checked)}
                    className="accent-amber-500"
                  />
                  <span>Pin to top of Upcoming Events</span>
                </label>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-full text-xs font-semibold bg-[#fde293] hover:bg-[#fbd56a] text-gray-900"
                >
                  {editingEventId ? "Save Changes" : "Create Event"}
                </button>
              </div>
            </form>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              All Upcoming Events ({events.length})
            </h4>
            {events.map((ev) => (
              <div
                key={ev.id}
                className="rounded-xl border border-gray-200/80 dark:border-white/10 bg-white dark:bg-[#1e1f20] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold truncate">{ev.title}</span>
                    {ev.pinned && (
                      <span className="px-2 py-0.5 rounded-full bg-[#fde293] text-amber-950 text-[10px] font-bold">
                        Pinned
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-full bg-gray-100 dark:bg-white/10 text-[10px] font-medium">
                      {ev.format}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 truncate">{ev.desc}</p>
                  <div className="text-[11px] text-gray-400">{ev.date}</div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      persistEvents(
                        events.map((x) => (x.id === ev.id ? { ...x, pinned: !x.pinned } : x)),
                        ev.pinned ? "Event unpinned" : "Event pinned"
                      )
                    }
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 ${
                      ev.pinned
                        ? "bg-[#fde293] text-gray-900"
                        : "bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-300"
                    }`}
                  >
                    <Pin className="w-3 h-3" /> {ev.pinned ? "Unpin" : "Pin"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingEventId(ev.id);
                      setEvTitle(ev.title);
                      setEvDesc(ev.desc);
                      setEvDate(ev.date);
                      setEvFormat(ev.format);
                      setEvGradient(ev.gradient);
                      setEvPinned(!!ev.pinned);
                    }}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-white/15"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      persistEvents(
                        events.filter((x) => x.id !== ev.id),
                        "Event deleted"
                      )
                    }
                    className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-red-50 dark:bg-red-500/15 text-red-600 dark:text-red-400 hover:bg-red-100"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === "payments" && isAdmin && (
        <div className="p-5 space-y-6 overflow-y-auto flex-1">
          {/* Revenue Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl border border-gray-200/80 dark:border-white/10 bg-[#FAFBFD] dark:bg-[#252628]">
              <div className="text-xs text-gray-500">Total Revenue</div>
              <div className="text-2xl font-bold mt-1 text-emerald-600">GH₵{totalRevenue.toLocaleString()}</div>
            </div>
            <div className="p-4 rounded-2xl border border-gray-200/80 dark:border-white/10 bg-[#FAFBFD] dark:bg-[#252628]">
              <div className="text-xs text-gray-500">Successful</div>
              <div className="text-2xl font-bold mt-1">{payments.filter((p) => p.status === "successful").length}</div>
            </div>
            <div className="p-4 rounded-2xl border border-gray-200/80 dark:border-white/10 bg-[#FAFBFD] dark:bg-[#252628]">
              <div className="text-xs text-gray-500">Failed / Pending</div>
              <div className="text-2xl font-bold mt-1 text-red-600">
                {payments.filter((p) => p.status === "failed" || p.status === "pending").length}
              </div>
            </div>
            <div className="p-4 rounded-2xl border border-gray-200/80 dark:border-white/10 bg-[#FAFBFD] dark:bg-[#252628]">
              <div className="text-xs text-gray-500">Gifted / Dashed</div>
              <div className="text-2xl font-bold mt-1 text-purple-600">
                {payments.filter((p) => p.status === "gifted").length}
              </div>
            </div>
          </div>

          {/* Filter Pills + Gift/Manual Payment CTA */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {(["all", "successful", "failed", "pending", "gifted"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setPayFilter(f)}
                  className={`px-3 py-1.5 rounded-full capitalize font-medium ${
                    payFilter === f
                      ? "bg-[#fde293] text-gray-900"
                      : "bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-gray-300"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            <button
              onClick={() => {
                setGrantForm((g) => ({ ...g, uid: users[0]?.uid || "" }));
                setGrantOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#fde293] hover:bg-[#fbd56a] text-gray-900"
            >
              <Gift className="w-3.5 h-3.5" /> Assign / Dash Plan or Record Payment
            </button>
          </div>

          {/* Payments Table */}
          <div className="rounded-2xl border border-gray-200 dark:border-white/10 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 dark:bg-[#252628] text-gray-500 border-b border-gray-200 dark:border-white/10">
                <tr>
                  <th className="px-4 py-3 font-medium">Reference</th>
                  <th className="px-4 py-3 font-medium">User</th>
                  <th className="px-4 py-3 font-medium">Plan</th>
                  <th className="px-4 py-3 font-medium">Channel</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-white/10">
                {filteredPayments.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-gray-400">
                      No payments recorded yet. Paystack upgrades and Admin-gifted plans appear here.
                    </td>
                  </tr>
                ) : (
                  filteredPayments.map((p) => (
                    <tr key={p.id} className="hover:bg-gray-50/70 dark:hover:bg-white/5">
                      <td className="px-4 py-3 font-mono text-[11px]">{p.reference}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium">{p.userName}</div>
                        <div className="text-[11px] text-gray-500">{p.userEmail}</div>
                      </td>
                      <td className="px-4 py-3 capitalize font-semibold">{p.plan}</td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{p.channel}</td>
                      <td className="px-4 py-3 font-semibold">
                        {p.amountGhs === 0 ? "GH₵0 (Gift)" : `GH₵${p.amountGhs}`}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold capitalize ${
                            p.status === "successful"
                              ? "bg-emerald-100 text-emerald-700"
                              : p.status === "gifted"
                              ? "bg-purple-100 text-purple-700"
                              : p.status === "failed"
                              ? "bg-red-100 text-red-700"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-500">
                        {new Date(p.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== MODALS ==================== */}
      {/* Create New User Modal */}
      {createUserOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4" onClick={() => setCreateUserOpen(false)}>
          <form onSubmit={handleCreateUser} className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1e1f20] p-5 shadow-2xl space-y-3 text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Create New User Account</h3>
              <button type="button" onClick={() => setCreateUserOpen(false)}><X className="w-4 h-4" /></button>
            </div>
            <input required value={newUserForm.name} onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })} placeholder="Full Name" className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent" />
            <input required type="email" value={newUserForm.email} onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })} placeholder="Email Address" className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent" />
            <input required type="password" value={newUserForm.password} onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })} placeholder="Initial Password (6+ chars)" className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent" />
            <select value={newUserForm.plan} onChange={(e) => setNewUserForm({ ...newUserForm, plan: e.target.value as PlanId })} className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent">
              <option value="free">Free Plan</option>
              <option value="pro">Pro Plan</option>
              <option value="executive">Executive Plan</option>
            </select>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setCreateUserOpen(false)} className="px-4 py-1.5 rounded-full bg-gray-100 dark:bg-white/10">Cancel</button>
              <button type="submit" disabled={loading} className="px-4 py-1.5 rounded-full bg-[#fde293] hover:bg-[#fbd56a] text-gray-900 font-semibold">Create User</button>
            </div>
          </form>
        </div>
      )}

      {/* Edit User Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4" onClick={() => setEditingUser(null)}>
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1e1f20] p-5 shadow-2xl space-y-3 text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Edit User · {editingUser.email}</h3>
              <button onClick={() => setEditingUser(null)}><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="text-gray-500">Full Name</label>
              <input value={editingUser.name} onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent" />
            </div>
            <div>
              <label className="text-gray-500">Assigned Plan</label>
              <select value={editingUser.plan} onChange={(e) => setEditingUser({ ...editingUser, plan: e.target.value as PlanId })} className="mt-1 w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent">
                <option value="free">Free</option>
                <option value="pro">Pro</option>
                <option value="executive">Executive</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setEditingUser(null)} className="px-4 py-1.5 rounded-full bg-gray-100 dark:bg-white/10">Cancel</button>
              <button
                onClick={async () => {
                  await upsertManagedUser(editingUser);
                  onUserPlanChanged?.(editingUser.uid, editingUser.plan);
                  setEditingUser(null);
                  await refreshData();
                  showToast(`Updated ${editingUser.name}.`);
                }}
                className="px-4 py-1.5 rounded-full bg-[#fde293] hover:bg-[#fbd56a] text-gray-900 font-semibold"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manual Payment / Gift (Dash) Plan Modal */}
      {grantOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4" onClick={() => setGrantOpen(false)}>
          <form onSubmit={handleRecordManualOrGift} className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1e1f20] p-5 shadow-2xl space-y-3 text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold flex items-center gap-1.5">
                <Gift className="w-4 h-4 text-amber-600 dark:text-amber-400" /> Assign Plan / Record Manual Payment
              </h3>
              <button type="button" onClick={() => setGrantOpen(false)}><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="text-gray-500">Select User</label>
              <select value={grantForm.uid} onChange={(e) => setGrantForm({ ...grantForm, uid: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent">
                <option value="">Choose a user...</option>
                {users.map((u) => (
                  <option key={u.uid} value={u.uid}>{u.name} ({u.email}) — Current: {u.plan}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-gray-500">Target Plan</label>
                <select value={grantForm.plan} onChange={(e) => setGrantForm({ ...grantForm, plan: e.target.value as PlanId })} className="mt-1 w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent">
                  <option value="free">Free</option>
                  <option value="pro">Pro</option>
                  <option value="executive">Executive</option>
                </select>
              </div>
              <div>
                <label className="text-gray-500">Payment Channel</label>
                <select
                  value={grantForm.channel}
                  onChange={(e) => {
                    const ch = e.target.value as PaymentRecord["channel"];
                    setGrantForm({
                      ...grantForm,
                      channel: ch,
                      status: ch === "Admin Gift / Dash" ? "gifted" : "successful",
                      amountGhs: ch === "Admin Gift / Dash" ? 0 : grantForm.amountGhs,
                    });
                  }}
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent"
                >
                  <option>Admin Gift / Dash</option>
                  <option>Mobile Money (Manual)</option>
                  <option>Bank Transfer</option>
                  <option>Paystack</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-gray-500">Amount (GH₵)</label>
                <input type="number" min={0} value={grantForm.amountGhs} onChange={(e) => setGrantForm({ ...grantForm, amountGhs: Number(e.target.value) })} className="mt-1 w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent" />
              </div>
              <div>
                <label className="text-gray-500">Status</label>
                <select value={grantForm.status} onChange={(e) => setGrantForm({ ...grantForm, status: e.target.value as PaymentRecord["status"] })} className="mt-1 w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent">
                  <option value="gifted">Gifted / Dashed</option>
                  <option value="successful">Successful</option>
                  <option value="pending">Pending</option>
                  <option value="failed">Failed</option>
                </select>
              </div>
            </div>
            <input value={grantForm.note} onChange={(e) => setGrantForm({ ...grantForm, note: e.target.value })} placeholder="Optional note (e.g., Paid via MTN MoMo / Gifted to class rep)" className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-transparent" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setGrantOpen(false)} className="px-4 py-1.5 rounded-full bg-gray-100 dark:bg-white/10">Cancel</button>
              <button type="submit" className="px-4 py-1.5 rounded-full bg-[#fde293] hover:bg-[#fbd56a] text-gray-900 font-semibold">Apply &amp; Save</button>
            </div>
          </form>
        </div>
      )}

      {/* Non-admin fallback if somehow hitting users/payments */}
      {!isAdmin && section !== "pricing" && (
        <div className="p-12 text-center space-y-2">
          <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto" />
          <div className="text-sm font-semibold">Admin Access Required</div>
          <p className="text-xs text-gray-500">Only administrators can access Users and Payments management.</p>
        </div>
      )}
    </div>
  );
}
