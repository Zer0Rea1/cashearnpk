"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Wallet,
  ClipboardCheck,
  Layers,
  ArrowUpFromLine,
  TrendingUp,
  Clock,
  Share2,
  Copy,
  Check,
  AlertTriangle,
  ArrowRight,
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
  invitedFriends?: Array<{
    id: string;
    name: string;
    joinedAt: string;
    hasActivePlan: boolean;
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
  }, []);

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
      <div className="space-y-6 animate-pulse">
        <div className="h-24 rounded-2xl bg-surface border border-surface-border" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="h-28 rounded-2xl bg-surface border border-surface-border" />
          <div className="h-28 rounded-2xl bg-surface border border-surface-border" />
          <div className="h-28 rounded-2xl bg-surface border border-surface-border" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-56 rounded-2xl bg-surface border border-surface-border" />
          <div className="h-56 rounded-2xl bg-surface border border-surface-border" />
        </div>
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
    <div className="space-y-6">
      {/* Page Header */}
      <div className="p-6 rounded-2xl bg-surface border border-surface-border flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Welcome back, {data?.user?.name || "Member"}
          </h1>
          <p className="text-sm text-silver-400 mt-1 max-w-xl">
            Complete your daily tasks, upload proof screenshots, and withdraw once approved.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/plans"
            className="px-4 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-black font-semibold text-xs transition-colors flex items-center gap-2"
          >
            <Layers className="w-4 h-4" />
            <span>View Plans</span>
          </Link>
          <Link
            href="/wallet"
            className="px-4 py-2.5 rounded-xl bg-background hover:bg-surface-hover text-white font-semibold text-xs border border-surface-border transition-colors flex items-center gap-2"
          >
            <ArrowUpFromLine className="w-4 h-4 text-gold-400" />
            <span>Withdraw</span>
          </Link>
        </div>
      </div>

      {/* No Active Plan Alert */}
      {!hasActivePlan && (
        <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-2.5 rounded-xl bg-amber-500/15 text-amber-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">No Active Plan</h2>
              <p className="text-xs text-silver-300">
                Activate an earning plan to unlock your daily task quota.
              </p>
            </div>
          </div>
          <Link
            href="/plans"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 text-black text-xs font-semibold hover:bg-amber-400 transition-colors"
          >
            <span>Choose a Plan</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* Primary Financial Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="p-5 rounded-2xl bg-surface border border-surface-border">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-silver-400">
              Available Balance
            </span>
            <Wallet className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2.5 text-2xl sm:text-3xl font-bold text-white tabular-nums">
            {formatPKR(data?.wallet?.availableBalance || 0)}
          </div>
          <p className="text-xs text-silver-400 mt-1">Ready to withdraw</p>
        </div>

        <div className="p-5 rounded-2xl bg-surface border border-surface-border">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-silver-400">
              Total Earned
            </span>
            <TrendingUp className="w-4 h-4 text-gold-400" />
          </div>
          <div className="mt-2.5 text-2xl sm:text-3xl font-bold text-gold-400 tabular-nums">
            {formatPKR(data?.wallet?.totalEarned || 0)}
          </div>
          <p className="text-xs text-silver-400 mt-1">Tasks &amp; referral bonuses</p>
        </div>

        <div className="p-5 rounded-2xl bg-surface border border-surface-border">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-silver-400">
              Pending Withdrawal
            </span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2.5 text-2xl sm:text-3xl font-bold text-amber-400 tabular-nums">
            {formatPKR(data?.wallet?.lockedWithdrawal || 0)}
          </div>
          <p className="text-xs text-silver-400 mt-1">In payout queue</p>
        </div>
      </div>

      {/* Daily Tasks & Active Plan */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-6 rounded-2xl bg-surface border border-surface-border space-y-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-surface-border">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-gold-500/10 text-gold-400">
                <ClipboardCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-semibold text-white text-base">Today&apos;s Tasks</h2>
                <p className="text-xs text-silver-400">
                  {hasActivePlan
                    ? "Open daily tasks, upload proof screenshots, and earn once verified."
                    : "Subscribe to an active plan to begin earning today."}
                </p>
              </div>
            </div>

            <Link
              href="/tasks"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gold-500 text-black text-xs font-semibold hover:bg-gold-400 transition-colors flex-shrink-0"
            >
              <span>Open Tasks</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-silver-400">Daily Progress</span>
              <span className="font-semibold text-white tabular-nums">
                {data?.tasksProgress?.todayCompleted || 0} /{" "}
                {data?.tasksProgress?.dailyQuota || 0} Tasks Submitted
              </span>
            </div>

            <div className="h-2.5 w-full bg-background rounded-full overflow-hidden border border-surface-border">
              <div
                className="h-full bg-gold-500 rounded-full transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-1 border-t border-surface-border/70">
            <div className="pt-3">
              <span className="text-xs text-silver-400 block mb-1">Daily Quota</span>
              <div className="text-lg font-bold text-white tabular-nums">
                {data?.tasksProgress?.dailyQuota || 0} Tasks
              </div>
            </div>

            <div className="pt-3">
              <span className="text-xs text-silver-400 block mb-1">Max Daily Reward</span>
              <div className="text-lg font-bold text-gold-400 tabular-nums">
                {formatPKR(data?.tasksProgress?.dailyPotentialReward || 0)}
              </div>
            </div>
          </div>
        </div>

        {/* Active Plan Snapshot */}
        <div className="p-6 rounded-2xl bg-surface border border-surface-border flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-surface-border">
              <h2 className="font-semibold text-white text-sm flex items-center gap-2">
                <Layers className="w-4 h-4 text-gold-400" />
                Active Plan
              </h2>
              {hasActivePlan ? (
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 text-[10px] font-bold border border-emerald-500/30">
                  ACTIVE
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-md bg-surface-hover text-silver-400 text-[10px] font-bold border border-surface-border">
                  NONE
                </span>
              )}
            </div>

            {hasActivePlan && primarySub ? (
              <div className="space-y-3 pt-3 text-xs">
                <div>
                  <div className="text-base font-bold text-white">{primarySub.plan.name}</div>
                  <div className="text-gold-400 font-bold tabular-nums">
                    {formatPKR(primarySub.plan.price)}
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-surface-border">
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
                    <span className="font-semibold text-emerald-400 tabular-nums">
                      {formatPKR(primarySub.plan.rewardPerTask)}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-silver-400">
                You do not have an active plan yet. Choose a plan to start earning daily.
              </div>
            )}
          </div>

          <Link
            href="/plans"
            className="w-full text-center py-2.5 rounded-xl bg-background hover:bg-surface-hover text-white text-xs font-semibold border border-surface-border transition-colors block"
          >
            {hasActivePlan ? "View All Plans" : "Choose a Plan"}
          </Link>
        </div>
      </div>

      {/* Referral & Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="p-6 rounded-2xl bg-surface border border-surface-border space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
              <Share2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-semibold text-white text-sm">Invite Friends</h2>
              <p className="text-xs text-silver-400">Share your referral link</p>
            </div>
          </div>

          <p className="text-xs text-silver-300 leading-relaxed">
            When a friend joins with your link and activates a plan, your referral bonus is credited automatically.
          </p>

          <div className="space-y-1.5">
            <label className="text-[11px] font-medium text-silver-400 block">
              Your Referral Link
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
                className="flex-1 px-2.5 py-2 bg-background border border-surface-border rounded-xl text-xs font-mono text-gold-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={copyReferralLink}
                className="px-3 py-2 bg-gold-500 text-black text-xs font-semibold rounded-xl hover:bg-gold-400 transition-colors flex items-center gap-1 flex-shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? "Copied" : "Copy"}</span>
              </button>
            </div>
          </div>

          <div className="pt-2.5 space-y-2.5 border-t border-surface-border">
            <div className="flex items-center justify-between text-xs text-silver-400">
              <span>Invited Friends:</span>
              <span className="font-semibold text-white tabular-nums">
                {data?.user?._count?.referrals || 0}
              </span>
            </div>

            {data?.invitedFriends && data.invitedFriends.length > 0 ? (
              <div className="max-h-40 overflow-y-auto divide-y divide-surface-border rounded-xl bg-background/60 border border-surface-border px-3">
                {data.invitedFriends.map((friend) => (
                  <div
                    key={friend.id}
                    className="py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-white truncate">{friend.name}</div>
                      <div className="text-[10px] text-silver-500">
                        Joined {new Date(friend.joinedAt).toLocaleDateString()}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold flex-shrink-0 ${
                        friend.hasActivePlan
                          ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                          : "bg-surface text-silver-400 border border-surface-border"
                      }`}
                    >
                      {friend.hasActivePlan ? "Active Plan" : "Joined"}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-silver-500">
                No invited friends have joined yet.
              </p>
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-surface border border-surface-border space-y-4">
          <div className="flex items-center justify-between pb-2.5 border-b border-surface-border">
            <h2 className="font-semibold text-white text-sm">Recent Activity</h2>
            <Link
              href="/wallet"
              className="text-xs text-gold-400 hover:underline flex items-center gap-1"
            >
              <span>Full History</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="divide-y divide-surface-border">
            {data?.recentTransactions && data.recentTransactions.length > 0 ? (
              data.recentTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="py-3 flex items-center justify-between gap-4 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-white truncate">{tx.description}</div>
                    <div className="text-[11px] text-silver-400 mt-0.5">
                      {tx.type.replace("_", " ")} • {new Date(tx.createdAt).toLocaleDateString()} at{" "}
                      {new Date(tx.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  </div>

                  <div className="text-right flex-shrink-0">
                    <div className="font-bold text-white tabular-nums">
                      {formatPKR(tx.amount)}
                    </div>
                    <span
                      className={`text-[10px] font-semibold ${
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
                No activity yet. Activate a plan and submit tasks to see your earnings here.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
