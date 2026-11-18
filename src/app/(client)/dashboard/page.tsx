"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Wallet,
  PlaySquare,
  Layers,
  ArrowDownToLine,
  ArrowUpFromLine,
  TrendingUp,
  Clock,
  Sparkles,
  Share2,
  Copy,
  Check,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";

interface DashboardData {
  user: {
    id: string;
    name: string;
    email: string;
    referralCode: string;
    _count: {
      referrals: number;
      taskLogs: number;
    };
  };
  wallet: {
    availableBalance: number;
    lockedWithdrawal: number;
    totalEarned: number;
  };
  activeSubscriptions: Array<{
    id: string;
    startDate?: string | null;
    endDate?: string | null;
    plan: {
      name: string;
      price: string | number;
      dailyTasks: number;
      rewardPerTask: string | number;
      durationDays: number;
      returnPrincipal: boolean;
    };
  }>;
  tasksProgress: {
    todayCompleted: number;
    dailyQuota: number;
    dailyPotentialReward: number;
  };
  recentTransactions: Array<{
    id: string;
    type: string;
    amount: string | number;
    status: string;
    description: string;
    createdAt: string;
  }>;
}

export default function ClientDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const res = await fetch("/api/user/dashboard");
        if (res.ok) {
          const json = await res.json();
          setData(json);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  } , []);

  const copyReferralLink = () => {
    if (!data?.user?.referralCode) return;
    const url = `${window.location.origin}/register?ref=${data.user.referralCode}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatPKR = (val: number | string) => {
    return new Intl.NumberFormat("en-PK", {
      style: "currency",
      currency: "PKR",
      maximumFractionDigits: 0,
    }).format(Number(val || 0));
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-silver-400">
        <Clock className="w-8 h-8 animate-spin mx-auto mb-3 text-gold-400" />
        <p className="text-sm font-medium">Loading your Promo Hive dashboard...</p>
      </div>
    );
  }

  const hasActivePlan = Boolean(data?.activeSubscriptions && data.activeSubscriptions.length > 0);
  const primarySub = data?.activeSubscriptions?.[0];
  const progressPercent = data?.tasksProgress?.dailyQuota
    ? Math.min(
        100,
        Math.round(
          (data.tasksProgress.todayCompleted / data.tasksProgress.dailyQuota) * 100
        )
      )
    : 0;

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-surface via-[#0F1626] to-surface border border-surface-border relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-80 h-80 bg-gold-500/10 rounded-full blur-[100px] pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-500/10 border border-gold-500/30 text-gold-400 text-xs font-semibold mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Verified Investor Portal</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Welcome back, {data?.user?.name || "Member"}
            </h1>
            <p className="text-sm text-silver-400 mt-1 max-w-xl">
              Complete your daily YouTube watch assignments to receive instant wallet rewards and compound your capital returns.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/plans"
              className="px-4 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-black font-bold text-xs shadow-[0_0_15px_rgba(245,158,11,0.3)] transition-all flex items-center gap-2"
            >
              <Layers className="w-4 h-4" />
              <span>Deposit &amp; Subscribe</span>
            </Link>
            <Link
              href="/wallet"
              className="px-4 py-2.5 rounded-xl bg-surface-border hover:bg-surface-hover text-white font-semibold text-xs border border-surface-border transition-all flex items-center gap-2"
            >
              <ArrowUpFromLine className="w-4 h-4 text-amber-400" />
              <span>Request Payout</span>
            </Link>
          </div>
        </div>
      </div>

      {/* No Active Plan Warning Banner */}
      {!hasActivePlan && (
        <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">No Active Investment Plan</h4>
              <p className="text-xs text-silver-400">
                You must activate an investment tier to unlock daily tasks and earn video watch rewards.
              </p>
            </div>
          </div>
          <Link
            href="/plans"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-400 text-black text-xs font-bold hover:bg-amber-300 transition-colors shadow-[0_0_12px_rgba(251,191,36,0.25)]"
          >
            <span>Explore Plans</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* Primary Financial KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        {/* Available Balance */}
        <div className="p-6 rounded-2xl bg-surface border border-surface-border relative group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-silver-400 uppercase tracking-wider">
              Available Balance
            </span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-white tabular-nums">
              {formatPKR(data?.wallet?.availableBalance || 0)}
            </div>
            <p className="text-xs text-silver-400 mt-1">Ready for payout withdrawal</p>
          </div>
        </div>

        {/* Total Earned */}
        <div className="p-6 rounded-2xl bg-surface border border-surface-border">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-silver-400 uppercase tracking-wider">
              Total Profits Earned
            </span>
            <div className="p-2 rounded-xl bg-gold-500/10 text-gold-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-gold-400 tabular-nums">
              {formatPKR(data?.wallet?.totalEarned || 0)}
            </div>
            <p className="text-xs text-silver-400 mt-1">Accumulated tasks &amp; bonuses</p>
          </div>
        </div>

        {/* Locked In Payout */}
        <div className="p-6 rounded-2xl bg-surface border border-surface-border">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-silver-400 uppercase tracking-wider">
              Pending Withdrawal
            </span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-amber-400 tabular-nums">
              {formatPKR(data?.wallet?.lockedWithdrawal || 0)}
            </div>
            <p className="text-xs text-silver-400 mt-1">Locked in processing queue</p>
          </div>
        </div>
      </div>

      {/* Task Arena & Active Plan Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Task Arena Spotlight (2 cols) */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-surface border border-surface-border space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-surface-border">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-red-500/10 text-red-500">
                <PlaySquare className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-white text-base">Today&apos;s Task Arena</h3>
                <p className="text-xs text-silver-400">
                  {hasActivePlan
                    ? "Watch short 30s partner ads to claim daily reward tokens."
                    : "Subscribe to an active tier to begin earning today."}
                </p>
              </div>
            </div>

            <Link
              href="/tasks"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gold-500 text-black text-xs font-bold hover:bg-gold-400 transition-colors shadow-[0_0_12px_rgba(245,158,11,0.25)]"
            >
              <span>Enter Arena</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Progress Indicator */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-silver-400">Completion Progress</span>
              <span className="font-bold text-white tabular-nums">
                {data?.tasksProgress?.todayCompleted || 0} /{" "}
                {data?.tasksProgress?.dailyQuota || 0} Videos Done
              </span>
            </div>

            <div className="h-3 w-full bg-background rounded-full overflow-hidden border border-surface-border p-0.5">
              <div
                className="h-full bg-gradient-to-r from-gold-500 to-yellow-400 rounded-full transition-all duration-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-background/60 border border-surface-border/60">
              <span className="text-xs text-silver-400 block mb-1">Total Quota Today</span>
              <div className="text-xl font-bold text-white tabular-nums">
                {data?.tasksProgress?.dailyQuota || 0} Tasks
              </div>
            </div>

            <div className="p-4 rounded-xl bg-background/60 border border-surface-border/60">
              <span className="text-xs text-silver-400 block mb-1">Max Daily Potential</span>
              <div className="text-xl font-bold text-gold-400 tabular-nums">
                {formatPKR(data?.tasksProgress?.dailyPotentialReward || 0)}
              </div>
            </div>
          </div>
        </div>

        {/* Active Plan Snapshot (1 col) */}
        <div className="p-6 rounded-2xl bg-surface border border-surface-border flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-surface-border">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Layers className="w-4 h-4 text-gold-400" />
                Active Plan
              </h3>
              {hasActivePlan ? (
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[10px] font-bold border border-emerald-500/30">
                  ACTIVE
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full bg-silver-500/15 text-silver-400 text-[10px] font-bold border border-silver-500/30">
                  NONE
                </span>
              )}
            </div>

            {hasActivePlan && primarySub ? (
              <div className="space-y-3 pt-3 text-xs">
                <div>
                  <div className="text-lg font-bold text-white">{primarySub.plan.name}</div>
                  <div className="text-gold-400 font-bold tabular-nums">
                    {formatPKR(primarySub.plan.price)}
                  </div>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-surface-border">
                  <div className="flex justify-between">
                    <span className="text-silver-400">Duration:</span>
                    <span className="font-semibold text-white">{primarySub.plan.durationDays} Days</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-silver-400">Task Quota:</span>
                    <span className="font-semibold text-white">{primarySub.plan.dailyTasks}/day</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-silver-400">Reward / Task:</span>
                    <span className="font-semibold text-emerald-400">
                      {formatPKR(primarySub.plan.rewardPerTask)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-silver-400">Principal Return:</span>
                    <span className="font-semibold text-white">
                      {primarySub.plan.returnPrincipal ? "100% Refunded" : "No"}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-silver-400">
                You do not have an active package. Subscribe to start your 30-day earnings.
              </div>
            )}
          </div>

          <Link
            href="/plans"
            className="w-full text-center py-2.5 rounded-xl bg-surface-border hover:bg-surface-hover text-white text-xs font-semibold border border-surface-border transition-colors block"
          >
            {hasActivePlan ? "View All Plans" : "Upgrade Plan"}
          </Link>
        </div>
      </div>

      {/* Referral Link & Recent Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Referral Card */}
        <div className="p-6 rounded-2xl bg-surface border border-surface-border space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-400">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-sm">Referral Invitation</h3>
              <p className="text-xs text-silver-400">Invite friends &amp; earn instant bonus</p>
            </div>
          </div>

          <p className="text-xs text-silver-300 leading-relaxed">
            Share your unique invite link with friends. Whenever their deposit plan is approved, commission is credited to your wallet instantly.
          </p>

          <div className="space-y-2">
            <label className="text-[11px] font-semibold text-silver-400 block">
              Your Unique Referral Link
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={
                  typeof window !== "undefined" && data?.user?.referralCode
                    ? `${window.location.origin}/register?ref=${data.user.referralCode}`
                    : `Code: ${data?.user?.referralCode || ""}`
                }
                className="flex-1 p-2 bg-background border border-surface-border rounded-xl text-xs font-mono text-gold-400 focus:outline-none"
              />
              <button
                onClick={copyReferralLink}
                className="px-3 py-2 bg-gold-500 text-black text-xs font-bold rounded-xl hover:bg-gold-400 transition-colors flex items-center gap-1 flex-shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? "Copied" : "Copy"}</span>
              </button>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between text-xs text-silver-400 border-t border-surface-border">
            <span>Invited Members:</span>
            <span className="font-bold text-white tabular-nums">
              {data?.user?._count?.referrals || 0} Friends
            </span>
          </div>
        </div>

        {/* Recent Ledger History */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-surface border border-surface-border space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-surface-border">
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              Recent Ledger Activity
            </h3>
            <Link
              href="/wallet"
              className="text-xs text-gold-400 hover:underline flex items-center gap-1"
            >
              <span>Full History</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="space-y-2">
            {data?.recentTransactions && data.recentTransactions.length > 0 ? (
              data.recentTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="p-3 rounded-xl bg-background/50 border border-surface-border/50 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`p-2 rounded-lg font-bold text-[10px] ${
                        tx.type === "DEPOSIT"
                          ? "bg-gold-500/10 text-gold-400"
                          : tx.type === "WITHDRAWAL"
                          ? "bg-amber-400/10 text-amber-400"
                          : tx.type === "TASK_REWARD"
                          ? "bg-emerald-500/10 text-emerald-400"
                          : "bg-purple-500/10 text-purple-400"
                      }`}
                    >
                      {tx.type.replace("_", " ")}
                    </div>
                    <div>
                      <div className="font-semibold text-white">{tx.description}</div>
                      <div className="text-[11px] text-silver-500">
                        {new Date(tx.createdAt).toLocaleDateString()} at{" "}
                        {new Date(tx.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="font-bold text-white tabular-nums">
                      {formatPKR(tx.amount)}
                    </div>
                    <span
                      className={`text-[10px] font-bold ${
                        tx.status === "APPROVED"
                          ? "text-emerald-400"
                          : tx.status === "PENDING"
                          ? "text-amber-400"
                          : "text-red-400"
                      }`}
                    >
                      {tx.status}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-xs text-silver-400">
                No recent transactions. Complete tasks or deposit to see ledger entries.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
