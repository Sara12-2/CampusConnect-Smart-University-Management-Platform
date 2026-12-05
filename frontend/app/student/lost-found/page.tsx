"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link"; // ✅ Link import kiya
import {
  Search, Plus, MapPin, Calendar, ArrowRight,
  X, Loader2, AlertCircle, Upload, Image as ImageIcon,
  CheckCircle2, ChevronDown, Trash2, ShieldAlert
} from "lucide-react";
import { formatDate, cn } from "@/lib/utils";
import { getApiUrl } from "@/lib/api";

const API_URL = getApiUrl();

interface LostFoundItem {
  id: number;
  title: string;
  description: string;
  type: "lost" | "found";
  location: string;
  status: "open" | "claimed" | "returned";
  imageUrl: string | null;
  reporterId: number;
  createdAt: string;
}

export default function LostFoundPage() {
  const [items, setItems] = useState<LostFoundItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "lost" | "found">("all");
  
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    type: "lost" as "lost" | "found",
    location: "",
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [deleteTarget, setDeleteTarget] = useState<LostFoundItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [currentUser, setCurrentUser] = useState<{ id: number; role: string } | null>(null);
  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        setCurrentUser({ id: Number(user.id), role: user.role || "student" });
      } catch {}
    }
  }, []);

  const [isTypeOpen, setIsTypeOpen] = useState(false);
  const typeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (typeRef.current && !typeRef.current.contains(event.target as Node)) setIsTypeOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchItems = async () => {
    try {
      const token = localStorage.getItem("token") || sessionStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/lost-found`, {
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      });
      if (!res.ok) throw new Error("Failed to load items");
      const data = await res.json();
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setSubmitError("Image size must be less than 5MB");
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setSubmitError("");
  };

  const uploadImage = async (): Promise<string | null> => {
    if (!imageFile) return null;
    setUploading(true);
    try {
      const token = localStorage.getItem("token") || sessionStorage.getItem("token");
      const formData = new FormData();
      formData.append("file", imageFile);

      const res = await fetch(`${API_URL}/api/uploads/lost-found`, {
        method: "POST",
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: formData,
      });

      if (!res.ok) throw new Error("Failed to upload image");
      const data = await res.json();
      return data.url;
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : "Image upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError("");

    try {
      const token = localStorage.getItem("token") || sessionStorage.getItem("token");
      if (!token) throw new Error("You must be logged in.");

      let uploadedImageUrl = null;
      if (imageFile) uploadedImageUrl = await uploadImage();

      const res = await fetch(`${API_URL}/api/lost-found`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          title: formData.title,
          description: formData.description,
          type: formData.type,
          location: formData.location,
          imageUrl: uploadedImageUrl,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Failed to submit item");
      }

      setOpen(false);
      resetForm();
      fetchItems();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const token = localStorage.getItem("token") || sessionStorage.getItem("token");
      
      if (!deleteTarget.id) throw new Error("Invalid item ID");

      const res = await fetch(`${API_URL}/api/lost-found/${deleteTarget.id}`, {
        method: "DELETE",
        headers: { 
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}) 
        },
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Failed to delete item");
      }

      setItems((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete item");
    } finally {
      setDeleting(false);
    }
  };

  const resetForm = () => {
    setFormData({ title: "", description: "", type: "lost", location: "" });
    setImageFile(null);
    setImagePreview(null);
    setSubmitError("");
  };

  const canDeleteItem = (item: LostFoundItem) => {
    if (!currentUser) return false;
    return String(currentUser.id) === String(item.reporterId);
  };

  const filtered = items.filter((item) => {
    const matchSearch = !search || 
      item.title.toLowerCase().includes(search.toLowerCase()) || 
      item.location.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === "all" || item.type === filter;
    return matchSearch && matchFilter;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* HEADER */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative rounded-3xl bg-gradient-to-br from-[#227736] to-[#1c6430] p-6 text-white">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-extrabold">Lost & Found</h1>
            <p className="text-sm text-white/70 mt-1">Report or find lost items on campus</p>
          </div>
          <button onClick={() => setOpen(true)} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#227736] text-sm font-bold hover:bg-[#eaf6ee] transition-colors">
            <Plus size={16} /> Report Item
          </button>
        </div>
      </motion.div>

      {/* FILTERS */}
      <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center bg-white p-3 rounded-2xl border border-[#e2ebe6]">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5a6e63]" size={16} />
          <input 
            type="text" 
            placeholder="Search by item name or location..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-[#f8faf9] border border-[#e2ebe6] focus:border-[#227736] outline-none" 
          />
        </div>
        <div className="flex bg-[#f8faf9] p-1 rounded-xl border border-[#e2ebe6] shrink-0">
          {[
            { id: "all", label: "All Items", icon: ImageIcon },
            { id: "lost", label: "Lost", icon: Search },
            { id: "found", label: "Found", icon: CheckCircle2 }
          ].map(tab => (
            <button 
              key={tab.id}
              onClick={() => setFilter(tab.id as any)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all",
                filter === tab.id ? "bg-[#227736] text-white shadow-md" : "text-[#5a6e63] hover:text-[#227736]"
              )}
            >
              <tab.icon size={13} /> {tab.label}
              <span className="bg-white/20 px-1.5 rounded-full text-[9px]">{items.filter(i => tab.id === 'all' || i.type === tab.id).length}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ITEMS GRID */}
      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#227736]" size={40} /></div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-[#e2ebe6]">
          <Search className="mx-auto text-[#5a6e63]/30 mb-4" size={40} />
          <h3 className="font-bold text-[#0f1d17]">No items found</h3>
          <p className="text-sm text-[#5a6e63]">Try changing your search or filter.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map(item => (
            <motion.div 
              key={item.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="group relative bg-white rounded-2xl border-2 border-[#e2ebe6] hover:border-[#227736]/40 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col"
            >
              {canDeleteItem(item) && (
                <button 
                  onClick={() => setDeleteTarget(item)}
                  className="absolute top-3 right-3 z-20 w-8 h-8 rounded-lg bg-white/90 backdrop-blur-sm text-[#dc3545] hover:bg-[#dc3545] hover:text-white transition-all shadow-md flex items-center justify-center opacity-0 group-hover:opacity-100"
                  title="Delete item"
                >
                  <Trash2 size={14} />
                </button>
              )}

              <div className="relative h-40 bg-gradient-to-br from-[#f8faf9] to-[#e2ebe6] flex items-center justify-center overflow-hidden">
                {item.imageUrl ? (
                  <img src={`${API_URL}${item.imageUrl}`} alt={item.title} className="w-full h-full object-cover" />
                ) : (
                  <ImageIcon size={40} className="text-[#5a6e63]/30" />
                )}
                <div className="absolute top-3 left-3 flex gap-2">
                  <span className={cn(
                    "text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md",
                    item.type === "lost" ? "bg-[#E67E22] text-white" : "bg-[#227736] text-white"
                  )}>
                    {item.type}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-white/90 text-[#5a6e63]">
                    {item.status}
                  </span>
                </div>
              </div>

              <div className="p-4 flex flex-col flex-1">
                <h3 className="font-bold text-[#0f1d17] truncate">{item.title}</h3>
                <p className="text-xs text-[#5a6e63] line-clamp-2 mt-1">{item.description}</p>
                
                <div className="flex items-center gap-1.5 text-[11px] text-[#5a6e63] mt-3">
                  <MapPin size={11} className="text-[#E67E22]" /> {item.location}
                </div>

                <div className="mt-auto pt-3 border-t border-[#e2ebe6] flex items-center justify-between">
                  <span className="text-[10px] text-[#5a6e63] flex items-center gap-1">
                    <Calendar size={10} /> {formatDate(item.createdAt)}
                  </span>
                  
                  {/* ✅ FIX: Arrow button ab clickable Link hai */}
                  <Link 
                    href={`/student/lost-found/${item.id}`}
                    className="w-7 h-7 rounded-lg bg-[#eaf6ee] text-[#227736] flex items-center justify-center hover:bg-[#227736] hover:text-white transition-colors"
                  >
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* REPORT MODAL */}
      <AnimatePresence>
        {open && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => !submitting && setOpen(false)}
          >
            <motion.div 
              initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl w-full max-w-md max-h-[95vh] flex flex-col shadow-2xl overflow-hidden"
            >
              <div className="bg-gradient-to-br from-[#227736] to-[#1c6430] px-5 py-4 text-white flex justify-between items-center shrink-0">
                <div>
                  <h2 className="text-lg font-bold">Report an Item</h2>
                  <p className="text-xs text-white/70">Help reunite lost items with their owners</p>
                </div>
                <button onClick={() => setOpen(false)} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors">
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-3 custom-scrollbar-none">
                {submitError && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-[#fdeaea] text-[#dc3545] border border-[#f5c2c7]">
                    <AlertCircle size={16} /> <p className="text-xs font-bold">{submitError}</p>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-[#0f1d17] mb-1.5">Item Photo (Optional)</label>
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className={cn(
                      "relative border-2 border-dashed rounded-xl p-3 flex flex-col items-center justify-center cursor-pointer transition-colors h-24", 
                      imagePreview ? "border-[#227736] bg-[#f8faf9]" : "border-[#e2ebe6] hover:border-[#227736]/50 hover:bg-[#f8faf9]"
                    )}
                  >
                    {imagePreview ? (
                      <div className="relative w-full h-full">
                        <img src={imagePreview} alt="Preview" className="w-full h-full object-contain rounded-lg" />
                        <button 
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setImageFile(null); setImagePreview(null); }}
                          className="absolute -top-1 -right-1 p-1 bg-white rounded-full shadow-md text-[#dc3545] hover:bg-[#fdeaea]"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-[#eaf6ee] flex items-center justify-center">
                          <Upload size={14} className="text-[#227736]" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-[#0f1d17]">Click to upload</p>
                          <p className="text-[9px] text-[#5a6e63]">JPG, PNG (max 5MB)</p>
                        </div>
                      </div>
                    )}
                    <input type="file" ref={fileInputRef} accept="image/*" onChange={handleImageChange} className="hidden" />
                  </div>
                </div>

                <div className="relative" ref={typeRef}>
                  <label className="block text-xs font-bold text-[#0f1d17] mb-1.5">Type</label>
                  <button
                    type="button"
                    onClick={() => setIsTypeOpen(!isTypeOpen)}
                    className="w-full flex items-center justify-between px-3 py-2 text-sm rounded-xl bg-[#f8faf9] border border-[#e2ebe6] focus:border-[#227736] outline-none"
                  >
                    <span className="capitalize text-[#0f1d17]">{formData.type}</span>
                    <ChevronDown size={14} className={cn("text-[#5a6e63] transition-transform", isTypeOpen && "rotate-180")} />
                  </button>
                  <AnimatePresence>
                    {isTypeOpen && (
                      <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} className="absolute z-30 w-full mt-1 bg-white border border-[#e2ebe6] rounded-xl shadow-xl overflow-hidden">
                        <ul className="py-1">
                          {[
                            { value: "lost", label: "Lost Item" },
                            { value: "found", label: "Found Item" }
                          ].map((t) => (
                            <li key={t.value} onClick={() => { setFormData({ ...formData, type: t.value as any }); setIsTypeOpen(false); }} className={cn("px-3 py-2 text-sm cursor-pointer transition-colors flex items-center justify-between", formData.type === t.value ? "bg-[#eaf6ee] text-[#227736] font-bold" : "text-[#0f1d17] hover:bg-[#eaf6ee] hover:text-[#227736]")}>
                              {t.label}
                              {formData.type === t.value && <CheckCircle2 size={14} className="text-[#227736]" />}
                            </li>
                          ))}
                        </ul>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#0f1d17] mb-1.5">Item Name</label>
                    <input type="text" required value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} placeholder="Black Wallet" className="w-full px-3 py-2 text-sm rounded-xl border border-[#e2ebe6] focus:border-[#227736] outline-none bg-[#f8faf9]" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#0f1d17] mb-1.5">Location</label>
                    <input type="text" required value={formData.location} onChange={(e) => setFormData({...formData, location: e.target.value})} placeholder="Cafeteria" className="w-full px-3 py-2 text-sm rounded-xl border border-[#e2ebe6] focus:border-[#227736] outline-none bg-[#f8faf9]" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0f1d17] mb-1.5">Description</label>
                  <textarea required rows={2} value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} placeholder="Add details like color, brand..." className="w-full px-3 py-2 text-sm rounded-xl border border-[#e2ebe6] focus:border-[#227736] outline-none resize-none bg-[#f8faf9]" />
                </div>
              </form>

              <div className="p-4 border-t border-[#e2ebe6] bg-white shrink-0">
                <button 
                  onClick={handleSubmit} 
                  disabled={submitting || uploading} 
                  className="w-full py-2.5 rounded-xl bg-[#227736] text-white text-sm font-bold shadow-md hover:bg-[#1c6430] disabled:opacity-60 flex justify-center items-center gap-2 transition-all"
                >
                  {submitting || uploading ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                  {uploading ? "Uploading Image..." : submitting ? "Submitting..." : "Submit Item"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* DELETE CONFIRMATION MODAL */}
      <AnimatePresence>
        {deleteTarget && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => !deleting && setDeleteTarget(null)}
          >
            <motion.div 
              initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl p-6 text-center"
            >
              <div className="w-16 h-16 mx-auto rounded-full bg-[#fdeaea] text-[#dc3545] flex items-center justify-center mb-4">
                <ShieldAlert size={28} />
              </div>
              <h2 className="text-xl font-black text-[#0f1d17] mb-2">Delete Item?</h2>
              <p className="text-sm text-[#5a6e63] mb-6">
                Are you sure you want to delete <strong>{deleteTarget.title}</strong>? This action cannot be undone.
              </p>
              
              <div className="flex gap-3">
                <button 
                  onClick={() => setDeleteTarget(null)}
                  disabled={deleting}
                  className="flex-1 py-2.5 rounded-xl border-2 border-[#e2ebe6] font-bold text-[#5a6e63] hover:bg-[#f8faf9] transition-colors disabled:opacity-60"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleDelete}
                  disabled={deleting}
                  className="flex-1 py-2.5 rounded-xl bg-[#dc3545] text-white font-bold shadow-lg shadow-[#dc3545]/30 hover:bg-[#b02a37] transition-all disabled:opacity-60 flex justify-center items-center gap-2"
                >
                  {deleting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                  {deleting ? "Deleting..." : "Delete"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}