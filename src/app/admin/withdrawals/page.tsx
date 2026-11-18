"use client";

import { useEffect, useState, useRef } from "react";
import {
  ArrowUpFromLine,
  Check,
  X,
  Copy,
  ExternalLink,
  Search,
  Upload,
  Clock,
  ShieldAlert,
  CreditCard,
  Eye,
  FileCheck,
} from "lucide-react";

interface WithdrawalItem {
  id: string;
  amount: string | number;
  paymentMethod: string;
  accountTitle: string;
  accountNumber: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  payoutProofUrl?: string | null;
  adminNote?: string | null;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    phone: string;
  };
}

export default function AdminWithdrawalsPage() {
  const [withdrawals, setWithdrawals] = useState<WithdrawalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>("PENDING");
  const [search, setSearch] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Approval modal state
  const [approveItem, setApproveItem] = useState<WithdrawalItem | null>(null);
  const [payoutProofUrl, setPayoutProofUrl] = useState("");
  const [approveNote, setApproveNote] = useState("");
  const [uploadingProof, setUploadingProof] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Rejection modal state
  const [rejectItem, setRejectItem] = useState<WithdrawalItem | null>(null);
  const [rejectNote, setRejectNote] = useState("");

  const [actionLoading, setActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedProof, setSelectedProof] = useState<string | null>(null);

  const fetchWithdrawals = async () => {
    setLoading(true);
    try {
      const url = filterStatus === "ALL" ? "/api/admin/withdrawals" : `/api/admin/withdrawals?status=${filterStatus}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setWithdrawals(data.withdrawals || []);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg("Failed to load withdrawal requests");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWithdrawals();
  }, [filterStatus]);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingProof(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "payouts");

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Upload failed");
      }

      const { url } = await res.json();
      setPayoutProofUrl(url);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to upload payout proof");
    } finally {
      setUploadingProof(false);
    }
  };

  const executeApproval = async () => {
    if (!approveItem) return;
    setActionLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/admin/withdrawals/${approveItem.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "APPROVE",
          adminNote: approveNote || undefined,
          payoutProofUrl: payoutProofUrl || undefined,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Approval failed");
      }

      setApproveItem(null);
      setPayoutProofUrl("");
      setApproveNote("");
      await fetchWithdrawals();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Error approving withdrawal");
    } finally {
      setActionLoading(false);
    }
  };

  const executeRejection = async () => {
    if (!rejectItem) return;
    setActionLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/admin/withdrawals/${rejectItem.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "REJECT",
          adminNote: rejectNote || "Details incorrect or invalid account",
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Rejection failed");
      }

      setRejectItem(null);
      setRejectNote("");
      await fetchWithdrawals();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Error rejecting withdrawal");
    } finally {
      setActionLoading(false);
    }
  };

  const filteredWithdrawals = withdrawals.filter((w) => {
    const q = search.toLowerCase();
    return (
      w.user.name.toLowerCase().includes(q) ||
      w.user.email.toLowerCase().includes(q) ||
      w.accountTitle.toLowerCase().includes(q) ||
      w.accountNumber.toLowerCase().includes(q) ||
      w.paymentMethod.toLowerCase().includes(q)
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
            <ArrowUpFromLine className="w-6 h-6 text-amber-400" />
            Withdrawal Payout Requests
          </h1>
          <p className="text-sm text-silver-400 mt-1">
            Execute user balance payouts, verify recipient accounts, and attach bank transfer receipts.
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
          {["PENDING", "APPROVED", "REJECTED", "ALL"].map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                filterStatus === st
                  ? "bg-amber-400 text-black shadow-[0_0_12px_rgba(251,191,36,0.3)]"
                  : "text-silver-400 hover:text-white"
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative min-w-[280px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-silver-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Member, Account, Bank..."
            className="w-full pl-9 pr-4 py-2 bg-surface border border-surface-border rounded-xl text-xs text-white placeholder-silver-500 focus:outline-none focus:border-amber-400 transition-colors"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-surface border border-surface-border rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-background/80 text-silver-400 uppercase tracking-wider font-semibold border-b border-surface-border">
              <tr>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Payout Amount</th>
                <th className="px-4 py-3">Payment Channel</th>
                <th className="px-4 py-3">Account Details</th>
                <th className="px-4 py-3">Requested</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Transfer Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-silver-400">
                    <Clock className="w-6 h-6 animate-spin mx-auto mb-2 text-amber-400" />
                    Loading withdrawal queue...
                  </td>
                </tr>
              ) : filteredWithdrawals.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-silver-400">
                    No withdrawal requests matching the selected filter.
                  </td>
                </tr>
              ) : (
                filteredWithdrawals.map((w) => (
                  <tr key={w.id} className="hover:bg-surface-hover/50 transition-colors">
                    {/* Member */}
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-white">{w.user.name}</div>
                      <div className="text-[11px] text-silver-400">{w.user.email}</div>
                      <div className="text-[11px] font-mono text-silver-500">{w.user.phone}</div>
                    </td>

                    {/* Amount */}
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-white tabular-nums text-base">
                        {formatPKR(w.amount)}
                      </div>
                    </td>

                    {/* Channel */}
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface-border text-amber-400 font-semibold text-[11px]">
                        <CreditCard className="w-3 h-3" />
                        {w.paymentMethod}
                      </span>
                    </td>

                    {/* Account Details */}
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-white">{w.accountTitle}</div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="font-mono text-gold-400 bg-background/80 px-2 py-0.5 rounded border border-surface-border text-xs">
                          {w.accountNumber}
                        </span>
                        <button
                          onClick={() => copyToClipboard(w.accountNumber, w.id)}
                          className="p-1 rounded hover:bg-surface-border text-silver-400 hover:text-white transition-colors"
                          title="Copy Account Number"
                        >
                          {copiedId === w.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </td>

                    {/* Date */}
                    <td className="px-4 py-3.5 text-silver-400">
                      <div>{new Date(w.createdAt).toLocaleDateString()}</div>
                      <div className="text-[11px] text-silver-500">
                        {new Date(w.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center px-2 py-1 rounded-full text-[11px] font-bold ${
                          w.status === "PENDING"
                            ? "bg-amber-500/10 text-amber-400 border border-amber-500/30"
                            : w.status === "APPROVED"
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                            : "bg-red-500/10 text-red-400 border border-red-500/30"
                        }`}
                      >
                        {w.status}
                      </span>
                      {w.payoutProofUrl && (
                        <div className="mt-1">
                          <button
                            onClick={() => setSelectedProof(w.payoutProofUrl!)}
                            className="inline-flex items-center gap-1 text-[11px] text-blue-400 hover:underline"
                          >
                            <Eye className="w-3 h-3" />
                            View Receipt
                          </button>
                        </div>
                      )}
                      {w.adminNote && (
                        <div className="text-[10px] text-silver-400 mt-1 max-w-[150px] truncate" title={w.adminNote}>
                          Note: {w.adminNote}
                        </div>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3.5 text-right">
                      {w.status === "PENDING" ? (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => {
                              setApproveItem(w);
                              setPayoutProofUrl("");
                              setApproveNote("");
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500 text-black text-xs font-bold hover:bg-emerald-400 transition-colors"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Mark Paid</span>
                          </button>
                          <button
                            onClick={() => {
                              setRejectItem(w);
                              setRejectNote("");
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-500/15 text-red-400 border border-red-500/30 text-xs font-bold hover:bg-red-500/25 transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Reject &amp; Refund</span>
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

      {/* Approve / Mark Paid Modal */}
      {approveItem && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-surface border border-surface-border rounded-2xl p-6 space-y-5 shadow-2xl">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <FileCheck className="w-5 h-5 text-emerald-400" />
              Confirm Payout Transfer
            </h3>

            <div className="p-4 rounded-xl bg-background border border-surface-border space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-silver-400">Recipient:</span>
                <span className="font-semibold text-white">{approveItem.user.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-silver-400">Amount to send:</span>
                <span className="font-bold text-emerald-400 text-sm">{formatPKR(approveItem.amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-silver-400">Method &amp; Account:</span>
                <span className="font-mono text-white">
                  {approveItem.paymentMethod} - {approveItem.accountNumber} ({approveItem.accountTitle})
                </span>
              </div>
            </div>

            {/* Receipt Upload */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-silver-300 block">
                Transfer Receipt / Payout Screenshot (Optional)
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
                  disabled={uploadingProof}
                  className="px-3.5 py-2 rounded-xl bg-surface-border hover:bg-surface-hover text-white text-xs font-medium flex items-center gap-2 border border-surface-border transition-colors disabled:opacity-50"
                >
                  <Upload className="w-4 h-4 text-gold-400" />
                  <span>{uploadingProof ? "Compressing & Uploading..." : "Upload Proof"}</span>
                </button>
                {payoutProofUrl && (
                  <span className="text-xs text-emerald-400 flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" />
                    Receipt attached
                  </span>
                )}
              </div>
            </div>

            {/* Note input */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-silver-300 block">
                Transfer Transaction ID / Admin Note (Optional)
              </label>
              <input
                type="text"
                value={approveNote}
                onChange={(e) => setApproveNote(e.target.value)}
                placeholder="e.g. Bank Ref #184719329"
                className="w-full px-3 py-2 bg-background border border-surface-border rounded-xl text-xs text-white placeholder-silver-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-surface-border">
              <button
                onClick={() => setApproveItem(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-silver-300 hover:bg-surface-border transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={executeApproval}
                disabled={actionLoading || uploadingProof}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-500 text-black hover:bg-emerald-400 transition-colors disabled:opacity-50 shadow-[0_0_15px_rgba(16,185,129,0.3)]"
              >
                {actionLoading ? "Processing..." : "Confirm & Mark Paid"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectItem && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-surface border border-surface-border rounded-2xl p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-red-400" />
              Reject &amp; Refund Withdrawal
            </h3>
            <p className="text-xs text-silver-400">
              Rejecting this request will automatically refund{" "}
              <span className="font-bold text-white">{formatPKR(rejectItem.amount)}</span> back to the user&apos;s available
              wallet balance.
            </p>
            <div>
              <label className="text-xs font-semibold text-silver-300 block mb-1">
                Reason for Rejection (Required)
              </label>
              <textarea
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                placeholder="e.g. Title does not match EasyPaisa account, Inactive account number"
                rows={3}
                className="w-full p-3 bg-background border border-surface-border rounded-xl text-xs text-white placeholder-silver-500 focus:outline-none focus:border-red-500"
              />
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setRejectItem(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-silver-300 hover:bg-surface-border transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={executeRejection}
                disabled={actionLoading}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-red-500 text-white hover:bg-red-400 transition-colors disabled:opacity-50"
              >
                {actionLoading ? "Processing..." : "Refund & Reject"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Proof Viewer Lightbox */}
      {selectedProof && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedProof(null)}
        >
          <div
            className="relative max-w-3xl w-full bg-surface border border-surface-border rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-surface-border">
              <h3 className="font-bold text-white text-sm">Transfer Receipt Proof</h3>
              <button
                onClick={() => setSelectedProof(null)}
                className="p-1 text-silver-400 hover:text-white rounded-lg hover:bg-surface-border"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 max-h-[80vh] overflow-auto flex items-center justify-center bg-black/40">
              <img
                src={selectedProof}
                alt="Payout Receipt"
                className="max-w-full max-h-[70vh] object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
