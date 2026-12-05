"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Users,
  Bell,
  MessageSquare,
  Search,
  FileCheck,
  UserCog,
  ArrowRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  TrendingUp,
  TrendingDown,
  Sparkles,
} from "lucide-react";
import { formatDate, cn } from "@/lib/utils";
import { getApiUrl } from "@/lib/api";

/* ============================================================
   CONFIG
   ============================================================ */

const API_URL = getApiUrl();

/* ============================================================
   TYPES
   ============================================================ */

interface StatsData {
  users: number;
  notices: number;
  complaints: number;
  lostFound: number;
  claims: number;
  staff: number;
  pendingComplaints: number;
  pendingClaims: number;
}

interface Claim {
  id: number;
  itemId: number;
  claimantId: number;
  message: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

interface Complaint {
  id: number;
  title: string;
  studentName: string;
  status: string;
  createdAt: string;
}

interface Toast {
  id: number;
  type: "success" | "error";
  message: string;
}

/* ============================================================
   HELPERS
   ============================================================ */

const statusMap: Record<string, { bg: string; text: string; border: string }> = {
  submitted: {
    bg: "bg-[#f8faf9]",
    text: "text-[#5a6e63]",
    border: "border-[#e2ebe6]",
  },
  assigned: {
    bg: "bg-[#eaf6ee]",
    text: "text-[#227736]",
    border: "border-[#c8e6d1]",
  },
  "in-progress": {
    bg: "bg-[#fdf2e3]",
    text: "text-[#B45A0B]",
    border: "border-[#E67E22]/40",
  },
  resolved: {
    bg: "bg-[#eaf6ee]",
    text: "text-[#227736]",
    border: "border-[#c8e6d1]",
  },
};

const statusLabels: Record<string, string> = {
  submitted: "Submitted",
  assigned: "Assigned",
  "in-progress": "In Progress",
  resolved: "Resolved",
};

function Sparkline({ data, accent }: { data: number[]; accent: boolean }) {
  if (!data || data.length < 2) return null;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const W = 100;
  const H = 20;
  const color = accent ? "#E67E22" : "#227736";

  const points = data.map((v, i) => ({
    x: (i / (data.length - 1)) * W,
    y: H - ((v - min) / range) * H,
  }));

  const path = points
    .map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`))
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-4"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <motion.path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.2, ease: "easeOut" }}
        opacity="0.7"
      />
    </svg>
  );
}

/* ============================================================
   PAGE
   ============================================================ */

export default function AdminDashboard() {
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();

  const [stats, setStats] = useState<StatsData | null>(null);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toastIdRef = useRef(0);

  const pushToast = useCallback(
    (type: Toast["type"], message: string) => {
      toastIdRef.current += 1;
      const id = toastIdRef.current;
      setToasts((prev) => [...prev, { id, type, message }]);
      setTimeout(
        () => setToasts((prev) => prev.filter((t) => t.id !== id)),
        3200
      );
    },
    []
  );

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token =
          localStorage.getItem("token") || sessionStorage.getItem("token");

        if (!token) {
          router.replace("/login");
          return;
        }

        const headers = { Authorization: `Bearer ${token}` };

        const [statsRes, claimsRes, complaintsRes] = await Promise.all([
          fetch(`${API_URL}/api/admin/stats`, { headers }),
          fetch(`${API_URL}/api/claims`, { headers }),
          fetch(`${API_URL}/api/complaints`, { headers }),
        ]);

        if (
          statsRes.status === 401 ||
          claimsRes.status === 401 ||
          complaintsRes.status === 401
        ) {
          localStorage.removeItem("token");
          router.replace("/login");
          return;
        }

        if (statsRes.ok) {
          const statsData: unknown = await statsRes.json();
          setStats(statsData as StatsData);
        }

        if (claimsRes.ok) {
          const claimsData: unknown = await claimsRes.json();
          setClaims(Array.isArray(claimsData) ? (claimsData as Claim[]) : []);
        }

        if (complaintsRes.ok) {
          const complaintsData: unknown = await complaintsRes.json();
          setComplaints(
            Array.isArray(complaintsData)
              ? (complaintsData as Complaint[])
              : []
          );
        }
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to load dashboard data. Please refresh.";
        setError(message);
      } finally {
        setLoading(false);
      }
    };
    void fetchData();
  }, [router]);

  const updateClaim = async (
    id: number,
    status: "approved" | "rejected"
  ) => {
    try {
      const token =
        localStorage.getItem("token") || sessionStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/claims/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ status }),
      });

      if (!res.ok) throw new Error("Failed to update claim");

      setClaims((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status } : c))
      );
      pushToast(
        "success",
        status === "approved" ? "Claim approved." : "Claim rejected."
      );
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to update claim.";
      pushToast("error", message);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8faf9]">
        <Loader2 size={32} className="animate-spin text-[#227736]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#f8faf9] text-[#dc3545]">
        <AlertCircle size={40} className="mb-4" />
        <p className="font-bold">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 px-4 py-2 bg-[#227736] text-white rounded-lg text-sm font-bold"
        >
          Retry
        </button>
      </div>
    );
  }

  const pendingClaims = claims.filter((c) => c.status === "pending");

  const statCards = [
    {
      label: "Users",
      value: stats?.users || 0,
      icon: Users,
      accent: false,
      change: "+12%",
      trend: "up" as const,
      href: "/admin/users",
      spark: [3, 4, 4, 5, 6, 6, 8],
    },
    {
      label: "Notices",
      value: stats?.notices || 0,
      icon: Bell,
      accent: false,
      change: "+3",
      trend: "up" as const,
      href: "/admin/notices",
      spark: [2, 3, 3, 4, 4, 5, 6],
    },
    {
      label: "Complaints",
      value: stats?.pendingComplaints || 0,
      icon: MessageSquare,
      accent: true,
      change: "-5%",
      trend: "down" as const,
      href: "/admin/complaints",
      spark: [8, 7, 7, 6, 6, 5, 4],
    },
    {
      label: "Lost & Found",
      value: stats?.lostFound || 0,
      icon: Search,
      accent: false,
      change: "+8",
      trend: "up" as const,
      href: "/admin/lost-found",
      spark: [4, 5, 5, 6, 7, 7, 9],
    },
    {
      label: "Claims",
      value: stats?.pendingClaims || 0,
      icon: FileCheck,
      accent: true,
      change: "+2",
      trend: "up" as const,
      href: "/admin/claims",
      spark: [1, 2, 2, 3, 4, 3, 5],
    },
    {
      label: "Staff",
      value: stats?.staff || 0,
      icon: UserCog,
      accent: false,
      change: "+1",
      trend: "up" as const,
      href: "/admin/staff",
      spark: [1, 1, 2, 2, 3, 3, 3],
    },
  ];

  const quickActions: {
    icon: typeof Bell;
    label: string;
    href: string;
    accent: boolean;
    badge?: number;
  }[] = [
    {
      icon: Bell,
      label: "Create Notice",
      href: "/admin/notices/new",
      accent: false,
    },
    {
      icon: FileCheck,
      label: "Review Claims",
      href: "/admin/claims",
      accent: true,
      badge: stats?.pendingClaims || 0,
    },
    {
      icon: MessageSquare,
      label: "Manage Complaints",
      href: "/admin/complaints",
      accent: false,
    },
    {
      icon: UserCog,
      label: "Staff Directory",
      href: "/admin/staff",
      accent: true,
    },
  ];

  return (
    <div className="space-y-6">
      {/* TOASTS */}
      <div
        className="fixed top-4 right-4 z-50 space-y-2 pointer-events-none"
        aria-live="polite"
      >
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, x: 60 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 60 }}
              className={cn(
                "pointer-events-auto flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg border text-sm font-semibold",
                t.type === "success"
                  ? "bg-[#eaf6ee] border-[#c8e6d1] text-[#227736]"
                  : "bg-[#fdeaea] border-[#f5c2c7] text-[#dc3545]"
              )}
            >
              {t.type === "success" ? (
                <CheckCircle2 size={16} />
              ) : (
                <AlertCircle size={16} />
              )}
              {t.message}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* WELCOME BANNER (Upgraded) */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative rounded-3xl bg-gradient-to-br from-[#165127] via-[#1c6430] to-[#227736] p-6 md:p-8 text-white shadow-xl shadow-[#227736]/20 overflow-hidden"
      >
        <div
          className="absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
            backgroundSize: "24px 24px",
          }}
          aria-hidden="true"
        />
        <motion.div
          animate={
            shouldReduceMotion
              ? {}
              : { scale: [1, 1.25, 1], opacity: [0.2, 0.4, 0.2] }
          }
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-[#E67E22]/40 blur-3xl pointer-events-none"
          aria-hidden="true"
        />
        <motion.div
          animate={
            shouldReduceMotion
              ? {}
              : { scale: [1, 1.15, 1], opacity: [0.15, 0.3, 0.15] }
          }
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 1,
          }}
          className="absolute -bottom-16 -left-16 w-48 h-48 rounded-full bg-[#28a745]/30 blur-3xl pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative flex items-center justify-between gap-4 flex-wrap">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 mb-3">
              <span className="w-1.5 h-1.5 rounded-full bg-[#E67E22] animate-pulse" />
              <span className="text-[10px] font-bold tracking-[0.18em] uppercase text-white/90">
                Admin Panel
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Welcome back, Admin
            </h1>
            <p className="text-sm text-white/70 mt-1">
              Here's what's happening across your campus today.
            </p>
          </div>
          <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 backdrop-blur-sm border border-white/20">
            <Clock size={14} className="text-[#E67E22]" />
            <span className="text-xs font-bold">
              {new Date().toLocaleDateString("en-GB", {
                weekday: "short",
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </span>
          </div>
        </div>
      </motion.div>

      {/* STATS */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {statCards.map((s, i) => {
          const Icon = s.icon;
          return (
            <Link key={s.label} href={s.href}>
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                whileHover={shouldReduceMotion ? {} : { y: -4, scale: 1.02 }}
                className={cn(
                  "group bg-white rounded-2xl border-2 border-[#e2ebe6] p-3.5 transition-all duration-300 cursor-pointer shadow-sm hover:shadow-lg",
                  s.accent
                    ? "hover:border-[#E67E22]/60 hover:shadow-[#E67E22]/10"
                    : "hover:border-[#227736]/60 hover:shadow-[#227736]/10"
                )}
              >
                <div className="flex items-center justify-between mb-2">
                  <div
                    className={cn(
                      "w-8 h-8 rounded-lg flex items-center justify-center transition-transform group-hover:scale-110 group-hover:rotate-6",
                      s.accent
                        ? "bg-[#fdf2e3] text-[#E67E22]"
                        : "bg-[#eaf6ee] text-[#227736]"
                    )}
                  >
                    <Icon size={14} />
                  </div>
                  <span
                    className={cn(
                      "text-[9px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5",
                      s.trend === "up"
                        ? "bg-[#eaf6ee] text-[#227736]"
                        : "bg-[#fdeaea] text-[#dc3545]"
                    )}
                  >
                    {s.trend === "up" ? (
                      <TrendingUp size={9} />
                    ) : (
                      <TrendingDown size={9} />
                    )}
                    {s.change}
                  </span>
                </div>
                <p className="text-lg font-extrabold text-[#0f1d17]">
                  {s.value}
                </p>
                <p className="text-[10px] text-[#5a6e63] font-semibold uppercase mt-0.5">
                  {s.label}
                </p>
                <div className="mt-2 -mx-1">
                  <Sparkline data={s.spark} accent={s.accent} />
                </div>
              </motion.div>
            </Link>
          );
        })}
      </div>

      {/* QUICK ACTIONS */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <div className="flex items-center gap-2 mb-3">
          <Sparkles size={14} className="text-[#E67E22]" />
          <h2 className="text-sm font-bold text-[#0f1d17]">Quick Actions</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {quickActions.map((q, i) => {
            const Icon = q.icon;
            return (
              <Link key={q.label} href={q.href}>
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.35 + i * 0.05 }}
                  whileHover={shouldReduceMotion ? {} : { y: -4, scale: 1.02 }}
                  className={cn(
                    "group relative rounded-2xl bg-white border-2 border-[#e2ebe6] p-4 transition-all shadow-sm hover:shadow-lg",
                    q.accent
                      ? "hover:border-[#E67E22]/60 hover:shadow-[#E67E22]/10"
                      : "hover:border-[#227736]/60 hover:shadow-[#227736]/10"
                  )}
                >
                  {q.badge !== undefined && q.badge > 0 && (
                    <span className="absolute top-2.5 right-2.5 text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#E67E22] text-white">
                      {q.badge}
                    </span>
                  )}
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        "w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110 group-hover:rotate-6",
                        q.accent
                          ? "bg-[#fdf2e3] text-[#E67E22]"
                          : "bg-[#eaf6ee] text-[#227736]"
                      )}
                    >
                      <Icon size={17} />
                    </div>
                    <h3 className="flex-1 font-bold text-[#0f1d17] text-xs">
                      {q.label}
                    </h3>
                    <ArrowRight size={13} className="text-[#5a6e63]/50 group-hover:translate-x-1 transition-transform" />
                  </div>
                </motion.div>
              </Link>
            );
          })}
        </div>
      </motion.div>

      {/* RECENT COMPLAINTS */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="rounded-2xl bg-white border border-[#e2ebe6] p-5 shadow-sm"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#fdf2e3] flex items-center justify-center">
              <MessageSquare size={14} className="text-[#E67E22]" />
            </div>
            <h2 className="font-bold text-sm text-[#0f1d17]">
              Recent Complaints
            </h2>
          </div>
          <Link
            href="/admin/complaints"
            className="text-[11px] text-[#227736] font-semibold flex items-center gap-1 hover:gap-2 transition-all"
          >
            View all <ArrowRight size={11} />
          </Link>
        </div>
        <div className="space-y-2">
          {complaints.slice(0, 4).map((c, i) => {
            const cfg = statusMap[c.status] || statusMap.submitted;
            return (
              <motion.div
                key={c.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.55 + i * 0.05 }}
                className="flex items-center justify-between gap-3 p-3 rounded-lg border border-[#e2ebe6] hover:bg-[#f8faf9] hover:border-[#E67E22]/30 transition-all cursor-pointer"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-[#0f1d17] truncate">
                    {c.title}
                  </p>
                  <p className="text-[10px] text-[#5a6e63] mt-0.5">
                    {c.studentName} · {formatDate(c.createdAt)}
                  </p>
                </div>
                <span
                  className={cn(
                    "text-[9px] font-bold px-2 py-0.5 rounded-full border uppercase shrink-0",
                    cfg.bg,
                    cfg.text,
                    cfg.border
                  )}
                >
                  {statusLabels[c.status] || c.status}
                </span>
              </motion.div>
            );
          })}
          {complaints.length === 0 && (
            <p className="text-xs text-center text-[#5a6e63] py-4">
              No recent complaints.
            </p>
          )}
        </div>
      </motion.div>

      {/* PENDING CLAIMS */}
      {pendingClaims.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="rounded-2xl bg-white border border-[#e2ebe6] p-5 shadow-sm"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#eaf6ee] flex items-center justify-center">
                <FileCheck size={14} className="text-[#227736]" />
              </div>
              <h2 className="font-bold text-sm text-[#0f1d17]">
                Pending Claims
              </h2>
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#E67E22] text-white">
                {pendingClaims.length}
              </span>
            </div>
            <Link
              href="/admin/claims"
              className="text-[11px] text-[#227736] font-semibold flex items-center gap-1 hover:gap-2 transition-all"
            >
              View all <ArrowRight size={11} />
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {pendingClaims.slice(0, 2).map((c) => (
              <motion.div
                key={c.id}
                whileHover={shouldReduceMotion ? {} : { y: -2 }}
                className="p-3 rounded-xl border-2 border-[#e2ebe6] hover:border-[#E67E22]/50 transition-all"
              >
                <p className="text-xs font-semibold text-[#0f1d17]">
                  Claim #{c.id}
                </p>
                <p className="text-[10px] text-[#5a6e63] mt-0.5 truncate">
                  {c.message || "No message"}
                </p>
                <div className="flex gap-2 pt-2 border-t border-[#e2ebe6] mt-2">
                  <button
                    onClick={() => void updateClaim(c.id, "approved")}
                    className="flex-1 py-1.5 rounded-lg bg-[#227736] text-white text-[10px] font-bold hover:bg-[#1c6430] transition-colors"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => void updateClaim(c.id, "rejected")}
                    className="flex-1 py-1.5 rounded-lg bg-white text-[#dc3545] text-[10px] font-bold border border-[#dc3545]/30 hover:bg-[#fdeaea] transition-colors"
                  >
                    Reject
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}