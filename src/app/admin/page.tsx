"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Users,
  Layers,
  CheckCircle2,
  AlertCircle,
  PlaySquare,
  TrendingUp,
  Settings,
  RefreshCw,
  Clock,
  ArrowRight,
  ClipboardCheck,
} from "lucide-react";

interface StatsData {
  pendingDepositsCount: number;
  pendingDepositsAmount: number;
  pendingWithdrawalsCount: number;
  pendingWithdrawalsAmount: number;
  pendingTaskProofsCount: number;
  activeSubscriptionsCount: number;
  totalUsersCount: number;
  totalDepositsApproved: number;
  totalWithdrawalsApproved: number;
  todayTasksCount: number;
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadStats = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const res = await fetch("/api/admin/stats");
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (err) {
      console.error("Failed to load admin stats", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadStats();
    const interval = setInterval(() => loadStats(), 30000);
    return () => clearInterval(interval);
  }, []);

  const formatPKR = (amount: number) => {
    return new Intl.NumberFormat("en-PK", {
      style: "currency",
      currency: "PKR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-surface-border">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            Control Center Overview
          </h1>
          <p className="text-sm text-silver-400 mt-1">
            Real-time ledger liability, pending queues, and system performance.
          </p>
        </div>

        <button
          onClick={() => loadStats(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-surface border border-surface-border text-sm font-medium text-silver-300 hover:text-white hover:bg-surface-hover transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin text-gold-400" : ""}`} />
          <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
        </button>
      </div>

      {/* Action Required Banners */}
      {stats && (stats.pendingDepositsCount > 0 || stats.pendingWithdrawalsCount > 0 || stats.pendingTaskProofsCount > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {stats.pendingDepositsCount > 0 && (
            <div className="p-4 rounded-xl bg-gold-500/10 border border-gold-500/30 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-lg bg-gold-500/20 text-gold-400">
                  <ArrowDownToLine className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-white text-sm">
                    {stats.pendingDepositsCount} Deposit{stats.pendingDepositsCount > 1 ? "s" : ""} Pending Approval
                  </h4>
                  <p className="text-xs text-silver-400">
                    Volume: <span className="font-bold text-gold-400 tabular-nums">{formatPKR(stats.pendingDepositsAmount)}</span>
                  </p>
                </div>
              </div>
              <Link
                href="/admin/deposits"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gold-500 text-black text-xs font-bold hover:bg-gold-400 transition-colors shadow-[0_0_12px_rgba(245,158,11,0.3)]"
              >
                <span>Verify</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}

          {stats.pendingWithdrawalsCount > 0 && (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-lg bg-amber-500/20 text-amber-400">
                  <ArrowUpFromLine className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-white text-sm">
                    {stats.pendingWithdrawalsCount} Payout{stats.pendingWithdrawalsCount > 1 ? "s" : ""} Awaiting Transfer
                  </h4>
                  <p className="text-xs text-silver-400">
                    Volume: <span className="font-bold text-amber-400 tabular-nums">{formatPKR(stats.pendingWithdrawalsAmount)}</span>
                  </p>
                </div>
              </div>
              <Link
                href="/admin/withdrawals"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 text-black text-xs font-bold hover:bg-amber-300 transition-colors shadow-[0_0_12px_rgba(251,191,36,0.3)]"
              >
                <span>Process</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}

          {stats.pendingTaskProofsCount > 0 && (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-lg bg-emerald-500/20 text-emerald-400">
                  <ClipboardCheck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-white text-sm">
                    {stats.pendingTaskProofsCount} Task Proof{stats.pendingTaskProofsCount > 1 ? "s" : ""} Pending Review
                  </h4>
                  <p className="text-xs text-silver-400">
                    Verify screenshots &amp; pay users
                  </p>
                </div>
              </div>
              <Link
                href="/admin/task-proofs"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-400 text-black text-xs font-bold hover:bg-emerald-300 transition-colors shadow-[0_0_12px_rgba(52,211,153,0.3)]"
              >
                <span>Review</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Approved Deposits */}
        <div className="p-5 rounded-xl bg-surface border border-surface-border">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-silver-400">
              Total Deposits
            </span>
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-white tabular-nums">
              {loading ? "..." : formatPKR(stats?.totalDepositsApproved || 0)}
            </div>
            <p className="text-xs text-silver-400 mt-1">Processed & verified lifetime</p>
          </div>
        </div>

        {/* Approved Withdrawals */}
        <div className="p-5 rounded-xl bg-surface border border-surface-border">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-silver-400">
              Total Payouts
            </span>
            <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-white tabular-nums">
              {loading ? "..." : formatPKR(stats?.totalWithdrawalsApproved || 0)}
            </div>
            <p className="text-xs text-silver-400 mt-1">Paid out to client accounts</p>
          </div>
        </div>

        {/* Active Subscriptions */}
        <div className="p-5 rounded-xl bg-surface border border-surface-border">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-silver-400">
              Active Plans
            </span>
            <div className="p-2 rounded-lg bg-gold-500/10 text-gold-400">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-white tabular-nums">
              {loading ? "..." : (stats?.activeSubscriptionsCount ?? 0)}
            </div>
            <p className="text-xs text-silver-400 mt-1">Earning daily rewards</p>
          </div>
        </div>

        {/* Registered Users */}
        <div className="p-5 rounded-xl bg-surface border border-surface-border">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-silver-400">
              Total Members
            </span>
            <div className="p-2 rounded-lg bg-purple-500/10 text-purple-400">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-white tabular-nums">
              {loading ? "..." : (stats?.totalUsersCount ?? 0)}
            </div>
            <p className="text-xs text-silver-400 mt-1">Registered investor profiles</p>
          </div>
        </div>
      </div>

      {/* Secondary Metrics & Quick Operations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Activity */}
        <div className="p-5 rounded-xl bg-surface border border-surface-border space-y-4">
          <h3 className="font-semibold text-white text-base flex items-center gap-2">
            <Clock className="w-4 h-4 text-gold-400" />
            <span>Today&apos;s Operations</span>
          </h3>

          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between p-3 rounded-lg bg-background/50 border border-surface-border/50">
              <div className="flex items-center gap-2.5">
                <PlaySquare className="w-4 h-4 text-emerald-400" />
                <span className="text-sm text-silver-300">Tasks Completed Today</span>
              </div>
              <span className="text-sm font-bold text-white tabular-nums">
                {loading ? "..." : (stats?.todayTasksCount ?? 0)}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-background/50 border border-surface-border/50">
              <div className="flex items-center gap-2.5">
                <ArrowDownToLine className="w-4 h-4 text-gold-400" />
                <span className="text-sm text-silver-300">Pending Deposit Requests</span>
              </div>
              <span className="text-sm font-bold text-gold-400 tabular-nums">
                {loading ? "..." : (stats?.pendingDepositsCount ?? 0)}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-background/50 border border-surface-border/50">
              <div className="flex items-center gap-2.5">
                <ArrowUpFromLine className="w-4 h-4 text-amber-400" />
                <span className="text-sm text-silver-300">Pending Withdrawal Payouts</span>
              </div>
              <span className="text-sm font-bold text-amber-400 tabular-nums">
                {loading ? "..." : (stats?.pendingWithdrawalsCount ?? 0)}
              </span>
            </div>
          </div>
        </div>

        {/* Quick Operations Links */}
        <div className="lg:col-span-2 p-5 rounded-xl bg-surface border border-surface-border space-y-4">
          <h3 className="font-semibold text-white text-base flex items-center gap-2">
            <span>Fast Administration Actions</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <Link
              href="/admin/deposits"
              className="p-4 rounded-lg bg-background/50 border border-surface-border hover:border-gold-500/50 hover:bg-surface-hover transition-all group flex items-start gap-3"
            >
              <div className="p-2.5 rounded-lg bg-gold-500/10 text-gold-400 group-hover:scale-105 transition-transform">
                <ArrowDownToLine className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-white group-hover:text-gold-400 transition-colors">
                  Deposit Approvals
                </div>
                <div className="text-xs text-silver-400 mt-0.5">
                  Inspect TID &amp; payment screenshots
                </div>
              </div>
            </Link>

            <Link
              href="/admin/withdrawals"
              className="p-4 rounded-lg bg-background/50 border border-surface-border hover:border-amber-400/50 hover:bg-surface-hover transition-all group flex items-start gap-3"
            >
              <div className="p-2.5 rounded-lg bg-amber-400/10 text-amber-400 group-hover:scale-105 transition-transform">
                <ArrowUpFromLine className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-white group-hover:text-amber-400 transition-colors">
                  Withdrawal Payouts
                </div>
                <div className="text-xs text-silver-400 mt-0.5">
                  Execute bank/EasyPaisa transfers
                </div>
              </div>
            </Link>

            <Link
              href="/admin/plans"
              className="p-4 rounded-lg bg-background/50 border border-surface-border hover:border-blue-500/50 hover:bg-surface-hover transition-all group flex items-start gap-3"
            >
              <div className="p-2.5 rounded-lg bg-blue-500/10 text-blue-400 group-hover:scale-105 transition-transform">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-white group-hover:text-blue-400 transition-colors">
                  Investment Plans
                </div>
                <div className="text-xs text-silver-400 mt-0.5">
                  Configure pricing, duration &amp; rewards
                </div>
              </div>
            </Link>

            <Link
              href="/admin/tasks"
              className="p-4 rounded-lg bg-background/50 border border-surface-border hover:border-red-500/50 hover:bg-surface-hover transition-all group flex items-start gap-3"
            >
              <div className="p-2.5 rounded-lg bg-red-500/10 text-red-400 group-hover:scale-105 transition-transform">
                <PlaySquare className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-white group-hover:text-red-400 transition-colors">
                  Daily Tasks Library
                </div>
                <div className="text-xs text-silver-400 mt-0.5">
                  Add task links, instructions &amp; timers
                </div>
              </div>
            </Link>

            <Link
              href="/admin/users"
              className="p-4 rounded-lg bg-background/50 border border-surface-border hover:border-purple-500/50 hover:bg-surface-hover transition-all group flex items-start gap-3"
            >
              <div className="p-2.5 rounded-lg bg-purple-500/10 text-purple-400 group-hover:scale-105 transition-transform">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-white group-hover:text-purple-400 transition-colors">
                  User Directory
                </div>
                <div className="text-xs text-silver-400 mt-0.5">
                  Inspect wallets &amp; toggle ban status
                </div>
              </div>
            </Link>

            <Link
              href="/admin/settings"
              className="p-4 rounded-lg bg-background/50 border border-surface-border hover:border-silver-400/50 hover:bg-surface-hover transition-all group flex items-start gap-3"
            >
              <div className="p-2.5 rounded-lg bg-silver-400/10 text-silver-300 group-hover:scale-105 transition-transform">
                <Settings className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-white group-hover:text-silver-200 transition-colors">
                  System Settings
                </div>
                <div className="text-xs text-silver-400 mt-0.5">
                  Receiving accounts &amp; referral %
                </div>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
