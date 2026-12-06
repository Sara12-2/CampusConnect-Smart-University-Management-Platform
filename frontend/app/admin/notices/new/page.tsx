"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  ArrowLeft, Loader2, AlertCircle, CheckCircle2,
  Sparkles, Wand2, Pin, FileText, Send, ShieldCheck,
  ChevronDown
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getApiUrl } from "@/lib/api";

/* ============================================================
   CONFIG
   ============================================================ */

const API_URL = getApiUrl();

/* ============================================================
   TYPES
   ============================================================ */

interface NewNoticeForm {
  title: string;
  content: string;
  category: string;
  priority: string;
  department: string;
  semester: string;
  deadline: string;
  pinned: boolean;
}

/* ============================================================
   DATA
   ============================================================ */

const DEPARTMENTS = [
  { value: "All", label: "All Departments" },
  { value: "Computer Science", label: "Computer Science" },
  { value: "Software Engineering", label: "Software Engineering" },
  { value: "Business Admin", label: "Business Admin" },
  { value: "Electrical Eng.", label: "Electrical Eng." },
];

const CATEGORIES = [
  { value: "general", label: "General" },
  { value: "exam", label: "Exam" },
  { value: "event", label: "Event" },
  { value: "fee", label: "Fee" },
  { value: "urgent", label: "Urgent" },
];

const SEMESTERS = [
  { value: "all", label: "All Semesters" },
  ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
    value: String(n),
    label: `Semester ${n}`,
  })),
];

/* ============================================================
   PAGE
   ============================================================ */

export default function NewNoticePage() {
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();
  const redirectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const [form, setForm] = useState<NewNoticeForm>({
    title: "",
    content: "",
    category: "exam",
    priority: "normal",
    department: "All",
    semester: "all",
    deadline: "",
    pinned: false,
  });
  const [summary, setSummary] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  // Custom Dropdown States
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [isPriorityOpen, setIsPriorityOpen] = useState(false);
  const [isDeptOpen, setIsDeptOpen] = useState(false);
  const [isSemesterOpen, setIsSemesterOpen] = useState(false);

  const categoryRef = useRef<HTMLDivElement>(null);
  const priorityRef = useRef<HTMLDivElement>(null);
  const deptRef = useRef<HTMLDivElement>(null);
  const semesterRef = useRef<HTMLDivElement>(null);

  /* Cleanup redirect timeout */
  useEffect(() => {
    return () => {
      if (redirectTimeoutRef.current) clearTimeout(redirectTimeoutRef.current);
    };
  }, []);

  /* Close dropdowns on outside click */
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (categoryRef.current && !categoryRef.current.contains(event.target as Node)) setIsCategoryOpen(false);
      if (priorityRef.current && !priorityRef.current.contains(event.target as Node)) setIsPriorityOpen(false);
      if (deptRef.current && !deptRef.current.contains(event.target as Node)) setIsDeptOpen(false);
      if (semesterRef.current && !semesterRef.current.contains(event.target as Node)) setIsSemesterOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  /* ============================================================
     AI SUMMARY
     ============================================================ */

  const generateSummary = () => {
    if (form.content.trim().length < 20) {
      setErrors({ ...errors, content: "Add more content before generating." });
      return;
    }
    const sentences = form.content
      .split(/[.!?]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const text = sentences.slice(0, 2).join(". ");
    setSummary(text ? text + "." : form.content.slice(0, 120) + "...");
    if (errors.content) setErrors({ ...errors, content: "" });
  };

  /* ============================================================
     SUBMIT — REAL BACKEND API
     ============================================================ */

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    // Client validation
    const err: Record<string, string> = {};
    if (form.title.trim().length < 5)
      err.title = "Title must be at least 5 characters.";
    if (form.content.trim().length < 20)
      err.content = "Content must be at least 20 characters.";
    if (Object.keys(err).length > 0) {
      setErrors(err);
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem("token") || sessionStorage.getItem("token");
      if (!token) {
        throw new Error("Authentication token missing. Please login again.");
      }

      const payload = {
        title: form.title.trim(),
        content: form.content.trim(),
        summary: summary.trim() || undefined,
        category: form.category,
        priority: form.priority,
        department: form.department,
        semester: form.semester === "all" ? null : Number(form.semester),
        deadline: form.deadline ? `${form.deadline}T00:00:00` : null,
        pinned: form.pinned,
      };

      const res = await fetch(`${API_URL}/api/notices`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        let msg = "Failed to publish notice.";
        if (typeof data.detail === "string") msg = data.detail;
        else if (Array.isArray(data.detail)) msg = data.detail[0]?.msg || msg;
        throw new Error(msg);
      }

      setSuccess(true);
      redirectTimeoutRef.current = setTimeout(() => {
        router.push("/admin/notices");
      }, 1500);
    } catch (err) {
      setErrors({
        form: err instanceof Error ? err.message : "Failed to publish notice.",
      });
    } finally {
      setLoading(false);
    }
  };

  /* ============================================================
     RENDER
     ============================================================ */

  return (
    <div className="min-h-screen bg-[#f8faf9] p-4 sm:p-6 lg:p-8">
      <div className="max-w-3xl mx-auto">
        {/* Back Button */}
        <motion.button
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          onClick={() => router.back()}
          disabled={loading}
          className="group flex items-center gap-2 text-sm font-semibold text-[#5a6e63] hover:text-[#227736] mb-6 transition-colors disabled:opacity-60"
        >
          <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
          Back to Notices
        </motion.button>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative bg-white rounded-3xl border border-[#e2ebe6] shadow-xl shadow-[#0f1d17]/5 overflow-hidden"
        >
          {/* Top accent bar */}
          <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-[#227736] via-[#E67E22] to-[#227736]" />

          <div className="p-6 sm:p-8">
            {/* Header */}
            <div className="flex items-start gap-4 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#227736] to-[#1c6430] flex items-center justify-center shadow-lg shadow-[#227736]/20 shrink-0">
                <FileText size={22} className="text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-black text-[#0f1d17] tracking-tight">
                  Create New Notice
                </h1>
                <p className="text-sm text-[#5a6e63] mt-1">
                  Fill in the details below and publish to notify students instantly.
                </p>
              </div>
            </div>

            {/* Success Banner */}
            <AnimatePresence>
              {success && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-2 p-4 mb-4 rounded-xl bg-[#eaf6ee] border-2 border-[#c8e6d1] text-[#227736] text-sm font-bold"
                >
                  <motion.div
                    animate={shouldReduceMotion ? {} : { scale: [1, 1.2, 1] }}
                    transition={{ duration: 0.5 }}
                  >
                    <CheckCircle2 size={20} />
                  </motion.div>
                  Notice published successfully! Redirecting...
                </motion.div>
              )}
            </AnimatePresence>

            {/* Error Banner */}
            {errors.form && (
              <div
                className="flex items-center gap-2 p-4 mb-4 rounded-xl bg-[#fdeaea] border-2 border-[#f5c2c7] text-[#dc3545] text-sm font-bold"
                role="alert"
              >
                <AlertCircle size={18} /> {errors.form}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Title */}
              <div>
                <label
                  htmlFor="notice-title"
                  className="block text-sm font-bold text-[#0f1d17] mb-2"
                >
                  Title <span className="text-[#dc3545]">*</span>
                </label>
                <input
                  id="notice-title"
                  name="title"
                  type="text"
                  value={form.title}
                  onChange={(e) => {
                    setForm({ ...form, title: e.target.value });
                    if (errors.title) setErrors({ ...errors, title: "" });
                  }}
                  disabled={loading}
                  placeholder="e.g., Mid-Term Examination Schedule Fall 2025"
                  className={cn(
                    "w-full rounded-xl border-2 bg-[#f8faf9] px-4 py-3 text-sm outline-none transition-all focus:bg-white disabled:opacity-60",
                    errors.title
                      ? "border-[#dc3545] focus:border-[#dc3545]"
                      : "border-[#e2ebe6] focus:border-[#227736] focus:ring-4 focus:ring-[#227736]/10"
                  )}
                />
                {errors.title && (
                  <p className="text-xs text-[#dc3545] mt-1 font-semibold">{errors.title}</p>
                )}
              </div>

              {/* Content */}
              <div>
                <label
                  htmlFor="notice-content"
                  className="block text-sm font-bold text-[#0f1d17] mb-2"
                >
                  Content <span className="text-[#dc3545]">*</span>
                </label>
                <textarea
                  id="notice-content"
                  name="content"
                  value={form.content}
                  onChange={(e) => {
                    setForm({ ...form, content: e.target.value });
                    if (errors.content) setErrors({ ...errors, content: "" });
                  }}
                  rows={6}
                  disabled={loading}
                  placeholder="Write the full notice here — dates, deadlines, required documents..."
                  className={cn(
                    "w-full rounded-xl border-2 bg-[#f8faf9] px-4 py-3 text-sm outline-none transition-all resize-none focus:bg-white disabled:opacity-60",
                    errors.content
                      ? "border-[#dc3545] focus:border-[#dc3545]"
                      : "border-[#e2ebe6] focus:border-[#227736] focus:ring-4 focus:ring-[#227736]/10"
                  )}
                />
                {errors.content && (
                  <p className="text-xs text-[#dc3545] mt-1 font-semibold">{errors.content}</p>
                )}
              </div>

              {/* AI SUMMARY CARD */}
              <div className="relative rounded-2xl border-2 border-[#E67E22]/30 bg-gradient-to-br from-[#fdf2e3]/60 to-[#fdf2e3]/20 p-4 overflow-hidden">
                {/* Corner glow */}
                <div className="absolute -top-8 -right-8 w-24 h-24 rounded-full bg-[#E67E22]/20 blur-2xl pointer-events-none" />

                <div className="relative flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-[#E67E22] flex items-center justify-center shadow-md">
                      <Sparkles size={13} className="text-white" />
                    </div>
                    <div>
                      <p className="text-xs font-black text-[#B45A0B] uppercase tracking-wider">
                        AI Summary
                      </p>
                      <p className="text-[10px] text-[#B45A0B]/70 font-semibold">
                        Auto-generate or write manually
                      </p>
                    </div>
                  </div>
                  <motion.button
                    type="button"
                    onClick={generateSummary}
                    disabled={loading}
                    whileHover={shouldReduceMotion ? {} : { scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="inline-flex items-center gap-1.5 text-[10px] font-black px-3 py-1.5 rounded-lg bg-white text-[#E67E22] border-2 border-[#E67E22]/30 hover:bg-[#E67E22] hover:text-white hover:border-[#E67E22] transition-all disabled:opacity-60"
                  >
                    <Wand2 size={11} /> Auto-generate
                  </motion.button>
                </div>
                <textarea
                  name="summary"
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  rows={3}
                  disabled={loading}
                  placeholder="Click 'Auto-generate' to create a summary, or write one manually..."
                  className="relative w-full resize-none rounded-lg bg-white border border-[#E67E22]/20 px-3 py-2 text-xs text-[#0f1d17] outline-none focus:border-[#E67E22] focus:ring-4 focus:ring-[#E67E22]/10 transition-all disabled:opacity-60"
                />
              </div>

              {/* Category & Priority (Custom Dropdowns) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Category */}
                <div className="relative" ref={categoryRef}>
                  <label className="block text-sm font-bold text-[#0f1d17] mb-2">Category</label>
                  <button
                    type="button"
                    onClick={() => setIsCategoryOpen(!isCategoryOpen)}
                    className="w-full flex items-center justify-between px-4 py-3 text-sm rounded-xl bg-[#f8faf9] border-2 border-[#e2ebe6] focus:border-[#227736] outline-none transition-all"
                  >
                    <span className="capitalize">{CATEGORIES.find(c => c.value === form.category)?.label}</span>
                    <ChevronDown size={16} className={cn("text-[#5a6e63] transition-transform", isCategoryOpen && "rotate-180")} />
                  </button>
                  <AnimatePresence>
                    {isCategoryOpen && (
                      <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} className="absolute z-30 w-full mt-2 bg-white border border-[#e2ebe6] rounded-xl shadow-xl overflow-hidden">
                        <ul className="py-1">
                          {CATEGORIES.map((c) => (
                            <li key={c.value} onClick={() => { setForm({ ...form, category: c.value }); setIsCategoryOpen(false); }} className={cn("px-4 py-2.5 text-sm cursor-pointer transition-colors flex items-center justify-between", form.category === c.value ? "bg-[#eaf6ee] text-[#227736] font-bold" : "text-[#0f1d17] hover:bg-[#eaf6ee] hover:text-[#227736]")}>
                              {c.label}
                              {form.category === c.value && <CheckCircle2 size={14} className="text-[#227736]" />}
                            </li>
                          ))}
                        </ul>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Priority */}
                <div className="relative" ref={priorityRef}>
                  <label className="block text-sm font-bold text-[#0f1d17] mb-2">Priority</label>
                  <button
                    type="button"
                    onClick={() => setIsPriorityOpen(!isPriorityOpen)}
                    className="w-full flex items-center justify-between px-4 py-3 text-sm rounded-xl bg-[#f8faf9] border-2 border-[#e2ebe6] focus:border-[#227736] outline-none transition-all"
                  >
                    <span className="capitalize">{form.priority}</span>
                    <ChevronDown size={16} className={cn("text-[#5a6e63] transition-transform", isPriorityOpen && "rotate-180")} />
                  </button>
                  <AnimatePresence>
                    {isPriorityOpen && (
                      <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} className="absolute z-30 w-full mt-2 bg-white border border-[#e2ebe6] rounded-xl shadow-xl overflow-hidden">
                        <ul className="py-1">
                          {[{value: "normal", label: "Normal"}, {value: "high", label: "High"}].map((p) => (
                            <li key={p.value} onClick={() => { setForm({ ...form, priority: p.value }); setIsPriorityOpen(false); }} className={cn("px-4 py-2.5 text-sm cursor-pointer transition-colors flex items-center justify-between", form.priority === p.value ? "bg-[#eaf6ee] text-[#227736] font-bold" : "text-[#0f1d17] hover:bg-[#eaf6ee] hover:text-[#227736]")}>
                              {p.label}
                              {form.priority === p.value && <CheckCircle2 size={14} className="text-[#227736]" />}
                            </li>
                          ))}
                        </ul>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Department & Semester (Custom Dropdowns) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Department */}
                <div className="relative" ref={deptRef}>
                  <label className="block text-sm font-bold text-[#0f1d17] mb-2">Department</label>
                  <button
                    type="button"
                    onClick={() => setIsDeptOpen(!isDeptOpen)}
                    className="w-full flex items-center justify-between px-4 py-3 text-sm rounded-xl bg-[#f8faf9] border-2 border-[#e2ebe6] focus:border-[#227736] outline-none transition-all"
                  >
                    <span>{DEPARTMENTS.find(d => d.value === form.department)?.label}</span>
                    <ChevronDown size={16} className={cn("text-[#5a6e63] transition-transform", isDeptOpen && "rotate-180")} />
                  </button>
                  <AnimatePresence>
                    {isDeptOpen && (
                      <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} className="absolute z-30 w-full mt-2 bg-white border border-[#e2ebe6] rounded-xl shadow-xl overflow-hidden">
                        <ul className="max-h-60 overflow-y-auto py-1">
                          {DEPARTMENTS.map((d) => (
                            <li key={d.value} onClick={() => { setForm({ ...form, department: d.value }); setIsDeptOpen(false); }} className={cn("px-4 py-2.5 text-sm cursor-pointer transition-colors flex items-center justify-between", form.department === d.value ? "bg-[#eaf6ee] text-[#227736] font-bold" : "text-[#0f1d17] hover:bg-[#eaf6ee] hover:text-[#227736]")}>
                              {d.label}
                              {form.department === d.value && <CheckCircle2 size={14} className="text-[#227736]" />}
                            </li>
                          ))}
                        </ul>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Semester */}
                <div className="relative" ref={semesterRef}>
                  <label className="block text-sm font-bold text-[#0f1d17] mb-2">Semester</label>
                  <button
                    type="button"
                    onClick={() => setIsSemesterOpen(!isSemesterOpen)}
                    className="w-full flex items-center justify-between px-4 py-3 text-sm rounded-xl bg-[#f8faf9] border-2 border-[#e2ebe6] focus:border-[#227736] outline-none transition-all"
                  >
                    <span>{SEMESTERS.find(s => s.value === form.semester)?.label}</span>
                    <ChevronDown size={16} className={cn("text-[#5a6e63] transition-transform", isSemesterOpen && "rotate-180")} />
                  </button>
                  <AnimatePresence>
                    {isSemesterOpen && (
                      <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} className="absolute z-30 w-full mt-2 bg-white border border-[#e2ebe6] rounded-xl shadow-xl overflow-hidden">
                        <ul className="max-h-60 overflow-y-auto py-1">
                          {SEMESTERS.map((s) => (
                            <li key={s.value} onClick={() => { setForm({ ...form, semester: s.value }); setIsSemesterOpen(false); }} className={cn("px-4 py-2.5 text-sm cursor-pointer transition-colors flex items-center justify-between", form.semester === s.value ? "bg-[#eaf6ee] text-[#227736] font-bold" : "text-[#0f1d17] hover:bg-[#eaf6ee] hover:text-[#227736]")}>
                              {s.label}
                              {form.semester === s.value && <CheckCircle2 size={14} className="text-[#227736]" />}
                            </li>
                          ))}
                        </ul>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Deadline */}
              <div>
                <label
                  htmlFor="notice-deadline"
                  className="block text-sm font-bold text-[#0f1d17] mb-2"
                >
                  Deadline{" "}
                  <span className="text-[#5a6e63] font-normal">(optional)</span>
                </label>
                <input
                  id="notice-deadline"
                  name="deadline"
                  type="date"
                  value={form.deadline}
                  onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                  disabled={loading}
                  className="w-full rounded-xl border-2 border-[#e2ebe6] bg-[#f8faf9] px-4 py-3 text-sm outline-none focus:border-[#227736] focus:bg-white transition-all disabled:opacity-60"
                />
              </div>

              {/* Pin Notice Toggle */}
              <label className="group flex items-center gap-3 p-4 rounded-xl border-2 border-[#e2ebe6] hover:border-[#E67E22]/50 cursor-pointer transition-all hover:bg-[#fdf2e3]/30">
                <div className="relative">
                  <input
                    type="checkbox"
                    name="pinned"
                    checked={form.pinned}
                    onChange={(e) => setForm({ ...form, pinned: e.target.checked })}
                    disabled={loading}
                    className="sr-only peer"
                  />
                  <div
                    className={cn(
                      "w-11 h-6 rounded-full transition-colors",
                      form.pinned ? "bg-[#E67E22]" : "bg-[#e2ebe6]"
                    )}
                  >
                    <motion.div
                      animate={shouldReduceMotion ? {} : { x: form.pinned ? 20 : 2 }}
                      transition={{ type: "spring", stiffness: 400, damping: 25 }}
                      className="w-5 h-5 rounded-full bg-white shadow-md mt-0.5"
                    />
                  </div>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold text-[#0f1d17] flex items-center gap-1.5">
                    <Pin size={14} className="text-[#E67E22]" /> Pin this notice
                  </p>
                  <p className="text-xs text-[#5a6e63] mt-0.5">
                    Pinned notices appear at the top for students.
                  </p>
                </div>
              </label>

              {/* Actions */}
              <div className="flex items-center gap-3 pt-4 border-t border-[#e2ebe6]">
                <motion.button
                  type="submit"
                  disabled={loading || success}
                  whileHover={shouldReduceMotion ? {} : { y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#227736] to-[#1c6430] text-white text-sm font-bold shadow-lg shadow-[#227736]/30 hover:shadow-xl hover:shadow-[#227736]/40 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> Publishing...
                    </>
                  ) : (
                    <>
                      <Send size={16} /> Publish Notice
                    </>
                  )}
                </motion.button>
                <motion.button
                  type="button"
                  onClick={() => router.back()}
                  disabled={loading}
                  whileHover={shouldReduceMotion ? {} : { scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="px-5 py-3 rounded-xl border-2 border-[#e2ebe6] text-sm font-bold text-[#5a6e63] hover:bg-[#f8faf9] hover:border-[#5a6e63]/30 transition-all disabled:opacity-60"
                >
                  Cancel
                </motion.button>
              </div>

              {/* Security Note */}
              <p className="text-center text-[10px] text-[#5a6e63] font-semibold flex items-center justify-center gap-1 pt-2">
                <ShieldCheck size={12} className="text-[#227736]" />
                Only admins can create notices. This action is logged.
              </p>
            </form>
          </div>
        </motion.div>
      </div>
    </div>
  );
}