"use client";

import { useEffect, useState } from "react";
import {
  Settings,
  Save,
  Plus,
  Trash2,
  Clock,
  ShieldAlert,
  CheckCircle2,
  CreditCard,
  Percent,
  Layers,
} from "lucide-react";

interface ReceivingAccount {
  bankName: string;
  accountTitle: string;
  accountNumber: string;
  instructions?: string;
}

interface SettingsState {
  minWithdrawalAmount: number;
  allowMultiplePlans: boolean;
  referralEnabled: boolean;
  referralPercent: number;
  receivingAccounts: ReceivingAccount[];
}

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<SettingsState>({
    minWithdrawalAmount: 1000,
    allowMultiplePlans: false,
    referralEnabled: false,
    referralPercent: 5,
    receivingAccounts: [],
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/settings");
      if (res.ok) {
        const data = await res.json();
        if (data.settings) {
          setSettings({
            minWithdrawalAmount: Number(data.settings.minWithdrawalAmount) || 1000,
            allowMultiplePlans: Boolean(data.settings.allowMultiplePlans),
            referralEnabled: Boolean(data.settings.referralEnabled),
            referralPercent: Number(data.settings.referralPercent) || 0,
            receivingAccounts: Array.isArray(data.settings.receivingAccounts)
              ? data.settings.receivingAccounts
              : [],
          });
        }
      }
    } catch (err) {
      console.error(err);
      setErrorMsg("Failed to load settings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleAddAccount = () => {
    setSettings({
      ...settings,
      receivingAccounts: [
        ...settings.receivingAccounts,
        { bankName: "EasyPaisa", accountTitle: "", accountNumber: "", instructions: "" },
      ],
    });
  };

  const handleRemoveAccount = (index: number) => {
    const updated = [...settings.receivingAccounts];
    updated.splice(index, 1);
    setSettings({ ...settings, receivingAccounts: updated });
  };

  const handleAccountChange = (index: number, field: keyof ReceivingAccount, value: string) => {
    const updated = [...settings.receivingAccounts];
    updated[index] = { ...updated[index], [field]: value };
    setSettings({ ...settings, receivingAccounts: updated });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update settings");
      }

      setSuccessMsg("System configuration updated successfully!");
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Error saving settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-silver-400">
        <Clock className="w-6 h-6 animate-spin mx-auto mb-2 text-gold-400" />
        Loading system configuration...
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8 max-w-4xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-surface-border">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Settings className="w-6 h-6 text-gold-400" />
            Global Platform Settings
          </h1>
          <p className="text-sm text-silver-400 mt-1">
            Configure deposit payment accounts, minimum withdrawal limits, and referral commission rules.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gold-500 text-black text-xs font-bold hover:bg-gold-400 transition-colors disabled:opacity-50 shadow-[0_0_15px_rgba(245,158,11,0.3)]"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? "Saving Changes..." : "Save Settings"}</span>
        </button>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm flex items-center gap-3">
          <ShieldAlert className="w-5 h-5 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Payout & Subscription Rules */}
      <div className="p-6 rounded-2xl bg-surface border border-surface-border space-y-5">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-gold-400" />
          Withdrawal &amp; Subscription Rules
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
          <div>
            <label className="font-semibold text-silver-300 block mb-1">
              Minimum Withdrawal Limit (PKR)
            </label>
            <input
              type="number"
              min="100"
              step="50"
              required
              value={settings.minWithdrawalAmount}
              onChange={(e) =>
                setSettings({ ...settings, minWithdrawalAmount: Number(e.target.value) })
              }
              className="w-full p-2.5 bg-background border border-surface-border rounded-xl text-white focus:outline-none focus:border-gold-500 tabular-nums"
            />
            <p className="text-[11px] text-silver-500 mt-1">
              Users cannot request a payout below this threshold.
            </p>
          </div>

          <div className="flex flex-col justify-center">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.allowMultiplePlans}
                onChange={(e) =>
                  setSettings({ ...settings, allowMultiplePlans: e.target.checked })
                }
                className="w-4 h-4 rounded accent-gold-500"
              />
              <div>
                <div className="font-semibold text-white">Allow Multiple Active Plans</div>
                <div className="text-[11px] text-silver-400">
                  Allow members to invest in several plans simultaneously and accumulate task quotas.
                </div>
              </div>
            </label>
          </div>
        </div>
      </div>

      {/* Referral Program */}
      <div className="p-6 rounded-2xl bg-surface border border-surface-border space-y-5">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Percent className="w-4 h-4 text-purple-400" />
          Referral Commission System
        </h3>

        <div className="space-y-4 text-xs">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.referralEnabled}
              onChange={(e) =>
                setSettings({ ...settings, referralEnabled: e.target.checked })
              }
              className="w-4 h-4 rounded accent-gold-500"
            />
            <div>
              <div className="font-semibold text-white">Enable Referral Commission Bonus</div>
              <div className="text-[11px] text-silver-400">
                Reward referrers with a direct cash bonus whenever their invited user&apos;s deposit is approved.
              </div>
            </div>
          </label>

          {settings.referralEnabled && (
            <div className="pt-2 max-w-xs">
              <label className="font-semibold text-silver-300 block mb-1">
                Referral Commission Percentage (%)
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={settings.referralPercent}
                  onChange={(e) =>
                    setSettings({ ...settings, referralPercent: Number(e.target.value) })
                  }
                  className="w-full p-2.5 bg-background border border-surface-border rounded-xl text-white focus:outline-none focus:border-gold-500 tabular-nums pr-8"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-silver-400 font-bold">
                  %
                </span>
              </div>
              <p className="text-[11px] text-silver-500 mt-1">
                e.g. 5% on a 10,000 PKR plan pays 500 PKR to the referrer instantly.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Deposit Receiving Accounts */}
      <div className="p-6 rounded-2xl bg-surface border border-surface-border space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-emerald-400" />
              Deposit Receiving Accounts (Manual Channels)
            </h3>
            <p className="text-xs text-silver-400 mt-0.5">
              These accounts are presented to members during checkout to transfer investment funds.
            </p>
          </div>

          <button
            type="button"
            onClick={handleAddAccount}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-border text-white text-xs font-semibold hover:bg-surface-hover transition-colors"
          >
            <Plus className="w-3.5 h-3.5 text-gold-400" />
            <span>Add Account</span>
          </button>
        </div>

        {settings.receivingAccounts.length === 0 ? (
          <div className="p-6 rounded-xl border border-dashed border-surface-border text-center text-xs text-silver-400">
            No receiving accounts added. Click &quot;Add Account&quot; to configure EasyPaisa, JazzCash, or Bank accounts.
          </div>
        ) : (
          <div className="space-y-4">
            {settings.receivingAccounts.map((acc, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-background border border-surface-border space-y-3 relative group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gold-400 font-mono">
                    Channel #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveAccount(idx)}
                    className="p-1 rounded text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors"
                    title="Remove Account"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="text-silver-400 block mb-1">Bank / Wallet Name</label>
                    <input
                      type="text"
                      placeholder="e.g. EasyPaisa, JazzCash, Meezan Bank"
                      value={acc.bankName}
                      onChange={(e) => handleAccountChange(idx, "bankName", e.target.value)}
                      required
                      className="w-full p-2 bg-surface border border-surface-border rounded-lg text-white focus:outline-none focus:border-gold-500"
                    />
                  </div>

                  <div>
                    <label className="text-silver-400 block mb-1">Account Title (Holder Name)</label>
                    <input
                      type="text"
                      placeholder="e.g. Account holder full name"
                      value={acc.accountTitle}
                      onChange={(e) => handleAccountChange(idx, "accountTitle", e.target.value)}
                      required
                      className="w-full p-2 bg-surface border border-surface-border rounded-lg text-white focus:outline-none focus:border-gold-500"
                    />
                  </div>

                  <div>
                    <label className="text-silver-400 block mb-1">Account / IBAN Number</label>
                    <input
                      type="text"
                      placeholder="e.g. 03001234567"
                      value={acc.accountNumber}
                      onChange={(e) => handleAccountChange(idx, "accountNumber", e.target.value)}
                      required
                      className="w-full p-2 bg-surface border border-surface-border rounded-lg text-white font-mono focus:outline-none focus:border-gold-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-silver-400 text-xs block mb-1">
                    Payment Instructions (Shown to user)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Send screenshot of receipt with TID after transferring."
                    value={acc.instructions || ""}
                    onChange={(e) => handleAccountChange(idx, "instructions", e.target.value)}
                    className="w-full p-2 bg-surface border border-surface-border rounded-lg text-xs text-white focus:outline-none focus:border-gold-500"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gold-500 text-black text-xs font-bold hover:bg-gold-400 transition-colors disabled:opacity-50 shadow-[0_0_20px_rgba(245,158,11,0.3)]"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? "Saving Changes..." : "Save Platform Settings"}</span>
        </button>
      </div>
    </form>
  );
}
