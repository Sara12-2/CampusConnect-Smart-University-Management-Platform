"use client";

import { useRouter } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import { 
  ArrowLeft, Send, Loader2, AlertCircle, 
  ChevronDown, CheckCircle2, MessageSquare 
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { getApiUrl } from "@/lib/api";

const API_URL = getApiUrl();

const CATEGORIES = [
  { value: "classroom", label: "Classroom" },
  { value: "lab", label: "Lab" },
  { value: "wifi", label: "Wi-Fi" },
  { value: "electricity", label: "Electricity" },
  { value: "furniture", label: "Furniture" },
  { value: "other", label: "Other" },
];

export default function NewComplaintPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "lab",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  
  // Custom Dropdown State
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const categoryRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (categoryRef.current && !categoryRef.current.contains(event.target as Node)) {
        setIsCategoryOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("token") || sessionStorage.getItem("token");
      if (!token) throw new Error("You must be logged in.");

      const res = await fetch(`${API_URL}/api/complaints`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: form.title,
          description: form.description,
          category: form.category,
          images: [],
        }),
      });

      if (!res.ok) {
        const data: unknown = await res.json().catch(() => ({}));
        let msg = "Failed to submit complaint.";
        
        if (
          data &&
          typeof data === "object" &&
          "detail" in data &&
          typeof (data as { detail: unknown }).detail === "string"
        ) {
          msg = (data as { detail: string }).detail;
        }
        throw new Error(msg);
      }

      // Success -> Redirect
      router.push("/student/complaints");
      router.refresh();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Something went wrong.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const selectedCategoryLabel = CATEGORIES.find(c => c.value === form.category)?.label || "Select Category";

  return (
    <div className="min-h-screen bg-[#f8faf9] p-4 sm:p-6 lg:p-8">
      <div className="max-w-3xl mx-auto">
        <button
          onClick={() => router.back()}
          className="group flex items-center gap-2 text-sm font-semibold text-[#5a6e63] hover:text-[#227736] mb-6 transition-colors"
        >
          <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" /> 
          Back
        </button>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl border border-[#e2ebe6] shadow-xl shadow-[#0f1d17]/5 p-6 sm:p-8 overflow-hidden relative"
        >
          {/* Top Accent Bar */}
          <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-[#227736] via-[#E67E22] to-[#227736]" />

          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#227736] to-[#1c6430] flex items-center justify-center shadow-lg shadow-[#227736]/20 shrink-0">
              <MessageSquare size={22} className="text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-[#0f1d17] tracking-tight">
                Submit a Complaint
              </h1>
              <p className="text-sm text-[#5a6e63] mt-0.5">
                Fill in the details below and we'll look into it.
              </p>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3 mb-4 rounded-xl bg-[#fdeaea] border-2 border-[#f5c2c7] text-[#dc3545]">
              <AlertCircle size={18} className="shrink-0" />
              <p className="text-sm font-bold">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Title */}
            <div>
              <label className="block text-sm font-bold text-[#0f1d17] mb-2">
                Title <span className="text-[#dc3545]">*</span>
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Wi-Fi not working in Library"
                required
                disabled={loading}
                className="w-full rounded-xl border-2 border-[#e2ebe6] bg-[#f8faf9] px-4 py-3 text-sm outline-none focus:border-[#227736] focus:ring-4 focus:ring-[#227736]/10 focus:bg-white transition-all disabled:opacity-60"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-bold text-[#0f1d17] mb-2">
                Description <span className="text-[#dc3545]">*</span>
              </label>
              <textarea
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                rows={5}
                placeholder="Describe your issue in detail — what happened, where, and when..."
                required
                disabled={loading}
                className="w-full rounded-xl border-2 border-[#e2ebe6] bg-[#f8faf9] px-4 py-3 text-sm outline-none focus:border-[#227736] focus:ring-4 focus:ring-[#227736]/10 focus:bg-white transition-all resize-none disabled:opacity-60"
              />
            </div>

            {/* Category (Custom Dropdown) */}
            <div className="relative" ref={categoryRef}>
              <label className="block text-sm font-bold text-[#0f1d17] mb-2">
                Category
              </label>
              <button
                type="button"
                onClick={() => setIsCategoryOpen(!isCategoryOpen)}
                disabled={loading}
                className="w-full flex items-center justify-between px-4 py-3 text-sm rounded-xl bg-[#f8faf9] border-2 border-[#e2ebe6] focus:border-[#227736] focus:ring-4 focus:ring-[#227736]/10 outline-none transition-all disabled:opacity-60"
              >
                <span className={form.category ? "text-[#0f1d17] font-medium" : "text-[#5a6e63]"}>
                  {selectedCategoryLabel}
                </span>
                <ChevronDown 
                  size={16} 
                  className={cn(
                    "text-[#5a6e63] transition-transform duration-200", 
                    isCategoryOpen && "rotate-180"
                  )} 
                />
              </button>

              <AnimatePresence>
                {isCategoryOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="absolute z-30 w-full mt-2 bg-white border border-[#e2ebe6] rounded-xl shadow-xl overflow-hidden"
                  >
                    <ul className="py-1 max-h-60 overflow-y-auto">
                      {CATEGORIES.map((c) => (
                        <li
                          key={c.value}
                          onClick={() => {
                            setForm({ ...form, category: c.value });
                            setIsCategoryOpen(false);
                          }}
                          className={cn(
                            "px-4 py-2.5 text-sm cursor-pointer transition-colors flex items-center justify-between",
                            form.category === c.value
                              ? "bg-[#eaf6ee] text-[#227736] font-bold"
                              : "text-[#0f1d17] hover:bg-[#eaf6ee] hover:text-[#227736]"
                          )}
                        >
                          {c.label}
                          {form.category === c.value && (
                            <CheckCircle2 size={14} className="text-[#227736]" />
                          )}
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3 pt-4 border-t border-[#e2ebe6]">
              <motion.button
                type="submit"
                disabled={loading}
                whileHover={loading ? {} : { y: -2 }}
                whileTap={{ scale: 0.98 }}
                className="flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#227736] to-[#1c6430] text-white text-sm font-bold shadow-lg shadow-[#227736]/30 hover:shadow-xl hover:shadow-[#227736]/40 transition-all disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Send size={16} />
                )}
                {loading ? "Submitting..." : "Submit Complaint"}
              </motion.button>
              <button
                type="button"
                onClick={() => router.back()}
                disabled={loading}
                className="px-5 py-3 rounded-xl border-2 border-[#e2ebe6] text-sm font-bold text-[#5a6e63] hover:bg-[#f8faf9] hover:border-[#5a6e63]/30 transition-all disabled:opacity-60"
              >
                Cancel
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </div>
  );
}