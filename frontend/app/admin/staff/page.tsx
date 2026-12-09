"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  UserCog, Mail, Phone, Building2, UserPlus, Users,
  CheckCircle2, AlertCircle, Search, X, Inbox, Award,
  Edit, Trash2, Eye, Shield, Loader2, Save, UserCheck, ChevronDown
} from "lucide-react";
import { cn } from "@/lib/utils";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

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
const STAFF_DEPARTMENTS = [
  "Computer Science (CS)",
  "Artificial Intelligence (AI)",
  "Data Science",
  "Software Engineering",
  "Information Technology (IT)",
  "Electrical Engineering",
  "Business Administration",
  "Administration",
  "Library",
  "General"
];
const emptyForm = {
  name: "",
  role: "IT Support",
  email: "",
  phone: "",
  department: "Facilities",
  is_active: true,
};

/* ============================================================
   PHONE VALIDATION HELPERS
   ============================================================ */
const PHONE_REGEX = /^03\d{9}$/;

function validatePhone(value: string): string | null {
  if (!value || value.trim() === "") return null;
  const digits = value.replace(/\D/g, "");

  if (digits.length !== 11) {
    return "Phone number must be exactly 11 digits (e.g., 03001234567).";
  }
  if (!PHONE_REGEX.test(digits)) {
    return "Phone must start with 03 (e.g., 03001234567).";
  }
  return null;
}

function sanitizePhoneInput(value: string): string {
  return value.replace(/\D/g, "").slice(0, 11);
}

/* ============================================================
   CUSTOM DROPDOWN (Theme Green)
   ============================================================ */
function CustomSelect({
  value,
  options,
  onChange,
  placeholder = "Select",
}: {
  value: string;
  options: string[];
  onChange: (val: string) => void;
  placeholder?: string;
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

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "w-full flex items-center justify-between px-3 py-2.5 text-sm rounded-xl bg-white border-2 border-[#e2ebe6] outline-none transition-all",
          isOpen ? "border-[#227736] ring-4 ring-[#227736]/10" : "hover:border-[#227736]/40"
        )}
      >
        <span className="text-[#0f1d17]">{value || placeholder}</span>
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
                  key={opt}
                  onClick={() => {
                    onChange(opt);
                    setIsOpen(false);
                  }}
                  className={cn(
                    "px-3 py-2 text-sm cursor-pointer transition-colors flex items-center justify-between",
                    value === opt
                      ? "bg-[#eaf6ee] text-[#227736] font-bold"
                      : "text-[#0f1d17] hover:bg-[#eaf6ee] hover:text-[#227736]"
                  )}
                >
                  {opt}
                  {value === opt && <CheckCircle2 size={14} className="text-[#227736]" />}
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

  const toastIdRef = useRef(0);

  const pushToast = (type: Toast["type"], message: string) => {
    toastIdRef.current += 1;
    const id = toastIdRef.current;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3200);
  };

  useEffect(() => {
    const fetchStaff = async () => {
      try {
        const token = localStorage.getItem("token") || sessionStorage.getItem("token");
        if (!token) {
          router.push("/login");
          return;
        }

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
      const matchQ =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.role.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q);
      const matchFilter =
        filter === "all" ||
        (filter === "active" && s.is_active) ||
        (filter === "inactive" && !s.is_active);
      return matchQ && matchFilter;
    });
  }, [staff, search, filter]);

  const stats = [
    { label: "Total Staff", value: staff.length, icon: Users },
    { label: "Active", value: staff.filter((s) => s.is_active).length, icon: CheckCircle2 },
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
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Enter a valid email address.";
    const phoneError = validatePhone(form.phone);
    if (phoneError) e.phone = phoneError;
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
        phone: form.phone ? form.phone.replace(/\D/g, "") : "",
        department: form.department,
        is_active: form.is_active,
      };

      const url = editing
        ? `${API_URL}/api/admin/staff/${editing.id}`
        : `${API_URL}/api/admin/staff`;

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
        const data = await res.json().catch(() => ({}));
        let msg = "Failed to save staff";
        if (typeof data.detail === "string") msg = data.detail;
        else if (Array.isArray(data.detail) && data.detail[0]?.msg) msg = data.detail[0].msg;
        throw new Error(msg);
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
    <div className="space-y-6 max-w-6xl mx-auto pb-10">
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
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#e2ebe6]">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#eaf6ee] border border-[#c8e6d1] mb-3">
            <Shield size={11} className="text-[#227736]" />
            <span className="text-[10px] font-bold tracking-[0.15em] uppercase text-[#227736]">Staff Management</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-[#0f1d17] tracking-tight flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#227736] to-[#1c6430] flex items-center justify-center text-white shadow-md"><UserCog size={20} /></div>
            Manage Staff
          </h1>
        </div>

        <motion.button whileHover={shouldReduceMotion ? {} : { y: -2 }} onClick={openCreate} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#227736] text-white text-sm font-bold shadow-md">
          <UserPlus size={15} /> Add Staff
        </motion.button>
      </motion.div>

      {/* STATS */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {stats.map((s) => (
          <motion.div key={s.label} className="bg-white rounded-2xl border border-[#e2ebe6] p-4">
            <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center mb-3 border", s.accent ? "bg-[#fdf7ef] border-[#f4a228]/30 text-[#b86b0a]" : "bg-[#eaf6ee] border-[#c8e6d1] text-[#227736]")}><s.icon size={15} /></div>
            <p className="text-2xl font-extrabold text-[#0f1d17]">{s.value}</p>
            <p className="text-[10px] text-[#5a6e63] font-bold uppercase mt-0.5">{s.label}</p>
          </motion.div>
        ))}
      </div>

      {/* SEARCH + FILTER */}
      <div className="flex flex-col md:flex-row gap-3 md:items-center">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5a6e63]" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search staff..." className="w-full pl-10 pr-10 py-2.5 text-sm rounded-xl bg-white border border-[#e2ebe6] outline-none focus:border-[#227736]" />
        </div>
        <div className="flex items-center gap-1 p-1 bg-white border border-[#e2ebe6] rounded-xl shrink-0">
          {filterTabs.map((tab) => (
            <button key={tab.id} onClick={() => setFilter(tab.id)} className={cn("flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg", filter === tab.id ? "bg-[#227736] text-white" : "text-[#5a6e63]")}>
              {tab.label} <span className="text-[9px] bg-white/20 px-1.5 rounded-full">{tab.count}</span>
            </button>
          ))}
        </div>
      </div>

      {/* STAFF LIST */}
      {filtered.length === 0 ? (
        <div className="text-center py-16"><Inbox size={26} className="mx-auto text-[#227736] mb-4" /><h3 className="font-bold">No staff found</h3></div>
      ) : (
        <div className="space-y-3">
          {filtered.map((s) => {
            const initials = s.name.split(" ").map((n) => n[0]).join("").slice(0, 2);
            return (
              <div key={s.id} className="bg-white rounded-2xl border border-[#e2ebe6] p-4 flex flex-col lg:flex-row lg:items-center gap-4 relative overflow-hidden">
                <span className={cn("absolute left-0 top-0 bottom-0 w-1", s.is_active ? "bg-[#227736]" : "bg-[#5a6e63]/50")} />
                <div className="flex items-center gap-4 lg:w-1/3 shrink-0 pl-2">
                  <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center font-bold text-white shadow-md", s.is_active ? "bg-gradient-to-br from-[#227736] to-[#1c6430]" : "bg-gradient-to-br from-[#5a6e63] to-[#3d4d46]")}>
                    {initials}
                  </div>
                  <div>
                    <h3 className="font-bold text-[#0f1d17] text-base">{s.name}</h3>
                    <p className="text-xs text-[#5a6e63]">{s.role}</p>
                  </div>
                </div>

                <div className="flex-1 px-4 py-2 rounded-lg bg-[#f8faf9] border border-[#e2ebe6] text-xs text-[#5a6e63] flex flex-wrap gap-4">
                  <span><Mail size={11} className="inline mr-1"/> {s.email}</span>
                  <span><Phone size={11} className="inline mr-1"/> {s.phone || "N/A"}</span>
                  <span><Building2 size={11} className="inline mr-1"/> {s.department}</span>
                </div>

                <div className="flex items-center gap-2 shrink-0 ml-auto">
                  <button onClick={() => setViewTarget(s)} className="p-2 text-[#5a6e63]"><Eye size={14} /></button>
                  <button onClick={() => openEdit(s)} className="p-2 text-[#227736]"><Edit size={14} /></button>
                  <button onClick={() => toggleActive(s.id)} className={cn("p-2", s.is_active ? "text-[#5a6e63]" : "text-[#b86b0a]")}>
                    {s.is_active ? <AlertCircle size={14} /> : <UserCheck size={14} />}
                  </button>
                  <button onClick={() => setDeleteTarget(s)} className="p-2 text-[#dc3545]"><Trash2 size={14} /></button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE/EDIT MODAL */}
      <AnimatePresence>
        {formOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => !submitting && setFormOpen(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b">
                <h2 className="text-xl font-bold text-[#0f1d17]">{editing ? "Edit Staff Member" : "Add Staff Member"}</h2>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4" noValidate>
                {/* Full Name */}
                <div>
                  <label className="block text-xs font-bold text-[#0f1d17] mb-1.5">
                    Full Name <span className="text-[#dc3545]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => {
                      setForm({ ...form, name: e.target.value });
                      if (errors.name) setErrors({ ...errors, name: "" });
                    }}
                    placeholder="e.g., John Doe"
                    className={cn(
                      "w-full px-3 py-2.5 border-2 border-[#e2ebe6] rounded-xl text-sm outline-none transition-all",
                      "focus:border-[#227736] focus:ring-4 focus:ring-[#227736]/10",
                      errors.name && "border-[#dc3545] focus:border-[#dc3545] focus:ring-[#dc3545]/10"
                    )}
                  />
                  {errors.name && (
                    <p className="text-xs text-[#dc3545] mt-1 font-medium">{errors.name}</p>
                  )}
                </div>

                {/* Role + Department (Custom Dropdowns) */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#0f1d17] mb-1.5">Role <span className="text-[#dc3545]">*</span></label>
                    <CustomSelect
                      value={form.role}
                      options={STAFF_ROLES}
                      onChange={(val) => setForm({ ...form, role: val })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#0f1d17] mb-1.5">Department <span className="text-[#dc3545]">*</span></label>
                    <CustomSelect
                      value={form.department}
                      options={STAFF_DEPARTMENTS}
                      onChange={(val) => setForm({ ...form, department: val })}
                    />
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label className="block text-xs font-bold text-[#0f1d17] mb-1.5">
                    Email <span className="text-[#dc3545]">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => {
                      setForm({ ...form, email: e.target.value });
                      if (errors.email) setErrors({ ...errors, email: "" });
                    }}
                    placeholder="e.g., staff.name@university.edu.pk"
                    className={cn(
                      "w-full px-3 py-2.5 border-2 border-[#e2ebe6] rounded-xl text-sm outline-none transition-all",
                      "focus:border-[#227736] focus:ring-4 focus:ring-[#227736]/10",
                      errors.email && "border-[#dc3545] focus:border-[#dc3545] focus:ring-[#dc3545]/10"
                    )}
                  />
                  {errors.email && (
                    <p className="text-xs text-[#dc3545] mt-1 font-medium">{errors.email}</p>
                  )}
                </div>

                {/* Phone */}
                <div>
                  <label className="block text-xs font-bold text-[#0f1d17] mb-1.5">
                    Phone <span className="text-[#5a6e63] font-normal">(optional, 11 digits)</span>
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={11}
                    value={form.phone}
                    onChange={(e) => {
                      const cleaned = sanitizePhoneInput(e.target.value);
                      setForm({ ...form, phone: cleaned });
                      if (errors.phone) setErrors({ ...errors, phone: "" });
                    }}
                    placeholder="e.g., 03001234567"
                    className={cn(
                      "w-full px-3 py-2.5 border-2 border-[#e2ebe6] rounded-xl text-sm outline-none transition-all",
                      "focus:border-[#227736] focus:ring-4 focus:ring-[#227736]/10",
                      errors.phone && "border-[#dc3545] focus:border-[#dc3545] focus:ring-[#dc3545]/10"
                    )}
                  />
                  {errors.phone ? (
                    <p className="text-xs text-[#dc3545] mt-1 font-medium">{errors.phone}</p>
                  ) : (
                    <p className="text-[11px] text-[#5a6e63] mt-1">
                      Enter 11 digits starting with 03 (e.g., 03001234567)
                    </p>
                  )}
                  {form.phone && (
                    <p className="text-[10px] text-[#5a6e63] mt-1 font-mono">
                      {form.phone.length} / 11 digits
                    </p>
                  )}
                </div>

                {/* Active Checkbox */}
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                    className="w-4 h-4 accent-[#227736] cursor-pointer"
                  />
                  <span className="text-xs font-bold text-[#0f1d17]">Active</span>
                </label>

                {/* Buttons */}
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setFormOpen(false)}
                    disabled={submitting}
                    className="flex-1 py-2.5 border-2 border-[#e2ebe6] rounded-xl font-bold text-sm hover:bg-[#f8faf9] transition-colors disabled:opacity-60"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-2.5 bg-[#227736] text-white rounded-xl font-bold text-sm hover:bg-[#1c6430] transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
                  >
                    {submitting ? (
                      <><Loader2 size={14} className="animate-spin" /> Saving...</>
                    ) : (
                      <><Save size={14} /> {editing ? "Update" : "Add Staff"}</>
                    )}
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
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setViewTarget(null)} className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl p-6 max-w-md w-full">
              <div className="flex items-start justify-between mb-4">
                <h2 className="text-xl font-bold text-[#0f1d17]">{viewTarget.name}</h2>
                <button onClick={() => setViewTarget(null)} className="p-1 rounded-lg hover:bg-[#f8faf9] text-[#5a6e63]">
                  <X size={16} />
                </button>
              </div>
              <div className="space-y-2.5 text-sm">
                <p><strong className="text-[#0f1d17]">Role:</strong> <span className="text-[#5a6e63]">{viewTarget.role}</span></p>
                <p><strong className="text-[#0f1d17]">Email:</strong> <span className="text-[#5a6e63]">{viewTarget.email}</span></p>
                <p><strong className="text-[#0f1d17]">Phone:</strong> <span className="text-[#5a6e63]">{viewTarget.phone || "N/A"}</span></p>
                <p><strong className="text-[#0f1d17]">Department:</strong> <span className="text-[#5a6e63]">{viewTarget.department}</span></p>
                <p><strong className="text-[#0f1d17]">Status:</strong>{" "}
                  <span className={cn("inline-block text-xs font-bold px-2 py-0.5 rounded-full", viewTarget.is_active ? "bg-[#eaf6ee] text-[#227736]" : "bg-[#f8faf9] text-[#5a6e63]")}>
                    {viewTarget.is_active ? "Active" : "Inactive"}
                  </span>
                </p>
              </div>
              <button onClick={() => setViewTarget(null)} className="mt-5 w-full py-2.5 bg-[#227736] text-white rounded-xl font-bold text-sm hover:bg-[#1c6430] transition-colors">
                Close
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* DELETE MODAL */}
      <AnimatePresence>
        {deleteTarget && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => !deleting && setDeleteTarget(null)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl p-6 max-w-md w-full">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-[#fdeaea] text-[#dc3545] flex items-center justify-center">
                  <Trash2 size={18} />
                </div>
                <h3 className="text-lg font-bold text-[#0f1d17]">Remove this staff member?</h3>
              </div>
              <p className="text-sm text-[#5a6e63] mb-1">
                <strong className="text-[#0f1d17]">{deleteTarget.name}</strong> ({deleteTarget.role}) will be permanently removed.
              </p>
              <p className="text-xs text-[#dc3545] mb-5 font-medium">This action cannot be undone.</p>
              <div className="flex gap-2">
                <button onClick={() => setDeleteTarget(null)} disabled={deleting} className="flex-1 py-2.5 border-2 border-[#e2ebe6] rounded-xl font-bold text-sm hover:bg-[#f8faf9] transition-colors disabled:opacity-60">
                  Cancel
                </button>
                <button onClick={handleDelete} disabled={deleting} className="flex-1 py-2.5 bg-[#dc3545] text-white rounded-xl font-bold text-sm hover:bg-[#b32434] transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2">
                  {deleting ? (
                    <><Loader2 size={14} className="animate-spin" /> Deleting...</>
                  ) : (
                    <><Trash2 size={14} /> Remove</>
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