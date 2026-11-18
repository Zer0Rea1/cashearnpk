"use client";

import { useEffect, useState } from "react";
import {
  Users,
  Search,
  ShieldBan,
  ShieldCheck,
  Clock,
  ShieldAlert,
  Wallet,
  Share2,
} from "lucide-react";

interface UserItem {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "USER" | "ADMIN";
  isBanned: boolean;
  referralCode: string;
  createdAt: string;
  wallet?: {
    availableBalance: string | number;
    lockedWithdrawal: string | number;
    totalEarned: string | number;
  } | null;
  subscriptions: Array<{
    id: string;
    plan: { name: string };
    startDate?: string | null;
    endDate?: string | null;
  }>;
  _count: {
    referrals: number;
    taskLogs: number;
    withdrawals: number;
  };
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/users");
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users || []);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg("Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const toggleBan = async (user: UserItem) => {
    const action = user.isBanned ? "unban" : "ban";
    if (!confirm(`Are you sure you want to ${action} ${user.name}?`)) return;

    setActionLoading(user.id);
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isBanned: !user.isBanned }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update ban status");
      }

      await fetchUsers();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Error modifying user");
    } finally {
      setActionLoading(null);
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = search.toLowerCase();
    return (
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.phone.toLowerCase().includes(q) ||
      u.referralCode.toLowerCase().includes(q)
    );
  });

  const formatPKR = (amount?: number | string | null) => {
    return new Intl.NumberFormat("en-PK", {
      style: "currency",
      currency: "PKR",
      maximumFractionDigits: 0,
    }).format(Number(amount || 0));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-surface-border">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Users className="w-6 h-6 text-purple-400" />
            Member Directory
          </h1>
          <p className="text-sm text-silver-400 mt-1">
            View member wallets, active subscriptions, referrals, and enforce account bans.
          </p>
        </div>

        {/* Search */}
        <div className="relative min-w-[280px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-silver-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Member, Phone, Email, Code..."
            className="w-full pl-9 pr-4 py-2 bg-surface border border-surface-border rounded-xl text-xs text-white placeholder-silver-500 focus:outline-none focus:border-purple-400 transition-colors"
          />
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm flex items-center gap-3">
          <ShieldAlert className="w-5 h-5 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Users Table */}
      <div className="bg-surface border border-surface-border rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-background/80 text-silver-400 uppercase tracking-wider font-semibold border-b border-surface-border">
              <tr>
                <th className="px-4 py-3">Member Details</th>
                <th className="px-4 py-3">Wallet Balances</th>
                <th className="px-4 py-3">Active Subscription</th>
                <th className="px-4 py-3">Referrals &amp; Activity</th>
                <th className="px-4 py-3">Joined Date</th>
                <th className="px-4 py-3 text-right">Account Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-silver-400">
                    <Clock className="w-6 h-6 animate-spin mx-auto mb-2 text-purple-400" />
                    Loading members...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-silver-400">
                    No users matching criteria.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const activeSub = u.subscriptions[0];

                  return (
                    <tr key={u.id} className="hover:bg-surface-hover/50 transition-colors">
                      {/* Member Info */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-white text-sm">{u.name}</span>
                          {u.role === "ADMIN" && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-gold-500/20 text-gold-400 font-bold">
                              ADMIN
                            </span>
                          )}
                          {u.isBanned && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-red-500/20 text-red-400 font-bold">
                              BANNED
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-silver-400 mt-0.5">{u.email}</div>
                        <div className="text-[11px] font-mono text-silver-500">{u.phone}</div>
                      </td>

                      {/* Wallet */}
                      <td className="px-4 py-3.5">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="text-silver-500 text-[10px]">Available:</span>
                            <span className="font-bold text-white tabular-nums">
                              {formatPKR(u.wallet?.availableBalance)}
                            </span>
                          </div>
                          {Number(u.wallet?.lockedWithdrawal || 0) > 0 && (
                            <div className="flex items-center gap-2">
                              <span className="text-silver-500 text-[10px]">Locked:</span>
                              <span className="font-mono text-amber-400 tabular-nums">
                                {formatPKR(u.wallet?.lockedWithdrawal)}
                              </span>
                            </div>
                          )}
                          <div className="flex items-center gap-2">
                            <span className="text-silver-500 text-[10px]">Earned:</span>
                            <span className="text-emerald-400 text-[11px] tabular-nums font-semibold">
                              {formatPKR(u.wallet?.totalEarned)}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Active Sub */}
                      <td className="px-4 py-3.5">
                        {activeSub ? (
                          <div className="inline-block px-2.5 py-1 rounded-lg bg-gold-500/10 border border-gold-500/30 text-gold-400 font-semibold text-xs">
                            {activeSub.plan.name}
                          </div>
                        ) : (
                          <span className="text-silver-500 text-[11px]">Free Tier / None</span>
                        )}
                      </td>

                      {/* Referrals & Tasks */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5 text-xs text-silver-300">
                          <Share2 className="w-3.5 h-3.5 text-purple-400" />
                          <span>{u._count.referrals} Referrals</span>
                        </div>
                        <div className="text-[11px] font-mono text-silver-500 mt-0.5">
                          Code: {u.referralCode}
                        </div>
                        <div className="text-[10px] text-silver-400 mt-0.5">
                          {u._count.taskLogs} Tasks completed
                        </div>
                      </td>

                      {/* Joined Date */}
                      <td className="px-4 py-3.5 text-silver-400">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>

                      {/* Ban/Unban */}
                      <td className="px-4 py-3.5 text-right">
                        {u.role !== "ADMIN" && (
                          <button
                            onClick={() => toggleBan(u)}
                            disabled={actionLoading === u.id}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors disabled:opacity-50 ${
                              u.isBanned
                                ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25"
                                : "bg-red-500/15 text-red-400 border border-red-500/30 hover:bg-red-500/25"
                            }`}
                          >
                            {u.isBanned ? (
                              <>
                                <ShieldCheck className="w-3.5 h-3.5" />
                                <span>Unban User</span>
                              </>
                            ) : (
                              <>
                                <ShieldBan className="w-3.5 h-3.5" />
                                <span>Ban User</span>
                              </>
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
