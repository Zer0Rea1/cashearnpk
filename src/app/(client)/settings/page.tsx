"use client";

import { useState, useEffect } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
  Users,
} from "lucide-react";

interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: string;
  referralCode?: string;
}

export default function SettingsPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Change Password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    async function loadProfile() {
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok) {
          const data = await res.json();
          setProfile(data.user || null);
        }
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, []);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (!currentPassword) {
      setErrorMessage("Current password is required.");
      return;
    }

    if (newPassword.length < 8) {
      setErrorMessage("New password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage("New passwords do not match. Please verify.");
      return;
    }

    setIsUpdating(true);

    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMessage(data.error || "Failed to change password. Please check current password.");
        setIsUpdating(false);
        return;
      }

      setSuccessMessage("Your password has been changed successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      setErrorMessage("Network error occurred. Please try again.");
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Account &amp; Security Settings
        </h1>
        <p className="text-sm text-silver-400 mt-1">
          Manage your personal information and update your account security credentials.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Profile Overview Card */}
        <div className="p-6 rounded-2xl bg-surface border border-surface-border space-y-4 md:col-span-1">
          <div className="flex items-center gap-3 pb-4 border-b border-surface-border">
            <div className="w-12 h-12 rounded-2xl bg-gold-500/10 border border-gold-500/30 flex items-center justify-center text-gold-400 font-bold text-lg">
              {profile?.name?.charAt(0).toUpperCase() || "U"}
            </div>
            <div className="truncate">
              <h2 className="font-bold text-white text-base truncate">{profile?.name || "Member"}</h2>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-gold-500/10 text-gold-400 border border-gold-500/30">
                {profile?.role || "USER"}
              </span>
            </div>
          </div>

          <div className="space-y-3 text-xs text-silver-300">
            <div>
              <span className="text-silver-500 block text-[10px] uppercase font-bold tracking-wider">Email</span>
              <div className="flex items-center gap-2 mt-0.5 text-white font-medium truncate">
                <Mail className="w-3.5 h-3.5 text-gold-400 flex-shrink-0" />
                <span className="truncate">{profile?.email || "—"}</span>
              </div>
            </div>

            <div>
              <span className="text-silver-500 block text-[10px] uppercase font-bold tracking-wider">Phone</span>
              <div className="flex items-center gap-2 mt-0.5 text-white font-medium">
                <Phone className="w-3.5 h-3.5 text-gold-400 flex-shrink-0" />
                <span>{profile?.phone || "—"}</span>
              </div>
            </div>

            <div>
              <span className="text-silver-500 block text-[10px] uppercase font-bold tracking-wider">Referral Code</span>
              <div className="flex items-center gap-2 mt-0.5 text-gold-400 font-mono font-bold">
                <Users className="w-3.5 h-3.5 text-gold-400 flex-shrink-0" />
                <span>{profile?.referralCode || "—"}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Change Password Form Card */}
        <div className="p-6 sm:p-8 rounded-2xl bg-surface border border-surface-border space-y-6 md:col-span-2">
          <div className="flex items-center gap-2.5 pb-4 border-b border-surface-border">
            <div className="w-8 h-8 rounded-xl bg-gold-500/10 border border-gold-500/30 flex items-center justify-center text-gold-400">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Change Account Password</h2>
              <p className="text-xs text-silver-400">Update your login credentials securely with Supabase Auth.</p>
            </div>
          </div>

          {successMessage && (
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-2.5 text-emerald-400 text-xs font-semibold animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-400" />
              <span>{successMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center gap-2.5 text-red-400 text-xs animate-in fade-in">
              <ShieldCheck className="w-4 h-4 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-silver-300 mb-1.5">
                Current Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-silver-500">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-background border border-surface-border focus:border-gold-500 text-white placeholder:text-silver-500 text-xs outline-none transition-all"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-silver-300 mb-1.5">
                  New Password (Min 8 chars)
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-silver-500">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password"
                    className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-background border border-surface-border focus:border-gold-500 text-white placeholder:text-silver-500 text-xs outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-silver-500 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-silver-300 mb-1.5">
                  Confirm New Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-silver-500">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-background border border-surface-border focus:border-gold-500 text-white placeholder:text-silver-500 text-xs outline-none transition-all"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isUpdating}
                className="py-2.5 px-6 rounded-xl font-bold bg-gold-500 text-black hover:bg-gold-400 transition-colors disabled:opacity-50 shadow-[0_0_12px_rgba(245,158,11,0.25)] text-xs cursor-pointer"
              >
                {isUpdating ? "Updating Password..." : "Update Password"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
