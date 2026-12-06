// components/layout/StudentSidebar.tsx
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  Bell,
  MessageSquare,
  Search,
  FileCheck,
  User,
  LogOut,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/student", label: "Dashboard", icon: LayoutDashboard },
  { href: "/student/notices", label: "Notices", icon: Bell },
  { href: "/student/complaints", label: "Complaints", icon: MessageSquare },
  { href: "/student/lost-found", label: "Lost & Found", icon: Search },
  { href: "/student/claims", label: "My Claims", icon: FileCheck },
  { href: "/student/profile", label: "Profile", icon: User },
];

interface Counts {
  notices?: number;
  complaints?: number;
  notifications?: number;
}

export default function StudentSidebar() {
  const pathname = usePathname();
  const [counts, setCounts] = useState<Counts>({});

  useEffect(() => {
    const loadCounts = async () => {
      try {
        const token =
          localStorage.getItem("token") || sessionStorage.getItem("token");
        if (!token) return;

        const API_URL =
          process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

        const [noticesRes, complaintsRes, notificationsRes] = await Promise.all(
          [
            fetch(`${API_URL}/api/notices`, {
              headers: { Authorization: `Bearer ${token}` },
            }),
            fetch(`${API_URL}/api/complaints`, {
              headers: { Authorization: `Bearer ${token}` },
            }),
            fetch(`${API_URL}/api/notifications`, {
              headers: { Authorization: `Bearer ${token}` },
            }),
          ]
        );

        const notices = noticesRes.ok
          ? ((await noticesRes.json()) as unknown[])
          : [];
        const complaints = complaintsRes.ok
          ? ((await complaintsRes.json()) as unknown[])
          : [];
        const notifications = notificationsRes.ok
          ? ((await notificationsRes.json()) as unknown[])
          : [];

        setCounts({
          notices: Array.isArray(notices) ? notices.length : 0,
          complaints: Array.isArray(complaints) ? complaints.length : 0,
          notifications: Array.isArray(notifications)
            ? notifications.length
            : 0,
        });
      } catch {
        // ignore
      }
    };
    void loadCounts();
  }, []);

  const badgeFor = (href: string): number | null => {
    if (href === "/student/notices") return counts.notices || null;
    if (href === "/student/complaints") return counts.complaints || null;
    return null;
  };

  return (
    <aside className="w-full min-h-full bg-gradient-to-b from-[#165127] via-[#1c6430] to-[#227736] text-white flex flex-col relative overflow-hidden">
      <div
        className="absolute inset-0 opacity-[0.06] pointer-events-none"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
          backgroundSize: "24px 24px",
        }}
      />

      <div className="relative px-5 py-5 border-b border-white/10 shrink-0">
        <Link href="/student" className="flex items-center gap-2.5 group">
          <div className="relative w-10 h-10 rounded-xl overflow-hidden bg-white/10 backdrop-blur border border-white/20 flex items-center justify-center">
            <Image
              src="/logo.png"
              alt="Logo"
              width={40}
              height={40}
              className="object-contain p-0.5"
            />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold truncate">CampusConnect</p>
            <p className="text-[10px] text-white/60 flex items-center gap-1 mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#E67E22] animate-pulse" />
              Student Portal
            </p>
          </div>
        </Link>
      </div>

      <nav className="relative flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <p className="px-3 mb-2 text-[10px] font-bold text-white/40 uppercase tracking-[0.15em]">
          Menu
        </p>

        {items.map((it) => {
          const active =
            pathname === it.href ||
            (it.href !== "/student" && pathname.startsWith(it.href + "/"));
          const Icon = it.icon;
          const badge = badgeFor(it.href);

          return (
            <Link key={it.href} href={it.href}>
              <motion.div
                whileHover={{ x: 4 }}
                whileTap={{ scale: 0.98 }}
                className={cn(
                  "relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-300 overflow-hidden group",
                  active
                    ? "bg-white text-[#227736] font-bold shadow-lg shadow-black/20"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="studentActiveBar"
                    className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-gradient-to-b from-[#E67E22] to-[#D35400]"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}

                <div
                  className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-all duration-300",
                    active
                      ? "bg-[#eaf6ee] text-[#227736]"
                      : "bg-white/5 text-white/70 group-hover:bg-[#E67E22]/20 group-hover:text-[#E67E22]"
                  )}
                >
                  <Icon size={15} strokeWidth={2.2} />
                </div>

                <span className="flex-1 truncate">{it.label}</span>

                {badge !== null && (
                  <span
                    className={cn(
                      "shrink-0 text-[9px] font-extrabold px-1.5 py-0.5 rounded-full min-w-[18px] text-center",
                      active ? "bg-[#E67E22] text-white" : "bg-[#E67E22] text-white"
                    )}
                  >
                    {badge}
                  </span>
                )}

                {badge === null && (
                  <ChevronRight
                    size={14}
                    className={cn(
                      "shrink-0 transition-all duration-300",
                      active
                        ? "text-[#E67E22] opacity-100"
                        : "text-white/40 opacity-0 group-hover:opacity-100"
                    )}
                  />
                )}
              </motion.div>
            </Link>
          );
        })}
      </nav>

      <div className="relative px-3 pb-5 pt-2 border-t border-white/10 shrink-0">
        <button
          onClick={() => {
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            localStorage.removeItem("role");
            document.cookie = "token=; path=/; max-age=0";
            window.location.href = "/login";
          }}
          className="w-full group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/70 hover:text-white bg-white/5 hover:bg-[#dc3545] border border-white/10 hover:border-[#dc3545] transition-all duration-300 overflow-hidden"
        >
          <div className="w-8 h-8 rounded-lg bg-white/5 group-hover:bg-white/20 flex items-center justify-center shrink-0 transition-colors duration-300">
            <LogOut size={15} strokeWidth={2.2} />
          </div>
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}