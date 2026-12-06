"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  Bell,
  MessageSquare,
  Search,
  Check,
  ArrowRight,
  Sparkles,
  Brain,
  ShieldCheck,
  Zap,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { cn } from "@/lib/utils";
import Link from "next/link";

/* ============================================================
   HELPERS
   ============================================================ */

function loginRedirect(path: string) {
  return `/login?redirect=${encodeURIComponent(path)}`;
}

/* ============================================================
   DATA
   ============================================================ */

const services = [
  {
    title: "Smart Notices",
    desc: "Get the latest university notices with AI summaries.",
    icon: Bell,
    color: "green" as const,
    linkText: "Explore Notices",
    href: loginRedirect("/student/notices"),
    features: [
      "AI-powered summaries",
      "Filter by category",
      "Instant notifications",
    ],
  },
  {
    title: "Complaint Management",
    desc: "Register and track complaints with real-time updates.",
    icon: MessageSquare,
    color: "orange" as const,
    linkText: "Explore Complaints",
    href: loginRedirect("/student/complaints"),
    features: [
      "Track progress live",
      "Get instant responses",
      "Transparent process",
    ],
  },
  {
    title: "Lost & Found",
    desc: "Report or find lost items securely and easily.",
    icon: Search,
    color: "green" as const,
    linkText: "Explore Lost & Found",
    href: loginRedirect("/student/lost-found"),
    features: ["Post lost/found items", "Browse listings", "Get notified"],
  },
];

const comparisons = [
  {
    icon: Brain,
    oldWay: "Reading long PDF notices manually",
    newWay: "AI summarizes key points in seconds",
  },
  {
    icon: ShieldCheck,
    oldWay: "Complaints lost in WhatsApp groups",
    newWay: "Tracked with real-time status updates",
  },
  {
    icon: Zap,
    oldWay: "Lost items posted on random walls",
    newWay: "Verified claims in one searchable place",
  },
];

/* ============================================================
   PAGE
   ============================================================ */

export default function ServicesPage() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#f8faf9] text-[#0f1d17] overflow-x-hidden selection:bg-[#E67E22] selection:text-white pb-24">
        {/* ==================== HEADER ==================== */}
        <section className="pt-28 pb-10 text-center max-w-3xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#eaf6ee] border border-[#c8e6d1] text-[#227736] text-xs font-bold tracking-widest uppercase mb-4 shadow-sm">
              <Sparkles size={14} aria-hidden="true" /> Our Services
            </span>
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-[#0f1d17]">
              Everything You Need <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#165127] to-[#227736]">
                In One Place
              </span>
            </h1>
          </motion.div>
        </section>

        {/* ==================== 3D GLASS CARDS ==================== */}
        <section className="max-w-7xl mx-auto px-6">
          <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
            {services.map((s, i) => {
              const isGreen = s.color === "green";

              return (
                <motion.div
                  key={s.title}
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: i * 0.15 }}
                  className="group relative rounded-[2rem] bg-white border border-[#e2ebe6] p-7 lg:p-8 shadow-sm hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300 overflow-hidden flex flex-col"
                >
                  <div
                    className={cn(
                      "absolute -top-10 -right-10 w-40 h-40 rounded-full blur-3xl opacity-20 group-hover:opacity-40 transition-opacity pointer-events-none",
                      isGreen ? "bg-[#227736]" : "bg-[#E67E22]"
                    )}
                    aria-hidden="true"
                  />

                  <div className="relative mb-5">
                    <div
                      className={cn(
                        "w-[72px] h-[72px] rounded-2xl flex items-center justify-center shadow-lg transform group-hover:-rotate-6 transition-transform duration-300 relative z-10",
                        isGreen
                          ? "bg-gradient-to-br from-[#227736] to-[#1c6430] shadow-[#227736]/30"
                          : "bg-gradient-to-br from-[#E67E22] to-[#D35400] shadow-[#E67E22]/30"
                      )}
                    >
                      <div className="absolute inset-0 rounded-2xl border border-white/20 bg-gradient-to-b from-white/20 to-transparent pointer-events-none" />
                      <s.icon
                        size={32}
                        className="text-white relative z-10"
                        aria-hidden="true"
                      />
                    </div>
                    <div
                      className={cn(
                        "absolute -bottom-1.5 -left-1.5 w-7 h-7 rounded-full border-[3px] border-white opacity-50 z-0",
                        isGreen ? "bg-[#28a745]" : "bg-[#f4a228]"
                      )}
                      aria-hidden="true"
                    />
                  </div>

                  <h3 className="text-xl font-extrabold text-[#0f1d17] mb-2">
                    {s.title}
                  </h3>
                  <p className="text-sm text-[#4a5e53] leading-relaxed mb-6 flex-1">
                    {s.desc}
                  </p>

                  <ul className="space-y-3 mb-8">
                    {s.features.map((f, idx) => (
                      <li key={idx} className="flex items-center gap-2.5">
                        <span
                          className={cn(
                            "w-5 h-5 rounded-full flex items-center justify-center shrink-0",
                            isGreen
                              ? "bg-[#227736] text-white"
                              : "bg-[#E67E22] text-white"
                          )}
                          aria-hidden="true"
                        >
                          <Check size={12} strokeWidth={3} />
                        </span>
                        <span className="text-sm font-semibold text-[#0f1d17] break-words">
                          {f}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <Link
                    href={s.href}
                    className={cn(
                      "inline-flex items-center gap-2 text-sm font-bold mt-auto group/link w-fit transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 rounded",
                      isGreen
                        ? "text-[#227736] focus-visible:ring-[#227736]"
                        : "text-[#E67E22] focus-visible:ring-[#E67E22]"
                    )}
                  >
                    {s.linkText}
                    <ArrowRight
                      size={16}
                      className="group-hover/link:translate-x-1 transition-transform"
                      aria-hidden="true"
                    />
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* ==================== WHY CAMPUSCONNECT (MATCHED PREMIUM STYLE) ==================== */}
        <section className="max-w-6xl mx-auto px-6 mt-28">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            className="text-center max-w-2xl mx-auto mb-16"
          >
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#E67E22]/10 border border-[#E67E22]/20 text-[#E67E22] text-xs font-bold tracking-widest uppercase mb-4 shadow-sm">
              <Brain size={14} aria-hidden="true" /> Why CampusConnect
            </span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-[#0f1d17] tracking-tight">
              Smarter Than the Old Way
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
            {comparisons.map((c, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ delay: i * 0.15, duration: 0.5 }}
                className="group relative bg-white rounded-[2rem] p-7 lg:p-8 border border-[#e2ebe6] shadow-sm hover:shadow-2xl hover:-translate-y-1.5 hover:border-[#227736]/30 transition-all duration-300 flex flex-col overflow-hidden"
              >
                {/* Background Glow on Hover (Same as top cards) */}
                <div
                  className="absolute -top-10 -right-10 w-40 h-40 rounded-full blur-3xl opacity-10 group-hover:opacity-30 transition-opacity pointer-events-none bg-[#227736]"
                  aria-hidden="true"
                />

                <div className="relative mb-6">
                  {/* Icon Container (Same as top cards) */}
                  <div className="w-[72px] h-[72px] rounded-2xl flex items-center justify-center shadow-lg transform group-hover:-rotate-6 transition-transform duration-300 relative z-10 bg-gradient-to-br from-[#227736] to-[#1c6430] shadow-[#227736]/30">
                    <div className="absolute inset-0 rounded-2xl border border-white/20 bg-gradient-to-b from-white/20 to-transparent pointer-events-none" />
                    <c.icon
                      size={32}
                      className="text-white relative z-10"
                      aria-hidden="true"
                    />
                  </div>
                  <div
                    className="absolute -bottom-1.5 -left-1.5 w-7 h-7 rounded-full border-[3px] border-white opacity-50 z-0 bg-[#28a745]"
                    aria-hidden="true"
                  />
                </div>

                <div className="flex flex-col flex-1 relative z-10">
                  {/* Old Way */}
                  <div className="flex items-start gap-3 mb-4">
                    <div className="mt-1.5 w-2 h-2 rounded-full bg-[#c8d3cd] shrink-0" />
                    <p className="text-[14px] text-[#5a6e63] font-medium leading-relaxed">
                      {c.oldWay}
                    </p>
                  </div>

                  {/* Subtle Divider */}
                  <div className="w-full h-px bg-[#e2ebe6] mb-5" />

                  {/* New Way Highlight Box */}
                  <div className="flex items-start gap-3 p-4 rounded-2xl bg-[#eaf6ee] border border-[#c8e6d1] mt-auto">
                    <Check size={18} className="text-[#227736] shrink-0 mt-0.5" strokeWidth={3} />
                    <p className="text-[14px] text-[#0f1d17] font-bold leading-relaxed">
                      {c.newWay}
                    </p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* ==================== CTA SECTION ==================== */}
        <section className="mt-20 md:mt-24 max-w-4xl mx-auto px-6 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            className="p-8 sm:p-10 rounded-[2.5rem] bg-gradient-to-br from-[#165127] to-[#227736] text-white shadow-2xl relative overflow-hidden"
          >
            <div
              className="absolute top-0 right-0 w-64 h-64 bg-[#E67E22]/20 rounded-full blur-3xl pointer-events-none"
              aria-hidden="true"
            />
            <h2 className="text-2xl md:text-3xl font-extrabold mb-4 relative z-10">
              Ready to explore the platform?
            </h2>
            <p className="text-sm md:text-base text-white/80 mb-8 relative z-10 max-w-lg mx-auto">
              Create your free account today and experience the smarter way to
              manage your campus life.
            </p>

            <Link
              href="/register"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-[#0f1d17] font-bold shadow-xl hover:bg-[#eaf6ee] transition-colors relative z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#165127]"
            >
              Get Started Now
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </motion.div>
        </section>
      </main>

      <Footer />
    </>
  );
}