"use client";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  Mail, Phone, MapPin, Heart, ArrowUpRight, Sparkles,
  Bell, MessageSquare, Search, ShieldCheck, Globe,
} from "lucide-react";

/* ============================================================
   INLINE SVG BRAND ICONS
   (lucide-react doesn't have brand icons)
   ============================================================ */
function FacebookIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  );
}

function TwitterIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function InstagramIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
    </svg>
  );
}

function LinkedinIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.5 2h-17A1.5 1.5 0 002 3.5v17A1.5 1.5 0 003.5 22h17a1.5 1.5 0 001.5-1.5v-17A1.5 1.5 0 0020.5 2zM8 19H5v-9h3zM6.5 8.25A1.75 1.75 0 118.3 6.5a1.78 1.78 0 01-1.8 1.75zM19 19h-3v-4.74c0-1.42-.6-1.93-1.38-1.93A1.74 1.74 0 0013 14.19a.66.66 0 000 .14V19h-3v-9h2.9v1.3a3.11 3.11 0 012.7-1.4c1.55 0 3.36.86 3.36 3.66z" />
    </svg>
  );
}

/* ============================================================
   DATA
   ============================================================ */
const quickLinks = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/services", label: "Services" },
  { href: "/contact", label: "Contact" },
];

const servicesList = [
  { icon: Bell, label: "Notice Board" },
  { icon: MessageSquare, label: "Complaints" },
  { icon: Search, label: "Lost & Found" },
  { icon: Sparkles, label: "AI Summaries" },
];

const contactInfo = [
  {
    icon: Mail,
    value: "info@campusconnect.edu",
    href: "mailto:info@campusconnect.edu",
  },
  {
    icon: Phone,
    value: "+92 300 1234567", // ✅ Synced with Contact page
    href: "tel:+923001234567",
  },
  {
    icon: MapPin,
    value: "University of Layyah, Punjab",
    href: "https://maps.app.goo.gl/g8rt4DKhSVJDCXw66?g_st=ac", // ✅ Real map link
  },
];

const socials = [
  {
    label: "Facebook",
    icon: FacebookIcon,
    href: "https://www.facebook.com/",
  },
  {
    label: "Twitter",
    icon: TwitterIcon,
    href: "https://twitter.com/",
  },
  {
    label: "Instagram",
    icon: InstagramIcon,
    href: "https://www.instagram.com/",
  },
  {
    label: "LinkedIn",
    icon: LinkedinIcon,
    href: "https://www.linkedin.com/company/university-of-layyah/",
  },
];

export default function Footer() {
  const handleBackToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="relative bg-gradient-to-b from-[#1c6430] to-[#165127] text-white mt-16 overflow-hidden">
      {/* ==================== MESH PATTERN ==================== */}
      <div
        className="absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
          backgroundSize: "28px 28px",
        }}
      />

      {/* ==================== ANIMATED GLOWS ==================== */}
      <motion.div
        animate={{ scale: [1, 1.15, 1], opacity: [0.15, 0.25, 0.15], x: [0, 20, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -top-40 -right-40 w-[500px] h-[500px] rounded-full 
          bg-[#E67E22]/30 blur-3xl pointer-events-none"
      />
      <motion.div
        animate={{ scale: [1, 1.1, 1], opacity: [0.1, 0.2, 0.1], y: [0, -20, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut", delay: 2 }}
        className="absolute -bottom-40 -left-40 w-[500px] h-[500px] rounded-full 
          bg-[#28a745]/30 blur-3xl pointer-events-none"
      />

      {/* ==================== DECORATIVE ICON ==================== */}
      <Sparkles
        size={200}
        strokeWidth={0.5}
        className="absolute -bottom-12 -right-4 text-white/[0.03] 
          pointer-events-none select-none"
      />

      {/* ==================== MAIN CONTENT ==================== */}
      <div className="relative max-w-7xl mx-auto px-6 py-14 md:py-16 
        grid md:grid-cols-4 gap-10">

        {/* ---------- BRAND ---------- */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          {/* Logo */}
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 font-bold text-lg mb-5 group"
          >
            <motion.div
              whileHover={{ rotate: 8, scale: 1.05 }}
              transition={{ type: "spring", stiffness: 300 }}
              className="relative w-11 h-11 rounded-xl overflow-hidden 
                bg-white/10 backdrop-blur border border-white/20 
                flex items-center justify-center 
                group-hover:border-[#E67E22]/60 
                transition-all duration-300"
            >
              <Image
                src="/logo.png"
                alt="University Logo"
                width={44}
                height={44}
                className="object-contain p-0.5"
              />

              {/* Orange corner dot with pulse */}
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full 
                bg-[#E67E22] ring-2 ring-[#1c6430] z-10">
                <motion.span
                  animate={{ scale: [1, 1.6, 1], opacity: [1, 0.4, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="absolute inset-0 rounded-full bg-[#E67E22]"
                />
              </span>
            </motion.div>

            <span className="tracking-tight group-hover:text-[#E67E22] transition-colors">
              CampusConnect
            </span>
          </Link>

          <p className="text-sm text-white/70 leading-relaxed max-w-xs">
            Smart University Management & Student Services Platform —
            built for modern universities.
          </p>

          {/* Social buttons */}
          <div className="mt-6 flex gap-2">
            {socials.map((s, i) => {
              const Icon = s.icon;
              return (
                <motion.a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  initial={{ opacity: 0, y: 8 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08 }}
                  whileHover={{ y: -4, scale: 1.08 }}
                  whileTap={{ scale: 0.95 }}
                  aria-label={s.label}
                  className="w-9 h-9 rounded-lg bg-white/10 backdrop-blur 
                    border border-white/15 
                    hover:bg-[#E67E22] hover:border-[#E67E22] 
                    hover:text-white hover:shadow-lg hover:shadow-[#E67E22]/40
                    transition-all duration-300 
                    flex items-center justify-center 
                    text-white/80"
                >
                  <Icon size={14} />
                </motion.a>
              );
            })}
          </div>
        </motion.div>

        {/* ---------- QUICK LINKS ---------- */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <h4 className="font-bold text-white mb-5 flex items-center gap-2 text-base">
            Quick Links
            <span className="w-1.5 h-1.5 rounded-full bg-[#E67E22]" />
          </h4>

          <ul className="space-y-3 text-sm">
            {quickLinks.map((l, i) => (
              <motion.li
                key={l.href}
                initial={{ opacity: 0, x: -8 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.06 }}
              >
                <Link
                  href={l.href}
                  className="group inline-flex items-center gap-2 
                    text-white/70 hover:text-white 
                    transition-all duration-300"
                >
                  {/* Animated dash */}
                  <span className="w-0 h-px bg-[#E67E22] 
                    group-hover:w-4 transition-all duration-300" />
                  <span className="group-hover:translate-x-0.5 transition-transform">
                    {l.label}
                  </span>
                  <ArrowUpRight
                    size={12}
                    className="opacity-0 -translate-x-2 
                      group-hover:opacity-100 group-hover:translate-x-0 
                      transition-all duration-300 text-[#E67E22]"
                  />
                </Link>
              </motion.li>
            ))}
          </ul>
        </motion.div>

        {/* ---------- SERVICES ---------- */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <h4 className="font-bold text-white mb-5 flex items-center gap-2 text-base">
            Services
            <span className="w-1.5 h-1.5 rounded-full bg-[#E67E22]" />
          </h4>

          <ul className="space-y-3 text-sm">
            {servicesList.map((s, i) => {
              const Icon = s.icon;
              return (
                <motion.li
                  key={s.label}
                  initial={{ opacity: 0, x: -8 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.06 }}
                  whileHover={{ x: 4 }}
                  className="group flex items-center gap-2.5 
                    text-white/70 hover:text-white 
                    transition-all duration-300 cursor-default"
                >
                  <div className="w-6 h-6 rounded-md bg-white/10 backdrop-blur 
                    border border-white/15 
                    group-hover:bg-[#E67E22] group-hover:border-[#E67E22] 
                    flex items-center justify-center shrink-0
                    transition-all duration-300">
                    <Icon size={11} className="text-white/70 group-hover:text-white 
                      transition-colors" />
                  </div>
                  <span>{s.label}</span>
                </motion.li>
              );
            })}
          </ul>
        </motion.div>

        {/* ---------- CONTACT ---------- */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          <h4 className="font-bold text-white mb-5 flex items-center gap-2 text-base">
            Contact
            <span className="w-1.5 h-1.5 rounded-full bg-[#E67E22]" />
          </h4>

          <ul className="space-y-3 text-sm">
            {contactInfo.map((c, i) => {
              const Icon = c.icon;
              const isExternal = c.href.startsWith("http");
              return (
                <motion.li
                  key={i}
                  initial={{ opacity: 0, x: -8 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08 }}
                >
                  <a
                    href={c.href}
                    target={isExternal ? "_blank" : undefined}
                    rel={isExternal ? "noopener noreferrer" : undefined}
                    className="group flex items-center gap-3 
                      text-white/70 hover:text-white 
                      transition-all duration-300"
                  >
                    <div className="w-8 h-8 rounded-lg bg-white/10 backdrop-blur 
                      border border-white/15 shrink-0
                      group-hover:bg-[#E67E22] group-hover:border-[#E67E22] 
                      group-hover:scale-110
                      flex items-center justify-center 
                      transition-all duration-300">
                      <Icon size={13} className="group-hover:text-white 
                        transition-colors" />
                    </div>
                    <span className="group-hover:translate-x-0.5 
                      transition-transform">
                      {c.value}
                    </span>
                  </a>
                </motion.li>
              );
            })}
          </ul>

          {/* Trust badge */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.5 }}
            className="mt-6 p-3 rounded-xl bg-white/5 backdrop-blur 
              border border-white/10 flex items-start gap-2.5"
          >
            <div className="w-7 h-7 rounded-lg bg-[#E67E22]/20 
              border border-[#E67E22]/30 flex items-center justify-center 
              shrink-0">
              <ShieldCheck size={13} className="text-[#E67E22]" />
            </div>
            <div>
              <p className="text-xs font-bold text-white">
                Secure & Reliable
              </p>
              <p className="text-[10px] text-white/60 mt-0.5 leading-relaxed">
                Your data is encrypted and safe
              </p>
            </div>
          </motion.div>
        </motion.div>
      </div>

      {/* ==================== BOTTOM BAR ==================== */}
      <div className="relative border-t border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-5 
          flex flex-col md:flex-row items-center justify-between gap-3">

          {/* Copyright */}
          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-xs text-white/60 flex items-center gap-1.5 
              flex-wrap justify-center"
          >
            © {new Date().getFullYear()} CampusConnect. Made with
            <motion.span
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            >
              <Heart size={11} className="text-[#E67E22] fill-[#E67E22]" />
            </motion.span>
            for universities.
          </motion.p>

          {/* Right links */}
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="flex items-center gap-4 text-xs text-white/60"
          >
            {/* ✅ FIX: Privacy → /privacy */}
            <Link
              href="/privacy"
              className="hover:text-[#E67E22] transition-colors duration-300"
            >
              Privacy
            </Link>
            <span className="w-1 h-1 rounded-full bg-white/20" />

            {/* ✅ FIX: Terms → /terms */}
            <Link
              href="/terms"
              className="hover:text-[#E67E22] transition-colors duration-300"
            >
              Terms
            </Link>
            <span className="w-1 h-1 rounded-full bg-white/20" />

            {/* ✅ FIX: Back to top — proper scroll handler */}
            <motion.button
              type="button"
              onClick={handleBackToTop}
              whileHover={{ y: -3, scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              transition={{ type: "spring", stiffness: 400, damping: 20 }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg 
                bg-white/5 hover:bg-[#E67E22] 
                border border-white/10 hover:border-[#E67E22]
                transition-all duration-300 font-medium"
              aria-label="Back to top"
            >
              <Globe size={10} />
              Back to top
            </motion.button>
          </motion.div>
        </div>
      </div>
    </footer>
  );
}