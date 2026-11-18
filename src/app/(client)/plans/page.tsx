"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Layers,
  Check,
  CreditCard,
  Copy,
  Upload,
  ArrowRight,
  Clock,
  Sparkles,
  ShieldCheck,
  X,
  ShieldAlert,
  FileCheck,
} from "lucide-react";

interface PlanItem {
  id: string;
  name: string;
  price: string | number;
  dailyTasks: number;
  rewardPerTask: string | number;
  durationDays: number;
  returnPrincipal: boolean;
  isActive: boolean;
}

interface ReceivingAccount {
  bankName: string;
  accountTitle: string;
  accountNumber: string;
  instructions?: string;
}

export default function ClientPlansPage() {
  const router = useRouter();
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [receivingAccounts, setReceivingAccounts] = useState<ReceivingAccount[]>([]);
  const [loading, setLoading] = useState(true);

  // Checkout Modal State
  const [selectedPlan, setSelectedPlan] = useState<PlanItem | null>(null);
  const [selectedAccountIdx, setSelectedAccountIdx] = useState(0);
  const [transactionRef, setTransactionRef] = useState("");
  const [screenshotUrl, setScreenshotUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    async function fetchPlans() {
      try {
        const res = await fetch("/api/plans/active");
        if (res.ok) {
          const data = await res.json();
          setPlans(data.plans || []);
          setReceivingAccounts(data.receivingAccounts || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchPlans();
  }, []);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setErrorMsg(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "deposits");

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to upload image");
      }

      const { url } = await res.json();
      setScreenshotUrl(url);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Error uploading payment receipt");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmitDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan) return;

    if (!screenshotUrl) {
      setErrorMsg("Please upload your payment transfer screenshot.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: selectedPlan.id,
          transactionRef: transactionRef.trim() || undefined,
          screenshotUrl,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Deposit submission failed");
      }

      setSuccessMsg(
        "Deposit submitted successfully! Our audit team will verify your payment proof and activate your daily tasks within minutes."
      );
      setTimeout(() => {
        router.push("/dashboard");
      }, 2500);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Error submitting deposit");
    } finally {
      setSubmitting(false);
    }
  };

  const formatPKR = (val: number | string) => {
    return new Intl.NumberFormat("en-PK", {
      style: "currency",
      currency: "PKR",
      maximumFractionDigits: 0,
    }).format(Number(val || 0));
  };

  const activeAccount = receivingAccounts[selectedAccountIdx] || receivingAccounts[0];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-500/10 border border-gold-500/30 text-gold-400 text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5" />
          <span>High-Yield Investment Packages</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          Select Your Daily Earning Plan
        </h1>
        <p className="text-sm text-silver-400">
          Subscribe to a package, complete verified YouTube video tasks every day, and claim your capital with 100% principal return upon maturity.
        </p>
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
        {loading ? (
          <div className="col-span-full py-16 text-center text-silver-400">
            <Clock className="w-8 h-8 animate-spin mx-auto mb-2 text-gold-400" />
            Loading investment tiers...
          </div>
        ) : plans.length === 0 ? (
          <div className="col-span-full py-16 text-center text-silver-400">
            No active plans available at the moment. Please check back shortly.
          </div>
        ) : (
          plans.map((p, index) => {
            const dailyEarnings = Number(p.dailyTasks) * Number(p.rewardPerTask);
            const totalCycleProfit = dailyEarnings * Number(p.durationDays);
            const isFeatured = index === 1; // Middle tier featured

            return (
              <div
                key={p.id}
                className={`p-6 sm:p-8 rounded-3xl bg-surface border relative flex flex-col justify-between transition-all group ${
                  isFeatured
                    ? "border-gold-500/60 shadow-[0_0_30px_rgba(245,158,11,0.15)] ring-1 ring-gold-500/40"
                    : "border-surface-border hover:border-gold-500/40 shadow-xl"
                }`}
              >
                {isFeatured && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-gold-500 text-black text-[10px] font-extrabold uppercase tracking-wider shadow-md">
                    Most Popular
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-gold-400 font-mono">
                      {p.durationDays} Days Duration
                    </span>
                    <span className="text-xs text-silver-500">Tier #{index + 1}</span>
                  </div>

                  <h3 className="text-2xl font-extrabold text-white mt-2">{p.name}</h3>

                  <div className="mt-4 pb-4 border-b border-surface-border">
                    <div className="text-3xl sm:text-4xl font-extrabold text-gold-400 tabular-nums">
                      {formatPKR(p.price)}
                    </div>
                    <p className="text-xs text-silver-400 mt-1">One-time capital deposit</p>
                  </div>

                  <div className="space-y-3 py-5 text-xs text-silver-300">
                    <div className="flex items-center justify-between">
                      <span className="text-silver-400">Daily Task Quota:</span>
                      <span className="font-bold text-white">{p.dailyTasks} Videos / day</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-silver-400">Reward per Video:</span>
                      <span className="font-bold text-emerald-400">{formatPKR(p.rewardPerTask)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-silver-400">Daily Earning:</span>
                      <span className="font-extrabold text-gold-400 tabular-nums">
                        {formatPKR(dailyEarnings)}/day
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-silver-400">Total Profit Return:</span>
                      <span className="font-extrabold text-white tabular-nums">
                        {formatPKR(totalCycleProfit)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-silver-400">Principal Capital:</span>
                      <span className="font-semibold text-emerald-400 flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" />
                        {p.returnPrincipal ? "100% Refunded at Maturity" : "Non-refundable"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-surface-border">
                  <button
                    onClick={() => {
                      setSelectedPlan(p);
                      setErrorMsg(null);
                      setSuccessMsg(null);
                      setTransactionRef("");
                      setScreenshotUrl("");
                    }}
                    className={`w-full py-3 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 ${
                      isFeatured
                        ? "bg-gold-500 text-black hover:bg-gold-400 shadow-[0_0_20px_rgba(245,158,11,0.3)]"
                        : "bg-surface-border hover:bg-surface-hover text-white border border-surface-border hover:border-gold-500/40"
                    }`}
                  >
                    <span>Subscribe Now</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Manual Checkout / Deposit Modal */}
      {selectedPlan && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-surface border border-surface-border rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-surface-border">
              <div>
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-gold-400" />
                  Deposit &amp; Subscribe: {selectedPlan.name}
                </h3>
                <p className="text-xs text-silver-400 mt-0.5">
                  Deposit Amount:{" "}
                  <span className="font-bold text-gold-400 text-sm">
                    {formatPKR(selectedPlan.price)}
                  </span>
                </p>
              </div>
              <button
                onClick={() => setSelectedPlan(null)}
                className="p-1 rounded-lg text-silver-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2.5">
                <ShieldAlert className="w-4 h-4 flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2.5">
                <Check className="w-4 h-4 flex-shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* Step 1: Transfer Funds to Official Account */}
            <div className="space-y-3">
              <span className="text-xs font-bold text-silver-300 uppercase tracking-wider block">
                Step 1: Transfer Funds to Official Platform Account
              </span>

              {receivingAccounts.length > 0 ? (
                <>
                  {/* Account Selector Tabs */}
                  {receivingAccounts.length > 1 && (
                    <div className="flex flex-wrap gap-2">
                      {receivingAccounts.map((acc, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setSelectedAccountIdx(idx)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                            selectedAccountIdx === idx
                              ? "bg-gold-500 text-black shadow-sm"
                              : "bg-surface-border text-silver-400 hover:text-white"
                          }`}
                        >
                          {acc.bankName}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Selected Account Card */}
                  <div className="p-4 rounded-2xl bg-background border border-surface-border space-y-2.5 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="text-silver-400">Payment Channel:</span>
                      <span className="font-bold text-white">{activeAccount?.bankName}</span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-silver-400">Account Title:</span>
                      <span className="font-semibold text-white">{activeAccount?.accountTitle}</span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-silver-400">Account / IBAN:</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-gold-400 bg-surface px-2 py-0.5 rounded border border-surface-border">
                          {activeAccount?.accountNumber}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            copyToClipboard(activeAccount?.accountNumber || "", "modal-acc")
                          }
                          className="p-1 rounded text-silver-400 hover:text-white hover:bg-surface"
                          title="Copy Account Number"
                        >
                          {copiedId === "modal-acc" ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    {activeAccount?.instructions && (
                      <div className="pt-2 border-t border-surface-border text-silver-400 text-[11px]">
                        <strong>Note:</strong> {activeAccount.instructions}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="p-4 rounded-xl bg-background border border-surface-border text-xs text-silver-400">
                  Please contact support for official deposit payment details.
                </div>
              )}
            </div>

            {/* Step 2: Upload Proof & Submit TID */}
            <form onSubmit={handleSubmitDeposit} className="space-y-4 pt-2">
              <span className="text-xs font-bold text-silver-300 uppercase tracking-wider block">
                Step 2: Enter Transaction Details
              </span>

              <div>
                <label className="text-xs font-semibold text-silver-300 block mb-1">
                  Transaction Reference ID (TID) <span className="text-silver-500 font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={transactionRef}
                  onChange={(e) => setTransactionRef(e.target.value)}
                  placeholder="e.g. 182749102839 or leave blank"
                  className="w-full p-2.5 bg-background border border-surface-border rounded-xl text-xs text-white font-mono placeholder-silver-500 focus:outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-silver-300 block mb-1">
                  Payment Receipt Screenshot
                </label>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept="image/*"
                  className="hidden"
                />

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="px-4 py-2 bg-surface-border hover:bg-surface-hover text-white text-xs font-semibold rounded-xl border border-surface-border transition-colors flex items-center gap-2 disabled:opacity-50"
                  >
                    <Upload className="w-4 h-4 text-gold-400" />
                    <span>{uploading ? "Compressing & Uploading..." : "Upload Screenshot"}</span>
                  </button>

                  {screenshotUrl && (
                    <span className="text-xs text-emerald-400 flex items-center gap-1">
                      <FileCheck className="w-4 h-4" />
                      Receipt uploaded
                    </span>
                  )}
                </div>

                {screenshotUrl && (
                  <div className="mt-2 w-28 h-20 rounded-xl overflow-hidden border border-surface-border bg-background">
                    <img
                      src={screenshotUrl}
                      alt="Uploaded Receipt"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-surface-border">
                <button
                  type="button"
                  onClick={() => setSelectedPlan(null)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-silver-300 hover:bg-surface-border"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || uploading}
                  className="px-6 py-2.5 rounded-xl font-bold text-xs bg-gold-500 text-black hover:bg-gold-400 transition-colors disabled:opacity-50 shadow-[0_0_15px_rgba(245,158,11,0.3)]"
                >
                  {submitting ? "Submitting Deposit..." : "Submit for Verification"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
