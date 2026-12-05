"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Settings, Lock, Bell, Save, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { motion } from "framer-motion";
import { getApiUrl } from "@/lib/api";

const API_URL = getApiUrl();

export default function AdminSettingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess(false);

    if (!newPassword) {
      setError("Please enter a new password.");
      return;
    }
    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem("token") || sessionStorage.getItem("token");
      if (!token) throw new Error("Authentication token missing. Please login again.");

      const res = await fetch(`${API_URL}/api/users/me`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ password: newPassword }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || "Failed to update password.");
      }

      setSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-10">
      {/* Header */}
      <div className="flex items-center gap-3 pb-5 border-b border-[#e2ebe6]">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#227736] to-[#28a745] flex items-center justify-center text-white shadow-lg">
          <Settings size={20} />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold text-[#0f1d17] tracking-tight">Settings</h1>
          <p className="text-sm text-[#5a6e63]">Manage your account preferences.</p>
        </div>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-[2rem] border border-[#e2ebe6] shadow-sm p-8">
        
        {/* Success Message */}
        {success && (
          <div className="flex items-center gap-2 p-3 mb-4 rounded-xl bg-[#eaf6ee] border border-[#c8e6d1] text-[#227736] text-sm font-bold">
            <CheckCircle2 size={16} /> Settings saved successfully!
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="flex items-center gap-2 p-3 mb-4 rounded-xl bg-[#fdeaea] border border-[#f5c2c7] text-[#dc3545] text-sm font-bold">
            <AlertCircle size={16} /> {error}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-6">
          
          {/* Security Section */}
          <div>
            <h3 className="text-lg font-bold text-[#0f1d17] flex items-center gap-2 mb-4">
              <Lock size={18} className="text-[#E67E22]" /> Security
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#0f1d17] mb-2">Current Password</label>
                <input 
                  type="password" 
                  placeholder="••••••••" 
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-4 py-3 text-sm rounded-xl bg-[#f8faf9] border border-[#e2ebe6] focus:border-[#227736] outline-none transition-all" 
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0f1d17] mb-2">New Password *</label>
                <input 
                  type="password" 
                  placeholder="••••••••" 
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  className="w-full px-4 py-3 text-sm rounded-xl bg-[#f8faf9] border border-[#e2ebe6] focus:border-[#227736] outline-none transition-all" 
                />
              </div>
            </div>
          </div>

          {/* Preferences */}
          <div className="pt-6 border-t border-[#e2ebe6]">
            <h3 className="text-lg font-bold text-[#0f1d17] flex items-center gap-2 mb-4">
              <Bell size={18} className="text-[#227736]" /> Notifications
            </h3>
            <label className="flex items-center gap-3 p-4 rounded-xl border border-[#e2ebe6] bg-[#f8faf9] cursor-pointer hover:border-[#227736]/40 transition-all">
              <input type="checkbox" defaultChecked className="w-4 h-4 accent-[#227736]" />
              <span className="text-sm font-bold text-[#0f1d17]">Email Notifications for New Complaints</span>
            </label>
          </div>

          {/* Save Button */}
          <div className="pt-6 border-t border-[#e2ebe6] flex justify-end items-center gap-3">
            <button 
              type="submit" 
              disabled={loading} 
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#227736] text-white text-sm font-bold shadow-md hover:bg-[#1c6430] transition-colors disabled:opacity-60"
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              Save Changes
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}