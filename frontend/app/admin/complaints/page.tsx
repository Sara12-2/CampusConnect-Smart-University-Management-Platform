"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  MessageSquare, User, Clock, CheckCircle2, CircleDot, Search,
  Calendar, Wrench, ChevronDown, Inbox, Tag, X, AlertCircle,
  ArrowRight, Loader2, UserCheck, ShieldAlert, Trash2
} from "lucide-react";
import { formatDate, cn } from "@/lib/utils";
import { getApiUrl } from "@/lib/api";

const API_URL = getApiUrl();

type ComplaintStatus = "submitted" | "assigned" | "in-progress" | "resolved";
type FilterType = "all" | ComplaintStatus;

interface Complaint {
  id: number;
  title: string;
  description: string;
  category: string;
  status: ComplaintStatus;
  studentName: string;
  createdAt: string;
  assignedTo?: string | null;
  priority?: string;
}

interface Toast {
  id: number;
  type: "success" | "error";
  message: string;
}

const statusConfig: Record<
  ComplaintStatus,
  { icon: typeof Clock; label: string; bg: string; text: string; border: string; bar: string; }
> = {
  submitted: { icon: CircleDot, label: "Submitted", bg: "bg-[#f8faf9]", text: "text-[#5a6e63]", border: "border-[#e2ebe6]", bar: "bg-[#5a6e63]" },
  assigned: { icon: User, label: "Assigned", bg: "bg-[#eaf6ee]", text: "text-[#227736]", border: "border-[#c8e6d1]", bar: "bg-[#227736]" },
  "in-progress": { icon: Clock, label: "In Progress", bg: "bg-[#fdf2e3]", text: "text-[#B45A0B]", border: "border-[#E67E22]/40", bar: "bg-[#E67E22]" },
  resolved: { icon: CheckCircle2, label: "Resolved", bg: "bg-[#eaf6ee]", text: "text-[#227736]", border: "border-[#c8e6d1]", bar: "bg-[#227736]" },
};

const filterTabs: { id: FilterType; label: string }[] = [
  { id: "all", label: "All" },
  { id: "submitted", label: "Submitted" },
  { id: "assigned", label: "Assigned" },
  { id: "in-progress", label: "In Progress" },
  { id: "resolved", label: "Resolved" },
];

const STATUS_OPTIONS: { value: ComplaintStatus; label: string }[] = [
  { value: "submitted", label: "Submitted" },
  { value: "assigned", label: "Assigned" },
  { value: "in-progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
];

/* ============================================================
   CUSTOM DROPDOWN (No Blue Color)
   ============================================================ */
function CustomDropdown({
  value,
  options,
  onChange,
  placeholder = "Select",
  disabled = false,
  widthClass = "min-w-[130px]",
}: {
  value: string;
  options: { value: string; label: string }[];
  onChange: (val: string) => void;
  placeholder?: string;
  disabled?: boolean;
  widthClass?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedLabel = options.find((o) => o.value === value)?.label || placeholder;

  return (
    <div className={cn("relative", widthClass)} ref={ref}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        disabled={disabled}
        className={cn(
          "w-full flex items-center justify-between gap-2 px-3 py-1.5 text-xs font-bold rounded-lg border border-[#e2ebe6] bg-white text-[#0f1d17] transition-all",
          isOpen ? "border-[#227736] ring-2 ring-[#227736]/10" : "hover:border-[#227736]/40",
          disabled && "opacity-60 cursor-not-allowed"
        )}
      >
        <span className="truncate">{selectedLabel}</span>
        <ChevronDown size={12} className={cn("text-[#5a6e63] transition-transform duration-200", isOpen && "rotate-180")} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            className="absolute z-50 w-full mt-1.5 bg-white border border-[#e2ebe6] rounded-xl shadow-xl overflow-hidden min-w-[140px]"
          >
            <ul className="max-h-56 overflow-y-auto py-1">
              {options.map((opt) => (
                <li
                  key={opt.value}
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                  }}
                  className={cn(
                    "px-3 py-2 text-xs cursor-pointer transition-colors flex items-center justify-between",
                    value === opt.value
                      ? "bg-[#eaf6ee] text-[#227736] font-bold"
                      : "text-[#0f1d17] hover:bg-[#eaf6ee] hover:text-[#227736]"
                  )}
                >
                  {opt.label}
                  {value === opt.value && <CheckCircle2 size={12} className="text-[#227736]" />}
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function AdminComplaints() {
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();
  const toastIdRef = useRef(0);
  
  const [filter, setFilter] = useState<FilterType>("all");
  const [search, setSearch] = useState("");
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  
  // ✅ NAYA: Delete Modal ki state
  const [deleteTarget, setDeleteTarget] = useState<Complaint | null>(null);

  const pushToast = (type: Toast["type"], message: string) => {
    toastIdRef.current += 1;
    const id = toastIdRef.current;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3200);
  };

  useEffect(() => {
    const fetchComplaints = async () => {
      try {
        const token = localStorage.getItem("token") || sessionStorage.getItem("token");
        if (!token) {
          router.push("/login");
          return;
        }

        const res = await fetch(`${API_URL}/api/complaints`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.status === 401) {
          localStorage.removeItem("token");
          router.push("/login");
          return;
        }

        if (!res.ok) throw new Error("Failed to fetch complaints");
        
        const data = await res.json();
        setComplaints(Array.isArray(data) ? data : []);
      } catch (err) {
        pushToast("error", "Failed to load complaints");
      } finally {
        setLoading(false);
      }
    };
    fetchComplaints();
  }, [router]);

  const handleStatusChange = async (id: number, newStatus: ComplaintStatus) => {
    const current = complaints.find((c) => c.id === id);
    if (!current || current.status === newStatus) return;

    setProcessingId(id);
    try {
      const token = localStorage.getItem("token") || sessionStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/complaints/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.ok) throw new Error("Failed to update status");

      setComplaints((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status: newStatus } : c))
      );
      pushToast("success", `Complaint marked as ${newStatus.replace("-", " ")}.`);
    } catch (err) {
      pushToast("error", "Something went wrong.");
    } finally {
      setProcessingId(null);
    }
  };

  // ✅ NAYA: Delete Complaint Function (Modal se trigger hoga)
  const handleDeleteComplaint = async () => {
    if (!deleteTarget) return;

    setProcessingId(deleteTarget.id);
    try {
      const token = localStorage.getItem("token") || sessionStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/complaints/${deleteTarget.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error("Failed to delete");

      setComplaints((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      pushToast("success", "Complaint deleted successfully.");
      setDeleteTarget(null); // Modal band karein
    } catch (err) {
      pushToast("error", "Failed to delete complaint.");
    } finally {
      setProcessingId(null);
    }
  };

  const filtered = useMemo(() => {
    if (!Array.isArray(complaints)) return [];
    const q = search.toLowerCase().trim();
    return complaints.filter((c) => {
      const matchFilter = filter === "all" || c.status === filter;
      const matchSearch =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.studentName.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        (c.description && c.description.toLowerCase().includes(q));
      return matchFilter && matchSearch;
    });
  }, [complaints, filter, search]);

  const stats = [
    { id: "all" as FilterType, label: "Total", value: complaints.length, icon: Inbox, color: "text-[#0f1d17]", bg: "bg-[#f8faf9]", accent: false },
    { id: "submitted" as FilterType, label: "Submitted", value: complaints.filter((c) => c.status === "submitted").length, icon: CircleDot, color: "text-[#5a6e63]", bg: "bg-[#f8faf9]", accent: false },
    { id: "in-progress" as FilterType, label: "In Progress", value: complaints.filter((c) => c.status === "in-progress").length, icon: Clock, color: "text-[#E67E22]", bg: "bg-[#fdf2e3]", accent: true },
    { id: "resolved" as FilterType, label: "Resolved", value: complaints.filter((c) => c.status === "resolved").length, icon: CheckCircle2, color: "text-[#227736]", bg: "bg-[#eaf6ee]", accent: false },
  ];

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-[#f8faf9]"><Loader2 size={32} className="animate-spin text-[#227736]" /></div>;
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      {/* TOASTS */}
      <div className="fixed top-4 right-4 z-50 space-y-2 pointer-events-none" aria-live="polite">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div key={t.id} initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 60 }} className={cn("pointer-events-auto flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg border text-sm font-semibold", t.type === "success" ? "bg-[#eaf6ee] border-[#c8e6d1] text-[#227736]" : "bg-[#fdeaea] border-[#f5c2c7] text-[#dc3545]")}>
              {t.type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
              {t.message}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* HEADER */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#eaf6ee] border border-[#c8e6d1] mb-3">
            <Wrench size={12} className="text-[#227736]" />
            <span className="text-[10px] font-bold tracking-[0.15em] uppercase text-[#227736]">Issue Management</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-[#0f1d17] tracking-tight flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#227736] to-[#28a745] flex items-center justify-center shadow-lg shadow-[#227736]/25">
              <MessageSquare size={18} className="text-white" />
            </div>
            Manage Complaints
          </h1>
          <p className="text-sm text-[#5a6e63] mt-2">Review, track, and resolve campus issues reported by students.</p>
        </div>
      </motion.div>

      {/* STATS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {stats.map((s, i) => {
          const Icon = s.icon;
          const isActive = filter === s.id;
          return (
            <motion.button
              key={s.id}
              onClick={() => setFilter(s.id)}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              whileHover={shouldReduceMotion ? {} : { y: -3 }}
              className={cn(
                "text-left bg-white rounded-2xl border-2 p-4 transition-all",
                isActive
                  ? s.accent ? "border-[#E67E22] shadow-md shadow-[#E67E22]/10" : "border-[#227736] shadow-md shadow-[#227736]/10"
                  : "border-[#e2ebe6] hover:border-[#227736]/40"
              )}
            >
              <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center mb-3 shadow-sm", s.bg, s.color)}>
                <Icon size={16} />
              </div>
              <p className="text-2xl font-extrabold text-[#0f1d17]">{s.value}</p>
              <p className="text-[10px] text-[#5a6e63] font-bold uppercase tracking-wider mt-1">{s.label}</p>
            </motion.button>
          );
        })}
      </div>

      {/* SEARCH + FILTERS */}
      <div className="rounded-2xl border border-[#e2ebe6] bg-white p-3 md:p-4 shadow-sm flex flex-col lg:flex-row gap-3 items-stretch lg:items-center">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5a6e63]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, student, or category..."
            className="w-full pl-10 pr-10 py-2.5 text-sm rounded-xl bg-[#f8faf9] border-2 border-[#e2ebe6] outline-none focus:border-[#227736] focus:bg-white transition-all"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#5a6e63] hover:text-[#227736]">
              <X size={13} />
            </button>
          )}
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#f8faf9] border border-[#e2ebe6] rounded-xl overflow-x-auto shrink-0">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={cn(
                "px-3 py-1.5 text-xs font-bold rounded-lg whitespace-nowrap transition-all",
                filter === tab.id
                  ? "bg-[#227736] text-white shadow-sm shadow-[#227736]/20"
                  : "text-[#5a6e63] hover:bg-[#eaf6ee] hover:text-[#227736]"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* LIST */}
      {filtered.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-[#e2ebe6]">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#eaf6ee] flex items-center justify-center mb-4">
            <Inbox size={28} className="text-[#227736]" />
          </div>
          <h3 className="font-bold text-[#0f1d17]">No complaints found</h3>
          <p className="text-sm text-[#5a6e63] mt-1">Try changing the filters or search query.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <AnimatePresence>
            {filtered.map((c, i) => {
              const cfg = statusConfig[c.status] || statusConfig.submitted;
              const StatusIcon = cfg.icon;
              const isProcessing = processingId === c.id;

              return (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: i * 0.05 }}
                  whileHover={shouldReduceMotion ? {} : { y: -4, scale: 1.01 }}
                  className="group relative bg-white rounded-2xl border border-[#e2ebe6] hover:border-[#227736]/40 shadow-sm hover:shadow-xl transition-all overflow-hidden flex flex-col lg:flex-row"
                >
                  <span className={cn("absolute top-0 left-0 right-0 h-1 lg:h-full lg:w-1.5 lg:top-0 lg:bottom-0", cfg.bar)} />

                  <div className="flex flex-col lg:flex-row lg:items-center gap-4 p-5 lg:pl-6 flex-1">
                    {/* Left: User & Title */}
                    <div className="flex items-start gap-3 lg:w-1/3 shrink-0">
                      <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center border shrink-0", cfg.bg, cfg.border, cfg.text)}>
                        <StatusIcon size={18} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-[#0f1d17] text-sm truncate group-hover:text-[#227736] transition-colors">{c.title}</h3>
                        
                        {c.priority && (
                          <div className="mt-1 flex items-center">
                            <span className={cn(
                              "inline-flex items-center gap-1 text-[9px] font-bold uppercase px-2 py-0.5 rounded-md border",
                              c.priority === "high" ? "bg-red-50 text-red-600 border-red-200" :
                              c.priority === "medium" ? "bg-yellow-50 text-yellow-700 border-yellow-200" :
                              "bg-gray-50 text-gray-600 border-gray-200"
                            )}>
                              {c.priority === "high" && <ShieldAlert size={10} />}
                              {c.priority === "high" ? "High Priority" : c.priority === "medium" ? "Medium" : "Low"}
                            </span>
                          </div>
                        )}

                        <div className="flex items-center gap-2 mt-1.5 text-[11px] text-[#5a6e63]">
                          <span className="flex items-center gap-1"><User size={10} /> {c.studentName}</span>
                          <span className="w-1 h-1 rounded-full bg-[#5a6e63]/40" />
                          <span className="flex items-center gap-1"><Calendar size={10} /> {formatDate(c.createdAt)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Middle: Description */}
                    <div className="flex-1 px-3 py-2 rounded-xl bg-[#f8faf9] border border-[#e2ebe6]">
                      <p className="text-xs text-[#5a6e63] line-clamp-2 leading-relaxed">{c.description}</p>
                      <div className="flex items-center gap-1.5 mt-2">
                        <Tag size={10} className="text-[#227736]" />
                        <span className="text-[9px] font-bold text-[#227736] bg-[#eaf6ee] px-1.5 py-0.5 rounded-full uppercase tracking-wider">{c.category}</span>
                      </div>
                    </div>

                    {/* Right: Actions */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0 lg:ml-auto">
                      
                      {c.assignedTo && (
                        <div className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border border-[#c8e6d1] bg-[#eaf6ee] text-[#227736]">
                          <UserCheck size={14} />
                          {c.assignedTo}
                        </div>
                      )}

                      <CustomDropdown
                        value={c.status}
                        options={STATUS_OPTIONS}
                        onChange={(val) => handleStatusChange(c.id, val as ComplaintStatus)}
                        disabled={isProcessing}
                      />

                      {/* ✅ DELETE BUTTON (Open Modal) */}
                      <button
                        onClick={() => setDeleteTarget(c)}
                        disabled={isProcessing}
                        title="Delete Complaint"
                        className="w-9 h-9 rounded-xl border border-[#e2ebe6] text-[#dc3545] hover:bg-[#fdeaea] hover:border-[#dc3545]/30 flex items-center justify-center transition-all disabled:opacity-50"
                      >
                        {isProcessing && deleteTarget?.id === c.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                      </button>

                      <Link
                        href={`/admin/complaints/${c.id}`}
                        className="w-9 h-9 rounded-xl bg-[#eaf6ee] text-[#227736] flex items-center justify-center hover:bg-[#227736] hover:text-white transition-all"
                      >
                        <ArrowRight size={16} />
                      </Link>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/*  DELETE CONFIRMATION MODAL */}
      <AnimatePresence>
        {deleteTarget && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }} 
            className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" 
            onClick={() => !processingId && setDeleteTarget(null)}
          >
            <motion.div 
              initial={{ scale: 0.95 }} 
              animate={{ scale: 1 }} 
              exit={{ scale: 0.95 }} 
              onClick={(e) => e.stopPropagation()} 
              className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-[#fdeaea] text-[#dc3545] flex items-center justify-center shrink-0">
                  <Trash2 size={20} />
                </div>
                <h3 className="text-lg font-bold text-[#0f1d17]">Delete Complaint?</h3>
              </div>
              
              <p className="text-sm text-[#5a6e63] mb-1">
                Are you sure you want to permanently delete <strong className="text-[#0f1d17]">"{deleteTarget.title}"</strong>?
              </p>
              <p className="text-xs text-[#dc3545] mb-5 font-medium">This action cannot be undone.</p>
              
              <div className="flex gap-2">
                <button 
                  onClick={() => setDeleteTarget(null)} 
                  disabled={processingId !== null} 
                  className="flex-1 py-2.5 border-2 border-[#e2ebe6] rounded-xl font-bold text-sm text-[#5a6e63] hover:bg-[#f8faf9] transition-colors disabled:opacity-60"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleDeleteComplaint} 
                  disabled={processingId !== null} 
                  className="flex-1 py-2.5 bg-[#dc3545] text-white rounded-xl font-bold text-sm hover:bg-[#b32434] transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
                >
                  {processingId !== null ? (
                    <><Loader2 size={14} className="animate-spin" /> Deleting...</>
                  ) : (
                    <><Trash2 size={14} /> Delete</>
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}