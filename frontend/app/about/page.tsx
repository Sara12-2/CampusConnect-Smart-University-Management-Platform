"use client";

import {
  motion,
  useScroll,
  useTransform,
  useReducedMotion,
  type Variants,
} from "framer-motion";
import { useEffect, useRef, useState } from "react";
import {
  Compass,
  Database,
  Code2,
  Layers,
  Sparkles,
  ShieldCheck,
  BookOpen,
  Rocket,
  ArrowRight,
  Zap,
  CheckCircle2,
  Users,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Button from "@/components/ui/Button";

/* ============================================================
   INLINE SVG BRAND ICONS
   ============================================================ */

function GithubIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 .5C5.7.5.5 5.7.5 12c0 5.1 3.3 9.4 7.9 10.9.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.6-.3-5.3-1.3-5.3-5.8 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0C17.3 4.7 18.3 5 18.3 5c.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.5-2.7 5.5-5.3 5.8.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6 4.6-1.5 7.9-5.8 7.9-10.9C23.5 5.7 18.3.5 12 .5z" />
    </svg>
  );
}

function LinkedinIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.5 2h-17A1.5 1.5 0 0 0 2 3.5v17A1.5 1.5 0 0 0 3.5 22h17a1.5 1.5 0 0 0 1.5-1.5v-17A1.5 1.5 0 0 0 20.5 2zM8 19H5v-9h3zM6.5 8.25A1.75 1.75 0 1 1 8.3 6.5a1.78 1.78 0 0 1-1.8 1.75zM19 19h-3v-4.74c0-1.42-.6-1.93-1.38-1.93A1.74 1.74 0 0 0 13 14.19a.66.66 0 0 0 0 .14V19h-3v-9h2.9v1.3a3.11 3.11 0 0 1 2.7-1.4c1.55 0 3.36.86 3.36 3.66z" />
    </svg>
  );
}

/* ============================================================
   DATA
   ============================================================ */

const team = [
  {
    name: "Sara Manzoor",
    role: "Project Lead & Frontend",
    id: "UL-BSCSM-A-24-01",
    icon: Compass,
    accent: true, // Orange
    github: "https://github.com/Sara12-2",
    linkedin: "https://www.linkedin.com/in/sara-manzoor-3a8a56365",
  },
  {
    name: "Muhammad Abubakar",
    role: "Chatbot Development",
    id: "UL-BSCSM-A-24-46",
    icon: Database,
    accent: false, // Green
    github: "https://github.com/AbuBakkar285",
    linkedin:
      "https://www.linkedin.com/in/muhammad-abu-bakkar-nadeem-427a94404?utm_source=share_via&utm_content=profile&utm_medium=member_android",
  },
  {
    name: "Muhammad Abdullah",
    role: "Backend Developer",
    id: "UL-BSCSM-A-24-43",
    icon: Code2,
    accent: true, // Orange
    github: "https://github.com/Abdullah-zx",
    linkedin:
      "https://www.linkedin.com/in/muhammad-abdullah-340534336/?lipi=urn%3Ali%3Apage%3Ap_mwlite_feed%3B5qFhtOfIQdCfrjK71LgWIw%3D%3D",
  },
  {
    name: "M. Umair Akram",
    role: "Database Engineer",
    id: "UL-BSCSM-A-24-26",
    icon: Layers,
    accent: false, // Green
    github: "https://github.com/umaiirakram",
    linkedin:
      "https://www.linkedin.com/in/umair-akram-1b0416433?utm_source=share_via&utm_content=profile&utm_medium=member_android",
  },
];

const features = [
  {
    title: "Smart Notice Summaries",
    desc: "Long PDF notices translated into crisp, key bullet points powered by AI.",
    icon: Sparkles,
    badge: "AI Engine",
    color: "green",
  },
  {
    title: "Tracked Complaints",
    desc: "Submit, track, and resolve campus infrastructure issues in real time.",
    icon: ShieldCheck,
    badge: "Real-time",
    color: "orange",
  },
  {
    title: "Lost & Found Ledger",
    desc: "Centralized claim verification system for misplaced campus belongings.",
    icon: Layers,
    badge: "Verified",
    color: "green",
  },
];

const milestones = [
  {
    phase: "01",
    title: "Problem Definition",
    desc: "Identified campus friction: fragmented notices and unorganized complaints.",
    icon: BookOpen,
    color: "green",
  },
  {
    phase: "02",
    title: "Full Stack Architecture",
    desc: "Designed a performant React/Next.js interface backed by robust API routing.",
    icon: Code2,
    color: "orange",
  },
  {
    phase: "03",
    title: "AI Integration",
    desc: "Engineered LLM summarization flows for quick comprehension.",
    icon: Sparkles,
    color: "green",
  },
  {
    phase: "04",
    title: "Campus Deployment",
    desc: "Delivered an operational smart platform ready for higher education.",
    icon: Rocket,
    color: "orange",
  },
];

const stats = [
  { value: "4", label: "Core Modules", suffix: "", color: "green" },
  { value: "100", label: "Responsive", suffix: "%", color: "orange" },
  { value: "24", label: "AI Powered", suffix: "/7", color: "green" },
  { value: "1", label: "Unified Platform", suffix: "", color: "orange" },
];

/* ============================================================
   ANIMATION VARIANTS
   ============================================================ */

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.1, delayChildren: 0.1 } },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } },
};

/* ============================================================
   ANIMATED HERO BENTO GRID (More attractive)
   ============================================================ */

function AnimatedHeroGrid() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div className="relative w-full max-w-lg mx-auto lg:max-w-none flex items-center justify-center lg:justify-end perspective-1000">
      {/* Orbiting dot 1 */}
      <motion.div
        animate={
          shouldReduceMotion
            ? {}
            : { rotate: 360 }
        }
        transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
        className="absolute w-[500px] h-[500px] rounded-full pointer-events-none hidden lg:block"
        aria-hidden="true"
      >
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-[#E67E22] shadow-lg shadow-[#E67E22]/50" />
      </motion.div>
      {/* Orbiting dot 2 */}
      <motion.div
        animate={
          shouldReduceMotion
            ? {}
            : { rotate: -360 }
        }
        transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
        className="absolute w-[600px] h-[600px] rounded-full pointer-events-none hidden lg:block"
        aria-hidden="true"
      >
        <div className="absolute bottom-0 right-1/2 translate-x-1/2 w-3 h-3 rounded-full bg-[#28a745] shadow-lg shadow-[#28a745]/50" />
      </motion.div>

      {/* Main Bento Card */}
      <motion.div
        initial={{ opacity: 0, y: 40, rotateX: 10 }}
        animate={{ opacity: 1, y: 0, rotateX: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        whileHover={shouldReduceMotion ? {} : { y: -5, scale: 1.02, rotateY: 2 }}
        className="relative z-10 w-full max-w-md bg-white/95 backdrop-blur-sm rounded-[2rem] p-6 shadow-2xl shadow-[#227736]/10 border border-[#e2ebe6] overflow-hidden group"
        style={{ transformStyle: "preserve-3d" }}
      >
        <div className="absolute inset-0 rounded-[2rem] border-2 border-transparent group-hover:border-[#227736]/30 transition-colors pointer-events-none" />
        <div className="absolute -top-20 -right-20 w-40 h-40 bg-[#227736]/10 rounded-full blur-3xl pointer-events-none" />
        {/* Animated shimmer line */}
        <motion.div
          animate={shouldReduceMotion ? {} : { x: ["-100%", "200%"] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut", repeatDelay: 2 }}
          className="absolute top-0 left-0 w-1/3 h-full bg-gradient-to-r from-transparent via-[#E67E22]/10 to-transparent pointer-events-none"
        />

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-6">
            <motion.div
              whileHover={{ rotate: 10, scale: 1.1 }}
              className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#227736] to-[#1c6430] text-white flex items-center justify-center shadow-md"
            >
              <Users size={20} />
            </motion.div>
            <div>
              <h3 className="text-sm font-black text-[#0f1d17]">Our Mission</h3>
              <p className="text-[10px] font-bold text-[#5a6e63] uppercase tracking-wider">
                Unified Campus
              </p>
            </div>
          </div>
          <p className="text-sm text-[#5a6e63] leading-relaxed mb-6">
            To empower universities with a single, intelligent platform that
            simplifies notices, complaints, and lost items through AI and clean design.
          </p>

          <div className="grid grid-cols-2 gap-3">
            {stats.slice(0, 2).map((s, i) => (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 + i * 0.1 }}
                whileHover={{ scale: 1.05, backgroundColor: "#f0f5f2" }}
                className="bg-[#f8faf9] rounded-xl p-3 border border-[#e2ebe6] transition-colors"
              >
                <p className="text-xl font-black text-[#227736]">
                  {s.value}
                  {s.suffix}
                </p>
                <p className="text-[9px] font-bold text-[#5a6e63] uppercase tracking-wider mt-0.5">
                  {s.label}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Floating Card 1 (Orange) */}
      <motion.div
        animate={shouldReduceMotion ? {} : { y: [0, -12, 0], rotate: [-2, 2, -2] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        whileHover={{ scale: 1.05, boxShadow: "0 20px 30px -10px rgba(230, 126, 34, 0.3)" }}
        className="absolute -top-8 -right-4 md:-right-12 z-20 bg-white/95 backdrop-blur-sm rounded-2xl p-3 px-4 shadow-xl border border-[#e2ebe6] flex items-center gap-2 cursor-pointer"
      >
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#E67E22] to-[#D35400] flex items-center justify-center shadow-md">
          <Sparkles size={14} className="text-white" />
        </div>
        <div>
          <p className="text-[10px] font-black text-[#0f1d17]">AI Powered</p>
          <p className="text-[8px] font-semibold text-[#5a6e63]">24/7 Summaries</p>
        </div>
      </motion.div>

      {/* Floating Card 2 (Green) */}
      <motion.div
        animate={shouldReduceMotion ? {} : { y: [0, 12, 0], rotate: [2, -2, 2] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        whileHover={{ scale: 1.05, boxShadow: "0 20px 30px -10px rgba(34, 119, 54, 0.3)" }}
        className="absolute -bottom-6 -left-4 md:-left-12 z-20 bg-white/95 backdrop-blur-sm rounded-2xl p-3 px-4 shadow-xl border border-[#e2ebe6] flex items-center gap-2 cursor-pointer"
      >
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#227736] to-[#1c6430] flex items-center justify-center shadow-md">
          <ShieldCheck size={14} className="text-white" />
        </div>
        <div>
          <p className="text-[10px] font-black text-[#0f1d17]">100% Secure</p>
          <p className="text-[8px] font-semibold text-[#5a6e63]">Role-Based Access</p>
        </div>
      </motion.div>

      {/* Floating Card 3 (Orange) - New */}
      <motion.div
        animate={shouldReduceMotion ? {} : { y: [0, 8, 0], rotate: [1, -1, 1] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
        whileHover={{ scale: 1.05, boxShadow: "0 20px 30px -10px rgba(230, 126, 34, 0.3)" }}
        className="absolute top-1/3 -left-8 md:-left-16 z-20 bg-white/95 backdrop-blur-sm rounded-2xl p-2.5 px-3 shadow-xl border border-[#e2ebe6] flex items-center gap-2 cursor-pointer hidden md:flex"
      >
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#E67E22] to-[#D35400] flex items-center justify-center shadow-md">
          <Zap size={12} className="text-white" />
        </div>
        <p className="text-[9px] font-black text-[#0f1d17]">Fast Setup</p>
      </motion.div>
    </div>
  );
}

/* ============================================================
   PAGE COMPONENT
   ============================================================ */

export default function AboutPage() {
  const heroRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const { scrollYProgress } = useScroll({
    target: mounted ? heroRef : undefined,
    offset: ["start start", "end start"],
  });

  const heroOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0.15]);
  const heroY = useTransform(scrollYProgress, [0, 1], [0, -40]);

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#f8faf9] text-[#0f1d17] overflow-x-hidden">
        {/* ==================== HERO (Super Attractive) ==================== */}
        <section
          ref={heroRef}
          className="relative bg-gradient-to-br from-[#165127] via-[#1c6430] to-[#227736] text-white pt-32 pb-40 overflow-hidden"
        >
          {/* Grid texture */}
          <div
            className="absolute inset-0 opacity-[0.08]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
              backgroundSize: "60px 60px",
            }}
            aria-hidden="true"
          />

          {/* Glowing Orange Orb 1 */}
          <motion.div
            animate={shouldReduceMotion ? {} : { scale: [1, 1.4, 1], opacity: [0.3, 0.7, 0.3], x: [0, 30, 0] }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-1/4 -left-40 w-[700px] h-[700px] rounded-full bg-[#E67E22]/25 blur-[140px] pointer-events-none"
            aria-hidden="true"
          />

          {/* Glowing Green Orb 2 */}
          <motion.div
            animate={shouldReduceMotion ? {} : { scale: [1, 1.3, 1], opacity: [0.2, 0.5, 0.2], x: [0, -30, 0] }}
            transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -bottom-40 -right-40 w-[600px] h-[600px] rounded-full bg-[#28a745]/20 blur-[130px] pointer-events-none"
            aria-hidden="true"
          />

          {/* Small floating orbs */}
          <motion.div
            animate={shouldReduceMotion ? {} : { y: [0, -20, 0], opacity: [0.4, 0.8, 0.4] }}
            transition={{ duration: 4, repeat: Infinity }}
            className="absolute top-40 right-1/4 w-3 h-3 rounded-full bg-[#E67E22] shadow-lg shadow-[#E67E22]/50 pointer-events-none"
            aria-hidden="true"
          />
          <motion.div
            animate={shouldReduceMotion ? {} : { y: [0, 15, 0], opacity: [0.3, 0.7, 0.3] }}
            transition={{ duration: 5, repeat: Infinity, delay: 1 }}
            className="absolute bottom-1/3 left-1/4 w-2 h-2 rounded-full bg-[#28a745] shadow-lg shadow-[#28a745]/50 pointer-events-none"
            aria-hidden="true"
          />

          <motion.div
            style={{ opacity: heroOpacity, y: heroY }}
            className="relative max-w-7xl mx-auto px-6 z-10"
          >
            <div className="grid lg:grid-cols-12 gap-12 lg:gap-10 items-center">
              <motion.div
                variants={containerVariants}
                initial="hidden"
                animate="show"
                className="lg:col-span-6 text-center lg:text-left space-y-7"
              >
                <motion.div variants={itemVariants}>
                  <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20 backdrop-blur-md">
                    <Zap size={12} className="text-[#E67E22] animate-pulse" />
                    <span className="text-[10px] font-black tracking-[0.2em] uppercase text-white/90">
                      The Architects
                    </span>
                  </span>
                </motion.div>

                <motion.h1
                  variants={itemVariants}
                  className="text-5xl sm:text-6xl lg:text-7xl font-black tracking-[-0.04em] leading-[0.95]"
                >
                  Smart Campus
                  <br />
                  <span className="bg-gradient-to-r from-[#28a745] via-[#E67E22] to-[#ffb347] bg-clip-text text-transparent bg-[length:200%_auto] animate-[shimmer_3s_linear_infinite]">
                    Innovation Team
                  </span>
                </motion.h1>

                <motion.p
                  variants={itemVariants}
                  className="text-base sm:text-lg text-white/80 max-w-xl mx-auto lg:mx-0 font-light leading-relaxed"
                >
                  Engineered by student developers to streamline university
                  notices, grievances, and claim verification in one unified
                  platform.
                </motion.p>

                <motion.div
                  variants={itemVariants}
                  className="pt-4 flex flex-wrap gap-3 justify-center lg:justify-start"
                >
                  <motion.a
                    whileHover={{ scale: 1.05, y: -3, boxShadow: "0 15px 25px -5px rgba(230, 126, 34, 0.4)" }}
                    whileTap={{ scale: 0.95 }}
                    href="#features"
                    className="group inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-[#E67E22] text-white font-bold text-sm shadow-xl shadow-[#E67E22]/30 transition-colors"
                  >
                    Explore Our Work
                    <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                  </motion.a>
                  <motion.a
                    whileHover={{ scale: 1.05, y: -3, backgroundColor: "rgba(255,255,255,0.15)" }}
                    whileTap={{ scale: 0.95 }}
                    href="#team"
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-[#227736]/20 border border-[#28a745]/50 text-white font-bold text-sm backdrop-blur-md transition-colors hover:bg-[#227736]/30"
                  >
                    Meet the Team
                  </motion.a>
                </motion.div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.8 }}
                className="lg:col-span-6 relative flex items-center justify-center"
              >
                <AnimatedHeroGrid />
              </motion.div>
            </div>
          </motion.div>
        </section>

        {/* ==================== STATS BANNER ==================== */}
        <section className="relative -mt-16 z-20 pb-12">
          <div className="max-w-6xl mx-auto px-6">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="bg-white rounded-3xl shadow-2xl shadow-[#0f1d17]/5 border border-[#e2ebe6] p-6 md:p-8"
            >
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 divide-x-0 md:divide-x divide-[#e2ebe6]">
                {stats.map((s, i) => {
                  const isGreen = s.color === "green";
                  return (
                    <motion.div
                      key={s.label}
                      initial={{ opacity: 0, scale: 0.8 }}
                      whileInView={{ opacity: 1, scale: 1 }}
                      viewport={{ once: true }}
                      transition={{ delay: i * 0.1, type: "spring", stiffness: 200 }}
                      className="text-center md:px-4 cursor-default transition-colors group"
                    >
                      <p className={`text-3xl md:text-4xl font-black ${isGreen ? "text-[#227736]" : "text-[#E67E22]"}`}>
                        {s.value}
                        <span className="text-inherit">{s.suffix}</span>
                      </p>
                      <p className="text-[10px] font-bold text-[#5a6e63] uppercase tracking-widest mt-1">
                        {s.label}
                      </p>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          </div>
        </section>

        {/* ==================== CORE FEATURES ==================== */}
        <div id="features" className="scroll-mt-24" />
        <section className="py-20 bg-white">
          <div className="max-w-6xl mx-auto px-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center max-w-2xl mx-auto mb-14"
            >
              <span className="inline-block text-[10px] font-black tracking-[0.25em] text-[#227736] uppercase bg-[#227736]/10 px-4 py-1.5 rounded-full border border-[#227736]/20">
                Core Capabilities
              </span>
              <h2 className="text-3xl md:text-4xl font-black text-[#0f1d17] mt-4 tracking-tight">
                Engineered for{" "}
                <span className="text-[#E67E22]">Campus Productivity</span>
              </h2>
            </motion.div>

            <div className="grid md:grid-cols-3 gap-6">
              {features.map((f, i) => {
                const isOrange = f.color === "orange";
                return (
                  <motion.div
                    key={f.title}
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.12 }}
                    whileHover={shouldReduceMotion ? {} : { y: -8, scale: 1.02 }}
                    className={`group relative p-7 rounded-3xl bg-white border-2 transition-all duration-300 overflow-hidden ${
                      isOrange ? "border-[#e2ebe6] hover:border-[#E67E22]" : "border-[#e2ebe6] hover:border-[#227736]"
                    }`}
                  >
                    <div
                      className={`absolute -top-12 -right-12 w-24 h-24 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 ${
                        isOrange ? "bg-[#E67E22]/20" : "bg-[#227736]/20"
                      }`}
                    />

                    <div className="flex items-center justify-between mb-5">
                      <motion.div
                        whileHover={{ rotate: 10, scale: 1.15 }}
                        className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-lg ${
                          isOrange
                            ? "bg-gradient-to-br from-[#E67E22] to-[#D35400] shadow-[#E67E22]/30"
                            : "bg-gradient-to-br from-[#227736] to-[#1c6430] shadow-[#227736]/30"
                        }`}
                      >
                        <f.icon size={24} />
                      </motion.div>
                      <span
                        className={`text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full transition-colors ${
                          isOrange
                            ? "text-[#E67E22] bg-[#E67E22]/10 group-hover:bg-[#E67E22]/20"
                            : "text-[#227736] bg-[#227736]/10 group-hover:bg-[#227736]/20"
                        }`}
                      >
                        {f.badge}
                      </span>
                    </div>

                    <h3 className={`font-black text-lg mb-2 transition-colors ${isOrange ? "text-[#0f1d17] group-hover:text-[#E67E22]" : "text-[#0f1d17] group-hover:text-[#227736]"}`}>
                      {f.title}
                    </h3>
                    <p className="text-sm text-[#5a6e63] leading-relaxed">
                      {f.desc}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ==================== DEVELOPMENT PHASES ==================== */}
        <div id="phases" className="scroll-mt-24" />
        <section className="py-24 bg-[#f8faf9] relative overflow-hidden">
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full bg-[#E67E22]/5 blur-[150px] pointer-events-none"
            aria-hidden="true"
          />

          <div className="relative max-w-6xl mx-auto px-6">
            <div className="grid lg:grid-cols-12 gap-12 items-start">
              <div className="lg:col-span-4 lg:sticky lg:top-24">
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                >
                  <span className="inline-block text-[10px] font-black tracking-[0.25em] text-[#227736] uppercase bg-[#227736]/10 px-4 py-1.5 rounded-full border border-[#227736]/20">
                    System Evolution
                  </span>
                  <h2 className="text-3xl sm:text-4xl font-black text-[#0f1d17] mt-4 leading-tight tracking-tight">
                    How CampusConnect{" "}
                    <span className="text-[#E67E22]">Was Built</span>
                  </h2>
                  <p className="text-[#5a6e63] mt-4 text-sm leading-relaxed">
                    From research on campus administrative pain-points to a fully
                    deployed modular web architecture.
                  </p>
                </motion.div>
              </div>

              <div className="lg:col-span-8 space-y-4">
                {milestones.map((m, idx) => {
                  const isOrange = m.color === "orange";
                  return (
                    <motion.div
                      key={m.phase}
                      initial={{ opacity: 0, x: 20 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: idx * 0.1 }}
                      whileHover={{ scale: 1.02, x: 10 }}
                      className={`group relative p-6 rounded-2xl bg-white border transition-all duration-300 ${
                        isOrange ? "border-[#e2ebe6] hover:border-[#E67E22]" : "border-[#e2ebe6] hover:border-[#227736]"
                      }`}
                    >
                      <div className="flex items-start gap-5">
                        <motion.div
                          whileHover={{ rotate: 15, scale: 1.1 }}
                          className={`shrink-0 w-14 h-14 rounded-2xl flex items-center justify-center font-black text-xl text-white shadow-lg ${
                            isOrange 
                              ? "bg-gradient-to-br from-[#E67E22] to-[#D35400] shadow-[#E67E22]/20" 
                              : "bg-gradient-to-br from-[#227736] to-[#1c6430] shadow-[#227736]/20"
                          }`}
                        >
                          {m.phase}
                        </motion.div>
                        <div className="flex-1 pt-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className={`font-black text-base transition-colors ${isOrange ? "text-[#0f1d17] group-hover:text-[#E67E22]" : "text-[#0f1d17] group-hover:text-[#227736]"}`}>
                              {m.title}
                            </h4>
                            <m.icon size={16} className={isOrange ? "text-[#E67E22]" : "text-[#227736]"} />
                          </div>
                          <p className="text-xs text-[#5a6e63] leading-relaxed">
                            {m.desc}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ==================== TEAM GRID (GitHub/LinkedIn Restored) ==================== */}
        <div id="team" className="scroll-mt-24" />
        <section className="py-24 bg-white">
          <div className="max-w-6xl mx-auto px-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center max-w-2xl mx-auto mb-16"
            >
              <span className="inline-block text-[10px] font-black tracking-[0.25em] text-[#227736] uppercase bg-[#227736]/10 px-4 py-1.5 rounded-full border border-[#227736]/20">
                Meet the Team
              </span>
              <h2 className="text-3xl md:text-4xl font-black text-[#0f1d17] mt-4 tracking-tight">
                Team Profiles &amp;{" "}
                <span className="text-[#E67E22]">IDs</span>
              </h2>
              <p className="text-sm text-[#5a6e63] mt-3">
                Connect with the developers behind CampusConnect
              </p>
            </motion.div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {team.map((member, i) => {
                const isOrange = member.accent;
                return (
                  <motion.div
                    key={member.name}
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1 }}
                    whileHover={shouldReduceMotion ? {} : { y: -10, scale: 1.03 }}
                    className={`group relative p-6 rounded-3xl bg-white border shadow-sm hover:shadow-2xl transition-all duration-300 overflow-hidden flex flex-col ${
                      isOrange ? "border-[#e2ebe6] hover:border-[#E67E22]" : "border-[#e2ebe6] hover:border-[#227736]"
                    }`}
                  >
                    <div
                      className={`absolute top-0 inset-x-0 h-1.5 ${
                        isOrange
                          ? "bg-gradient-to-r from-[#E67E22] to-[#ffb347]"
                          : "bg-gradient-to-r from-[#227736] to-[#28a745]"
                      }`}
                    />

                    <div className="flex justify-center mb-4 mt-3">
                      <div className="relative">
                        <motion.div
                          whileHover={{ rotate: 10, scale: 1.1 }}
                          className={`w-20 h-20 rounded-3xl flex items-center justify-center text-white shadow-xl ${
                            isOrange
                              ? "bg-gradient-to-br from-[#E67E22] to-[#D35400] shadow-[#E67E22]/30"
                              : "bg-gradient-to-br from-[#227736] to-[#1c6430] shadow-[#227736]/30"
                          }`}
                        >
                          <member.icon size={32} />
                        </motion.div>
                        <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#28a745] border-4 border-white animate-pulse" />
                      </div>
                    </div>

                    <h3
                      className="font-black text-base text-[#0f1d17] text-center line-clamp-1"
                      title={member.name}
                    >
                      {member.name}
                    </h3>
                    <p
                      className={`text-[10px] font-black uppercase tracking-widest text-center mt-1 ${
                        isOrange ? "text-[#E67E22]" : "text-[#227736]"
                      }`}
                    >
                      {member.role}
                    </p>

                    <div className="mt-3 text-center">
                      <span className="inline-block text-[10px] font-mono font-bold text-[#5a6e63] bg-[#f8faf9] py-1 px-2.5 rounded-full border border-[#e2ebe6]">
                        {member.id}
                      </span>
                    </div>

                    {/* Social Links (GitHub + LinkedIn) - Transparent, Green/Orange Hover */}
                    <div className="flex items-center justify-center gap-3 mt-5 pt-4 border-t border-[#e2ebe6]">
                      {member.github && (
                        <motion.a
                          whileHover={{ scale: 1.15, y: -2 }}
                          whileTap={{ scale: 0.9 }}
                          href={member.github}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${member.name} on GitHub`}
                          className="w-10 h-10 rounded-xl bg-transparent border border-[#e2ebe6] text-[#5a6e63] flex items-center justify-center hover:bg-[#227736] hover:border-[#227736] hover:text-white transition-all duration-300"
                        >
                          <GithubIcon size={18} />
                        </motion.a>
                      )}
                      {member.linkedin && (
                        <motion.a
                          whileHover={{ scale: 1.15, y: -2 }}
                          whileTap={{ scale: 0.9 }}
                          href={member.linkedin}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${member.name} on LinkedIn`}
                          className="w-10 h-10 rounded-xl bg-transparent border border-[#e2ebe6] text-[#5a6e63] flex items-center justify-center hover:bg-[#E67E22] hover:border-[#E67E22] hover:text-white transition-all duration-300"
                        >
                          <LinkedinIcon size={18} />
                        </motion.a>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ==================== CTA ==================== */}
        <section className="py-24 bg-[#f8faf9]">
          <div className="max-w-5xl mx-auto px-6">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="relative rounded-[2.5rem] bg-gradient-to-br from-[#165127] via-[#1c6430] to-[#227736] p-10 sm:p-16 text-center text-white overflow-hidden shadow-2xl"
            >
              <div
                className="absolute inset-0 opacity-[0.06]"
                style={{
                  backgroundImage:
                    "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
                  backgroundSize: "30px 30px",
                }}
                aria-hidden="true"
              />
              <motion.div
                animate={shouldReduceMotion ? {} : { scale: [1, 1.2, 1], opacity: [0.3, 0.5, 0.3] }}
                transition={{ duration: 8, repeat: Infinity }}
                className="absolute -top-20 -right-20 w-96 h-96 bg-[#E67E22]/30 rounded-full blur-[100px] pointer-events-none"
                aria-hidden="true"
              />

              <div className="relative z-10 max-w-2xl mx-auto">
                <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/20 mb-5">
                  <CheckCircle2 size={12} className="text-[#E67E22]" />
                  <span className="text-[10px] font-black tracking-[0.2em] uppercase text-white/90">
                    Ready to Launch
                  </span>
                </span>

                <h2 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight leading-tight">
                  Ready to upgrade your{" "}
                  <span className="text-[#E67E22]">campus workflow?</span>
                </h2>
                <p className="mt-4 text-white/70 text-sm sm:text-base max-w-lg mx-auto">
                  Get started with CampusConnect to access centralized notices,
                  issue management, and AI-powered summaries.
                </p>
                <div className="mt-8 flex flex-wrap gap-3 justify-center">
                  <motion.div whileHover={{ scale: 1.05, y: -3 }} whileTap={{ scale: 0.95 }}>
                    <Button
                      href="/register"
                      size="lg"
                      className="!bg-[#E67E22] !text-white hover:!bg-[#D35400] shadow-xl shadow-[#E67E22]/30 border-none !font-bold"
                    >
                      Get Started <ArrowRight size={18} className="ml-1" />
                    </Button>
                  </motion.div>
                  <motion.div whileHover={{ scale: 1.05, y: -3 }} whileTap={{ scale: 0.95 }}>
                    <Button
                      href="/contact"
                      variant="ghost"
                      size="lg"
                      className="!text-white !border !border-[#28a745]/50 hover:!bg-[#227736]/30 !font-bold"
                    >
                      Contact Us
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