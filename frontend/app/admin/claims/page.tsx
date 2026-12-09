"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  FileCheck, Check, X, Clock, User, ShieldCheck,
  Calendar, Inbox, CheckCircle2, XCircle,
  AlertCircle, ArrowRight, Loader2,
} from "lucide-react";
import { formatDate, cn } from "@/lib/utils";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

type ClaimStatus = "pending" | "approved" | "rejected";
type FilterType = "all" | ClaimStatus;

interface ClaimData {
  id: number;
  itemId: number;
  claimantId: number;
  message: string;
  status: ClaimStatus;
  createdAt: string;
  itemTitle?: string;
  itemLocation?: string;
}

interface Toast {
  id: number;
  type: "success" | "error";
  message: string;
}

const statusConfig: Record<
  ClaimStatus,
  { icon: typeof Clock; label: string; bg: string; text: string; border: string; }
> = {
  pending: {
    icon: Clock,
    label: "Pending",
    bg: "bg-[#fdf2e3]",
    text: "text-[#B45A0B]",
    border: "border-[#E67E22]/30",
  },
  approved: {
    icon: CheckCircle2,
    label: "Approved",
    bg: "bg-[#eaf6ee]",
    text: "text-[#227736]",
    border: "border-[#c8e6d1]",
  },
  rejected: {
    icon: XCircle,
    label: "Rejected",
    bg: "bg-[#fdeaea]",
    text: "text-[#dc3545]",
    border: "border-[#f5c2c7]",
  },
};

const filterTabs: { id: FilterType; label: string; icon: typeof Clock }[] = [
  { id: "all", label: "All", icon: Inbox },
  { id: "approved", label: "Approved", icon: CheckCircle2 },
  { id: "rejected", label: "Rejected", icon: XCircle },
];

export default function AdminClaims() {
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();
  
  const [claims, setClaims] = useState<ClaimData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");

  useEffect(() => {
    const fetchClaims = async () => {
      try {
        const token = localStorage.getItem("token") || sessionStorage.getItem("token");
        if (!token) {
          router.push("/login");
          return;
        }

        //  1. Saare lost-found items fetch karein
        const res = await fetch(`${API_URL}/api/lost-found`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.status === 401) {
          localStorage.removeItem("token");
          router.push("/login");
          return;
        }

        if (!res.ok) throw new Error("Failed to fetch items");
        
        const data = await res.json();
        
        //  2. Sirf un items ko filter karein jo CLAIMED hain
        const claimedItems = data.filter((item: any) => item.status === "claimed" || item.claim_description);
        
        //  3. Unko Admin ke format mein convert karein
        const formattedClaims: ClaimData[] = claimedItems.map((item: any) => ({
          id: item.id,
          itemId: item.id,
          claimantId: item.claimantId || 0, 
          message: item.claim_description || "AI Approved Claim",
          status: "approved", // AI ne approve kiya hai isliye approved
          createdAt: item.updatedAt || item.createdAt,
          itemTitle: item.title,
          itemLocation: item.location
        }));

        setClaims(formattedClaims);
      } catch (err) {
        setError("Failed to load claims. Please refresh the page.");
      } finally {
        setLoading(false);
      }
    };
    fetchClaims();
  }, [router]);

  const filteredClaims = claims.filter((c) => filter === "all" || c.status === filter);

  const stats = [
    { id: "all" as FilterType, label: "Total Claims", value: claims.length, accent: false },
    { id: "approved" as FilterType, label: "Approved", value: claims.filter((c) => c.status === "approved").length, accent: false },
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8faf9]">
        <Loader2 size={32} className="animate-spin text-[#227736]" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-10">
      {/* HEADER */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="pb-6 border-b border-[#e2ebe6]">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#eaf6ee] border border-[#c8e6d1] mb-3">
          <ShieldCheck size={14} className="text-[#227736]" />
          <span className="text-[10px] font-bold tracking-[0.15em] uppercase text-[#227736]">Verified Claims</span>
        </div>
        <h1 className="text-3xl md:text-4xl font-extrabold text-[#0f1d17]">Manage Claims</h1>
        <p className="text-sm text-[#5a6e63] mt-2">View items approved by the AI system. Students have been emailed pickup instructions.</p>
      </motion.div>

      {/* STATS */}
      <div className="grid grid-cols-2 lg:grid-cols-2 gap-4">
        {stats.map((s) => (
          <motion.button key={s.id} onClick={() => setFilter(s.id)} className={cn("text-left bg-white rounded-2xl border p-5 transition-all", filter === s.id ? "border-[#227736] shadow-sm" : "border-[#e2ebe6]")}>
            <p className="text-[11px] text-[#5a6e63] font-bold uppercase mb-1">{s.label}</p>
            <p className="text-3xl font-extrabold text-[#227736]">{s.value}</p>
          </motion.button>
        ))}
      </div>

      {/* CLAIMS LIST */}
      {filteredClaims.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-[#e2ebe6]">
          <Inbox size={40} className="mx-auto text-[#5a6e63]/30 mb-4" />
          <h3 className="font-bold text-[#0f1d17]">No claims found</h3>
          <p className="text-sm text-[#5a6e63] mt-1">No items have been claimed yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence mode="popLayout">
            {filteredClaims.map((c, i) => {
              const cfg = statusConfig[c.status] || statusConfig.approved;
              const StatusIcon = cfg.icon;

              return (
                <motion.div key={c.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }} className="bg-white rounded-2xl border border-[#e2ebe6] p-5 flex flex-col lg:flex-row lg:items-center gap-5">
                  
                  {/* Item Info */}
                  <div className="flex items-center gap-4 lg:w-1/3 shrink-0">
                    <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center border", cfg.bg, cfg.border, cfg.text)}>
                      <FileCheck size={18} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-[#0f1d17] text-sm truncate">{c.itemTitle || `Item #${c.itemId}`}</h3>
                      <p className="text-[11px] text-[#5a6e63] mt-0.5 flex items-center gap-1"><User size={10} /> Location: {c.itemLocation || "N/A"}</p>
                    </div>
                  </div>

                  {/* AI Proof */}
                  <div className="flex-1 px-4 py-2.5 rounded-lg bg-[#f8faf9] border border-[#e2ebe6] flex items-start gap-2">
                    <AlertCircle size={13} className="text-[#E67E22] mt-0.5 shrink-0" />
                    <p className="text-[11px] text-[#5a6e63] line-clamp-2">{c.message || "No proof provided."}</p>
                  </div>

                  {/* Date & Status */}
                  <div className="flex items-center justify-between lg:justify-end gap-4 shrink-0">
                    <span className="text-[11px] text-[#5a6e63] flex items-center gap-1.5"><Calendar size={11} /> {formatDate(c.createdAt)}</span>
                    <span className={cn("inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-md border uppercase", cfg.bg, cfg.text, cfg.border)}>
                      <StatusIcon size={11} /> {cfg.label}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}