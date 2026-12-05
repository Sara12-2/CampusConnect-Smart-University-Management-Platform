"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  GraduationCap,
  Mail,
  Lock,
  User,
  UserPlus,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Bell,
  MessageSquare,
  Search,
  CheckCircle2,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  BookOpen,
  Calendar,
  KeyRound,
  ChevronDown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getApiUrl } from "@/lib/api";

/* ============================================================
   CONFIG
   ============================================================ */

const API_URL = getApiUrl();

const DEPARTMENTS = [
  { value: "Computer Science", label: "Computer Science" },
  { value: "Software Engineering", label: "Software Engineering" },
  { value: "Information Technology", label: "Information Technology" },
  { value: "Electrical Engineering", label: "Electrical Engineering" },
  { value: "Business Administration", label: "Business Administration" },
  { value: "Mathematics", label: "Mathematics" },
  { value: "Physics", label: "Physics" },
  { value: "Chemistry", label: "Chemistry" },
  { value: "English", label: "English" },
];

const SEMESTERS = Array.from({ length: 8 }, (_, i) => ({
  value: String(i + 1),
  label: `Semester ${i + 1}`,
}));

const features = [
  { icon: Bell, label: "Real-time Notices" },
  { icon: MessageSquare, label: "Track Complaints" },
  { icon: Search, label: "Lost & Found" },
  { icon: Sparkles, label: "AI Summaries" },
];

/* ✅ Password strength helper */
function getPasswordStrength(pw: string): {
  score: 0 | 1 | 2 | 3;
  label: string;
  color: string;
} {
  if (!pw) return { score: 0, label: "", color: "" };
  let score = 0;
  if (pw.length >= 6) score++;
  if (pw.length >= 10) score++;
  if (/[A-Z]/.test(pw) && /[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;

  const clamped = Math.min(score, 3) as 0 | 1 | 2 | 3;
  return {
    score: clamped,
    label: ["Weak", "Weak", "Medium", "Strong"][clamped],
    color: ["", "bg-red-400", "bg-amber-400", "bg-[#227736]"][clamped],
  };
}

export default function RegisterPage() {
  const router = useRouter();
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [form, setForm] = useState({
    name: "",
    email: "",
    department: "Computer Science",
    semester: "1",
    password: "",
    confirm: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [countdown, setCountdown] = useState(0);

  const isLocked = loading || successMsg !== "";
  const strength = getPasswordStrength(form.password);

  /* ✅ Cleanup redirect timer on unmount */
  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
    };
  }, []);

  /* ✅ Countdown ticker */
  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const update = (field: string, value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    if (error) setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    if (form.name.trim().length < 3)
      return setError("Please enter your full name (min 3 characters).");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      return setError("Please enter a valid email address.");
    if (form.password.length < 6)
      return setError("Password must be at least 6 characters.");
    if (form.password !== form.confirm)
      return setError("Passwords do not match.");
    if (!agreed)
      return setError("Please agree to the Terms & Privacy Policy.");

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          department: form.department,
          semester: Number(form.semester),
          password: form.password,
          role: "student",
        }),
      });

      const text = await res.text();
      let data: Record<string, unknown> = {};
      if (text) {
        try {
          data = JSON.parse(text);
        } catch {
          throw new Error(
            res.ok
              ? "Unexpected response from server. Please try again."
              : `Server error (${res.status}). Please try again.`
          );
        }
      }

      if (!res.ok) {
        let msg = "Registration failed.";
        const detail = (data as { detail?: unknown }).detail;
        if (typeof detail === "string") msg = detail;
        else if (Array.isArray(detail) && detail[0]?.msg)
          msg = String(detail[0].msg);
        throw new Error(msg);
      }

      setSuccessMsg("Account created successfully!");
      setCountdown(2);
      redirectTimerRef.current = setTimeout(() => {
        router.push("/login");
      }, 2000);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Network error. Please check your connection."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative min-h-screen w-full flex items-center justify-center bg-[#f8faf9] py-6 px-4 sm:px-6">
      <div className="absolute top-[-10%] left-[-10%] w-[40vw] h-[40vw] max-w-[500px] max-h-[500px] rounded-full bg-[#227736]/10 blur-[80px] sm:blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40vw] h-[40vw] max-w-[500px] max-h-[500px] rounded-full bg-[#E67E22]/10 blur-[80px] sm:blur-[120px] pointer-events-none" />

      <div className="relative w-full max-w-4xl z-10">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="w-full bg-white rounded-2xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.08)] border border-[#e2ebe6] overflow-hidden flex flex-col lg:flex-row"
        >
          {/* ============ LEFT PANEL ============ */}
          <div className="lg:w-[42%] relative bg-gradient-to-br from-[#165127] via-[#1c6430] to-[#227736] p-5 sm:p-6 lg:p-8 text-white flex flex-col justify-between overflow-hidden">
            <div
              className="absolute inset-0 opacity-[0.08]"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
                backgroundSize: "24px 24px",
              }}
              aria-hidden="true"
            />

            <div className="relative z-10">
              <Link
                href="/"
                className="inline-flex items-center gap-2 group mb-4 lg:mb-6"
              >
                <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center">
                  <GraduationCap size={16} aria-hidden="true" />
                </div>
                <span className="font-bold text-sm tracking-tight">
                  CampusConnect
                </span>
              </Link>

              <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold leading-[1.15] tracking-tight mb-2">
                Join the smart
                <br />
                <span className="text-[#E67E22]">campus revolution.</span>
              </h2>
              <p className="text-xs sm:text-sm text-white/70 leading-relaxed mb-4 lg:mb-6">
                Create your free account to unlock real-time notices and AI
                tools.
              </p>

              <div className="hidden sm:grid grid-cols-2 gap-2">
                {features.map((f) => {
                  const Icon = f.icon;
                  return (
                    <div
                      key={f.label}
                      className="flex items-center gap-2 p-2 rounded-lg bg-white/5 border border-white/10"
                    >
                      <Icon
                        size={14}
                        className="text-[#E67E22] shrink-0"
                        aria-hidden="true"
                      />
                      <span className="text-[11px] font-medium text-white/90">
                        {f.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="relative z-10 mt-4 lg:mt-6 pt-3 lg:pt-4 border-t border-white/10 flex items-center gap-1.5 text-[11px] text-white/60">
              <ShieldCheck size={12} aria-hidden="true" />
              <span>Trusted by 15+ universities</span>
            </div>
          </div>

          {/* ============ RIGHT PANEL ============ */}
          <div className="lg:w-[58%] p-5 sm:p-6 lg:p-7 relative flex flex-col justify-center bg-white">
            <div className="mb-4">
              <h1 className="text-xl md:text-2xl font-extrabold text-[#0f1d17] tracking-tight">
                Create your account
              </h1>
              <p className="text-sm text-[#4a5e53] mt-0.5">
                Join thousands of students using CampusConnect.
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="space-y-3.5"
              autoComplete="off"
              noValidate
            >
              {/* --- SECTION: Personal Info --- */}
              <SectionLabel>Personal Info</SectionLabel>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field
                  label="Full Name"
                  name="name"
                  icon={User}
                  placeholder="e.g., Your name here"
                  value={form.name}
                  onChange={(v) => update("name", v)}
                  disabled={isLocked}
                  autoFocus
                  autoComplete="name"
                />
                <Field
                  label="Email"
                  name="email"
                  type="email"
                  icon={Mail}
                  placeholder="student@example.com"
                  value={form.email}
                  onChange={(v) => update("email", v)}
                  disabled={isLocked}
                  autoComplete="email"
                />
              </div>

              {/* --- SECTION: Academic --- */}
              <SectionLabel>Academic</SectionLabel>
              <div className="grid grid-cols-2 gap-3">
                <CustomSelect
                  label="Department"
                  icon={BookOpen}
                  value={form.department}
                  onChange={(v) => update("department", v)}
                  options={DEPARTMENTS}
                  disabled={isLocked}
                />
                <CustomSelect
                  label="Semester"
                  icon={Calendar}
                  value={form.semester}
                  onChange={(v) => update("semester", v)}
                  options={SEMESTERS}
                  disabled={isLocked}
                />
              </div>

              {/* --- SECTION: Security --- */}
              <SectionLabel>Security</SectionLabel>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <PasswordField
                  label="Password"
                  name="password"
                  placeholder="Min 6 chars"
                  value={form.password}
                  onChange={(v) => update("password", v)}
                  show={showPassword}
                  toggle={() => setShowPassword(!showPassword)}
                  disabled={isLocked}
                  autoComplete="new-password"
                />
                <PasswordField
                  label="Confirm Password"
                  name="confirm"
                  placeholder="Re-enter"
                  value={form.confirm}
                  onChange={(v) => update("confirm", v)}
                  show={showConfirm}
                  toggle={() => setShowConfirm(!showConfirm)}
                  disabled={isLocked}
                  autoComplete="new-password"
                />
              </div>

              {/* Password strength meter */}
              {form.password && (
                <div className="space-y-1">
                  <div className="flex gap-1">
                    {[1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className={cn(
                          "h-1 flex-1 rounded-full transition-colors",
                          strength.score >= i
                            ? strength.color
                            : "bg-[#e2ebe6]"
                        )}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] font-semibold text-[#4a5e53]">
                    Strength:{" "}
                    <span
                      className={cn(
                        strength.score === 1 && "text-red-500",
                        strength.score === 2 && "text-amber-600",
                        strength.score === 3 && "text-[#227736]"
                      )}
                    >
                      {strength.label}
                    </span>
                  </p>
                </div>
              )}

              {/* Match indicator */}
              <AnimatePresence>
                {form.confirm && form.password && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div
                      className={cn(
                        "flex items-center gap-1.5 text-xs font-semibold",
                        form.password === form.confirm
                          ? "text-[#227736]"
                          : "text-[#dc3545]"
                      )}
                    >
                      {form.password === form.confirm ? (
                        <>
                          <CheckCircle2 size={12} aria-hidden="true" />
                          Passwords match
                        </>
                      ) : (
                        <>
                          <AlertCircle size={12} aria-hidden="true" />
                          Passwords do not match
                        </>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <label className="flex items-start gap-2 cursor-pointer select-none py-0.5 group">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => {
                    setAgreed(e.target.checked);
                    if (error) setError("");
                  }}
                  disabled={isLocked}
                  className="mt-0.5 w-4 h-4 rounded border-[#c8e6d1] text-[#227736] focus:ring-[#227736]/20 accent-[#227736] cursor-pointer shrink-0"
                />
                <span className="text-xs text-[#4a5e53] leading-relaxed group-hover:text-[#0f1d17] transition-colors">
                  I agree to the{" "}
                  <Link
                    href="/terms"
                    target="_blank"
                    className="text-[#227736] font-semibold underline-offset-2 hover:underline"
                  >
                    Terms
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="/privacy"
                    target="_blank"
                    className="text-[#227736] font-semibold underline-offset-2 hover:underline"
                  >
                    Privacy Policy
                  </Link>
                </span>
              </label>

              {/* Alerts */}
              <div aria-live="polite" aria-atomic="true">
                <AnimatePresence mode="wait">
                  {successMsg && (
                    <motion.div
                      key="success"
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      className="flex items-start gap-2 p-2.5 rounded-lg bg-[#eaf6ee] border border-[#c8e6d1]"
                    >
                      <CheckCircle2
                        size={14}
                        className="text-[#227736] mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-xs text-[#227736] font-bold">
                          {successMsg}
                        </p>
                        {countdown > 0 && (
                          <p className="text-[11px] text-[#227736]/80 mt-0.5">
                            Redirecting to login in {countdown}s…
                          </p>
                        )}
                      </div>
                    </motion.div>
                  )}

                  {error && (
                    <motion.div
                      key="error"
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      className="flex items-start gap-2 p-2.5 rounded-lg bg-[#fdeaea] border border-[#f5c2c7]"
                    >
                      <AlertCircle
                        size={14}
                        className="text-[#dc3545] mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <p className="text-xs text-[#b32434] font-medium">
                        {error}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <motion.button
                type="submit"
                disabled={isLocked}
                whileTap={{ scale: 0.98 }}
                className="group relative w-full inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-lg bg-[#227736] text-white text-sm font-bold shadow-md hover:bg-[#1c6430] disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#227736] focus-visible:ring-offset-2"
              >
                {loading ? (
                  <>
                    <Loader2
                      size={16}
                      className="animate-spin"
                      aria-hidden="true"
                    />
                    Creating...
                  </>
                ) : successMsg ? (
                  <>
                    <CheckCircle2 size={16} aria-hidden="true" />
                    Account Created
                  </>
                ) : (
                  <>
                    <UserPlus size={16} aria-hidden="true" />
                    Create Account
                    <ArrowRight
                      size={16}
                      className="group-hover:translate-x-0.5 transition-transform"
                      aria-hidden="true"
                    />
                  </>
                )}
              </motion.button>
            </form>

            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#e2ebe6]" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-white px-2 text-[11px] text-[#4a5e53] font-medium">
                  Already have an account?
                </span>
              </div>
            </div>

            <Link
              href="/login"
              className="group w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-white text-[#227736] text-sm font-bold border border-[#e2ebe6] hover:border-[#227736]/30 hover:bg-[#f8faf9] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#227736] focus-visible:ring-offset-2"
            >
              <KeyRound size={14} aria-hidden="true" />
              Sign in instead
              <ArrowRight
                size={12}
                className="group-hover:translate-x-0.5 transition-transform"
                aria-hidden="true"
              />
            </Link>
          </div>
        </motion.div>
      </div>
    </main>
  );
}

/* ============================================================
   SMALL HELPERS
   ============================================================ */

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 pt-1">
      <div className="h-px flex-1 bg-[#e2ebe6]" />
      <span className="text-[10px] font-bold uppercase tracking-widest text-[#4a5e53]">
        {children}
      </span>
      <div className="h-px flex-1 bg-[#e2ebe6]" />
    </div>
  );
}

interface FieldProps {
  label: string;
  name: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  autoComplete?: string;
  error?: string;
}

function Field({
  label,
  name,
  icon: Icon,
  value,
  onChange,
  placeholder,
  type = "text",
  disabled,
  autoFocus,
  autoComplete = "off",
  error,
}: FieldProps) {
  return (
    <div>
      <label
        htmlFor={name}
        className="block text-[11px] font-bold text-[#0f1d17] mb-1 uppercase tracking-wide"
      >
        {label}
      </label>
      <div className="relative group">
        <Icon
          size={14}
          className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#8a9a90] group-focus-within:text-[#227736] transition-colors pointer-events-none"
          aria-hidden="true"
        />
        <input
          id={name}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          required
          autoFocus={autoFocus}
          autoComplete={autoComplete}
          aria-invalid={!!error}
          aria-describedby={error ? `${name}-error` : undefined}
          className="w-full pl-8 pr-3 py-2.5 rounded-lg text-sm border border-[#e2ebe6] bg-[#f8faf9] text-[#0f1d17] placeholder:text-[#8a9a90]/60 focus:border-[#227736] focus:bg-white focus:ring-2 focus:ring-[#227736]/10 outline-none transition-all duration-200 disabled:opacity-60"
        />
      </div>
    </div>
  );
}

interface PasswordFieldProps {
  label: string;
  name: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  show: boolean;
  toggle: () => void;
  disabled?: boolean;
  autoComplete?: string;
}

function PasswordField({
  label,
  name,
  value,
  onChange,
  placeholder,
  show,
  toggle,
  disabled,
  autoComplete = "new-password",
}: PasswordFieldProps) {
  return (
    <div>
      <label
        htmlFor={name}
        className="block text-[11px] font-bold text-[#0f1d17] mb-1 uppercase tracking-wide"
      >
        {label}
      </label>
      <div className="relative group">
        <Lock
          size={14}
          className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#8a9a90] group-focus-within:text-[#227736] transition-colors pointer-events-none"
          aria-hidden="true"
        />
        <input
          id={name}
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          required
          autoComplete={autoComplete}
          className="w-full pl-8 pr-9 py-2.5 rounded-lg text-sm border border-[#e2ebe6] bg-[#f8faf9] text-[#0f1d17] placeholder:text-[#8a9a90]/60 focus:border-[#227736] focus:bg-white focus:ring-2 focus:ring-[#227736]/10 outline-none transition-all duration-200 disabled:opacity-60"
        />
        <button
          type="button"
          onClick={toggle}
          aria-label={show ? "Hide password" : "Show password"}
          className="absolute right-1 top-1/2 -translate-y-1/2 p-1.5 rounded text-[#8a9a90] hover:text-[#227736] hover:bg-[#227736]/5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#227736]/40"
        >
          {show ? <EyeOff size={14} /> : <Eye size={14} />}
        </button>
      </div>
    </div>
  );
}

interface SelectOption {
  value: string;
  label: string;
}

interface CustomSelectProps {
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  value: string;
  onChange: (v: string) => void;
  options: SelectOption[];
  disabled?: boolean;
}

function CustomSelect({
  label,
  icon: Icon,
  value,
  onChange,
  options,
  disabled,
}: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selected = options.find((o) => o.value === value);

  return (
    <div className="relative" ref={dropdownRef}>
      <label className="block text-[11px] font-bold text-[#0f1d17] mb-1 uppercase tracking-wide">
        {label}
      </label>
      <div className="relative group">
        <Icon
          size={14}
          className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#8a9a90] group-focus-within:text-[#227736] transition-colors pointer-events-none z-10"
          aria-hidden="true"
        />

        <button
          type="button"
          onClick={() => !disabled && setIsOpen(!isOpen)}
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          className="w-full h-10 pl-8 pr-7 rounded-lg text-sm border border-[#e2ebe6] bg-[#f8faf9] text-left text-[#0f1d17] focus:border-[#227736] focus:bg-white focus:ring-2 focus:ring-[#227736]/10 outline-none transition-all duration-200 flex items-center justify-between disabled:opacity-60"
        >
          <span className="truncate">{selected?.label || "Select"}</span>
          <ChevronDown
            size={14}
            className={cn(
              "text-[#8a9a90] transition-transform",
              isOpen && "rotate-180"
            )}
            aria-hidden="true"
          />
        </button>

        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.12 }}
              role="listbox"
              className="absolute z-50 w-full mt-1 bg-white border border-[#e2ebe6] rounded-lg shadow-lg overflow-hidden max-h-[220px] overflow-y-auto"
            >
              {options.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  role="option"
                  aria-selected={value === o.value}
                  onClick={() => {
                    onChange(o.value);
                    setIsOpen(false);
                  }}
                  className={cn(
                    "w-full text-left px-3 py-2 text-sm transition-colors",
                    value === o.value
                      ? "bg-[#eaf6ee] text-[#227736] font-bold"
                      : "text-[#0f1d17] hover:bg-[#f8faf9] hover:text-[#227736]"
                  )}
                >
                  {o.label}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}