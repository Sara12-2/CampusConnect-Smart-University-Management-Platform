"use client";

import {
  motion,
  useReducedMotion,
  AnimatePresence,
  type Variants,
} from "framer-motion";
import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Bell,
  MessageSquare,
  Search,
  ShieldCheck,
  Users,
  GraduationCap,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Play,
  Check,
  ChevronRight,
  FileCheck,
  Send,
  Home,
  User,
  ChevronDown,
  RefreshCw,
  MapPin,
  TrendingUp,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Button from "@/components/ui/Button";
import { formatDate } from "@/lib/utils";
import type { Notice } from "@/types";

/* ============================================================
   CONFIG
   ============================================================ */

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
const API_TIMEOUT = 5000;
const AUTO_RETRY_MS = 15000;

/* ============================================================
   TYPES
   ============================================================ */

interface HomeComplaint {
  id: number;
  title: string;
  category: string;
  status: string;
}

interface HomeLostFound {
  id: number;
  title: string;
  type: string;
  location?: string;
  createdAt?: string;
}

/* ============================================================
   DEMO SEED DATA (Landing Page Fallback ONLY)
   ============================================================ */

const SEED_NOTICES: Notice[] = [
  {
    id: 1,
    title: "Mid-Term Examination Schedule Fall 2025",
    content: "Exams start on 20th October. Original ID card and fee clearance mandatory.",
    summary: "Exams begin 20 Oct 2025. Bring original ID card and fee clearance slip.",
    category: "Exam",
    priority: "high",
    createdAt: "2025-10-01T00:00:00.000Z",
    department: "CS",
    author: "Admin",
    pinned: true,
  },
  {
    id: 2,
    title: "Scholarship Applications Open",
    content: "Merit-based scholarship applications are now open for all departments.",
    summary: "CGPA 3.5+ eligible. Deadline 15 Oct 2025. Submit transcript and CNIC.",
    category: "Fee",
    createdAt: "2025-10-02T00:00:00.000Z",
    department: "All",
    author: "Admin",
    pinned: false,
  },
  {
    id: 3,
    title: "Annual Sports Gala 2025",
    content: "The Annual Sports Gala will be held from 5th to 10th November 2025.",
    summary: "Sports Gala 5–10 Nov 2025. Register with sports dept for cricket, football.",
    category: "Event",
    createdAt: "2025-10-03T00:00:00.000Z",
    department: "All",
    author: "Admin",
    pinned: false,
  },
];

const SEED_COMPLAINTS: HomeComplaint[] = [
  { id: 1, title: "Wi-Fi not working in Lab 3", category: "wifi", status: "in-progress" },
  { id: 2, title: "Broken chairs in Classroom 12", category: "furniture", status: "submitted" },
  { id: 3, title: "Fan not working in Room 8", category: "electricity", status: "resolved" },
];

const SEED_LOST_FOUND: HomeLostFound[] = [
  { id: 1, title: "Black Wallet", type: "lost", location: "Cafeteria, Block B", createdAt: "2025-10-05T00:00:00.000Z" },
  { id: 2, title: "Blue Water Bottle", type: "found", location: "Library Hall", createdAt: "2025-10-04T00:00:00.000Z" },
];

/* ============================================================
   STATIC DATA
   ============================================================ */

const primaryFeatures = [
  {
    icon: Bell,
    title: "Smart Notice Board",
    desc: "Every university notice in one place, with AI summaries so students understand them in seconds.",
    preview: "notice",
  },
  {
    icon: MessageSquare,
    title: "Complaint Management",
    desc: "Students report issues with photos. Admins assign and track them through resolution.",
    preview: "complaint",
  },
  {
    icon: Search,
    title: "Lost & Found",
    desc: "Report lost items or list found ones. Verified claims ensure they reach the right owner.",
    preview: "lost-found",
  },
];

const secondaryFeatures = [
  { icon: Sparkles, title: "AI Summaries", desc: "Auto-generated summaries for long notices." },
  { icon: ShieldCheck, title: "Verified Claims", desc: "Admin-verified for security." },
  { icon: Users, title: "Role-Based Access", desc: "Separate student and admin dashboards." },
  { icon: FileCheck, title: "Track Everything", desc: "Real-time status on all submissions." },
];

const productTabs = [
  { id: "notices", label: "Notice Board", icon: Bell },
  { id: "complaints", label: "Complaints", icon: MessageSquare },
  { id: "lost-found", label: "Lost & Found", icon: Search },
];

const howItWorks = [
  { icon: GraduationCap, title: "Register", desc: "Sign up with your department and semester." },
  { icon: Bell, title: "Discover", desc: "Browse notices and updates relevant to you." },
  { icon: Send, title: "Report", desc: "Submit complaints or report lost items." },
  { icon: CheckCircle2, title: "Track", desc: "Follow every step through to resolution." },
];

const faqs = [
  {
    q: "Do I need to pay to use CampusConnect?",
    a: "No. CampusConnect is completely free for students, faculty, and university staff. There are no setup costs or hidden fees.",
  },
  {
    q: "How does the AI summary feature work?",
    a: "Long university notices are automatically condensed into clear, actionable summaries using AI. You can read the key points in seconds while still having access to the full original notice.",
  },
  {
    q: "Is my data secure?",
    a: "Yes. All data is encrypted in transit and at rest. Passwords are securely hashed, and access is role-based so students can only see their own submissions.",
  },
  {
    q: "Can I use CampusConnect on my phone?",
    a: "Absolutely. CampusConnect is fully responsive and works on desktop, tablet, and mobile devices. The interface adapts to any screen size.",
  },
  {
    q: "Who can see my complaints?",
    a: "Only you and the assigned university staff can see your complaint details. Other students cannot view your submissions.",
  },
];

const mockStudents = [
  { initials: "SM", color: "#E67E22" },
  { initials: "AK", color: "#227736" },
  { initials: "RH", color: "#d4701a" },
  { initials: "FA", color: "#28a745" },
];

/* ============================================================
   ANIMATION VARIANTS
   ============================================================ */

const container: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.06, delayChildren: 0.1 } },
};
const item: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const },
  },
};

/* ============================================================
   UI PREVIEWS
   ============================================================ */

function NoticePreview() {
  return (
    <div className="rounded-xl border border-[#e2ebe6] bg-white p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-[#eaf6ee] flex items-center justify-center">
            <Bell size={11} className="text-[#227736]" />
          </div>
          <span className="text-[10px] font-bold text-[#5a6e63] uppercase tracking-wider">
            Latest Notice
          </span>
        </div>
        <span className="text-[9px] font-bold text-white bg-[#E67E22] px-2 py-0.5 rounded-full">
          NEW
        </span>
      </div>
      <p className="text-xs font-bold text-[#0f1d17]">Mid-Term Exam Schedule</p>
      <div className="mt-3 pt-3 border-t border-[#e2ebe6]">
        <div className="flex items-center gap-1.5 mb-1.5">
          <Sparkles size={10} className="text-[#E67E22]" />
          <span className="text-[9px] font-bold text-[#227736] uppercase tracking-wider">
            AI Summary
          </span>
        </div>
        <p className="text-[10px] text-[#5a6e63] leading-relaxed">
          Exams begin 20 Oct 2025. Bring original ID card and fee clearance slip.
        </p>
      </div>
    </div>
  );
}

function ComplaintPreview() {
  const steps = [
    { label: "Submitted", done: true, active: false },
    { label: "Assigned to IT", done: true, active: false },
    { label: "In Progress", done: true, active: true },
    { label: "Resolved", done: false, active: false },
  ];
  return (
    <div className="rounded-xl border border-[#e2ebe6] bg-white p-4">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-[#fdf2e3] flex items-center justify-center">
            <MessageSquare size={11} className="text-[#E67E22]" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-[#5a6e63] uppercase tracking-wider">
              Complaint #C-142
            </p>
            <p className="text-xs font-bold text-[#0f1d17] mt-0.5">
              Wi-Fi not working in Lab 3
            </p>
          </div>
        </div>
      </div>
      <div className="space-y-1.5">
        {steps.map((s, i) => (
          <div key={i} className="flex items-center gap-2">
            <div
              className={`w-3 h-3 rounded-full flex items-center justify-center ${
                s.active ? "bg-[#E67E22]" : s.done ? "bg-[#227736]" : "bg-[#e2ebe6]"
              }`}
            >
              {s.done && <Check size={8} className="text-white" />}
            </div>
            <span
              className={`text-[10px] ${
                s.active ? "font-bold text-[#E67E22]" : s.done ? "text-[#5a6e63]" : "text-[#b0bfb7]"
              }`}
            >
              {s.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function LostFoundPreview() {
  const items = [
    { type: "LOST", title: "Black Wallet", loc: "Cafeteria", isLost: true },
    { type: "FOUND", title: "Blue Bottle", loc: "Library", isLost: false },
  ];
  return (
    <div className="rounded-xl border border-[#e2ebe6] bg-white p-4">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-6 h-6 rounded-md bg-[#eaf6ee] flex items-center justify-center">
          <Search size={11} className="text-[#227736]" />
        </div>
        <span className="text-[10px] font-bold text-[#5a6e63] uppercase tracking-wider">
          Recent Items
        </span>
      </div>
      <div className="space-y-2">
        {items.map((it, i) => (
          <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-[#f8faf9] border border-[#e2ebe6]">
            <div
              className={`text-[8px] font-black px-1.5 py-0.5 rounded text-white ${
                it.isLost ? "bg-[#b0532a]" : "bg-[#227736]"
              }`}
            >
              {it.type}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-bold text-[#0f1d17] truncate">{it.title}</p>
              <p className="text-[9px] text-[#5a6e63]">{it.loc}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 pt-3 border-t border-[#e2ebe6]">
        <div className="flex items-center gap-1.5">
          <ShieldCheck size={10} className="text-[#227736]" />
          <span className="text-[9px] font-semibold text-[#5a6e63]">All claims are admin-verified</span>
        </div>
      </div>
    </div>
  );
}

const previewMap: Record<string, () => React.JSX.Element> = {
  notice: NoticePreview,
  complaint: ComplaintPreview,
  "lost-found": LostFoundPreview,
};

/* ============================================================
   PHONE MOCKUP
   ============================================================ */

function PhoneMockup() {
  const screenRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [scrollDist, setScrollDist] = useState(0);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (!contentRef.current || !screenRef.current) return;
    const measure = () => {
      if (contentRef.current && screenRef.current) {
        const cH = contentRef.current.scrollHeight;
        const sH = screenRef.current.clientHeight;
        setScrollDist(Math.max(0, cH - sH));
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(contentRef.current);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  return (
    <div className="relative w-full flex items-center justify-center min-h-[500px] md:min-h-[560px] lg:min-h-[600px] overflow-hidden">
      <span className="sr-only">
        Preview of the CampusConnect mobile app showing a student dashboard with
        notices, complaints, lost &amp; found items, and AI-generated summaries.
      </span>
      <motion.div
        animate={shouldReduceMotion ? {} : { scale: [1, 1.08, 1], opacity: [0.35, 0.55, 0.35] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        className="absolute w-[420px] h-[520px] rounded-full blur-3xl bg-gradient-to-br from-[#28a745]/40 via-[#227736]/20 to-[#E67E22]/30 pointer-events-none"
        aria-hidden="true"
      />
      <motion.div
        initial={{ opacity: 0, y: 30, rotate: -2 }}
        animate={{ opacity: 1, y: 0, rotate: 0 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] as const }}
        whileHover={shouldReduceMotion ? {} : { y: -8, rotate: 0 }}
        className="relative z-10 scale-[0.85] sm:scale-95 md:scale-100 origin-center"
        style={{ transformStyle: "preserve-3d" }}
        aria-hidden="true"
      >
        <div className="relative w-[300px] h-[610px] rounded-[42px] bg-gradient-to-b from-[#1a1a1a] via-[#0a0a0a] to-[#1a1a1a] p-[10px] shadow-[0_30px_60px_-15px_rgba(0,0,0,0.6)] ring-1 ring-black/40">
          <div className="absolute -right-[3px] top-[140px] w-[3px] h-[70px] bg-[#2a2a2a] rounded-r" />
          <div className="absolute -right-[3px] top-[220px] w-[3px] h-[40px] bg-[#2a2a2a] rounded-r" />
          <div className="absolute -left-[3px] top-[130px] w-[3px] h-[35px] bg-[#2a2a2a] rounded-l" />
          <div className="absolute -left-[3px] top-[180px] w-[3px] h-[60px] bg-[#2a2a2a] rounded-l" />
          <div className="absolute -left-[3px] top-[255px] w-[3px] h-[60px] bg-[#2a2a2a] rounded-l" />
          <div className="relative w-full h-full rounded-[34px] overflow-hidden bg-white">
            <div className="absolute top-2 left-1/2 -translate-x-1/2 z-30 w-[100px] h-[26px] rounded-full bg-black flex items-center justify-end pr-3">
              <span className="w-1.5 h-1.5 rounded-full bg-[#1a1a1a] ring-1 ring-[#333]" />
            </div>
            <div className="absolute top-0 left-0 right-0 z-20 pt-3 px-6 flex items-center justify-between text-[9px] font-bold text-[#0f1d17]">
              <span>9:41</span>
              <span className="flex items-center gap-1">
                <span className="inline-block w-3 h-2 border border-[#0f1d17] rounded-sm" />
                <span className="inline-block w-3 h-2 border border-[#0f1d17] rounded-sm" />
                <span className="inline-block w-4 h-2 bg-[#0f1d17] rounded-sm" />
              </span>
            </div>
            <div ref={screenRef} className="absolute top-0 left-0 right-0 bottom-0 overflow-hidden">
              <motion.div
                ref={contentRef}
                animate={{ y: shouldReduceMotion || scrollDist <= 0 ? 0 : [0, -scrollDist, 0] }}
                transition={{ duration: 8, repeat: Infinity, ease: "easeInOut", times: [0, 0.5, 1] }}
                className="pt-10 pb-16"
              >
                <div className="px-5 pt-2 pb-4 bg-gradient-to-br from-[#165127] to-[#227736] text-white rounded-b-3xl">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p className="text-[9px] text-white/70">Good morning,</p>
                      <p className="text-sm font-bold">Student</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center relative">
                        <Bell size={12} />
                        <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#E67E22] border border-[#165127]" />
                      </div>
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#E67E22] to-[#d4701a] flex items-center justify-center text-[10px] font-bold">
                        ST
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/10 border border-white/15">
                    <Search size={12} className="text-white/60" />
                    <span className="text-[10px] text-white/60">Search notices, items...</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 mt-3">
                    {[
                      { label: "Notices", value: "24" },
                      { label: "Complaints", value: "08" },
                      { label: "Claims", value: "03" },
                    ].map((s) => (
                      <div key={s.label} className="bg-white/10 backdrop-blur-sm rounded-lg px-2 py-1.5 border border-white/10">
                        <p className="text-[8px] text-white/60 uppercase tracking-wider">{s.label}</p>
                        <p className="text-sm font-bold">{s.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="px-5 mt-4">
                  <p className="text-[9px] font-bold text-[#5a6e63] uppercase tracking-wider mb-2">Quick Actions</p>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { icon: Bell, label: "Notices", color: "#227736", bg: "#eaf6ee" },
                      { icon: MessageSquare, label: "Complain", color: "#E67E22", bg: "#fdf2e3" },
                      { icon: Search, label: "Lost", color: "#227736", bg: "#eaf6ee" },
                      { icon: User, label: "Profile", color: "#E67E22", bg: "#fdf2e3" },
                    ].map((a, i) => {
                      const Icon = a.icon;
                      return (
                        <div key={i} className="flex flex-col items-center gap-1">
                          <div className="w-10 h-10 rounded-2xl flex items-center justify-center" style={{ backgroundColor: a.bg }}>
                            <Icon size={16} style={{ color: a.color }} />
                          </div>
                          <span className="text-[8px] font-semibold text-[#0f1d17]">{a.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="px-5 mt-5">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-[9px] font-bold text-[#5a6e63] uppercase tracking-wider">Latest Notice</p>
                    <span className="text-[9px] font-bold text-[#227736]">See all</span>
                  </div>
                  <div className="rounded-2xl border border-[#e2ebe6] bg-white overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-2 bg-[#eaf6ee] border-b border-[#c8e6d1]">
                      <div className="flex items-center gap-1.5">
                        <Bell size={11} className="text-[#227736]" />
                        <span className="text-[9px] font-bold text-[#227736] uppercase tracking-wider">Exam</span>
                      </div>
                      <span className="text-[8px] font-bold text-white bg-[#E67E22] px-1.5 py-0.5 rounded-full">NEW</span>
                    </div>
                    <div className="p-3">
                      <p className="text-xs font-bold text-[#0f1d17]">Mid-Term Exam Schedule</p>
                      <div className="flex items-center gap-1.5 mt-2">
                        <Sparkles size={9} className="text-[#E67E22]" />
                        <span className="text-[8px] font-bold text-[#E67E22] uppercase tracking-wider">AI Summary</span>
                      </div>
                      <p className="text-[10px] text-[#5a6e63] mt-1 leading-relaxed">
                        Exams begin 20 Oct 2025. Bring original ID card and fee clearance slip.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="px-5 mt-5">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-[9px] font-bold text-[#5a6e63] uppercase tracking-wider">My Complaints</p>
                    <span className="text-[9px] font-bold text-[#227736]">See all</span>
                  </div>
                  <div className="space-y-2">
                    {[
                      { title: "Wi-Fi not working in Lab 3", status: "In Progress", color: "#E67E22", bg: "#fdf2e3" },
                      { title: "Broken chairs in Class 12", status: "Resolved", color: "#227736", bg: "#eaf6ee" },
                    ].map((c, i) => (
                      <div key={i} className="rounded-xl border border-[#e2ebe6] bg-white px-3 py-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[11px] font-semibold text-[#0f1d17] flex-1">{c.title}</p>
                          <span className="text-[8px] font-bold px-1.5 py-0.5 rounded-full whitespace-nowrap" style={{ color: c.color, backgroundColor: c.bg }}>
                            {c.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="px-5 mt-5">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-[9px] font-bold text-[#5a6e63] uppercase tracking-wider">Lost &amp; Found</p>
                    <span className="text-[9px] font-bold text-[#227736]">See all</span>
                  </div>
                  <div className="space-y-2">
                    {[
                      { type: "LOST", title: "Black Wallet", loc: "Cafeteria · 2h ago", isLost: true },
                      { type: "FOUND", title: "Blue Water Bottle", loc: "Library · 5h ago", isLost: false },
                    ].map((it, i) => (
                      <div key={i} className="rounded-xl border border-[#e2ebe6] bg-white p-3 flex items-center gap-2">
                        <div className={`text-[8px] font-black px-1.5 py-1 rounded text-white ${it.isLost ? "bg-[#b0532a]" : "bg-[#227736]"}`}>
                          {it.type}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[11px] font-bold text-[#0f1d17] truncate">{it.title}</p>
                          <p className="text-[9px] text-[#5a6e63]">{it.loc}</p>
                        </div>
                        <ChevronRight size={14} className="text-[#b0bfb7]" />
                      </div>
                    ))}
                  </div>
                </div>
                <div className="px-5 mt-5">
                  <div className="rounded-2xl bg-gradient-to-br from-[#227736] to-[#28a745] p-4 text-white">
                    <p className="text-[10px] font-bold uppercase tracking-wider opacity-80">Quick Report</p>
                    <p className="text-sm font-bold mt-1">Having an issue?</p>
                    <p className="text-[10px] opacity-80 mt-0.5">Submit a complaint in 30 seconds</p>
                    <div className="mt-3 w-full bg-white text-[#227736] rounded-xl py-2 text-[10px] font-bold text-center">
                      Submit Complaint
                    </div>
                  </div>
                </div>
                <div className="h-4" />
              </motion.div>
              <div className="absolute bottom-0 left-0 right-0 h-[60px] bg-white/95 backdrop-blur-md border-t border-[#e2ebe6] flex items-center justify-around px-4">
                {[
                  { icon: Home, label: "Home", active: true },
                  { icon: Bell, label: "Notices", active: false },
                  { icon: MessageSquare, label: "Issues", active: false },
                  { icon: User, label: "Profile", active: false },
                ].map((n, i) => {
                  const Icon = n.icon;
                  return (
                    <div key={i} className="flex flex-col items-center gap-0.5">
                      <Icon size={16} className={n.active ? "text-[#227736]" : "text-[#b0bfb7]"} />
                      <span className={`text-[8px] font-bold ${n.active ? "text-[#227736]" : "text-[#b0bfb7]"}`}>{n.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
        <motion.div
          initial={{ opacity: 0, x: -30, scale: 0.9 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          transition={{ delay: 1, type: "spring", stiffness: 200 }}
          whileHover={shouldReduceMotion ? {} : { y: -4, scale: 1.05 }}
          className="absolute -left-12 md:-left-20 top-32 hidden md:block bg-white rounded-2xl border border-[#e2ebe6] shadow-xl shadow-black/20 p-3 w-44 z-20 ring-1 ring-[#227736]/10"
        >
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#eaf6ee] flex items-center justify-center">
              <CheckCircle2 size={14} className="text-[#227736]" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-[#0f1d17]">Complaint resolved</p>
              <p className="text-[9px] text-[#5a6e63]">just now</p>
            </div>
          </div>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, x: 30, scale: 0.9 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          transition={{ delay: 1.2, type: "spring", stiffness: 200 }}
          whileHover={shouldReduceMotion ? {} : { y: 4, scale: 1.05 }}
          className="absolute -right-12 md:-right-20 bottom-32 hidden md:block bg-white rounded-2xl border border-[#e2ebe6] shadow-xl shadow-black/20 p-3 w-44 z-20 ring-1 ring-[#E67E22]/10"
        >
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#fdf2e3] flex items-center justify-center">
              <Sparkles size={14} className="text-[#E67E22]" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-[#0f1d17]">AI Summary ready</p>
              <p className="text-[9px] text-[#5a6e63]">2 min ago</p>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}

/* ============================================================
   FAQ ACCORDION
   ============================================================ */

function FaqItem({ faq, index }: { faq: { q: string; a: string }; index: number }) {
  const [open, setOpen] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.05 }}
      className="border border-[#e2ebe6] rounded-2xl bg-white overflow-hidden transition-all hover:border-[#227736]/30 shadow-sm"
    >
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E67E22] focus-visible:ring-offset-2 rounded-2xl"
      >
        <span className="text-sm md:text-base font-bold text-[#0f1d17]">{faq.q}</span>
        <motion.div animate={{ rotate: open ? 180 : 0 }} transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}>
          <ChevronDown size={18} className="text-[#227736] shrink-0" />
        </motion.div>
      </button>
      <motion.div
        initial={false}
        animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }}
        transition={{ duration: shouldReduceMotion ? 0 : 0.3, ease: "easeInOut" }}
        className="overflow-hidden"
      >
        <p className="px-6 pb-5 text-sm text-[#5a6e63] leading-relaxed">{faq.a}</p>
      </motion.div>
    </motion.div>
  );
}

/* ============================================================
   LIVE SYNC STATUS CHIP
   ============================================================ */

function SyncStatusChip({ isSyncing, onRetry }: { isSyncing: boolean; onRetry: () => void }) {
  return (
    <AnimatePresence>
      {isSyncing && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.25 }}
          className="mb-4 flex items-center gap-2 rounded-xl bg-[#eaf6ee] border border-[#c8e6d1] px-4 py-2.5 text-xs text-[#165127]"
        >
          <RefreshCw size={13} className="animate-spin shrink-0" />
          <span className="flex-1">Syncing latest campus updates…</span>
          <button
            onClick={onRetry}
            className="inline-flex items-center gap-1 font-bold underline hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#227736] rounded px-1"
            aria-label="Retry syncing latest data"
          >
            Retry
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ============================================================
   LOADING SKELETON
   ============================================================ */

function SkeletonCards() {
  return (
    <div className="grid md:grid-cols-3 gap-6" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="h-44 rounded-2xl bg-gradient-to-r from-[#eef4f0] via-[#e2ebe6] to-[#eef4f0] bg-[length:200%_100%] animate-[shimmer_1.4s_ease-in-out_infinite]"
        />
      ))}
    </div>
  );
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="text-center py-12">
      <div className="w-16 h-16 mx-auto rounded-2xl bg-[#eaf6ee] border border-[#c8e6d1] flex items-center justify-center mb-4">
        <Bell size={26} className="text-[#227736]" />
      </div>
      <h3 className="font-bold text-[#0f1d17]">Nothing here yet</h3>
      <p className="text-sm text-[#5a6e63] mt-1 max-w-sm mx-auto">
        New {label} will appear here as soon as they're posted.
      </p>
    </div>
  );
}

/* ============================================================
   MAIN PAGE
   ============================================================ */

export default function HomePage() {
  const [activeTab, setActiveTab] = useState("notices");
  const [notices, setNotices] = useState<Notice[]>([]);
  const [complaints, setComplaints] = useState<HomeComplaint[]>([]);
  const [lostFound, setLostFound] = useState<HomeLostFound[]>([]);
  
  const [isUsingSeedData, setIsUsingSeedData] = useState(false);

  const [loading, setLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  const shouldReduceMotion = useReducedMotion();

  // ✅ Individual fetch logic for Notices
  const loadNotices = async (signal: AbortSignal) => {
    try {
      const res = await fetch(`${API_URL}/api/notices`, { signal, headers: { Accept: "application/json" } });
      if (!res.ok) return { data: SEED_NOTICES, ok: false };
      const json = await res.json();
      if (Array.isArray(json) && json.length > 0) return { data: json as Notice[], ok: true };
      return { data: SEED_NOTICES, ok: false };
    } catch {
      return { data: SEED_NOTICES, ok: false };
    }
  };

  // ✅ Individual fetch logic for Complaints
  const loadComplaints = async (signal: AbortSignal) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    // Agar user login nahi hai, toh landing page ke liye seed data dikhao
    if (!token) return { data: SEED_COMPLAINTS, ok: false };
    
    try {
      const res = await fetch(`${API_URL}/api/complaints`, { 
        signal, 
        headers: { Accept: "application/json", Authorization: `Bearer ${token}` } 
      });
      if (!res.ok) return { data: SEED_COMPLAINTS, ok: false };
      const json = await res.json();
      if (Array.isArray(json) && json.length > 0) return { data: json as HomeComplaint[], ok: true };
      return { data: SEED_COMPLAINTS, ok: false };
    } catch {
      return { data: SEED_COMPLAINTS, ok: false };
    }
  };

  // ✅ Individual fetch logic for Lost & Found
  const loadLostFound = async (signal: AbortSignal) => {
    try {
      const res = await fetch(`${API_URL}/api/lost-found`, { signal, headers: { Accept: "application/json" } });
      if (!res.ok) return { data: SEED_LOST_FOUND, ok: false };
      const json = await res.json();
      if (Array.isArray(json) && json.length > 0) return { data: json as HomeLostFound[], ok: true };
      return { data: SEED_LOST_FOUND, ok: false };
    } catch {
      return { data: SEED_LOST_FOUND, ok: false };
    }
  };

  useEffect(() => {
    let isMounted = true;
    const controller = new AbortController();

    const run = async () => {
      setLoading(true);

      const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT);

      const [n, c, lf] = await Promise.all([
        loadNotices(controller.signal),
        loadComplaints(controller.signal),
        loadLostFound(controller.signal),
      ]);

      clearTimeout(timeoutId);
      if (!isMounted) return;

      setNotices(n.data);
      setComplaints(c.data);
      setLostFound(lf.data);

      // Agar Notice ya Lost & Found API fail hoti hai (yani backend down hai)
      // Toh demo mode on karein
      const anyFailed = !n.ok || !lf.ok;
      setIsSyncing(anyFailed);
      setIsUsingSeedData(anyFailed);
      setLoading(false);
    };

    void run();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [retryKey]);

  useEffect(() => {
    if (!isSyncing) return;
    const id = setInterval(() => setRetryKey((k) => k + 1), AUTO_RETRY_MS);
    return () => clearInterval(id);
  }, [isSyncing]);

  const handleRetry = () => setRetryKey((k) => k + 1);

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-[#f8faf9] text-[#0f1d17] overflow-x-clip">
        
        {/* HERO */}
        <section className="relative bg-gradient-to-b from-[#165127] to-[#1c6430] text-white overflow-hidden pt-24 md:pt-28 pb-16">
          <div
            className="absolute inset-0 opacity-[0.08]"
            style={{
              backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
              backgroundSize: "32px 32px",
            }}
            aria-hidden="true"
          />
          <motion.div
            animate={
              shouldReduceMotion
                ? { opacity: 0.2 }
                : { scale: [1, 1.2, 1], opacity: [0.15, 0.28, 0.15] }
            }
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : { duration: 8, repeat: Infinity, ease: "easeInOut" }
            }
            className="absolute -top-32 -right-32 w-[600px] h-[600px] rounded-full bg-[#E67E22]/50 blur-3xl pointer-events-none"
            aria-hidden="true"
          />
          <div className="relative max-w-7xl mx-auto px-6">
            <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-start">
              <motion.div variants={container} initial="hidden" animate="show">
                <motion.div
                  variants={item}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/15 mb-6"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#E67E22]" />
                  <span className="text-[10px] font-bold tracking-[0.18em] uppercase text-white">
                    The Smarter Campus Platform
                  </span>
                </motion.div>
                <motion.h1
                  variants={item}
                  className="text-[40px] md:text-[52px] lg:text-[60px] font-extrabold leading-[1.05] tracking-[-0.035em] text-white"
                >
                  Everything your <br />
                  <span className="relative inline-block pb-2">
                    campus needs.
                    <motion.span
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{
                        duration: shouldReduceMotion ? 0 : 1,
                        delay: shouldReduceMotion ? 0 : 0.5,
                        ease: [0.22, 1, 0.36, 1] as const,
                      }}
                      className="absolute bottom-0 left-0 right-0 h-[4px] origin-left bg-[#E67E22] rounded-full"
                    />
                  </span>
                </motion.h1>
                <motion.p variants={item} className="mt-6 text-sm md:text-base text-white/80 max-w-md leading-relaxed">
                  Notices, complaints, Lost &amp; Found, and AI-powered insights — connected in one platform built for universities.
                </motion.p>
                <motion.div variants={item} className="mt-8 flex flex-wrap gap-3">
                  <motion.div whileHover={{ y: -3, scale: 1.02 }} whileTap={{ scale: 0.98 }} transition={{ type: "spring", stiffness: 400, damping: 20 }}>
                    <Button href="/register" size="lg" className="!bg-white !text-[#227736] hover:!bg-[#f8faf9] !shadow-xl !shadow-black/20 !font-bold">
                      Get Started <ArrowRight size={16} />
                    </Button>
                  </motion.div>
                  <motion.div whileHover={{ y: -3, scale: 1.02 }} whileTap={{ scale: 0.98 }} transition={{ type: "spring", stiffness: 400, damping: 20 }}>
                    <Button href="/services" variant="ghost" size="lg" className="!text-white !border !border-white/30 hover:!bg-[#E67E22]/10 hover:!border-[#E67E22]">
                      <Play size={14} /> Explore Platform
                    </Button>
                  </motion.div>
                </motion.div>
                <motion.div variants={item} className="mt-10 pt-8 border-t border-white/15 flex flex-wrap items-center gap-5">
                  <div className="flex -space-x-2">
                    {mockStudents.map((s, i) => (
                      <motion.div
                        key={i}
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: 1.2 + i * 0.1, type: "spring", stiffness: 200 }}
                        whileHover={{ y: -2, scale: 1.1, zIndex: 10 }}
                        style={{ backgroundColor: s.color }}
                        className="w-8 h-8 rounded-full border-2 border-[#165127] flex items-center justify-center text-[10px] font-bold text-white cursor-default"
                      >
                        {s.initials}
                      </motion.div>
                    ))}
                  </div>
                  <div className="text-xs">
                    <p className="font-bold text-white">Trusted by students</p>
                    <p className="text-white/70 mt-0.5">across multiple departments</p>
                  </div>
                </motion.div>
              </motion.div>
              <div className="relative lg:pl-4">
                <PhoneMockup />
              </div>
            </div>
          </div>
        </section>

        {/* BUILT FOR */}
        <section className="py-10 bg-white border-b border-[#e2ebe6]">
          <div className="max-w-6xl mx-auto px-6">
            <p className="text-center text-[10px] font-bold text-[#5a6e63] uppercase tracking-[0.25em] mb-6">
              Built for universities
            </p>
            <div className="flex flex-wrap justify-center items-center gap-x-12 gap-y-4">
              {["Students", "Faculty", "Administration", "Staff"].map((label, i) => (
                <motion.div
                  key={label}
                  initial={{ opacity: 0, y: 8 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08 }}
                  className="flex items-center gap-2 text-[#5a6e63] hover:text-[#227736] transition-colors duration-300 cursor-default"
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-[#E67E22]" />
                  <span className="text-sm md:text-base font-bold tracking-tight">{label}</span>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* PRIMARY FEATURES */}
        <section className="py-24 bg-[#f8faf9]">
          <div className="max-w-6xl mx-auto px-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center max-w-2xl mx-auto mb-16"
            >
              <p className="text-[11px] font-bold text-[#227736] uppercase tracking-[0.22em] mb-3">Core Modules</p>
              <h2 className="text-3xl md:text-4xl font-extrabold text-[#0f1d17] tracking-tight">
                Three tools, one connected platform.
              </h2>
            </motion.div>
            <div className="grid md:grid-cols-3 gap-8">
              {primaryFeatures.map((f, i) => {
                const Icon = f.icon;
                const Preview = previewMap[f.preview];
                const isOrange = i === 1;
                return (
                  <motion.div
                    key={f.title}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1 }}
                    whileHover={{ y: -6, transition: { duration: 0.2 } }}
                    className="group relative p-8 rounded-[2rem] bg-white border border-[#e2ebe6] shadow-sm hover:shadow-xl hover:border-[#227736]/30 transition-all duration-300 flex flex-col"
                  >
                    <div className="relative flex flex-col items-center text-center gap-4 mb-6">
                      <div
                        className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm transition-transform group-hover:scale-110 ${
                          isOrange ? "bg-[#fdf2e3] text-[#E67E22]" : "bg-[#eaf6ee] text-[#227736]"
                        }`}
                      >
                        <Icon size={26} />
                      </div>
                      <div>
                        <h3 className="font-extrabold text-[#0f1d17] text-xl mb-2">{f.title}</h3>
                        <p className="text-sm text-[#5a6e63] leading-relaxed px-2">{f.desc}</p>
                      </div>
                    </div>
                    <div className="relative mt-auto w-full pt-4 border-t border-[#e2ebe6]">
                      <Preview />
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECONDARY FEATURES */}
        <section className="py-16 bg-white border-y border-[#e2ebe6]">
          <div className="max-w-6xl mx-auto px-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {secondaryFeatures.map((f, i) => {
                const Icon = f.icon;
                const isOrange = i % 2 === 1;
                return (
                  <motion.div
                    key={f.title}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.06 }}
                    whileHover={{ y: -3 }}
                    className="flex flex-col items-center text-center gap-4 p-6 rounded-2xl hover:bg-[#f8faf9] transition-colors"
                  >
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-sm ${
                        isOrange ? "bg-[#fdf2e3] text-[#E67E22]" : "bg-[#eaf6ee] text-[#227736]"
                      }`}
                    >
                      <Icon size={22} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#0f1d17] mb-1">{f.title}</p>
                      <p className="text-xs text-[#5a6e63] leading-relaxed">{f.desc}</p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* PRODUCT SHOWCASE */}
        <section className="py-24 bg-[#f8faf9]">
          <div className="max-w-6xl mx-auto px-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center max-w-2xl mx-auto mb-12"
            >
              <p className="text-[11px] font-bold text-[#227736] uppercase tracking-[0.22em] mb-3">Product Preview</p>
              <h2 className="text-3xl md:text-4xl font-extrabold text-[#0f1d17] tracking-tight">
                See CampusConnect in action.
              </h2>
            </motion.div>

            <div role="tablist" aria-label="Product previews" className="flex justify-center flex-wrap gap-2 mb-6">
              {productTabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <motion.button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.97 }}
                    role="tab"
                    aria-selected={active}
                    aria-controls={`panel-${tab.id}`}
                    id={`tab-${tab.id}`}
                    aria-label={`View ${tab.label} preview`}
                    className={`relative flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E67E22] focus-visible:ring-offset-2 ${
                      active ? "text-white" : "bg-white text-[#5a6e63] hover:bg-[#eaf6ee] hover:text-[#227736] border border-[#e2ebe6]"
                    }`}
                  >
                    {active && (
                      <motion.div
                        layoutId="activeTab"
                        className="absolute inset-0 rounded-xl bg-[#227736] shadow-lg shadow-[#227736]/20"
                        transition={{ type: "spring", stiffness: 400, damping: 30 }}
                      />
                    )}
                    <span className="relative flex items-center gap-2">
                      <Icon size={16} />
                      {tab.label}
                    </span>
                  </motion.button>
                );
              })}
            </div>

            {/* Live-sync chip */}
            <div className="max-w-2xl mx-auto">
              <SyncStatusChip isSyncing={isSyncing} onRetry={handleRetry} />
            </div>

            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.4 }}
              role="tabpanel"
              id={`panel-${activeTab}`}
              aria-labelledby={`tab-${activeTab}`}
              aria-live="polite"
              className="min-h-[420px] rounded-[2rem] border border-[#e2ebe6] overflow-hidden bg-white shadow-xl"
            >
              <div className="flex items-center gap-2 px-6 py-4 bg-[#f8faf9] border-b border-[#e2ebe6]">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-[#ff5f56]" />
                  <div className="w-3 h-3 rounded-full bg-[#ffbd2e]" />
                  <div className="w-3 h-3 rounded-full bg-[#27c93f]" />
                </div>
                <div className="flex-1 mx-3">
                  <div className="bg-white rounded-lg px-4 py-1.5 text-xs text-[#5a6e63] max-w-sm mx-auto text-center border border-[#e2ebe6] font-medium shadow-sm flex items-center justify-center gap-2">
                    app.campusconnect.edu/{activeTab}
                    
                    {/* Demo Mode Badge - Only shows if backend is down */}
                    {isUsingSeedData && (
                      <span className="bg-[#E67E22]/10 text-[#E67E22] px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider">
                        Preview Data
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="p-6 md:p-10">
                {loading ? (
                  <SkeletonCards />
                ) : (
                  <>
                    {/* NOTICES */}
                    {activeTab === "notices" &&
                      (notices.length === 0 ? (
                        <EmptyState label="notices" />
                      ) : (
                        <div className="grid md:grid-cols-3 gap-6">
                          {notices.slice(0, 3).map((n) => (
                            <div
                              key={n.id}
                              className="group bg-[#f8faf9] rounded-2xl border border-[#e2ebe6] p-6 hover:shadow-lg hover:border-[#227736]/30 transition-all duration-300 flex flex-col"
                            >
                              <div className="flex items-center justify-between mb-4">
                                <span className="text-[10px] font-bold px-2.5 py-1 rounded-md text-white bg-[#E67E22]">
                                  {n.category || "NOTICE"}
                                </span>
                                {n.priority === "high" && (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#E67E22]">
                                    <TrendingUp size={10} /> Priority
                                  </span>
                                )}
                              </div>
                              <p className="text-sm font-bold text-[#0f1d17] line-clamp-2 mb-4 overflow-hidden">{n.title}</p>
                              <div className="mt-auto pt-4 border-t border-[#e2ebe6]">
                                <div className="flex items-center gap-1.5 mb-2">
                                  <Sparkles size={12} className="text-[#E67E22]" />
                                  <span className="text-[10px] font-bold text-[#227736]">AI SUMMARY</span>
                                </div>
                                <p className="text-xs text-[#5a6e63] leading-relaxed line-clamp-3 overflow-hidden">
                                  {n.summary || (n.content ? n.content.slice(0, 100) + "..." : "")}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      ))}

                    {/* COMPLAINTS */}
                    {activeTab === "complaints" &&
                      (complaints.length === 0 ? (
                        <EmptyState label="complaints" />
                      ) : (
                        <div className="bg-[#f8faf9] rounded-2xl border border-[#e2ebe6] overflow-hidden">
                          <div className="grid grid-cols-12 px-6 py-4 bg-white border-b border-[#e2ebe6] text-[11px] font-bold text-[#5a6e63] uppercase tracking-wider">
                            <div className="col-span-5">Complaint</div>
                            <div className="col-span-3">Category</div>
                            <div className="col-span-4">Status</div>
                          </div>
                          {complaints.slice(0, 3).map((c) => (
                            <div
                              key={c.id}
                              className="grid grid-cols-12 px-6 py-4 border-b border-[#e2ebe6] last:border-0 hover:bg-white transition-colors"
                            >
                              <div className="col-span-5 text-sm font-bold text-[#0f1d17]">{c.title}</div>
                              <div className="col-span-3 text-sm text-[#5a6e63] capitalize">{c.category}</div>
                              <div className="col-span-4">
                                <span
                                  className={`text-[11px] font-bold px-3 py-1 rounded-md text-white ${
                                    c.status === "resolved"
                                      ? "bg-[#227736]"
                                      : c.status === "in-progress"
                                      ? "bg-[#E67E22]"
                                      : "bg-[#5a6e63]"
                                  }`}
                                >
                                  {c.status}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      ))}

                    {/* LOST & FOUND */}
                    {activeTab === "lost-found" &&
                      (lostFound.length === 0 ? (
                        <EmptyState label="items" />
                      ) : (
                        <div className="grid md:grid-cols-2 gap-6">
                          {lostFound.slice(0, 2).map((it) => (
                            <div
                              key={it.id}
                              className="bg-[#f8faf9] rounded-2xl border border-[#e2ebe6] p-6 hover:shadow-lg transition-shadow duration-300"
                            >
                              <div className="flex items-center justify-between mb-4">
                                <span
                                  className={`text-[11px] font-bold px-3 py-1 rounded-md text-white ${
                                    it.type === "lost" ? "bg-[#b0532a]" : "bg-[#227736]"
                                  }`}
                                >
                                  {it.type.toUpperCase()}
                                </span>
                                <span className="text-xs text-[#5a6e63] font-medium">
                                  {it.createdAt ? formatDate(it.createdAt) : "Recently"}
                                </span>
                              </div>
                              <p className="text-base font-bold text-[#0f1d17]">{it.title}</p>
                              <p className="text-sm text-[#5a6e63] mt-1 flex items-center gap-1">
                                <MapPin size={12} /> {it.location || "Unknown"}
                              </p>
                              {it.type === "found" && (
                                <Link
                                  href="/login?redirect=/student/lost-found"
                                  className="mt-6 block text-center w-full text-sm font-bold text-white bg-[#227736] hover:bg-[#1c6430] py-3 rounded-xl transition-all duration-300"
                                >
                                  Claim this item
                                </Link>
                              )}
                            </div>
                          ))}
                        </div>
                      ))}
                  </>
                )}
              </div>
            </motion.div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="py-24 bg-white">
          <div className="max-w-6xl mx-auto px-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center max-w-2xl mx-auto mb-16"
            >
              <p className="text-[11px] font-bold text-[#227736] uppercase tracking-[0.22em] mb-3">How it works</p>
              <h2 className="text-3xl md:text-4xl font-extrabold text-[#0f1d17] tracking-tight">
                A simple, four-step workflow.
              </h2>
            </motion.div>
            <div className="relative">
              <motion.div
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: true }}
                transition={{ duration: shouldReduceMotion ? 0 : 1.5, ease: "easeOut" }}
                className="hidden md:block absolute top-10 left-[12%] right-[12%] h-0.5 origin-left bg-gradient-to-r from-transparent via-[#c8e6d1] to-transparent"
              />
              <div className="grid md:grid-cols-4 gap-10 md:gap-6">
                {howItWorks.map((s, i) => {
                  const Icon = s.icon;
                  const isOrange = i % 2 === 1;
                  return (
                    <motion.div
                      key={s.title}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: i * 0.1 }}
                      whileHover={{ y: -4 }}
                      className="relative group text-center"
                    >
                      <div className="relative z-10 flex justify-center mb-6">
                        <motion.div
                          whileHover={{ rotate: shouldReduceMotion ? 0 : 10, scale: 1.05 }}
                          className={`w-20 h-20 rounded-3xl bg-[#f8faf9] border-2 flex items-center justify-center shadow-sm transition-colors ${
                            isOrange
                              ? "border-[#E67E22]/40 group-hover:border-[#E67E22]"
                              : "border-[#227736]/40 group-hover:border-[#227736]"
                          }`}
                        >
                          <Icon
                            size={28}
                            className={`transition-colors ${isOrange ? "text-[#E67E22]" : "text-[#227736]"}`}
                          />
                          <span className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-[#E67E22] text-white text-xs font-black flex items-center justify-center shadow-md border-2 border-white">
                            0{i + 1}
                          </span>
                        </motion.div>
                      </div>
                      <h3 className="font-extrabold text-[#0f1d17] text-lg mb-2">{s.title}</h3>
                      <p className="text-sm text-[#5a6e63] leading-relaxed px-2">{s.desc}</p>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-24 bg-[#f8faf9] border-t border-[#e2ebe6]">
          <div className="max-w-3xl mx-auto px-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-12"
            >
              <p className="text-[11px] font-bold text-[#227736] uppercase tracking-[0.22em] mb-3">FAQ</p>
              <h2 className="text-3xl md:text-4xl font-extrabold text-[#0f1d17] tracking-tight">
                Frequently asked questions.
              </h2>
            </motion.div>
            <div className="space-y-4">
              {faqs.map((faq, i) => (
                <FaqItem key={i} faq={faq} index={i} />
              ))}
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="py-24 bg-white">
          <div className="max-w-5xl mx-auto px-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="rounded-[3rem] bg-gradient-to-br from-[#165127] to-[#1c6430] p-12 md:p-20 text-center text-white overflow-hidden shadow-2xl relative"
            >
              <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-[#E67E22]/20 rounded-full blur-[120px] pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-[#28a745]/20 rounded-full blur-[120px] pointer-events-none" />
              <div className="relative z-10">
                <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight leading-[1.15] mb-6">
                  Your campus. <br />
                  <span className="text-[#E67E22]">One platform.</span>
                </h2>
                <p className="text-white/80 text-lg max-w-xl mx-auto mb-10">
                  Start exploring CampusConnect and see how it transforms your university experience.
                </p>
                <div className="flex flex-wrap gap-4 justify-center">
                  <motion.div whileHover={{ y: -3, scale: 1.02 }} whileTap={{ scale: 0.98 }} transition={{ type: "spring", stiffness: 400, damping: 20 }}>
                    <Button href="/register" size="lg" className="!bg-white !text-[#0f1d17] hover:!bg-[#f8faf9] !shadow-xl !shadow-black/20 !font-bold border-none">
                      Get Started <ArrowRight size={18} className="ml-1" />
                    </Button>
                  </motion.div>
                  <motion.div whileHover={{ y: -3, scale: 1.02 }} whileTap={{ scale: 0.98 }} transition={{ type: "spring", stiffness: 400, damping: 20 }}>
                    <Button href="/services" variant="ghost" size="lg" className="!text-white border-2 border-white/30 hover:!bg-white/10 hover:!border-white/50">
                      Explore Platform <ChevronRight size={18} className="ml-1" />
                    </Button>
                  </motion.div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}