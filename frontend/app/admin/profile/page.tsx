"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { 
  User as UserIcon, Mail, Shield, Calendar, 
  Phone, Building2, BookOpen, Lock, Save, Loader2, 
  CheckCircle2, AlertCircle, Edit2, X
} from "lucide-react";
import { getApiUrl } from "@/lib/api";
import { cn } from "@/lib/utils";

const API_URL = getApiUrl();

export default function AdminProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  
  // Edit Form States
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", department: "", semester: "" });
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Password Change States
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwords, setPasswords] = useState({ current: "", new: "" });
  const [passLoading, setPassLoading] = useState(false);

  useEffect(() => {
    const str = localStorage.getItem("user");
    if (str) {
      const parsed = JSON.parse(str);
      setUser(parsed);
      setForm({
        name: parsed.name || "",
        phone: parsed.phone || "",
        department: parsed.department || "",
        semester: parsed.semester ? String(parsed.semester) : "",
      });
    }
  }, []);

  const showToast = (type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const token = localStorage.getItem("token") || sessionStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/users/me`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: form.name,
          phone: form.phone || null,
          department: form.department || null,
          semester: form.semester ? Number(form.semester) : null,
        }),
      });

      if (!res.ok) throw new Error("Failed to update profile");
      
      const updatedUser = await res.json();
      setUser(updatedUser);
      localStorage.setItem("user", JSON.stringify(updatedUser));
      showToast("success", "Profile updated successfully!");
      setIsEditing(false);
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Failed to update");
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwords.new.length < 6) {
      showToast("error", "Password must be at least 6 characters");
      return;
    }
    setPassLoading(true);
    try {
      const token = localStorage.getItem("token") || sessionStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/users/me`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ password: passwords.new }),
      });

      if (!res.ok) throw new Error("Failed to change password");
      
      showToast("success", "Password changed successfully!");
      setPasswords({ current: "", new: "" });
      setIsChangingPassword(false);
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Failed to change password");
    } finally {
      setPassLoading(false);
    }
  };

  if (!user) return null;

  const initials = user?.name
    ? user.name.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2)
    : "AU";

  // Calculate profile completeness
  const fields = [user.name, user.email, user.phone, user.department, user.semester];
  const filledFields = fields.filter(Boolean).length;
  const completeness = Math.round((filledFields / fields.length) * 100);

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-10">
      
      {/* TOAST */}
      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={cn("fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-lg font-bold text-sm flex items-center gap-2 border", toast.type === "success" ? "bg-[#eaf6ee] border-[#c8e6d1] text-[#227736]" : "bg-[#fdeaea] border-[#f5c2c7] text-[#dc3545]")}>
            {toast.type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#e2ebe6]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#227736] to-[#28a745] flex items-center justify-center text-white shadow-lg">
            <UserIcon size={20} />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[#0f1d17] tracking-tight">My Profile</h1>
            <p className="text-sm text-[#5a6e63]">View and manage your personal information.</p>
          </div>
        </div>
        <button onClick={() => setIsEditing(!isEditing)} className={cn("inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold shadow-md transition-all", isEditing ? "bg-white border-2 border-[#e2ebe6] text-[#5a6e63]" : "bg-[#227736] text-white hover:bg-[#1c6430]")}>
          {isEditing ? <><X size={16} /> Cancel</> : <><Edit2 size={16} /> Edit Profile</>}
        </button>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        
        {/* LEFT: Profile Card */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="md:col-span-1 bg-white rounded-[2rem] border border-[#e2ebe6] shadow-sm overflow-hidden">
          <div className="h-24 bg-gradient-to-r from-[#165127] via-[#1c6430] to-[#227736] relative">
            <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)", backgroundSize: "20px 20px" }} />
          </div>
          <div className="px-6 pb-6">
            <div className="relative -mt-12 mb-4 flex justify-center">
              <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-[#227736] to-[#28a745] text-white flex items-center justify-center text-3xl font-black shadow-xl border-4 border-white">
                {initials}
              </div>
            </div>
            <h2 className="text-xl font-black text-[#0f1d17] text-center truncate">{user.name}</h2>
            <p className="text-xs text-[#5a6e63] text-center mt-1 truncate flex items-center justify-center gap-1.5"><Mail size={12} /> {user.email}</p>
            
            <div className="flex justify-center mt-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#eaf6ee] text-[#227736] text-[10px] font-bold uppercase tracking-wider border border-[#c8e6d1]">
                <Shield size={12} /> {user.role}
              </span>
            </div>

            {/* Profile Completeness */}
            <div className="mt-6 pt-6 border-t border-[#e2ebe6]">
              <div className="flex justify-between items-center mb-2">
                <span className="text-[10px] font-bold text-[#5a6e63] uppercase tracking-wider">Profile Completeness</span>
                <span className="text-xs font-black text-[#227736]">{completeness}%</span>
              </div>
              <div className="h-2 rounded-full bg-[#e2ebe6] overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }} animate={{ width: `${completeness}%` }} transition={{ duration: 1, ease: "easeOut" }}
                  className="h-full rounded-full bg-gradient-to-r from-[#227736] to-[#28a745]" 
                />
              </div>
            </div>
          </div>
        </motion.div>

        {/* RIGHT: Details / Edit Form */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="md:col-span-2 space-y-6">
          
          {/* Details / Edit Card */}
          <div className="bg-white rounded-[2rem] border border-[#e2ebe6] shadow-sm p-6 sm:p-8">
            {isEditing ? (
              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <h3 className="text-lg font-bold text-[#0f1d17] mb-4">Edit Information</h3>
                
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#0f1d17] mb-1.5">Full Name</label>
                    <input type="text" value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} required className="w-full px-4 py-2.5 text-sm rounded-xl bg-[#f8faf9] border border-[#e2ebe6] focus:border-[#227736] outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#0f1d17] mb-1.5">Phone Number</label>
                    <input type="tel" value={form.phone} onChange={(e) => setForm({...form, phone: e.target.value})} placeholder="+92 300 1234567" className="w-full px-4 py-2.5 text-sm rounded-xl bg-[#f8faf9] border border-[#e2ebe6] focus:border-[#227736] outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#0f1d17] mb-1.5">Department</label>
                    <input type="text" value={form.department} onChange={(e) => setForm({...form, department: e.target.value})} placeholder="e.g., Computer Science" className="w-full px-4 py-2.5 text-sm rounded-xl bg-[#f8faf9] border border-[#e2ebe6] focus:border-[#227736] outline-none" />
                  </div>
                  {user.role === "student" && (
                    <div>
                      <label className="block text-xs font-bold text-[#0f1d17] mb-1.5">Semester</label>
                      <input type="number" min="1" max="8" value={form.semester} onChange={(e) => setForm({...form, semester: e.target.value})} placeholder="e.g., 1" className="w-full px-4 py-2.5 text-sm rounded-xl bg-[#f8faf9] border border-[#e2ebe6] focus:border-[#227736] outline-none" />
                    </div>
                  )}
                </div>

                <div className="flex justify-end pt-4">
                  <button type="submit" disabled={loading} className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#227736] text-white text-sm font-bold shadow-md hover:bg-[#1c6430] disabled:opacity-60">
                    {loading ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                    Save Changes
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-6">
                <h3 className="text-lg font-bold text-[#0f1d17]">Personal Information</h3>
                
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-[#f8faf9] border border-[#e2ebe6]">
                    <p className="text-[10px] font-bold text-[#5a6e63] uppercase tracking-wider mb-1 flex items-center gap-1.5"><UserIcon size={12} /> Full Name</p>
                    <p className="text-sm font-bold text-[#0f1d17]">{user.name}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#f8faf9] border border-[#e2ebe6]">
                    <p className="text-[10px] font-bold text-[#5a6e63] uppercase tracking-wider mb-1 flex items-center gap-1.5"><Mail size={12} /> Email Address</p>
                    <p className="text-sm font-bold text-[#0f1d17] truncate">{user.email}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#f8faf9] border border-[#e2ebe6]">
                    <p className="text-[10px] font-bold text-[#5a6e63] uppercase tracking-wider mb-1 flex items-center gap-1.5"><Phone size={12} /> Phone</p>
                    <p className="text-sm font-bold text-[#0f1d17]">{user.phone || "Not provided"}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#f8faf9] border border-[#e2ebe6]">
                    <p className="text-[10px] font-bold text-[#5a6e63] uppercase tracking-wider mb-1 flex items-center gap-1.5"><Building2 size={12} /> Department</p>
                    <p className="text-sm font-bold text-[#0f1d17]">{user.department || "Not provided"}</p>
                  </div>
                  {user.role === "student" && (
                    <div className="p-4 rounded-xl bg-[#f8faf9] border border-[#e2ebe6]">
                      <p className="text-[10px] font-bold text-[#5a6e63] uppercase tracking-wider mb-1 flex items-center gap-1.5"><BookOpen size={12} /> Semester</p>
                      <p className="text-sm font-bold text-[#0f1d17]">{user.semester ? `Semester ${user.semester}` : "Not provided"}</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Password Change Card */}
          <div className="bg-white rounded-[2rem] border border-[#e2ebe6] shadow-sm p-6 sm:p-8">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#fdf2e3] text-[#E67E22] flex items-center justify-center">
                  <Lock size={16} />
                </div>
                <h3 className="text-lg font-bold text-[#0f1d17]">Security</h3>
              </div>
              {!isChangingPassword && (
                <button onClick={() => setIsChangingPassword(true)} className="text-xs font-bold text-[#E67E22] hover:underline">Change Password</button>
              )}
            </div>

            <AnimatePresence>
              {isChangingPassword && (
                <motion.form 
                  initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                  onSubmit={handleChangePassword} 
                  className="space-y-4 pt-4 border-t border-[#e2ebe6] overflow-hidden"
                >
                  <div>
                    <label className="block text-xs font-bold text-[#0f1d17] mb-1.5">New Password</label>
                    <input type="password" placeholder="••••••••" value={passwords.new} onChange={(e) => setPasswords({...passwords, new: e.target.value})} required className="w-full px-4 py-2.5 text-sm rounded-xl bg-[#f8faf9] border border-[#e2ebe6] focus:border-[#E67E22] outline-none" />
                  </div>
                  <div className="flex gap-2 justify-end">
                    <button type="button" onClick={() => setIsChangingPassword(false)} className="px-4 py-2 rounded-lg text-xs font-bold text-[#5a6e63] hover:bg-[#f8faf9]">Cancel</button>
                    <button type="submit" disabled={passLoading} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#E67E22] text-white text-xs font-bold shadow-md hover:bg-[#D35400] disabled:opacity-60">
                      {passLoading ? <Loader2 size={14} className="animate-spin" /> : <Lock size={14} />}
                      Update Password
                    </button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
            {!isChangingPassword && <p className="text-xs text-[#5a6e63]">Your password is securely hashed. Click "Change Password" to update it.</p>}
          </div>

        </motion.div>
      </div>
    </div>
  );
}