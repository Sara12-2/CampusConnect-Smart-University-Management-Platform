"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  label: string;
  description?: string;
  icon: LucideIcon;
  href: string;
  gradient?: string;
  accent?: boolean;
  delay?: number;
  badge?: string;
}

export default function QuickAction({
  label,
  description,
  icon: Icon,
  href,
  gradient = "from-[#227736] to-[#28a745]",
  accent = false,
  delay = 0,
  badge,
}: Props) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <Link
      href={href}
      aria-label={description ? `${label}: ${description}` : label}
      className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#227736]"
    >
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={
          shouldReduceMotion
            ? { duration: 0 }
            : { duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }
        }
        /* ✅ Removed scale (jittery with shadow). Kept y-lift only. */
        whileHover={shouldReduceMotion ? {} : { y: -5 }}
        whileTap={shouldReduceMotion ? {} : { scale: 0.98 }}
        className={cn(
          "group relative overflow-hidden rounded-2xl",
          "bg-white border border-[#e2ebe6] p-5",
          "transition-shadow duration-300",
          accent
            ? "hover:shadow-xl hover:shadow-[#f4a228]/15 hover:border-[#f4a228]/40"
            : "hover:shadow-xl hover:shadow-[#227736]/15 hover:border-[#227736]/40"
        )}
      >
        {/* ✅ Bigger, softer glow — was invisible at blur-2xl / 28px */}
        <div
          className={cn(
            "absolute -right-8 -top-8 w-32 h-32 rounded-full",
            "bg-gradient-to-br blur-3xl opacity-10",
            "group-hover:opacity-25 transition-opacity duration-500",
            "pointer-events-none",
            gradient
          )}
          aria-hidden="true"
        />

        {/* Top accent dot */}
        <span
          className={cn(
            "absolute top-3 right-3 w-1.5 h-1.5 rounded-full",
            "opacity-0 group-hover:opacity-100 transition-opacity duration-300",
            accent ? "bg-[#f4a228]" : "bg-[#227736]"
          )}
          aria-hidden="true"
        />

        <div className="relative flex items-start gap-3.5">
          {/* ✅ Icon rotation now works on CARD hover (not just icon hover).
              Kept a plain <div> wrapped in group-hover CSS transform. */}
          <div
            className={cn(
              "w-11 h-11 rounded-xl bg-gradient-to-br text-white",
              "flex items-center justify-center shrink-0",
              "shadow-md transition-all duration-300",
              "group-hover:-rotate-6 group-hover:scale-105",
              accent
                ? "shadow-[#f4a228]/30 group-hover:shadow-lg group-hover:shadow-[#f4a228]/40"
                : "shadow-[#227736]/30 group-hover:shadow-lg group-hover:shadow-[#227736]/40",
              gradient
            )}
          >
            <Icon size={20} aria-hidden="true" />
          </div>

          {/* Text */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <h3
                className={cn(
                  "font-bold text-[#0f1d17] text-sm",
                  "group-hover:text-[#227736] transition-colors duration-300",
                  "line-clamp-1"
                )}
              >
                {label}
              </h3>
              {badge && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#f4a228] text-white shrink-0">
                  {badge}
                </span>
              )}
            </div>

            {description && (
              <p
                className="text-xs text-[#4a5e53] mt-1 line-clamp-2 leading-relaxed"
                title={description}
              >
                {description}
              </p>
            )}
          </div>

          {/* ✅ Arrow translates on CARD hover via group-hover (was whileHover — never fired) */}
          <div className="shrink-0 self-center">
            <ArrowRight
              size={16}
              aria-hidden="true"
              className={cn(
                "transition-all duration-300",
                "text-[#5a6e63]/50",
                "group-hover:translate-x-1",
                accent
                  ? "group-hover:text-[#f4a228]"
                  : "group-hover:text-[#227736]"
              )}
            />
          </div>
        </div>

        {/* Bottom accent line */}
        <span
          className={cn(
            "absolute bottom-0 left-5 right-5 h-0.5 origin-left rounded-full",
            "scale-x-0 group-hover:scale-x-100",
            "transition-transform duration-500",
            accent ? "bg-[#f4a228]" : "bg-[#227736]"
          )}
          aria-hidden="true"
        />
      </motion.div>
    </Link>
  );
}