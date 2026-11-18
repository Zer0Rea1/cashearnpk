"use client";

import { useEffect, useState } from "react";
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
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
      price: 5000,
      dailyTasks: 5,
      rewardPerTask: 50,
      durationDays: 30,
      returnPrincipal: true,
      isActive: true,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (p: PlanItem) => {
    setEditingPlan({ ...p });
    setIsModalOpen(true);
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
                      <span className="font-semibold text-white">{p.dailyTasks} Videos / day</span>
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
                      <span className="text-silver-400">Principal Return:</span>
                      <span className="font-semibold text-white">
                        {p.returnPrincipal ? (
                          <span className="text-emerald-400 flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" /> 100% Refunded
                          </span>
                        ) : (
                          <span className="text-silver-500">Non-refundable</span>
                        )}
                      </span>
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
      {isModalOpen && editingPlan && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-surface border border-surface-border rounded-2xl p-6 shadow-2xl space-y-4">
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
                  placeholder="e.g. Starter Hive, Platinum Tier"
                  className="w-full p-2.5 bg-background border border-surface-border rounded-xl text-white focus:outline-none focus:border-gold-500"
                />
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
                    required
                    min="1"
                    value={editingPlan.rewardPerTask || ""}
                    onChange={(e) => setEditingPlan({ ...editingPlan, rewardPerTask: e.target.value })}
                    className="w-full p-2.5 bg-background border border-surface-border rounded-xl text-white focus:outline-none focus:border-gold-500 tabular-nums"
                  />
                </div>
              </div>

              <div className="pt-2 space-y-3">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingPlan.returnPrincipal ?? true}
                    onChange={(e) => setEditingPlan({ ...editingPlan, returnPrincipal: e.target.checked })}
                    className="w-4 h-4 rounded accent-gold-500"
                  />
                  <div>
                    <div className="font-semibold text-white">Return Principal at Expiration</div>
                    <div className="text-[11px] text-silver-400">
                      Refund the original deposit amount back to user wallet when cycle ends.
                    </div>
                  </div>
                </label>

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
      )}
    </div>
  );
}
