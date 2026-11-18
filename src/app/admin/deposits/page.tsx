"use client";

import { useEffect, useState, useTransition } from "react";
import Image from "next/image";
import {
  ArrowDownToLine,
  Check,
  X,
  ExternalLink,
  Search,
  Filter,
  Eye,
  AlertCircle,
  Clock,
  ShieldAlert,
} from "lucide-react";

interface DepositItem {
  id: string;
  transactionRef?: string | null;
  screenshotUrl: string;
  status: "PENDING" | "ACTIVE" | "REJECTED" | "EXPIRED";
  adminNote?: string | null;
  createdAt: string;
  startDate?: string | null;
  endDate?: string | null;
  user: {
    id: string;
    name: string;
    email: string;
    phone: string;
  };
  plan: {
    id: string;
    name: string;
    price: string | number;
    durationDays: number;
  };
}

export default function AdminDepositsPage() {
  const [deposits, setDeposits] = useState<DepositItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>("PENDING");
  const [search, setSearch] = useState("");
  const [selectedScreenshot, setSelectedScreenshot] = useState<string | null>(null);

  // Rejection modal state
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchDeposits = async () => {
    setLoading(true);
    try {
      const url = filterStatus === "ALL" ? "/api/admin/deposits" : `/api/admin/deposits?status=${filterStatus}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setDeposits(data.deposits || []);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg("Failed to load deposits");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeposits();
  }, [filterStatus]);

  const handleAction = async (id: string, action: "APPROVE" | "REJECT", adminNote?: string) => {
    setActionLoading(id);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/admin/deposits/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, adminNote }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Action failed");
      }

      // Close reject modal if open
      setRejectId(null);
      setRejectNote("");
      // Refresh list
      await fetchDeposits();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Error updating deposit");
    } finally {
      setActionLoading(null);
    }
  };

  const filteredDeposits = deposits.filter((d) => {
    const q = search.toLowerCase();
    return (
      d.user.name.toLowerCase().includes(q) ||
      d.user.email.toLowerCase().includes(q) ||
      d.user.phone.toLowerCase().includes(q) ||
      (d.transactionRef && d.transactionRef.toLowerCase().includes(q)) ||
      d.plan.name.toLowerCase().includes(q)
    );
  });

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
            <ArrowDownToLine className="w-6 h-6 text-gold-400" />
            Deposit Submissions
          </h1>
          <p className="text-sm text-silver-400 mt-1">
            Verify manual transaction receipts (TID &amp; screenshot) and activate investment subscriptions.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm flex items-center gap-3">
          <ShieldAlert className="w-5 h-5 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Status Tabs */}
        <div className="flex flex-wrap gap-1 p-1 bg-surface rounded-xl border border-surface-border">
          {["PENDING", "ACTIVE", "REJECTED", "ALL"].map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                filterStatus === st
                  ? "bg-gold-500 text-black shadow-[0_0_12px_rgba(245,158,11,0.3)]"
                  : "text-silver-400 hover:text-white"
              }`}
            >
              {st === "ACTIVE" ? "APPROVED" : st}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative min-w-[260px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-silver-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by User, Email, Phone, TID..."
            className="w-full pl-9 pr-4 py-2 bg-surface border border-surface-border rounded-xl text-xs text-white placeholder-silver-500 focus:outline-none focus:border-gold-500 transition-colors"
          />
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-surface border border-surface-border rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-background/80 text-silver-400 uppercase tracking-wider font-semibold border-b border-surface-border">
              <tr>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Plan &amp; Amount</th>
                <th className="px-4 py-3">Transaction ID (TID)</th>
                <th className="px-4 py-3">Payment Proof</th>
                <th className="px-4 py-3">Submitted</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Verification Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-silver-400">
                    <Clock className="w-6 h-6 animate-spin mx-auto mb-2 text-gold-400" />
                    Loading deposit records...
                  </td>
                </tr>
              ) : filteredDeposits.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-silver-400">
                    No deposits matching the selected filter.
                  </td>
                </tr>
              ) : (
                filteredDeposits.map((item) => (
                  <tr key={item.id} className="hover:bg-surface-hover/50 transition-colors">
                    {/* Member */}
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-white">{item.user.name}</div>
                      <div className="text-[11px] text-silver-400">{item.user.email}</div>
                      <div className="text-[11px] font-mono text-silver-500">{item.user.phone}</div>
                    </td>

                    {/* Plan & Amount */}
                    <td className="px-4 py-3.5">
                      <span className="inline-block px-2 py-0.5 rounded bg-surface-border text-gold-400 font-medium text-[11px]">
                        {item.plan.name}
                      </span>
                      <div className="font-bold text-white tabular-nums mt-1 text-sm">
                        {formatPKR(item.plan.price)}
                      </div>
                      <div className="text-[11px] text-silver-500">{item.plan.durationDays} Days cycle</div>
                    </td>

                    {/* Transaction ID */}
                    <td className="px-4 py-3.5">
                      <div className="font-mono font-bold text-gold-400 bg-background/80 px-2 py-1 rounded border border-surface-border inline-block">
                        {item.transactionRef || "N/A"}
                      </div>
                    </td>

                    {/* Payment Proof */}
                    <td className="px-4 py-3.5">
                      {item.screenshotUrl ? (
                        <button
                          onClick={() => setSelectedScreenshot(item.screenshotUrl)}
                          className="group relative block w-14 h-14 rounded-lg overflow-hidden border border-surface-border hover:border-gold-500 transition-colors"
                        >
                          <img
                            src={item.screenshotUrl}
                            alt="Receipt"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                            <Eye className="w-4 h-4 text-white" />
                          </div>
                        </button>
                      ) : (
                        <span className="text-silver-500 text-[11px]">No proof</span>
                      )}
                    </td>

                    {/* Date */}
                    <td className="px-4 py-3.5 text-silver-400">
                      <div>{new Date(item.createdAt).toLocaleDateString()}</div>
                      <div className="text-[11px] text-silver-500">
                        {new Date(item.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center px-2 py-1 rounded-full text-[11px] font-bold ${
                          item.status === "PENDING"
                            ? "bg-amber-500/10 text-amber-400 border border-amber-500/30"
                            : item.status === "ACTIVE"
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                            : item.status === "REJECTED"
                            ? "bg-red-500/10 text-red-400 border border-red-500/30"
                            : "bg-surface-border text-silver-400"
                        }`}
                      >
                        {item.status === "ACTIVE" ? "APPROVED" : item.status}
                      </span>
                      {item.adminNote && (
                        <div className="text-[10px] text-silver-400 mt-1 max-w-[150px] truncate" title={item.adminNote}>
                          Note: {item.adminNote}
                        </div>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3.5 text-right">
                      {item.status === "PENDING" ? (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleAction(item.id, "APPROVE")}
                            disabled={actionLoading === item.id}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500 text-black text-xs font-bold hover:bg-emerald-400 transition-colors disabled:opacity-50"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                          <button
                            onClick={() => {
                              setRejectId(item.id);
                              setRejectNote("");
                            }}
                            disabled={actionLoading === item.id}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-500/15 text-red-400 border border-red-500/30 text-xs font-bold hover:bg-red-500/25 transition-colors disabled:opacity-50"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-silver-500">Processed</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Screenshot Lightbox Modal */}
      {selectedScreenshot && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedScreenshot(null)}
        >
          <div
            className="relative max-w-3xl w-full bg-surface border border-surface-border rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-surface-border">
              <h3 className="font-bold text-white text-sm">Payment Receipt Lightbox</h3>
              <div className="flex items-center gap-3">
                <a
                  href={selectedScreenshot}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-gold-400 hover:underline flex items-center gap-1"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Full Size
                </a>
                <button
                  onClick={() => setSelectedScreenshot(null)}
                  className="p-1 text-silver-400 hover:text-white rounded-lg hover:bg-surface-border"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="p-4 max-h-[80vh] overflow-auto flex items-center justify-center bg-black/40">
              <img
                src={selectedScreenshot}
                alt="Payment Receipt Preview"
                className="max-w-full max-h-[70vh] object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectId && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-surface border border-surface-border rounded-2xl p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-red-400" />
              Reject Deposit Request
            </h3>
            <p className="text-xs text-silver-400">
              Please enter the reason for rejecting this deposit. This note will be recorded in the audit trail.
            </p>
            <div>
              <textarea
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                placeholder="e.g. Invalid Transaction ID, Amount mismatch, Duplicate screenshot"
                rows={3}
                className="w-full p-3 bg-background border border-surface-border rounded-xl text-xs text-white placeholder-silver-500 focus:outline-none focus:border-red-500"
              />
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setRejectId(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-silver-300 hover:bg-surface-border transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleAction(rejectId, "REJECT", rejectNote)}
                disabled={actionLoading === rejectId}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-red-500 text-white hover:bg-red-400 transition-colors disabled:opacity-50"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
