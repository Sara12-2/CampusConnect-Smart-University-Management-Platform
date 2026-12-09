"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, MapPin, Calendar, User, X, FileCheck,
  Loader2, AlertCircle, Image as ImageIcon, ShieldCheck, CheckCircle2
} from "lucide-react";
import Button from "@/components/ui/Button";
import Textarea from "@/components/ui/Textarea";
import EmptyState from "@/components/ui/EmptyState";
import { formatDate } from "@/lib/utils";
import { getApiUrl } from "@/lib/api";
import type { LostFoundItem } from "@/types";

const API_URL = getApiUrl();

export default function ItemDetail() {
  const params = useParams();
  const itemId = params?.id as string | undefined;

  const [item, setItem] = useState<LostFoundItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [claimOpen, setClaimOpen] = useState(false);
  const [claimMessage, setClaimMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  
  // AI Result ke liye state
  const [claimResult, setClaimResult] = useState<{ success: boolean, message: string } | null>(null);

  const [imageError, setImageError] = useState(false);

  const fetchItem = useCallback(async () => {
    if (!itemId) {
      setError("Invalid item ID.");
      setLoading(false);
      return;
    }
    try {
      const res = await fetch(`${API_URL}/api/lost-found/${itemId}`);
      if (!res.ok) throw new Error("Item not found.");
      const data: unknown = await res.json();
      setItem(data as LostFoundItem);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to load item.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [itemId]);

  useEffect(() => {
    void fetchItem();
  }, [fetchItem]);

  const buildImageUrl = (url?: string | null): string => {
    if (!url) return "";
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    if (url.startsWith("/")) return `${API_URL}${url}`;
    return `${API_URL}/${url}`;
  };

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");

    if (claimMessage.trim().length < 5) {
      setSubmitError("Proof must be at least 5 characters long.");
      return;
    }

    setSubmitting(true);
    try {
      const token = localStorage.getItem("token") || sessionStorage.getItem("token");
      if (!token) throw new Error("You must be logged in to claim an item.");
      if (!item) throw new Error("Item not loaded.");

      // ✅ UPDATED API: AI Claim Verification API call
      const res = await fetch(`${API_URL}/api/lost-found/${item.id}/claim`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          claim_description: claimMessage.trim(),
        }),
      });

      if (!res.ok) {
        const errData: unknown = await res.json().catch(() => ({}));
        let msg = "Failed to submit claim.";
        if (errData && typeof errData === "object" && "detail" in errData) {
          const detail = (errData as { detail: unknown }).detail;
          if (typeof detail === "string") msg = detail;
          else if (Array.isArray(detail) && detail[0]?.msg) msg = String(detail[0].msg);
        }
        throw new Error(msg);
      }

      const data = await res.json();
      
      // AI ka result set karein
      setClaimResult({
        success: data.ai_approved,
        message: data.ai_approved 
          ? " Claim Approved! An email has been sent. Please bring your ID card to collect your item." 
          : " Your claim was rejected by AI. Please provide more specific details (e.g., hidden marks, what's inside) to prove it's yours. You can try again."
      });

      setClaimOpen(false);
      setClaimMessage("");
      
      // Agar approve hua to item ka status update karein
      if (data.ai_approved) {
        setItem(prev => prev ? { ...prev, status: "claimed" } : null);
      }

    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Something went wrong.";
      setSubmitError(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="animate-spin text-[#227736]" size={40} />
      </div>
    );
  }

  if (error || !item) {
    return (
      <div>
        <EmptyState title={error || "Item not found"} />
        <div className="text-center mt-4">
          <Link href="/student/lost-found" className="text-[#E67E22] font-semibold hover:underline">
            ← Back to Lost & Found
          </Link>
        </div>
      </div>
    );
  }

  const imageSrc = buildImageUrl(item.imageUrl);
  const showImage = imageSrc && !imageError;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-3xl mx-auto space-y-6">
      <Link href="/student/lost-found" className="inline-flex items-center gap-2 text-sm text-[#5a6e63] hover:text-[#E67E22] font-semibold transition-colors">
        <ArrowLeft size={16} /> Back
      </Link>

      <div className="bg-white rounded-3xl border border-[#e2ebe6] overflow-hidden shadow-sm">
        {/* IMAGE BANNER */}
        <div className="relative h-64 bg-gray-100 flex items-center justify-center overflow-hidden">
          {showImage ? (
            <img src={imageSrc} alt={item.title} className="w-full h-full object-cover" onError={() => setImageError(true)} />
          ) : (
            <div className={`w-full h-full flex flex-col items-center justify-center text-white ${item.type === "lost" ? "bg-gradient-to-br from-[#E67E22] to-[#D35400]" : "bg-gradient-to-br from-[#227736] to-[#28a745]"}`}>
              <div className="w-20 h-20 mx-auto rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center mb-3">
                <ImageIcon size={36} />
              </div>
              <p className="text-sm opacity-90 uppercase font-bold tracking-wider">No Image Provided</p>
            </div>
          )}
          <div className="absolute top-4 left-4">
            <span className={`px-3 py-1 rounded-lg text-xs font-bold text-white uppercase tracking-wider ${item.type === "lost" ? "bg-[#E67E22]" : "bg-[#227736]"}`}>
              {item.type}
            </span>
          </div>
        </div>

        {/* DETAILS */}
        <div className="p-8">
          <h1 className="text-3xl font-extrabold text-[#0f1d17] mt-1">{item.title}</h1>
          <p className="text-[#5a6e63] mt-3 leading-relaxed text-sm">{item.description}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6 text-sm">
            <div className="flex items-center gap-2 text-[#5a6e63]">
              <MapPin size={15} className="text-[#E67E22]" /> {item.location || "N/A"}
            </div>
            <div className="flex items-center gap-2 text-[#5a6e63]">
              <Calendar size={15} className="text-[#E67E22]" /> {formatDate(item.createdAt)}
            </div>
            <div className="flex items-center gap-2 text-[#5a6e63]">
              <User size={15} className="text-[#E67E22]" /> Reported by User #{item.reporterId}
            </div>
          </div>

          {item.type === "found" && item.status === "open" && (
            <div className="mt-8 pt-6 border-t border-[#e2ebe6]">
              <Button onClick={() => setClaimOpen(true)} variant="secondary" size="lg" className="w-full sm:w-auto">
                <FileCheck size={16} /> Claim This Item
              </Button>
            </div>
          )}

          {/* AI CLAIM RESULT MESSAGE (If submitted) */}
          {claimResult && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`mt-5 p-4 border rounded-xl text-sm font-semibold flex items-start gap-3 ${
                claimResult.success 
                  ? "bg-[#eaf6ee] border-[#c8e6d1] text-[#227736]" 
                  : "bg-[#fdf2e3] border-[#E67E22]/30 text-[#B45A0B]"
              }`}
            >
              {claimResult.success ? <CheckCircle2 size={20} className="shrink-0" /> : <ShieldCheck size={20} className="shrink-0" />}
              <p>{claimResult.message}</p>
            </motion.div>
          )}
          
          {/* Agar status claimed hai lekin claimResult nahi hai (Page refresh) */}
          {!claimResult && item.status === "claimed" && (
             <div className="mt-5 p-4 bg-[#f8faf9] border border-[#e2ebe6] rounded-xl text-sm font-semibold text-[#5a6e63] flex items-center gap-2">
                <ShieldCheck size={18} className="text-[#227736]" /> This item has already been claimed.
             </div>
          )}
        </div>
      </div>

      {/* CLAIM MODAL */}
      <AnimatePresence>
        {claimOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => !submitting && setClaimOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl"
            >
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-xl font-bold text-[#0f1d17]">Submit Claim</h2>
                <button onClick={() => !submitting && setClaimOpen(false)} className="p-2 rounded-lg hover:bg-[#f8faf9] text-[#5a6e63] transition-colors">
                  <X size={18} />
                </button>
              </div>

              <div className="mb-4 p-3 bg-[#eaf6ee] rounded-xl border border-[#c8e6d1] flex items-start gap-2">
                 <ShieldCheck size={16} className="text-[#227736] shrink-0 mt-0.5" />
                 <p className="text-xs text-[#227736] font-medium">
                   Our AI system will verify your claim based on the details you provide. Be specific!
                 </p>
              </div>

              {submitError && (
                <div className="flex items-center gap-2 p-3 mb-4 rounded-lg bg-[#fdeaea] border border-[#f5c2c7] text-[#dc3545]">
                  <AlertCircle size={16} className="shrink-0" />
                  <p className="text-xs font-semibold">{submitError}</p>
                </div>
              )}

              <form onSubmit={handleClaimSubmit} className="space-y-4" noValidate>
                <Textarea
                  label="Proof / Description"
                  rows={4}
                  placeholder="Describe unique details about the item only you would know..."
                  value={claimMessage}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => {
                    setClaimMessage(e.target.value);
                    if (submitError) setSubmitError("");
                  }}
                  disabled={submitting}
                />
                <p className="text-[11px] text-[#5a6e63]">
                  Minimum 5 characters required. Include hidden marks, color, or contents.
                </p>

                <div className="flex gap-3 pt-2">
                  <Button type="button" variant="ghost" onClick={() => setClaimOpen(false)} disabled={submitting} className="flex-1">
                    Cancel
                  </Button>
                  <Button type="submit" variant="secondary" disabled={submitting || claimMessage.trim().length < 5} className="flex-1">
                    {submitting ? <Loader2 size={16} className="animate-spin mx-auto" /> : "Submit Claim"}
                  </Button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}