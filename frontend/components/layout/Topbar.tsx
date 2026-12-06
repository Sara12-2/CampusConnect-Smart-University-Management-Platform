// components/layout/Topbar.tsx
"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { 
  Menu, LogOut, Bell, User as UserIcon, Settings, Search, 
  MessageSquare, CheckCircle2, UserPlus, ChevronDown, 
  Clock, ShieldCheck, Loader2, Inbox
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import type { User } from "@/types";
import { cn } from "@/lib/utils";
import { getApiUrl } from "@/lib/api";

const API_URL = getApiUrl();

interface TopbarProps {
  role: "student" | "admin";
  onMenuClick?: () => void;
}

// Notification type define karein
interface Notification {
  id: number;
  title: string;
  message: string;
  isRead: boolean;
  link?: string;
  userId: number;
  createdAt: string;
}

export default function Topbar({ role, onMenuClick }: TopbarProps) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  
  // Dropdown States
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  
  // Real Notifications State
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [notifLoading, setNotifLoading] = useState(true);
  
  // Search State
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  const profileRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  // User data fetch karein (localStorage se)
  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (userStr) {
      try {
        setUser(JSON.parse(userStr));
      } catch {
        setUser({ id: 0, name: "Guest User", email: "", role });
      }
    } else {
      setUser({ id: 0, name: "Guest User", email: "", role });
    }
  }, [role]);

  // ✅ REAL NOTIFICATIONS FETCH KAREIN (Fake data hata diya)
  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const token = localStorage.getItem("token") || sessionStorage.getItem("token");
        if (!token) return;

        const res = await fetch(`${API_URL}/api/notifications`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.ok) {
          const data = await res.json();
          setNotifications(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        console.error("Failed to load notifications:", err);
      } finally {
        setNotifLoading(false);
      }
    };
    fetchNotifications();
  }, []);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) setIsProfileOpen(false);
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) setIsNotifOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Keyboard Shortcut for Search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "/" && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("role");
    sessionStorage.removeItem("token");
    document.cookie = "token=; path=/; max-age=0";
    router.push("/login");
  };

  const initials = user?.name
    ? user.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : "GU";

  const unreadCount = notifications.filter(n => !n.isRead).length;

  // Notification Icon Generator (title ke hisaab se)
  const getNotifIcon = (title: string) => {
    const t = title.toLowerCase();
    if (t.includes("complaint")) return { Icon: MessageSquare, color: "text-[#E67E22]", bg: "bg-[#fdf2e3]" };
    if (t.includes("user") || t.includes("registered") || t.includes("joined")) return { Icon: UserPlus, color: "text-[#227736]", bg: "bg-[#eaf6ee]" };
    if (t.includes("claim")) return { Icon: CheckCircle2, color: "text-[#227736]", bg: "bg-[#eaf6ee]" };
    if (t.includes("notice")) return { Icon: Bell, color: "text-[#E67E22]", bg: "bg-[#fdf2e3]" };
    return { Icon: Bell, color: "text-[#5a6e63]", bg: "bg-[#f8faf9]" };
  };

  // Time formatter
  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  return (
    <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-[#e2ebe6] px-4 md:px-6 h-16 flex items-center justify-between gap-4 shadow-sm shadow-[#0f1d17]/5 transition-all">
      
      {/* LEFT SECTION */}
      <div className="flex items-center gap-3 shrink-0">
        {onMenuClick && (
          <button
            onClick={onMenuClick}
            className="md:hidden w-9 h-9 rounded-xl border border-[#e2ebe6] flex items-center justify-center text-[#0f1d17] hover:bg-[#eaf6ee] transition-all"
            aria-label="Open menu"
          >
            <Menu size={18} />
          </button>
        )}

        <div className="hidden sm:block">
          <div className="flex items-center gap-1.5">
            <span className={cn("w-1.5 h-1.5 rounded-full animate-pulse", role === "admin" ? "bg-[#E67E22]" : "bg-[#227736]")} />
            <p className="text-[10px] font-bold text-[#5a6e63] uppercase tracking-widest">
              {role === "admin" ? "Admin Panel" : "Student Portal"}
            </p>
          </div>
          <p className="text-sm font-black text-[#0f1d17] tracking-tight">
            Welcome, {user?.name?.split(" ")[0] || "Guest"}
          </p>
        </div>
      </div>

      {/* SEARCH BAR */}
      <div className="flex-1 max-w-md mx-auto hidden md:block">
        <div className="relative group">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5a6e63] group-focus-within:text-[#227736] transition-colors" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search anything..."
            className="w-full pl-10 pr-12 py-2 text-sm rounded-xl bg-[#f8faf9] border border-[#e2ebe6] focus:bg-white focus:border-[#227736] focus:ring-4 focus:ring-[#227736]/10 outline-none transition-all"
          />
          <kbd className="absolute right-3 top-1/2 -translate-y-1/2 hidden lg:inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-bold text-[#5a6e63] bg-white border border-[#e2ebe6] rounded">
            /
          </kbd>
        </div>
      </div>

      {/* RIGHT SECTION */}
      <div className="flex items-center gap-2 md:gap-3 shrink-0">
        
        {/* 1. NOTIFICATIONS DROPDOWN - REAL DATA */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setIsNotifOpen(!isNotifOpen)}
            className={cn(
              "relative w-9 h-9 rounded-xl border flex items-center justify-center transition-all group",
              isNotifOpen ? "bg-[#eaf6ee] border-[#227736]/30 text-[#227736]" : "border-[#e2ebe6] text-[#5a6e63] hover:bg-[#eaf6ee] hover:border-[#227736]/30 hover:text-[#227736]"
            )}
            aria-label="Notifications"
          >
            <Bell size={16} className={cn("transition-transform duration-300", !isNotifOpen && "group-hover:rotate-12")} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] flex items-center justify-center bg-[#E67E22] text-white text-[9px] font-bold rounded-full border-2 border-white px-1">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          <AnimatePresence>
            {isNotifOpen && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                transition={{ duration: 0.15 }}
                className="absolute right-0 top-full mt-2 w-80 bg-white rounded-2xl border border-[#e2ebe6] shadow-xl shadow-[#0f1d17]/10 overflow-hidden z-50"
              >
                <div className="flex items-center justify-between p-4 border-b border-[#e2ebe6] bg-[#f8faf9]">
                  <h3 className="font-bold text-sm text-[#0f1d17]">Notifications</h3>
                  {unreadCount > 0 && (
                    <span className="text-[10px] font-bold text-[#E67E22] bg-[#fdf2e3] px-2 py-0.5 rounded-full">{unreadCount} New</span>
                  )}
                </div>
                
                <div className="max-h-[300px] overflow-y-auto">
                  {notifLoading ? (
                    <div className="flex justify-center py-8">
                      <Loader2 size={24} className="animate-spin text-[#227736]" />
                    </div>
                  ) : notifications.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-8 text-[#5a6e63]">
                      <Inbox size={32} className="mb-2 opacity-40" />
                      <p className="text-xs font-medium">No notifications yet</p>
                    </div>
                  ) : (
                    notifications.slice(0, 5).map((n) => {
                      const { Icon, color, bg } = getNotifIcon(n.title);
                      return (
                        <div 
                          key={n.id} 
                          className={cn(
                            "p-3 border-b border-[#e2ebe6] hover:bg-[#f8faf9] transition-colors cursor-pointer flex gap-3 items-start last:border-0",
                            !n.isRead && "bg-[#f8faf9]"
                          )}
                        >
                          <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5", bg, color)}>
                            <Icon size={14} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#0f1d17] truncate">{n.title}</p>
                            <p className="text-[11px] text-[#5a6e63] mt-0.5 line-clamp-2">{n.message}</p>
                            <p className="text-[9px] font-bold text-[#5a6e63]/60 mt-1 uppercase">{formatTime(n.createdAt)}</p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
                
                <div className="p-2 border-t border-[#e2ebe6] bg-[#f8faf9] text-center">
                  <button 
                    onClick={() => { setIsNotifOpen(false); router.push(role === "admin" ? "/admin/notifications" : "/student/notifications"); }}
                    className="text-xs font-bold text-[#227736] hover:underline"
                  >
                    View all notifications
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* 2. PROFILE DROPDOWN */}
        <div className="relative" ref={profileRef}>
          <button
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className={cn(
              "flex items-center gap-2.5 pl-2 pr-1 py-1 rounded-xl border transition-all cursor-pointer group",
              isProfileOpen ? "bg-[#f8faf9] border-[#e2ebe6]" : "border-transparent hover:bg-[#f8faf9] hover:border-[#e2ebe6]"
            )}
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#227736] to-[#28a745] flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-sm group-hover:scale-105 transition-transform">
              {initials}
            </div>
            <div className="hidden md:block text-left min-w-0 pr-1">
              <p className="text-xs font-black text-[#0f1d17] truncate max-w-[100px] leading-tight">
                {user?.name || "Guest"}
              </p>
            </div>
            <ChevronDown size={14} className={cn("hidden md:block text-[#5a6e63] group-hover:text-[#227736] transition-all duration-200", isProfileOpen && "rotate-180")} />
          </button>

          <AnimatePresence>
            {isProfileOpen && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                transition={{ duration: 0.15 }}
                className="absolute right-0 top-full mt-2 w-52 bg-white rounded-2xl border border-[#e2ebe6] shadow-xl shadow-[#0f1d17]/10 overflow-hidden z-50"
              >
                <div className="p-3 border-b border-[#e2ebe6] bg-[#f8faf9]">
                  <p className="text-sm font-bold text-[#0f1d17] truncate">{user?.name}</p>
                  <p className="text-[10px] text-[#5a6e63] truncate">{user?.email}</p>
                  <span className="inline-block mt-1.5 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#eaf6ee] text-[#227736]">
                    {role}
                  </span>
                </div>
                <div className="p-1.5 space-y-0.5">
                  <button
                    onClick={() => { 
                      setIsProfileOpen(false); 
                      router.push(role === "admin" ? "/admin/profile" : "/student/profile"); 
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium text-[#0f1d17] rounded-lg hover:bg-[#eaf6ee] hover:text-[#227736] transition-colors"
                  >
                    <UserIcon size={15} /> My Profile
                  </button>
                  <button
                    onClick={() => { 
                      setIsProfileOpen(false); 
                      router.push(role === "admin" ? "/admin/settings" : "/student/settings"); 
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium text-[#0f1d17] rounded-lg hover:bg-[#eaf6ee] hover:text-[#227736] transition-colors"
                  >
                    <Settings size={15} /> Settings
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Divider */}
        <div className="w-px h-6 bg-[#e2ebe6] mx-0.5 hidden sm:block" />

        {/* 3. LOGOUT BUTTON */}
        <button
          onClick={handleLogout}
          className="w-9 h-9 rounded-xl border border-[#e2ebe6] flex items-center justify-center text-[#dc3545] hover:bg-[#fdeaea] hover:border-[#f5c2c7] transition-all group shrink-0"
          aria-label="Logout"
          title="Logout"
        >
          <LogOut size={16} className="group-hover:translate-x-0.5 transition-transform" />
        </button>

      </div>
    </header>
  );
}