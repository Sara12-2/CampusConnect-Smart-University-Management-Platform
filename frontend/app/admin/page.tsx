"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Users, Mail, BookOpen, Shield, Search, Grid3x3, List,
  UserCog, GraduationCap, X, Inbox, Ban, CheckCircle2, Loader2, 
  ShieldAlert, Lock
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getApiUrl } from "@/lib/api";

/* ============================================================
   TYPES
   ============================================================ */

type Role = "student" | "admin";
type RoleFilter = "all" | Role;
type ViewType = "grid" | "list";

interface UserRow {
  id: number;
  name: string;
  email: string;
  role: Role;
  department: string | null;
  semester: number | null;
  is_active: boolean;
}

/* ============================================================
   CONFIG
   ============================================================ */

const API_URL = getApiUrl();

const roleConfig: Record<Role, { icon: typeof Shield; label: string; bg: string; text: string; border: string; gradient: string; shadow: string; }> = {
  admin: { icon: Shield, label: "Admin", bg: "bg-[#eaf6ee]", text: "text-[#227736]", border: "border-[#c8e6d1]", gradient: "from-[#227736] to-[#1c6430]", shadow: "shadow-[#227736]/20" },
  student: { icon: GraduationCap, label: "Student", bg: "bg-[#fdf2e3]", text: "text-[#E67E22]", border: "border-[#E67E22]/40", gradient: "from-[#E67E22] to-[#D35400]", shadow: "shadow-[#E67E22]/20" },
};

const roleTabs: { id: RoleFilter; label: string; icon: typeof Users }[] = [
  { id: "all", label: "All", icon: Users },
  { id: "student", label: "Students", icon: GraduationCap },
  { id: "admin", label: "Admins", icon: Shield },
];

const viewTabs: { id: ViewType; icon: typeof Grid3x3; label: string }[] = [
  { id: "grid", icon: Grid3x3, label: "Grid view" },
  { id: "list", icon: List, label: "List view" },
];

/* ============================================================
   AVATAR
   ============================================================ */

function Avatar({ name, role, size = "md" }: { name: string; role: Role; size?: "sm" | "md" }) {
  const shouldReduceMotion = useReducedMotion();
  const initials = name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
  const cfg = roleConfig[role] || roleConfig.student;
  const sizes = size === "sm" ? "w-11 h-11 text-sm rounded-xl" : "w-14 h-14 text-lg rounded-[1.25rem]";

  return (
    <div className={cn("relative flex items-center justify-center shadow-md bg-gradient-to-br shrink-0 text-white font-bold tracking-wider", cfg.gradient, sizes)} aria-hidden="true">
      {initials}
      <span className={cn("absolute -bottom-0.5 -right-0.5 rounded-full border-2 border-white bg-[#28a745]", size === "sm" ? "w-3 h-3" : "w-4 h-4")}>
        {!shouldReduceMotion && <motion.span animate={{ scale: [1, 1.4, 1], opacity: [1, 0.4, 1] }} transition={{ duration: 2, repeat: Infinity }} className="absolute inset-0 rounded-full bg-[#28a745]" />}
      </span>
    </div>
  );
}

/* ============================================================
   PAGE
   ============================================================ */

export default function AdminUsers() {
  const shouldReduceMotion = useReducedMotion();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [view, setView] = useState<ViewType>("grid");
  const [toast, setToast] = useState("");
  const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [confirmAction, setConfirmAction] = useState<{ isOpen: boolean; userId: number | null; name: string; currentStatus: boolean; }>({ isOpen: false, userId: null, name: "", currentStatus: false });

  useEffect(() => {
    const fetchUsers = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem("token") || sessionStorage.getItem("token");
        if (!token) { window.location.href = "/login"; return; }
        const res = await fetch(`${API_URL}/api/admin/users`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.status === 401) { localStorage.removeItem("token"); window.location.href = "/login"; return; }
        if (!res.ok) throw new Error("Failed to fetch users");
        const data = await res.json();
        setUsers(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong");
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, []);

  useEffect(() => { return () => { if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current); }; }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return users.filter((u) => {
      const matchQ = !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || (u.department && u.department.toLowerCase().includes(q));
      const matchRole = roleFilter === "all" || u.role === roleFilter;
      return matchQ && matchRole;
    });
  }, [users, search, roleFilter]);

  const roleCounts: Record<RoleFilter, number> = {
    all: users.length,
    student: users.filter((u) => u.role === "student").length,
    admin: users.filter((u) => u.role === "admin").length,
  };

  const currentUserId = useMemo(() => {
    try { const raw = localStorage.getItem("user"); if (!raw) return null; return JSON.parse(raw)?.id ?? null; } catch { return null; }
  }, []);

  const openConfirmModal = (userId: number, name: string, currentStatus: boolean) => {
    setConfirmAction({ isOpen: true, userId, name, currentStatus });
  };

  const handleToggleStatus = async () => {
    const { userId, currentStatus } = confirmAction;
    if (!userId) return;

    setConfirmAction({ ...confirmAction, isOpen: false });
    setProcessingId(userId);

    try {
      const token = localStorage.getItem("token") || sessionStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/admin/users/${userId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ is_active: !currentStatus }),
      });

      if (res.status === 401) { localStorage.removeItem("token"); window.location.href = "/login"; return; }
      if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.detail || "Failed to update status"); }

      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, is_active: !currentStatus } : u)));
      setToast(`User ${currentStatus ? "blocked" : "unblocked"} successfully!`);
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
      toastTimeoutRef.current = setTimeout(() => setToast(""), 3000);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to update status");
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="status" className="fixed top-4 right-4 z-50 bg-[#eaf6ee] border border-[#c8e6d1] text-[#227736] px-4 py-3 rounded-xl shadow-lg font-bold text-sm flex items-center gap-2">
            <CheckCircle2 size={16} /> {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* HEADER */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#eaf6ee] border border-[#c8e6d1] mb-3">
            <UserCog size={14} className="text-[#227736]" />
            <span className="text-[10px] font-bold tracking-[0.15em] uppercase text-[#227736]">User Directory</span>
          </div>
          <h1 className="text-3xl font-extrabold text-[#0f1d17] tracking-tight flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#227736] to-[#28a745] flex items-center justify-center shadow-lg shadow-[#227736]/20">
              <Users size={20} className="text-white" />
            </div>
            Manage Users
          </h1>
          <p className="text-sm text-[#5a6e63] mt-2">Manage student and administrator accounts across the platform.</p>
        </div>
      </motion.div>

      {/* STATS CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total Users", value: users.length, icon: Users, accent: false },
          { label: "Students", value: users.filter((u) => u.role === "student").length, icon: GraduationCap, accent: true },
          { label: "Admins", value: users.filter((u) => u.role === "admin").length, icon: Shield, accent: false },
        ].map((s, i) => {
          const Icon = s.icon;
          return (
            <motion.div 
              key={s.label} 
              initial={{ opacity: 0, y: 20 }} 
              animate={{ opacity: 1, y: 0 }} 
              transition={{ delay: i * 0.08 }} 
              whileHover={shouldReduceMotion ? {} : { y: -4, scale: 1.02 }} 
              className={cn(
                "bg-white rounded-2xl border-2 p-5 transition-all duration-300",
                s.accent 
                  ? "border-[#E67E22]/20 hover:border-[#E67E22]/60 hover:shadow-lg hover:shadow-[#E67E22]/10" 
                  : "border-[#e2ebe6] hover:border-[#227736]/60 hover:shadow-lg hover:shadow-[#227736]/10"
              )}
            >
              <div className={cn(
                "w-11 h-11 rounded-xl flex items-center justify-center mb-4 shadow-sm", 
                s.accent ? "bg-[#fdf2e3] text-[#E67E22]" : "bg-[#eaf6ee] text-[#227736]"
              )}>
                <Icon size={20} />
              </div>
              <p className="text-3xl font-extrabold text-[#0f1d17]">{s.value}</p>
              <p className="text-[10px] text-[#5a6e63] mt-1.5 font-bold uppercase tracking-wider">{s.label}</p>
            </motion.div>
          );
        })}
      </div>

      {/* FILTERS */}
      <div className="rounded-2xl border border-[#e2ebe6] bg-white p-3 md:p-4 shadow-sm flex flex-col lg:flex-row gap-3 items-stretch lg:items-center">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5a6e63]" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, email, or department..." aria-label="Search users" className="w-full pl-10 pr-10 py-2.5 text-sm rounded-xl bg-[#f8faf9] border border-[#e2ebe6] focus:border-[#227736] outline-none" />
          {search && <button onClick={() => setSearch("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#5a6e63]"><X size={14} /></button>}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-[#f8faf9] border border-[#e2ebe6] rounded-xl">
            {roleTabs.map((tab) => {
              const Icon = tab.icon;
              const active = roleFilter === tab.id;
              return (
                <button key={tab.id} onClick={() => setRoleFilter(tab.id)} aria-label={`Filter by ${tab.label}`} aria-pressed={active} className={cn("relative flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-colors", active ? "text-white" : "text-[#5a6e63] hover:text-[#227736] hover:bg-white")}>
                  {active && <motion.span layoutId="roleTabBg" className="absolute inset-0 rounded-lg bg-[#227736]" />}
                  <span className="relative flex items-center gap-1.5"><Icon size={13} /> {tab.label} <span className="text-[9px] bg-white/20 px-1.5 rounded-full">{roleCounts[tab.id]}</span></span>
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#f8faf9] border border-[#e2ebe6] rounded-xl">
            {viewTabs.map((tab) => {
              const Icon = tab.icon;
              const active = view === tab.id;
              return (
                <button key={tab.id} onClick={() => setView(tab.id)} aria-label={tab.label} aria-pressed={active} className={cn("relative flex items-center justify-center p-1.5 rounded-lg transition-colors", active ? "text-white" : "text-[#5a6e63] hover:text-[#227736] hover:bg-white")}>
                  {active && <motion.span layoutId="viewTabBg" className="absolute inset-0 rounded-lg bg-[#E67E22]" />}
                  <Icon size={14} className="relative" />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* USERS LIST */}
      {loading ? (
        <div className="text-center py-20"><Loader2 size={32} className="animate-spin mx-auto text-[#227736]" /></div>
      ) : error ? (
        <div className="text-center py-20 text-red-500 font-bold">{error}</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-[#e2ebe6]"><Inbox size={40} className="mx-auto text-[#5a6e63]/30 mb-4" /><h3 className="font-bold text-[#0f1d17]">No users found</h3></div>
      ) : view === "grid" ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          <AnimatePresence>
            {filtered.map((u, i) => {
              const rcfg = roleConfig[u.role] || roleConfig.student;
              const RoleIcon = rcfg.icon;
              const isSelf = currentUserId === u.id;
              const isProcessing = processingId === u.id;
              
              return (
                <motion.div 
                  key={u.id} 
                  initial={{ opacity: 0, y: 20 }} 
                  animate={{ opacity: 1, y: 0 }} 
                  transition={{ delay: i * 0.05 }} 
                  whileHover={shouldReduceMotion ? {} : { y: -4 }} 
                  className={cn(
                    "group relative bg-white rounded-[2rem] border-2 shadow-sm hover:shadow-2xl transition-all duration-300 flex flex-col h-full overflow-hidden",
                    rcfg.label === "Admin" 
                      ? "border-[#e2ebe6] hover:border-[#227736]" 
                      : "border-[#e2ebe6] hover:border-[#E67E22]"
                  )}
                >
                  {/* ✅ Removed Top Border, Added a soft hover glow instead */}
                  <div className={cn(
                    "absolute top-0 left-0 w-full h-32 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none rounded-t-[2rem] bg-gradient-to-b",
                    rcfg.label === "Admin" ? "from-[#227736]/5 to-transparent" : "from-[#E67E22]/5 to-transparent"
                  )} />

                  <div className="p-6 flex flex-col flex-1 relative z-10">
                    <div className="flex items-start justify-between mb-4">
                      <Avatar name={u.name} role={u.role} />
                      <span className={cn("inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-md border uppercase tracking-wider", rcfg.bg, rcfg.text, rcfg.border)}>
                        <RoleIcon size={12} /> {rcfg.label}
                      </span>
                    </div>

                    <div className="mb-4">
                      <h3 className="font-extrabold text-[#0f1d17] text-lg truncate flex items-center gap-2">
                        {u.name} 
                        {isSelf && (
                          <span className="text-[10px] font-bold text-[#E67E22] bg-[#fdf2e3] border border-[#E67E22]/30 px-2 py-0.5 rounded-md flex items-center gap-1">
                            <Lock size={9} /> Your Account
                          </span>
                        )}
                      </h3>
                      <p className="text-xs text-[#5a6e63] mt-1 truncate flex items-center gap-1.5">
                        <Mail size={11} /> {u.email}
                      </p>
                    </div>

                    {u.role === "student" && (
                      <div className="space-y-2 text-xs text-[#5a6e63] mb-4">
                        <div className="flex items-center gap-2"><BookOpen size={11} className="text-[#227736]" /> <span>{u.department || "Not specified"}</span></div>
                        <div className="flex items-center gap-2"><GraduationCap size={11} className="text-[#E67E22]" /> <span>{u.semester ? `Semester ${u.semester}` : "Semester not specified"}</span></div>
                      </div>
                    )}

                    <div className="mt-auto pt-4 border-t border-[#e2ebe6] flex justify-between items-center">
                      <span className={cn("text-[10px] font-bold px-2 py-1 rounded-full", u.is_active ? "text-[#227736] bg-[#eaf6ee]" : "text-[#dc3545] bg-[#fdeaea]")}>
                        {u.is_active ? "Active" : "Blocked"}
                      </span>
                      
                      {/* ✅ Replaced "This is you" with a better lock badge */}
                      {!isSelf ? (
                        <button onClick={() => openConfirmModal(u.id, u.name, u.is_active)} disabled={isProcessing} className={cn("text-xs font-bold hover:underline disabled:opacity-50 flex items-center gap-1", u.is_active ? "text-[#dc3545]" : "text-[#227736]")}>
                          {isProcessing ? <Loader2 size={12} className="animate-spin" /> : u.is_active ? <Ban size={12} /> : <CheckCircle2 size={12} />}
                          {u.is_active ? "Block" : "Unblock"}
                        </button>
                      ) : (
                        <span className="text-[10px] text-[#5a6e63] font-bold flex items-center gap-1">
                          <Lock size={10} /> Protected
                        </span>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#e2ebe6] shadow-sm overflow-hidden">
          {filtered.map((u) => {
            const isSelf = currentUserId === u.id;
            const isProcessing = processingId === u.id;
            return (
              <div key={u.id} className="grid md:grid-cols-12 gap-3 px-5 py-4 items-center border-b last:border-0 hover:bg-[#f8faf9]/60">
                <div className="md:col-span-5 flex items-center gap-3">
                  <Avatar name={u.name} role={u.role} size="sm" />
                  <div className="min-w-0">
                    <h3 className="font-bold text-sm text-[#0f1d17] truncate flex items-center gap-2">
                      {u.name} 
                      {isSelf && <span className="text-[9px] font-bold text-[#E67E22] bg-[#fdf2e3] px-1.5 py-0.5 rounded border border-[#E67E22]/30">Your Account</span>}
                    </h3>
                    <p className="text-[11px] text-[#5a6e63] truncate">{u.email}</p>
                  </div>
                </div>
                <div className="md:col-span-3 text-xs text-[#5a6e63]">{u.department || "Admin"}</div>
                <div className="md:col-span-2 text-xs text-[#5a6e63]">{u.role === "student" ? u.semester ? `Sem ${u.semester}` : "—" : "—"}</div>
                <div className="md:col-span-2 flex justify-end items-center gap-2">
                  <span className={cn("text-[10px] font-bold px-2 py-1 rounded-full", u.is_active ? "text-[#227736] bg-[#eaf6ee]" : "text-[#dc3545] bg-[#fdeaea]")}>{u.is_active ? "Active" : "Blocked"}</span>
                  {!isSelf ? (
                    <button onClick={() => openConfirmModal(u.id, u.name, u.is_active)} disabled={isProcessing} className={cn("text-xs font-bold hover:underline disabled:opacity-50", u.is_active ? "text-[#dc3545]" : "text-[#227736]")}>
                      {isProcessing ? <Loader2 size={12} className="animate-spin inline" /> : u.is_active ? "Block" : "Unblock"}
                    </button>
                  ) : (<span className="text-[10px] text-[#5a6e63] font-bold italic flex items-center gap-1"><Lock size={10} /> Protected</span>)}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CONFIRMATION MODAL */}
      <AnimatePresence>
        {confirmAction.isOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={() => setConfirmAction({ ...confirmAction, isOpen: false })} role="dialog" aria-modal="true">
            <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }} onClick={(e) => e.stopPropagation()} className="bg-white rounded-[2rem] shadow-2xl w-full max-w-sm overflow-hidden border border-[#e2ebe6] relative">
              <div className={cn("h-1.5 w-full bg-gradient-to-r", confirmAction.currentStatus ? "from-[#dc3545] to-[#b02a37]" : "from-[#227736] to-[#28a745]")} />
              <div className="p-6 text-center">
                <div className={cn("w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-4 shadow-lg", confirmAction.currentStatus ? "bg-[#fdeaea] text-[#dc3545] shadow-[#dc3545]/20" : "bg-[#eaf6ee] text-[#227736] shadow-[#227736]/20")}>
                  <ShieldAlert size={28} />
                </div>
                <h2 className="text-xl font-black text-[#0f1d17]">{confirmAction.currentStatus ? "Block User?" : "Unblock User?"}</h2>
                <p className="text-sm text-[#5a6e63] mt-2">Are you sure you want to <strong className={confirmAction.currentStatus ? "text-[#dc3545]" : "text-[#227736]"}>{confirmAction.currentStatus ? "block" : "unblock"}</strong> <br/> <span className="font-bold text-[#0f1d17]">{confirmAction.name}</span>?</p>
                <div className="mt-6 flex gap-3">
                  <button onClick={() => setConfirmAction({ ...confirmAction, isOpen: false })} className="flex-1 py-2.5 rounded-xl border-2 border-[#e2ebe6] font-bold text-[#5a6e63] hover:bg-[#f8faf9] hover:border-[#5a6e63]/30 transition-colors">Cancel</button>
                  <button onClick={handleToggleStatus} className={cn("flex-1 py-2.5 rounded-xl text-white font-bold shadow-lg transition-all", confirmAction.currentStatus ? "bg-[#dc3545] hover:bg-[#b02a37] shadow-[#dc3545]/30" : "bg-[#227736] hover:bg-[#1c6430] shadow-[#227736]/30")}>
                    Yes, {confirmAction.currentStatus ? "Block" : "Unblock"}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}