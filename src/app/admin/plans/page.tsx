"use client";

import { useEffect, useState, useRef } from "react";
import {
  Layers,
  Plus,
  Edit2,
  Trash2,
  Check,
  X,
  Clock,
  ShieldAlert,
  Sparkles,
  Calculator,
  TrendingUp,
  Upload,
  ImageIcon,
} from "lucide-react";

interface PlanItem {
  id: string;
  name: string;
  thumbnailUrl?: string | null;
  price: string | number;
  dailyTasks: number;
  rewardPerTask: string | number;
  durationDays: number;
  returnPrincipal: boolean;
  isActive: boolean;
  _count?: {
    subscriptions: number;
  };
}

export default function AdminPlansPage() {
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingPlan, setEditingPlan] = useState<Partial<PlanItem> | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [targetProfitInput, setTargetProfitInput] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchPlans = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/plans");
      if (res.ok) {
        const data = await res.json();
        setPlans(data.plans || []);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg("Failed to load plans");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlans();
  }, []);

  const openCreateModal = () => {
    setEditingPlan({
      name: "",
      thumbnailUrl: "",
      price: 5000,
      dailyTasks: 5,
      rewardPerTask: 50,
      durationDays: 30,
      returnPrincipal: false,
      isActive: true,
    });
    setTargetProfitInput("");
    setIsModalOpen(true);
  };

  const openEditModal = (p: PlanItem) => {
    setEditingPlan({ ...p, thumbnailUrl: p.thumbnailUrl || "" });
    setTargetProfitInput("");
    setIsModalOpen(true);
  };

  const handleThumbnailUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingThumb(true);
    setErrorMsg(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "plans");

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to upload plan thumbnail");
      }

      setEditingPlan((prev) => (prev ? { ...prev, thumbnailUrl: data.url } : null));
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Error uploading thumbnail");
    } finally {
      setUploadingThumb(false);
    }
  };

  const handleApplyTargetProfit = (targetProfit: number) => {
    if (!editingPlan) return;
    const p = Number(editingPlan.price) || 0;
    const days = Number(editingPlan.durationDays) || 0;
    const tasks = Number(editingPlan.dailyTasks) || 0;
    const totalTasks = days * tasks;
    if (totalTasks <= 0) return;

    const targetTotal = p + targetProfit;
    const calculatedReward = Number((targetTotal / totalTasks).toFixed(2));
    setEditingPlan((prev) => (prev ? { ...prev, rewardPerTask: calculatedReward } : null));
  };

  const handleApplyTargetRoi = (roiPercentage: number) => {
    if (!editingPlan) return;
    const p = Number(editingPlan.price) || 0;
    const targetProfit = p * (roiPercentage / 100);
    handleApplyTargetProfit(targetProfit);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlan) return;

    setSaving(true);
    setErrorMsg(null);
    try {
      const isEdit = Boolean(editingPlan.id);
      const url = isEdit ? `/api/admin/plans/${editingPlan.id}` : "/api/admin/plans";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingPlan),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to save plan");
      }

      setIsModalOpen(false);
      setEditingPlan(null);
      await fetchPlans();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Error saving plan");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (plan: PlanItem) => {
    try {
      const res = await fetch(`/api/admin/plans/${plan.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !plan.isActive }),
      });
      if (res.ok) {
        await fetchPlans();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this plan? If subscribers exist, it will be deactivated instead.")) return;
    try {
      const res = await fetch(`/api/admin/plans/${id}`, { method: "DELETE" });
      if (res.ok) {
        await fetchPlans();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const formatPKR = (amount: number | string) => {
    return new Intl.NumberFormat("en-PK", {
      style: "currency",
      currency: "PKR",
      maximumFractionDigits: 0,
    }).format(Number(amount));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-surface-border">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Layers className="w-6 h-6 text-gold-400" />
            Investment Plans
          </h1>
          <p className="text-sm text-silver-400 mt-1">
            Configure ROI packages, task quotas, daily earnings, duration cycles, and principal return settings.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gold-500 text-black text-xs font-bold hover:bg-gold-400 transition-colors shadow-[0_0_15px_rgba(245,158,11,0.3)]"
        >
          <Plus className="w-4 h-4" />
          <span>Create New Plan</span>
        </button>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm flex items-center gap-3">
          <ShieldAlert className="w-5 h-5 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full py-12 text-center text-silver-400">
            <Clock className="w-6 h-6 animate-spin mx-auto mb-2 text-gold-400" />
            Loading investment plans...
          </div>
        ) : plans.length === 0 ? (
          <div className="col-span-full py-12 text-center text-silver-400">
            No plans found. Click &quot;Create New Plan&quot; to add your first tier.
          </div>
        ) : (
          plans.map((p) => {
            const dailyEarnings = Number(p.dailyTasks) * Number(p.rewardPerTask);
            const totalCycleProfit = dailyEarnings * Number(p.durationDays);

            return (
              <div
                key={p.id}
                className={`p-6 rounded-2xl bg-surface border transition-all relative flex flex-col justify-between ${
                  p.isActive
                    ? "border-surface-border hover:border-gold-500/50 shadow-xl"
                    : "border-red-500/20 opacity-70"
                }`}
              >
                <div>
                  {p.thumbnailUrl && (
                    <div className="w-full h-36 rounded-xl overflow-hidden border border-surface-border bg-background mb-4">
                      <img
                        src={p.thumbnailUrl}
                        alt={p.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-gold-400 font-mono">
                      {p.durationDays} Days Tier
                    </span>
                    <button
                      onClick={() => toggleActive(p)}
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider transition-colors ${
                        p.isActive
                          ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                          : "bg-red-500/15 text-red-400 border border-red-500/30"
                      }`}
                    >
                      {p.isActive ? "Active" : "Inactive"}
                    </button>
                  </div>

                  <h3 className="text-xl font-bold text-white mt-2">{p.name}</h3>
                  <div className="text-2xl font-extrabold text-gold-400 tabular-nums mt-1">
                    {formatPKR(p.price)}
                  </div>

                  <div className="space-y-2 mt-4 pt-4 border-t border-surface-border text-xs">
                    <div className="flex justify-between">
                      <span className="text-silver-400">Daily Task Quota:</span>
                      <span className="font-semibold text-white">{p.dailyTasks} Tasks / day</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-silver-400">Reward per Task:</span>
                      <span className="font-semibold text-emerald-400">{formatPKR(p.rewardPerTask)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-silver-400">Daily Return:</span>
                      <span className="font-bold text-gold-400">{formatPKR(dailyEarnings)}/day</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-silver-400">Total Profit Return:</span>
                      <span className="font-bold text-white">{formatPKR(totalCycleProfit)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-silver-400">Subscribers:</span>
                      <span className="font-semibold text-white font-mono">
                        {p._count?.subscriptions || 0} enrolled
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-5 border-t border-surface-border mt-5">
                  <button
                    onClick={() => openEditModal(p)}
                    className="p-2 rounded-lg bg-surface-border text-silver-300 hover:text-white hover:bg-surface-hover transition-colors"
                    title="Edit Plan"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(p.id)}
                    className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors"
                    title="Delete / Deactivate Plan"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Plan Form Modal */}
      {isModalOpen && editingPlan && (() => {
        const modalPrice = Number(editingPlan.price) || 0;
        const modalDuration = Number(editingPlan.durationDays) || 0;
        const modalTasks = Number(editingPlan.dailyTasks) || 0;
        const modalReward = Number(editingPlan.rewardPerTask) || 0;
        const modalTotalTasks = modalDuration * modalTasks;
        const modalDailyEarning = modalTasks * modalReward;
        const modalTotalReturn = modalDailyEarning * modalDuration;
        const modalNetProfit = modalTotalReturn - modalPrice;
        const modalRoiPercent = modalPrice > 0 ? (modalNetProfit / modalPrice) * 100 : 0;
        const modalBreakEvenDays = modalDailyEarning > 0 ? Math.ceil(modalPrice / modalDailyEarning) : 0;

        return (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-xl max-h-[92vh] overflow-y-auto bg-surface border border-surface-border rounded-2xl p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-surface-border">
                <h3 className="text-lg font-bold text-white">
                  {editingPlan.id ? "Edit Investment Plan" : "Create Investment Plan"}
                </h3>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-1 text-silver-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSave} className="space-y-4 text-xs">
                <div>
                  <label className="font-semibold text-silver-300 block mb-1">Plan Name</label>
                  <input
                    type="text"
                    required
                    value={editingPlan.name || ""}
                    onChange={(e) => setEditingPlan({ ...editingPlan, name: e.target.value })}
                    placeholder="e.g. Starter Plan, Platinum Tier"
                    className="w-full p-2.5 bg-background border border-surface-border rounded-xl text-white focus:outline-none focus:border-gold-500"
                  />
                </div>

                {/* Plan Thumbnail (Upload or URL) */}
                <div>
                  <label className="font-semibold text-silver-300 block mb-1">
                    Plan Thumbnail <span className="text-silver-500 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleThumbnailUpload}
                    accept="image/*"
                    className="hidden"
                  />

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingThumb}
                      className="px-3.5 py-2 rounded-xl bg-surface-border hover:bg-surface-hover text-white font-semibold border border-surface-border transition-colors flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
                    >
                      <Upload className="w-3.5 h-3.5 text-gold-400" />
                      <span>{uploadingThumb ? "Uploading..." : "Upload Image"}</span>
                    </button>

                    <input
                      type="text"
                      value={editingPlan.thumbnailUrl || ""}
                      onChange={(e) => setEditingPlan({ ...editingPlan, thumbnailUrl: e.target.value })}
                      placeholder="Or paste image URL..."
                      className="flex-1 p-2 bg-background border border-surface-border rounded-xl text-white focus:outline-none focus:border-gold-500 font-mono text-[11px]"
                    />

                    {editingPlan.thumbnailUrl && (
                      <button
                        type="button"
                        onClick={() => setEditingPlan({ ...editingPlan, thumbnailUrl: "" })}
                        className="p-2 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20"
                        title="Remove Thumbnail"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {editingPlan.thumbnailUrl ? (
                    <div className="mt-2.5 w-full h-32 rounded-xl overflow-hidden border border-surface-border bg-background">
                      <img
                        src={editingPlan.thumbnailUrl}
                        alt="Plan Thumbnail Preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-silver-500">
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>Recommended aspect ratio: 16:9 (JPEG, PNG, or WebP)</span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-silver-300 block mb-1">Price (PKR)</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={editingPlan.price || ""}
                      onChange={(e) => setEditingPlan({ ...editingPlan, price: e.target.value })}
                      className="w-full p-2.5 bg-background border border-surface-border rounded-xl text-white focus:outline-none focus:border-gold-500 tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-silver-300 block mb-1">Duration (Days)</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={editingPlan.durationDays || ""}
                      onChange={(e) => setEditingPlan({ ...editingPlan, durationDays: Number(e.target.value) })}
                      className="w-full p-2.5 bg-background border border-surface-border rounded-xl text-white focus:outline-none focus:border-gold-500 tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-silver-300 block mb-1">Daily Tasks Count</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={editingPlan.dailyTasks || ""}
                      onChange={(e) => setEditingPlan({ ...editingPlan, dailyTasks: Number(e.target.value) })}
                      className="w-full p-2.5 bg-background border border-surface-border rounded-xl text-white focus:outline-none focus:border-gold-500 tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-silver-300 block mb-1">Reward per Task (PKR)</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      min="0.01"
                      value={editingPlan.rewardPerTask || ""}
                      onChange={(e) => setEditingPlan({ ...editingPlan, rewardPerTask: e.target.value })}
                      className="w-full p-2.5 bg-background border border-surface-border rounded-xl text-white focus:outline-none focus:border-gold-500 tabular-nums"
                    />
                  </div>
                </div>

                {/* Live Profit & ROI Calculator Card */}
                <div className="p-4 rounded-xl bg-slate-900/90 border border-gold-500/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-lg bg-gold-500/15 border border-gold-500/30 flex items-center justify-center text-gold-400">
                        <Calculator className="w-3.5 h-3.5" />
                      </div>
                      <span className="font-bold text-white text-xs">Live Profit & ROI Calculator</span>
                    </div>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                        modalNetProfit > 0
                          ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                          : modalNetProfit === 0
                          ? "bg-amber-500/10 text-amber-400 border border-amber-500/30"
                          : "bg-rose-500/10 text-rose-400 border border-rose-500/30"
                      }`}
                    >
                      {modalNetProfit > 0
                        ? `+${modalRoiPercent.toFixed(1)}% Net ROI`
                        : modalNetProfit === 0
                        ? "Break-Even (0% ROI)"
                        : `${modalRoiPercent.toFixed(1)}% Loss`}
                    </span>
                  </div>

                  {/* 4 Metrics Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                    <div className="p-2 rounded-lg bg-background/70 border border-surface-border">
                      <div className="text-[10px] text-silver-400">Daily Return</div>
                      <div className="text-xs font-bold text-gold-400 tabular-nums mt-0.5">
                        {formatPKR(modalDailyEarning)}/d
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-background/70 border border-surface-border">
                      <div className="text-[10px] text-silver-400">Total Return</div>
                      <div className="text-xs font-bold text-white tabular-nums mt-0.5">
                        {formatPKR(modalTotalReturn)}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-background/70 border border-surface-border">
                      <div className="text-[10px] text-silver-400">Net Profit</div>
                      <div
                        className={`text-xs font-bold tabular-nums mt-0.5 ${
                          modalNetProfit >= 0 ? "text-emerald-400" : "text-rose-400"
                        }`}
                      >
                        {modalNetProfit >= 0 ? `+${formatPKR(modalNetProfit)}` : `-${formatPKR(Math.abs(modalNetProfit))}`}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-background/70 border border-surface-border">
                      <div className="text-[10px] text-silver-400">Break-Even</div>
                      <div className="text-xs font-bold text-silver-200 tabular-nums mt-0.5">
                        {modalBreakEvenDays > 0 ? `${modalBreakEvenDays} Days` : "—"}
                      </div>
                    </div>
                  </div>

                  {/* Auto-Adjuster Quick Controls */}
                  <div className="pt-2 border-t border-surface-border/60 space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-silver-300 font-semibold flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-gold-400" /> Quick ROI Presets:
                      </span>
                      <span className="text-[10px] text-silver-400 font-mono">
                        {modalTotalTasks} tasks in {modalDuration}d
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {[10, 15, 20, 25, 30, 40, 50].map((roi) => (
                        <button
                          key={roi}
                          type="button"
                          onClick={() => handleApplyTargetRoi(roi)}
                          disabled={modalTotalTasks <= 0 || modalPrice <= 0}
                          className="px-2 py-1 rounded-md text-[11px] font-semibold bg-surface-border hover:bg-gold-500 hover:text-black text-silver-300 transition-colors disabled:opacity-40"
                          title={`Set reward to achieve +${roi}% profit`}
                        >
                          +{roi}%
                        </button>
                      ))}
                    </div>

                    {/* Custom Target Profit in PKR */}
                    <div className="flex items-center gap-2 pt-1">
                      <div className="relative flex-1">
                        <input
                          type="number"
                          placeholder="Target Net Profit in PKR (e.g. 1000)"
                          value={targetProfitInput}
                          onChange={(e) => setTargetProfitInput(e.target.value)}
                          className="w-full px-3 py-1.5 bg-background border border-surface-border rounded-lg text-white text-xs placeholder:text-silver-500 focus:outline-none focus:border-gold-500 tabular-nums"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const val = Number(targetProfitInput);
                          if (!isNaN(val)) handleApplyTargetProfit(val);
                        }}
                        disabled={modalTotalTasks <= 0 || modalPrice <= 0 || !targetProfitInput}
                        className="px-3.5 py-1.5 rounded-lg bg-gold-500/20 border border-gold-500/40 hover:bg-gold-500 hover:text-black text-gold-300 text-xs font-semibold transition-colors disabled:opacity-40 whitespace-nowrap"
                      >
                        Adjust Reward
                      </button>
                    </div>
                  </div>

                  {/* Warning if Total Return is less than plan price */}
                  {modalPrice > 0 && modalTotalReturn < modalPrice && (
                    <div className="flex items-center gap-2 text-[11px] text-rose-400 bg-rose-500/10 border border-rose-500/20 p-2.5 rounded-lg">
                      <ShieldAlert className="w-4 h-4 shrink-0" />
                      <span>
                        Warning: Total return ({formatPKR(modalTotalReturn)}) is less than plan price ({formatPKR(modalPrice)}). Users will lose {formatPKR(modalPrice - modalTotalReturn)} on this plan.
                      </span>
                    </div>
                  )}
                </div>

                <div className="pt-1 space-y-3">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingPlan.isActive ?? true}
                      onChange={(e) => setEditingPlan({ ...editingPlan, isActive: e.target.checked })}
                      className="w-4 h-4 rounded accent-gold-500"
                    />
                    <div>
                      <div className="font-semibold text-white">Plan Active for Purchase</div>
                      <div className="text-[11px] text-silver-400">
                        When unchecked, existing members keep earning but new users cannot subscribe.
                      </div>
                    </div>
                  </label>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-surface-border">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-silver-300 hover:bg-surface-border"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 rounded-xl font-bold bg-gold-500 text-black hover:bg-gold-400 transition-colors disabled:opacity-50 shadow-[0_0_12px_rgba(245,158,11,0.3)]"
                  >
                    {saving ? "Saving..." : "Save Plan"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
