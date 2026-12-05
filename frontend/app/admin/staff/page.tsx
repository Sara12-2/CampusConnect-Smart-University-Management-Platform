"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  UserCog, Mail, Phone, Building2, UserPlus, Users,
  CheckCircle2, AlertCircle, Search, X, Inbox, 
  Edit, Trash2, Eye, Shield, Loader2, UserCheck, ChevronDown,  Save,Award
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getApiUrl } from "@/lib/api";

const API_URL = getApiUrl();

type StaffFilter = "all" | "active" | "inactive";

interface Staff {
  id: number;
  name: string;
  role: string;
  email: string;
  phone?: string;
  department: string;
  is_active: boolean;
}

interface Toast {
  id: number;
  type: "success" | "error";
  message: string;
}

const STAFF_ROLES = ["IT Support", "Maintenance", "Electrician", "Network Admin", "Cleaner", "Security"];
const STAFF_DEPARTMENTS = ["Computer Lab", "Facilities", "Maintenance", "Administration", "Library", "Cafeteria"];

const emptyForm = {
  name: "",
  role: "IT Support",
  email: "",
  phone: "",
  department: "Facilities",
  is_active: true,
};

/* ============================================================
   CUSTOM DROPDOWN (No Blue Color)
   ============================================================ */
function CustomDropdown({
  value, options, onChange, placeholder = "Select", disabled = false,
}: {
  value: string;
  options: { value: string; label: string }[];
  onChange: (val: string) => void;
  placeholder?: string;
  disabled?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedLabel = options.find((o) => o.value === value)?.label || placeholder;

  return (
    <div className="relative w-full" ref={ref}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        disabled={disabled}
        className={cn(
          "w-full flex items-center justify-between gap-2 px-4 py-2.5 text-sm rounded-xl border border-[#e2ebe6] bg-[#f8faf9] text-[#0f1d17] transition-all",
          isOpen ? "border-[#227736] ring-4 ring-[#227736]/10 bg-white" : "hover:border-[#227736]/40",
          disabled && "opacity-60 cursor-not-allowed"
        )}
      >
        <span className="truncate">{selectedLabel}</span>
        <ChevronDown size={14} className={cn("text-[#5a6e63] transition-transform duration-200", isOpen && "rotate-180")} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            className="absolute z-50 w-full mt-1.5 bg-white border border-[#e2ebe6] rounded-xl shadow-xl overflow-hidden"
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
                    "px-4 py-2.5 text-sm cursor-pointer transition-colors flex items-center justify-between",
                    value === opt.value
                      ? "bg-[#eaf6ee] text-[#227736] font-bold"
                      : "text-[#0f1d17] hover:bg-[#eaf6ee] hover:text-[#227736]"
                  )}
                >
                  {opt.label}
                  {value === opt.value && <CheckCircle2 size={14} className="text-[#227736]" />}
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function AdminStaff() {
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();
  const toastIdRef = useRef(0);

  const [staff, setStaff] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<StaffFilter>("all");
  const [toasts, setToasts] = useState<Toast[]>([]);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Staff | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const [viewTarget, setViewTarget] = useState<Staff | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Staff | null>(null);
  const [deleting, setDeleting] = useState(false);

  const pushToast = (type: Toast["type"], message: string) => {
    toastIdRef.current += 1;
    const id = toastIdRef.current;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3200);
  };

  // Fetch Staff
  useEffect(() => {
    const fetchStaff = async () => {
      try {
        const token = localStorage.getItem("token") || sessionStorage.getItem("token");
        if (!token) { router.push("/login"); return; }

        const res = await fetch(`${API_URL}/api/admin/staff`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.status === 401) {
          localStorage.removeItem("token");
          router.push("/login");
          return;
        }

        if (!res.ok) throw new Error("Failed to fetch staff");
        const data = await res.json();
        setStaff(Array.isArray(data) ? data : []);
      } catch (err) {
        pushToast("error", "Failed to load staff data");
      } finally {
        setLoading(false);
      }
    };
    fetchStaff();
  }, [router]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return staff.filter((s) => {
      const matchQ = !q || s.name.toLowerCase().includes(q) || s.role.toLowerCase().includes(q) || s.email.toLowerCase().includes(q) || s.department.toLowerCase().includes(q);
      const matchFilter = filter === "all" || (filter === "active" && s.is_active) || (filter === "inactive" && !s.is_active);
      return matchQ && matchFilter;
    });
  }, [staff, search, filter]);

  const stats = [
    { label: "Total Staff", value: staff.length, icon: Users, accent: false },
    { label: "Active", value: staff.filter((s) => s.is_active).length, icon: CheckCircle2, accent: false },
    { label: "Inactive", value: staff.filter((s) => !s.is_active).length, icon: AlertCircle, accent: true },
  ];

  const filterTabs: { id: StaffFilter; label: string; count: number }[] = [
    { id: "all", label: "All", count: staff.length },
    { id: "active", label: "Active", count: staff.filter((s) => s.is_active).length },
    { id: "inactive", label: "Inactive", count: staff.filter((s) => !s.is_active).length },
  ];

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (s: Staff) => {
    setEditing(s);
    setForm({
      name: s.name,
      role: s.role,
      email: s.email,
      phone: s.phone || "",
      department: s.department,
      is_active: s.is_active,
    });
    setErrors({});
    setFormOpen(true);
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (form.name.trim().length < 3) e.name = "Name must be at least 3 characters.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Enter a valid email.";
    if (form.phone && form.phone.trim().length < 7) e.phone = "Enter a valid phone.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const token = localStorage.getItem("token") || sessionStorage.getItem("token");
      const payload = {
        name: form.name.trim(),
        role: form.role,
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        department: form.department,
        designation: form.role,
        is_active: form.is_active,
      };

      const url = editing ? `${API_URL}/api/admin/staff/${editing.id}` : `${API_URL}/api/admin/staff`;
      const method = editing ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.detail || "Failed to save staff");
      }

      const savedStaff = await res.json();

      if (editing) {
        setStaff((prev) => prev.map((s) => (s.id === editing.id ? savedStaff : s)));
        pushToast("success", "Staff member updated.");
      } else {
        setStaff((prev) => [savedStaff, ...prev]);
        pushToast("success", "Staff member added.");
      }
      
      setFormOpen(false);
    } catch (err) {
      pushToast("error", err instanceof Error ? err.message : "Failed to save.");
    } finally {
      setSubmitting(false);
    }
  };

  const toggleActive = async (id: number) => {
    const target = staff.find((s) => s.id === id);
    if (!target) return;

    try {
      const token = localStorage.getItem("token") || sessionStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/admin/staff/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ is_active: !target.is_active }),
      });

      if (!res.ok) throw new Error("Failed to toggle status");
      const updatedStaff = await res.json();
      setStaff((prev) => prev.map((s) => (s.id === id ? updatedStaff : s)));
      pushToast("success", target.is_active ? "Staff deactivated." : "Staff activated.");
    } catch (err) {
      pushToast("error", "Failed to update status.");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const token = localStorage.getItem("token") || sessionStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/admin/staff/${deleteTarget.id}`, {
        method: "DELETE",
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      });

      if (!res.ok) throw new Error("Failed to delete staff");
      setStaff((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      pushToast("success", "Staff member removed.");
      setDeleteTarget(null);
    } catch (err) {
      pushToast("error", "Failed to delete.");
    } finally {
      setDeleting(false);
    }
  };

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
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#eaf6ee] border border-[#c8e6d1] mb-3">
            <Shield size={12} className="text-[#227736]" />
            <span className="text-[10px] font-bold tracking-[0.15em] uppercase text-[#227736]">Staff Management</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-[#0f1d17] tracking-tight flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#227736] to-[#28a745] flex items-center justify-center shadow-lg shadow-[#227736]/25">
              <UserCog size={18} className="text-white" />
            </div>
            Manage Staff
          </h1>
          <p className="text-sm text-[#5a6e63] mt-2">Add, edit, and manage university staff members.</p>
        </div>

        <motion.button 
          whileHover={shouldReduceMotion ? {} : { y: -3, scale: 1.02 }} 
          whileTap={{ scale: 0.97 }}
          onClick={openCreate} 
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#227736] to-[#1c6430] text-white text-sm font-bold shadow-lg shadow-[#227736]/25 hover:shadow-xl hover:shadow-[#227736]/40 transition-all"
        >
          <UserPlus size={16} /> Add Staff
        </motion.button>
      </motion.div>

      {/* STATS */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {stats.map((s, i) => (
          <motion.div 
            key={s.label} 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            className={cn("bg-white rounded-2xl border-2 p-5 transition-all", s.accent ? "border-[#E67E22]/30" : "border-[#e2ebe6]")}
          >
            <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center mb-3 shadow-sm", s.accent ? "bg-[#fdf2e3] text-[#E67E22]" : "bg-[#eaf6ee] text-[#227736]")}>
              <s.icon size={18} />
            </div>
            <p className="text-2xl font-extrabold text-[#0f1d17]">{s.value}</p>
            <p className="text-[10px] text-[#5a6e63] font-bold uppercase tracking-wider mt-1">{s.label}</p>
          </motion.div>
        ))}
      </div>

      {/* SEARCH + FILTER */}
      <div className="rounded-2xl border border-[#e2ebe6] bg-white p-3 md:p-4 shadow-sm flex flex-col md:flex-row gap-3 md:items-center">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5a6e63]" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search staff by name, role, or email..." className="w-full pl-10 pr-10 py-2.5 text-sm rounded-xl bg-[#f8faf9] border-2 border-[#e2ebe6] outline-none focus:border-[#227736] focus:bg-white transition-all" />
          {search && <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#5a6e63]"><X size={13} /></button>}
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#f8faf9] border border-[#e2ebe6] rounded-xl shrink-0">
          {filterTabs.map((tab) => (
            <button key={tab.id} onClick={() => setFilter(tab.id)} className={cn("flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all", filter === tab.id ? "bg-[#227736] text-white shadow-sm" : "text-[#5a6e63] hover:bg-[#eaf6ee] hover:text-[#227736]")}>
              {tab.label} <span className={cn("text-[9px] px-1.5 rounded-full", filter === tab.id ? "bg-white/20" : "bg-[#e2ebe6]")}>{tab.count}</span>
            </button>
          ))}
        </div>
      </div>

      {/* STAFF LIST */}
      {filtered.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-[#e2ebe6]">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#eaf6ee] flex items-center justify-center mb-4">
            <Inbox size={28} className="text-[#227736]" />
          </div>
          <h3 className="font-bold text-[#0f1d17]">No staff found</h3>
          <p className="text-sm text-[#5a6e63] mt-1">Try adding a new staff member or change your search.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <AnimatePresence>
            {filtered.map((s, i) => {
              const initials = s.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
              return (
                <motion.div 
                  key={s.id} 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  whileHover={shouldReduceMotion ? {} : { y: -3 }}
                  className="group relative bg-white rounded-2xl border border-[#e2ebe6] hover:border-[#227736]/40 shadow-sm hover:shadow-xl transition-all overflow-hidden flex flex-col lg:flex-row"
                >
                  <span className={cn("absolute top-0 left-0 right-0 h-1 lg:h-full lg:w-1.5 lg:top-0 lg:bottom-0", s.is_active ? "bg-[#227736]" : "bg-[#5a6e63]")} />
                  
                  <div className="flex flex-col lg:flex-row lg:items-center gap-4 p-5 lg:pl-6 flex-1">
                    <div className="flex items-center gap-4 lg:w-1/3 shrink-0">
                      <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-white shadow-md text-sm", s.is_active ? "bg-gradient-to-br from-[#227736] to-[#1c6430]" : "bg-gradient-to-br from-[#5a6e63] to-[#3d4d46]")}>
                        {initials}
                      </div>
                      <div>
                        <h3 className="font-bold text-[#0f1d17] text-base group-hover:text-[#227736] transition-colors">{s.name}</h3>
                        <p className="text-xs text-[#5a6e63]">{s.role}</p>
                      </div>
                    </div>

                    <div className="flex-1 px-4 py-2 rounded-xl bg-[#f8faf9] border border-[#e2ebe6] text-xs text-[#5a6e63] flex flex-wrap gap-4">
                      <span className="flex items-center gap-1.5"><Mail size={12} className="text-[#227736]"/> {s.email}</span>
                      <span className="flex items-center gap-1.5"><Phone size={12} className="text-[#E67E22]"/> {s.phone || "N/A"}</span>
                      <span className="flex items-center gap-1.5"><Building2 size={12} className="text-[#227736]"/> {s.department}</span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 lg:ml-auto">
                      <button onClick={() => setViewTarget(s)} className="w-8 h-8 rounded-lg bg-[#f8faf9] text-[#5a6e63] flex items-center justify-center hover:bg-[#227736] hover:text-white transition-all"><Eye size={14} /></button>
                      <button onClick={() => openEdit(s)} className="w-8 h-8 rounded-lg bg-[#f8faf9] text-[#227736] flex items-center justify-center hover:bg-[#227736] hover:text-white transition-all"><Edit size={14} /></button>
                      <button onClick={() => toggleActive(s.id)} className={cn("w-8 h-8 rounded-lg flex items-center justify-center transition-all", s.is_active ? "bg-[#f8faf9] text-[#5a6e63] hover:bg-[#E67E22] hover:text-white" : "bg-[#fdf2e3] text-[#E67E22] hover:bg-[#E67E22] hover:text-white")}>
                        {s.is_active ? <AlertCircle size={14} /> : <UserCheck size={14} />}
                      </button>
                      <button onClick={() => setDeleteTarget(s)} className="w-8 h-8 rounded-lg bg-[#f8faf9] text-[#dc3545] flex items-center justify-center hover:bg-[#dc3545] hover:text-white transition-all"><Trash2 size={14} /></button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* CREATE/EDIT MODAL - Premium Style */}
      <AnimatePresence>
        {formOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => !submitting && setFormOpen(false)}>
            <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }} onClick={(e) => e.stopPropagation()} className="bg-white rounded-[2rem] shadow-2xl max-w-lg w-full overflow-hidden border border-[#e2ebe6]">
              
              {/* Modal Header */}
              <div className="p-6 border-b border-[#e2ebe6] flex items-center justify-between bg-gradient-to-r from-[#f8faf9] to-white">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#227736] to-[#1c6430] text-white flex items-center justify-center shadow-md">
                    <UserCog size={20} />
                  </div>
                  <h2 className="text-xl font-black text-[#0f1d17]">{editing ? "Edit Staff Member" : "Add Staff Member"}</h2>
                </div>
                <button onClick={() => setFormOpen(false)} className="p-1.5 rounded-lg text-[#5a6e63] hover:bg-[#eaf6ee] hover:text-[#227736] transition-colors"><X size={18} /></button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
                {/* Name */}
                <div>
                  <label className="block text-xs font-bold text-[#0f1d17] mb-1.5">Full Name *</label>
                  <input 
                    type="text" required value={form.name} 
                    onChange={(e) => { setForm({ ...form, name: e.target.value }); if (errors.name) setErrors({...errors, name: ""}); }} 
                    className={cn("w-full px-4 py-2.5 text-sm rounded-xl bg-[#f8faf9] border outline-none transition-all focus:bg-white", errors.name ? "border-[#dc3545]" : "border-[#e2ebe6] focus:border-[#227736] focus:ring-4 focus:ring-[#227736]/10")} 
                    placeholder="e.g., John Doe"
                  />
                  {errors.name && <p className="text-xs text-[#dc3545] mt-1 font-semibold">{errors.name}</p>}
                </div>

                {/* Role & Department (Custom Dropdowns) */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#0f1d17] mb-1.5">Role</label>
                    <CustomDropdown
                      value={form.role}
                      options={STAFF_ROLES.map(r => ({ value: r, label: r }))}
                      onChange={(val) => setForm({ ...form, role: val })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#0f1d17] mb-1.5">Department</label>
                    <CustomDropdown
                      value={form.department}
                      options={STAFF_DEPARTMENTS.map(d => ({ value: d, label: d }))}
                      onChange={(val) => setForm({ ...form, department: val })}
                    />
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label className="block text-xs font-bold text-[#0f1d17] mb-1.5">Email *</label>
                  <input 
                    type="email" required value={form.email} 
                    onChange={(e) => { setForm({ ...form, email: e.target.value }); if (errors.email) setErrors({...errors, email: ""}); }} 
                    className={cn("w-full px-4 py-2.5 text-sm rounded-xl bg-[#f8faf9] border outline-none transition-all focus:bg-white", errors.email ? "border-[#dc3545]" : "border-[#e2ebe6] focus:border-[#227736] focus:ring-4 focus:ring-[#227736]/10")} 
                    placeholder="staff@campusconnect.edu"
                  />
                  {errors.email && <p className="text-xs text-[#dc3545] mt-1 font-semibold">{errors.email}</p>}
                </div>

                {/* Phone */}
                <div>
                  <label className="block text-xs font-bold text-[#0f1d17] mb-1.5">Phone</label>
                  <input 
                    type="tel" value={form.phone} 
                    onChange={(e) => { setForm({ ...form, phone: e.target.value }); if (errors.phone) setErrors({...errors, phone: ""}); }} 
                    className={cn("w-full px-4 py-2.5 text-sm rounded-xl bg-[#f8faf9] border outline-none transition-all focus:bg-white", errors.phone ? "border-[#dc3545]" : "border-[#e2ebe6] focus:border-[#227736] focus:ring-4 focus:ring-[#227736]/10")} 
                    placeholder="+92 300 1234567"
                  />
                  {errors.phone && <p className="text-xs text-[#dc3545] mt-1 font-semibold">{errors.phone}</p>}
                </div>

                {/* Active Toggle */}
                <label className="flex items-center gap-3 p-3 rounded-xl border-2 border-[#e2ebe6] hover:border-[#227736]/40 cursor-pointer transition-all">
                  <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} className="w-4 h-4 accent-[#227736]" />
                  <span className="text-sm font-bold text-[#0f1d17]">Active Status</span>
                </label>

                {/* Actions */}
                <div className="flex gap-3 pt-4 border-t border-[#e2ebe6]">
                  <button type="button" onClick={() => setFormOpen(false)} disabled={submitting} className="flex-1 py-2.5 rounded-xl border-2 border-[#e2ebe6] font-bold text-[#5a6e63] hover:bg-[#f8faf9] transition-all disabled:opacity-60">Cancel</button>
                  <button type="submit" disabled={submitting} className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#227736] to-[#1c6430] text-white font-bold shadow-md hover:shadow-lg transition-all disabled:opacity-60 flex items-center justify-center gap-2">
                    {submitting ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                    {submitting ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* VIEW MODAL */}
      <AnimatePresence>
        {viewTarget && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setViewTarget(null)} className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} onClick={(e) => e.stopPropagation()} className="bg-white rounded-[2rem] p-6 max-w-md w-full border border-[#e2ebe6] shadow-2xl relative">
              
              <div className="flex justify-center mb-4">
                <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-[#227736] to-[#1c6430] flex items-center justify-center text-white text-2xl font-black shadow-lg">
                  {viewTarget.name.split(" ").map(n => n[0]).join("").slice(0,2).toUpperCase()}
                </div>
              </div>

              <h2 className="text-xl font-black text-center text-[#0f1d17]">{viewTarget.name}</h2>
              <p className="text-center text-sm font-bold text-[#E67E22] mt-1 mb-6">{viewTarget.role}</p>
              
              <div className="space-y-3 text-sm bg-[#f8faf9] p-4 rounded-xl border border-[#e2ebe6]">
                <div className="flex items-center gap-3"><Mail size={16} className="text-[#227736]"/> <span className="text-[#5a6e63]">{viewTarget.email}</span></div>
                <div className="flex items-center gap-3"><Phone size={16} className="text-[#227736]"/> <span className="text-[#5a6e63]">{viewTarget.phone || "N/A"}</span></div>
                <div className="flex items-center gap-3"><Building2 size={16} className="text-[#227736]"/> <span className="text-[#5a6e63]">{viewTarget.department}</span></div>
              </div>

              <button onClick={() => setViewTarget(null)} className="mt-6 w-full py-2.5 bg-[#227736] text-white rounded-xl font-bold shadow-md hover:bg-[#1c6430] transition-colors">Close</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* DELETE MODAL */}
      <AnimatePresence>
        {deleteTarget && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="bg-white rounded-[2rem] p-6 max-w-md w-full border border-[#e2ebe6] shadow-2xl">
              
              <div className="flex items-start gap-3 p-4 rounded-xl bg-[#fdeaea] border border-[#f5c2c7] mb-4">
                <AlertCircle size={20} className="text-[#dc3545] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-[#0f1d17]">This action cannot be undone</p>
                  <p className="text-xs text-[#5a6e63] mt-1">Are you sure you want to remove <strong>{deleteTarget?.name}</strong> from the staff directory?</p>
                </div>
              </div>

              <div className="flex gap-3">
                <button onClick={() => setDeleteTarget(null)} className="flex-1 py-2.5 border-2 border-[#e2ebe6] rounded-xl font-bold text-[#5a6e63] hover:bg-[#f8faf9] transition-all">Cancel</button>
                <button onClick={handleDelete} disabled={deleting} className="flex-1 py-2.5 bg-[#dc3545] text-white rounded-xl font-bold shadow-md hover:bg-[#b02a37] transition-all disabled:opacity-60 flex items-center justify-center gap-2">
                  {deleting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                  {deleting ? "Removing..." : "Remove"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}