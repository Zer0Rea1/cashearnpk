"use client";

import { useEffect, useState } from "react";
import {
  Wallet,
  ArrowUpFromLine,
  ArrowDownToLine,
  Clock,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  Eye,
  Plus,
  ShieldCheck,
  X,
  FileText,
  Layers,
  Sparkles,
} from "lucide-react";

interface WalletData {
  wallet: {
    availableBalance: number;
    lockedWithdrawal: number;
    totalEarned: number;
  };
  minWithdrawalAmount: number;
  subscriptions: Array<{
    id: string;
    transactionRef?: string | null;
    screenshotUrl: string;
    status: string;
    adminNote?: string | null;
    createdAt: string;
    plan: {
      name: string;
      price: string | number;
    };
  }>;
  withdrawals: Array<{
    id: string;
    amount: string | number;
    paymentMethod: string;
    accountTitle: string;
    accountNumber: string;
    status: string;
    payoutProofUrl?: string | null;
    adminNote?: string | null;
    createdAt: string;
  }>;
  transactions: Array<{
    id: string;
    type: string;
    amount: string | number;
    status: string;
    description: string;
    createdAt: string;
  }>;
}

export default function ClientWalletPage() {
  const [data, setData] = useState<WalletData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"WITHDRAWALS" | "DEPOSITS" | "TRANSACTIONS">("WITHDRAWALS");

  // Withdrawal Modal State
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState<number | string>("");
  const [paymentMethod, setPaymentMethod] = useState("EasyPaisa");
  const [accountTitle, setAccountTitle] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Receipt Lightbox
  const [selectedReceipt, setSelectedReceipt] = useState<string | null>(null);

  const fetchWallet = async () => {
    try {
      const res = await fetch("/api/user/wallet");
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWallet();
  }, []);

  const handleRequestWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const num = Number(withdrawAmount);
    if (!num || num <= 0) {
      setErrorMsg("Please enter a valid withdrawal amount.");
      return;
    }

    if (data?.minWithdrawalAmount && num < data.minWithdrawalAmount) {
      setErrorMsg(`Minimum withdrawal limit is ${data.minWithdrawalAmount} PKR.`);
      return;
    }

    if (data?.wallet?.availableBalance && num > data.wallet.availableBalance) {
      setErrorMsg("Requested amount exceeds your available balance.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/withdrawals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: num,
          paymentMethod,
          accountTitle,
          accountNumber,
        }),
      });

      if (!res.ok) {
        const json = await res.json();
        throw new Error(json.error || "Failed to submit withdrawal");
      }

      setSuccessMsg("Withdrawal request submitted! Funds have been locked awaiting payment transfer.");
      setTimeout(() => {
        setIsWithdrawModalOpen(false);
        setWithdrawAmount("");
        setAccountTitle("");
        setAccountNumber("");
        setSuccessMsg(null);
        fetchWallet();
      }, 2000);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Error submitting withdrawal");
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

  if (loading) {
    return (
      <div className="py-20 text-center text-silver-400">
        <Clock className="w-8 h-8 animate-spin mx-auto mb-3 text-gold-400" />
        <p className="text-sm font-medium">Loading wallet ledger...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-surface-border">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-500/10 border border-gold-500/30 text-gold-400 text-xs font-semibold mb-2">
            <Wallet className="w-3.5 h-3.5" />
            <span>Atomic Balance Ledger</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Financial Center &amp; Payouts
          </h1>
          <p className="text-sm text-silver-400 mt-0.5">
            Manage your available cash balance, track pending transfers, and audit your complete transaction history.
          </p>
        </div>

        <button
          onClick={() => {
            setIsWithdrawModalOpen(true);
            setErrorMsg(null);
            setSuccessMsg(null);
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gold-500 text-black text-xs font-bold hover:bg-gold-400 transition-colors shadow-[0_0_15px_rgba(245,158,11,0.3)]"
        >
          <ArrowUpFromLine className="w-4 h-4" />
          <span>Request Payout</span>
        </button>
      </div>

      {/* Balance Bento Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="p-6 rounded-2xl bg-surface border border-surface-border relative group shadow-xl">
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
            <p className="text-xs text-silver-400 mt-1">Ready for instant payout request</p>
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-surface border border-surface-border shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-silver-400 uppercase tracking-wider">
              Pending Locked Balance
            </span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-amber-400 tabular-nums">
              {formatPKR(data?.wallet?.lockedWithdrawal || 0)}
            </div>
            <p className="text-xs text-silver-400 mt-1">Awaiting admin bank transfer</p>
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-surface border border-surface-border shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-silver-400 uppercase tracking-wider">
              Lifetime Earnings
            </span>
            <div className="p-2 rounded-xl bg-gold-500/10 text-gold-400">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-gold-400 tabular-nums">
              {formatPKR(data?.wallet?.totalEarned || 0)}
            </div>
            <p className="text-xs text-silver-400 mt-1">Total revenue generated</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 border-b border-surface-border pb-3">
          <button
            onClick={() => setActiveTab("WITHDRAWALS")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === "WITHDRAWALS"
                ? "bg-gold-500 text-black shadow-[0_0_12px_rgba(245,158,11,0.25)]"
                : "text-silver-400 hover:text-white hover:bg-surface"
            }`}
          >
            Withdrawal Requests ({data?.withdrawals?.length || 0})
          </button>

          <button
            onClick={() => setActiveTab("DEPOSITS")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === "DEPOSITS"
                ? "bg-gold-500 text-black shadow-[0_0_12px_rgba(245,158,11,0.25)]"
                : "text-silver-400 hover:text-white hover:bg-surface"
            }`}
          >
            Deposit Submissions ({data?.subscriptions?.length || 0})
          </button>

          <button
            onClick={() => setActiveTab("TRANSACTIONS")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === "TRANSACTIONS"
                ? "bg-gold-500 text-black shadow-[0_0_12px_rgba(245,158,11,0.25)]"
                : "text-silver-400 hover:text-white hover:bg-surface"
            }`}
          >
            Transaction Ledger ({data?.transactions?.length || 0})
          </button>
        </div>

        {/* Tab 1: Withdrawals */}
        {activeTab === "WITHDRAWALS" && (
          <div className="bg-surface border border-surface-border rounded-2xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-background/80 text-silver-400 uppercase tracking-wider font-semibold border-b border-surface-border">
                  <tr>
                    <th className="px-4 py-3">Payout Amount</th>
                    <th className="px-4 py-3">Payment Channel</th>
                    <th className="px-4 py-3">Recipient Account</th>
                    <th className="px-4 py-3">Submitted</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Transfer Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {!data?.withdrawals || data.withdrawals.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-12 text-center text-silver-400">
                        No withdrawal requests found. Click &quot;Request Payout&quot; to transfer available funds.
                      </td>
                    </tr>
                  ) : (
                    data.withdrawals.map((w) => (
                      <tr key={w.id} className="hover:bg-surface-hover/50 transition-colors">
                        <td className="px-4 py-3.5 font-bold text-white tabular-nums text-sm">
                          {formatPKR(w.amount)}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="inline-block px-2.5 py-1 rounded-md bg-surface-border text-amber-400 font-semibold text-[11px]">
                            {w.paymentMethod}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-white">{w.accountTitle}</div>
                          <div className="font-mono text-silver-400 text-[11px]">
                            {w.accountNumber}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-silver-400">
                          {new Date(w.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              w.status === "PENDING"
                                ? "bg-amber-500/10 text-amber-400 border border-amber-500/30"
                                : w.status === "APPROVED"
                                ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                                : "bg-red-500/10 text-red-400 border border-red-500/30"
                            }`}
                          >
                            {w.status}
                          </span>
                          {w.adminNote && (
                            <div className="text-[10px] text-silver-500 mt-0.5">
                              {w.adminNote}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          {w.payoutProofUrl ? (
                            <button
                              onClick={() => setSelectedReceipt(w.payoutProofUrl!)}
                              className="text-xs text-blue-400 hover:underline inline-flex items-center gap-1"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>View Receipt</span>
                            </button>
                          ) : (
                            <span className="text-silver-500 text-[11px]">Processing</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 2: Deposits */}
        {activeTab === "DEPOSITS" && (
          <div className="bg-surface border border-surface-border rounded-2xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-background/80 text-silver-400 uppercase tracking-wider font-semibold border-b border-surface-border">
                  <tr>
                    <th className="px-4 py-3">Plan Subscribed</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Transaction ID (TID)</th>
                    <th className="px-4 py-3">Submitted</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Payment Screenshot</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {!data?.subscriptions || data.subscriptions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-12 text-center text-silver-400">
                        No deposits found. Browse Investment Plans to activate your first tier.
                      </td>
                    </tr>
                  ) : (
                    data.subscriptions.map((s) => (
                      <tr key={s.id} className="hover:bg-surface-hover/50 transition-colors">
                        <td className="px-4 py-3.5 font-bold text-white">{s.plan.name}</td>
                        <td className="px-4 py-3.5 font-bold text-gold-400 tabular-nums">
                          {formatPKR(s.plan.price)}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-silver-300">
                          {s.transactionRef || "N/A"}
                        </td>
                        <td className="px-4 py-3.5 text-silver-400">
                          {new Date(s.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              s.status === "PENDING"
                                ? "bg-amber-500/10 text-amber-400 border border-amber-500/30"
                                : s.status === "ACTIVE"
                                ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                                : s.status === "EXPIRED"
                                ? "bg-silver-500/10 text-silver-400 border border-silver-500/30"
                                : "bg-red-500/10 text-red-400 border border-red-500/30"
                            }`}
                          >
                            {s.status === "ACTIVE" ? "APPROVED / ACTIVE" : s.status}
                          </span>
                          {s.adminNote && (
                            <div className="text-[10px] text-silver-500 mt-0.5">
                              {s.adminNote}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          {s.screenshotUrl ? (
                            <button
                              onClick={() => setSelectedReceipt(s.screenshotUrl)}
                              className="text-xs text-gold-400 hover:underline inline-flex items-center gap-1"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>View Proof</span>
                            </button>
                          ) : (
                            <span className="text-silver-500">None</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 3: Transactions */}
        {activeTab === "TRANSACTIONS" && (
          <div className="bg-surface border border-surface-border rounded-2xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-background/80 text-silver-400 uppercase tracking-wider font-semibold border-b border-surface-border">
                  <tr>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Description</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Date &amp; Time</th>
                    <th className="px-4 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {!data?.transactions || data.transactions.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-12 text-center text-silver-400">
                        No transactions recorded in ledger.
                      </td>
                    </tr>
                  ) : (
                    data.transactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-surface-hover/50 transition-colors">
                        <td className="px-4 py-3.5">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              tx.type === "DEPOSIT"
                                ? "bg-gold-500/10 text-gold-400"
                                : tx.type === "WITHDRAWAL"
                                ? "bg-amber-400/10 text-amber-400"
                                : tx.type === "TASK_REWARD"
                                ? "bg-emerald-500/10 text-emerald-400"
                                : tx.type === "PRINCIPAL_RETURN"
                                ? "bg-blue-500/10 text-blue-400"
                                : "bg-purple-500/10 text-purple-400"
                            }`}
                          >
                            {tx.type.replace("_", " ")}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-white font-medium">
                          {tx.description}
                        </td>
                        <td className="px-4 py-3.5 font-bold tabular-nums text-white">
                          {formatPKR(tx.amount)}
                        </td>
                        <td className="px-4 py-3.5 text-silver-400">
                          {new Date(tx.createdAt).toLocaleDateString()} at{" "}
                          {new Date(tx.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                        <td className="px-4 py-3.5 text-right font-bold">
                          <span
                            className={
                              tx.status === "APPROVED"
                                ? "text-emerald-400"
                                : tx.status === "PENDING"
                                ? "text-amber-400"
                                : "text-red-400"
                            }
                          >
                            {tx.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Request Payout Modal */}
      {isWithdrawModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-surface border border-surface-border rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-surface-border">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <ArrowUpFromLine className="w-5 h-5 text-amber-400" />
                Request Withdrawal Payout
              </h3>
              <button
                onClick={() => setIsWithdrawModalOpen(false)}
                className="p-1 rounded-lg text-silver-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs">
                {successMsg}
              </div>
            )}

            <form onSubmit={handleRequestWithdrawal} className="space-y-4 text-xs">
              <div className="p-3.5 rounded-xl bg-background border border-surface-border space-y-1">
                <div className="flex justify-between">
                  <span className="text-silver-400">Available Balance:</span>
                  <span className="font-bold text-emerald-400">
                    {formatPKR(data?.wallet?.availableBalance || 0)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-silver-400">Minimum Limit:</span>
                  <span className="font-mono text-silver-300">
                    {formatPKR(data?.minWithdrawalAmount || 1000)}
                  </span>
                </div>
              </div>

              <div>
                <label className="text-silver-300 font-semibold block mb-1">
                  Withdrawal Amount (PKR)
                </label>
                <input
                  type="number"
                  required
                  min={data?.minWithdrawalAmount || 1000}
                  max={data?.wallet?.availableBalance || 0}
                  step="50"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  placeholder={`Min: ${data?.minWithdrawalAmount || 1000}`}
                  className="w-full p-2.5 bg-background border border-surface-border rounded-xl text-white font-mono focus:outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <label className="text-silver-300 font-semibold block mb-1">
                  Payment Channel
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full p-2.5 bg-background border border-surface-border rounded-xl text-white focus:outline-none focus:border-gold-500"
                >
                  <option value="EasyPaisa">EasyPaisa</option>
                  <option value="JazzCash">JazzCash</option>
                  <option value="Bank Transfer">Bank Transfer (Meezan, HBL, UBL, etc.)</option>
                </select>
              </div>

              <div>
                <label className="text-silver-300 font-semibold block mb-1">
                  Account Title (Full Name)
                </label>
                <input
                  type="text"
                  required
                  value={accountTitle}
                  onChange={(e) => setAccountTitle(e.target.value)}
                  placeholder="e.g. Muhammad Asad"
                  className="w-full p-2.5 bg-background border border-surface-border rounded-xl text-white focus:outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <label className="text-silver-300 font-semibold block mb-1">
                  Account Number / Mobile Wallet / IBAN
                </label>
                <input
                  type="text"
                  required
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="e.g. 03001234567 or IBAN"
                  className="w-full p-2.5 bg-background border border-surface-border rounded-xl text-white font-mono focus:outline-none focus:border-gold-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-surface-border">
                <button
                  type="button"
                  onClick={() => setIsWithdrawModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-silver-300 hover:bg-surface-border"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl font-bold bg-gold-500 text-black hover:bg-gold-400 transition-colors disabled:opacity-50 shadow-[0_0_15px_rgba(245,158,11,0.3)]"
                >
                  {submitting ? "Locking & Submitting..." : "Confirm Payout"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lightbox for Receipts */}
      {selectedReceipt && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedReceipt(null)}
        >
          <div
            className="relative max-w-2xl w-full bg-surface border border-surface-border rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-surface-border">
              <h3 className="font-bold text-white text-sm">Receipt Preview</h3>
              <button
                onClick={() => setSelectedReceipt(null)}
                className="p-1 rounded-lg text-silver-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 flex items-center justify-center bg-black/40 max-h-[75vh] overflow-auto">
              <img
                src={selectedReceipt}
                alt="Receipt Document"
                className="max-w-full max-h-[70vh] object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
