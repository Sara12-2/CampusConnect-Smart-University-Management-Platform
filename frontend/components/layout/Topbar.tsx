// components/layout/Topbar.tsx
"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Menu, LogOut, User as UserIcon, Bell } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import type { User } from "@/types";

interface TopbarProps {
  role: "student" | "admin";
  onMenuClick?: () => void;
}

export default function Topbar({ role, onMenuClick }: TopbarProps) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (userStr) {
      try {
        const parsed = JSON.parse(userStr) as User;
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setUser(parsed);
      } catch {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setUser({
          id: 0,
          name: "Guest User",
          email: "guest@campusconnect.edu",
          role,
        });
      }
    } else {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setUser({
        id: 0,
        name: "Guest User",
        email: "guest@campusconnect.edu",
        role,
      });
    }
  }, [role]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("role");
    document.cookie = "token=; path=/; max-age=0";
    router.push("/login");
  };

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "GU";

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#e2ebe6] px-4 md:px-6 py-3 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        {onMenuClick && (
          <button
            onClick={onMenuClick}
            className="md:hidden w-9 h-9 rounded-lg border border-[#e2ebe6] flex items-center justify-center text-[#0f1d17] hover:bg-[#f8faf9]"
            aria-label="Open menu"
          >
            <Menu size={16} />
          </button>
        )}

        <div>
          <p className="text-[10px] font-bold text-[#5a6e63] uppercase tracking-wider">
            {role === "admin" ? "Admin Panel" : "Student Portal"}
          </p>
          <p className="text-sm font-bold text-[#0f1d17]">
            Welcome, {user?.name?.split(" ")[0] || "Guest"}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Link
          href={
            role === "admin" ? "/admin/notifications" : "/student/notifications"
          }
          className="relative w-9 h-9 rounded-lg border border-[#e2ebe6] flex items-center justify-center text-[#5a6e63] hover:text-[#227736] hover:bg-[#eaf6ee] transition-colors"
          aria-label="Notifications"
        >
          <Bell size={16} />
          <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#E67E22]" />
        </Link>

        <div className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-[#f8faf9] transition-colors">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#227736] to-[#28a745] flex items-center justify-center text-white text-xs font-bold shrink-0">
            {initials}
          </div>
          <div className="hidden md:block min-w-0">
            <p className="text-xs font-bold text-[#0f1d17] truncate max-w-[120px]">
              {user?.name || "Guest"}
            </p>
            <p className="text-[10px] text-[#5a6e63] truncate max-w-[120px]">
              {user?.email || ""}
            </p>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="w-9 h-9 rounded-lg border border-[#e2ebe6] flex items-center justify-center text-[#dc3545] hover:bg-[#fdeaea] hover:border-[#f5c2c7] transition-colors"
          aria-label="Logout"
        >
          <LogOut size={15} />
        </button>
      </div>
    </header>
  );
}