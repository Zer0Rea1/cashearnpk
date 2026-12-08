"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import {
  PlaySquare,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  X,
  ExternalLink,
  Award,
  Zap,
  Upload,
  FileCheck,
  FileText,
  Link2,
  ClipboardCheck,
} from "lucide-react";

interface TaskItem {
  id: string;
  title: string;
  youtubeUrl: string;
  instructions?: string | null;
  durationSec: number;
}

interface TaskSubmissionItem {
  id: string;
  completedDate: string;
  rewardAmount: string | number;
  status: "PENDING" | "APPROVED" | "REJECTED";
  proofUrl?: string | null;
  adminNote?: string | null;
  createdAt: string;
  task: {
    id: string;
    title: string;
    youtubeUrl: string;
  };
}

interface TaskArenaData {
  hasActivePlan: boolean;
  planName?: string;
  rewardPerTask: number;
  completedCount: number;
  totalQuota: number;
  remainingQuota: number;
  availableTasks: TaskItem[];
  submissions: TaskSubmissionItem[];
  message?: string;
}

export default function ClientTasksPage() {
  const [arenaData, setArenaData] = useState<TaskArenaData | null>(null);
  const [loading, setLoading] = useState(true);

  // Active Task Session State
  const [activeTask, setActiveTask] = useState<TaskItem | null>(null);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number>(0);
  const [canSubmitProof, setCanSubmitProof] = useState(false);
  const [starting, setStarting] = useState<string | null>(null);

  // Proof Upload State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [proofUrl, setProofUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccessMsg, setSubmitSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Wall-clock target end timestamp so switching to the external task tab never stalls the timer
  const timerEndRef = useRef<number | null>(null);

  const fetchTodayTasks = async () => {
    try {
      const res = await fetch("/api/tasks/today");
      if (res.ok) {
        const data = await res.json();
        setArenaData(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTodayTasks();
  }, []);

  // Wall-clock countdown effect (continues running even while user visits external link tab)
  useEffect(() => {
    if (!activeTask || !timerEndRef.current) return;

    const updateTimer = () => {
      if (!timerEndRef.current) return;
      const remaining = Math.max(0, Math.ceil((timerEndRef.current - Date.now()) / 1000));
      setCountdown(remaining);
      if (remaining <= 0) {
        setCanSubmitProof(true);
      }
    };

    updateTimer();
    const timer = setInterval(updateTimer, 500);
    document.addEventListener("visibilitychange", updateTimer);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", updateTimer);
    };
  }, [activeTask]);

  const handleStartTask = async (task: TaskItem) => {
    setStarting(task.id);
    setErrorMsg(null);
    setSubmitSuccessMsg(null);
    setProofUrl("");
    setCanSubmitProof(false);

    try {
      const res = await fetch("/api/tasks/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId: task.id }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to start task session");
      }

      const data = await res.json();
      const duration = Number(data.durationSec || task.durationSec || 30);

      timerEndRef.current = Date.now() + duration * 1000;
      setSessionToken(data.token);
      setCountdown(duration);
      setActiveTask({
        id: task.id,
        title: data.title || task.title,
        youtubeUrl: data.youtubeUrl || task.youtubeUrl,
        instructions: data.instructions ?? task.instructions,
        durationSec: duration,
      });

      // Open the admin-configured task link in a new tab immediately
      const targetUrl = data.youtubeUrl || task.youtubeUrl;
      if (targetUrl) {
        window.open(targetUrl, "_blank", "noopener,noreferrer");
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Error starting task");
    } finally {
      setStarting(null);
    }
  };

  const handleProofUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setErrorMsg(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "tasks");

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to upload proof screenshot");
      }
      setProofUrl(data.url);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmitProof = async () => {
    if (!sessionToken) return;
    if (!proofUrl) {
      setErrorMsg("Please upload your task completion screenshot first.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/tasks/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: sessionToken, proofUrl }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit task proof");
      }

      setSubmitSuccessMsg(
        data.message ||
          `Proof submitted! Reward of PKR ${data.rewardAmount} will be paid after admin approval.`
      );

      setTimeout(() => {
        setActiveTask(null);
        setSessionToken(null);
        timerEndRef.current = null;
        setProofUrl("");
        setSubmitSuccessMsg(null);
        fetchTodayTasks();
      }, 2200);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Error submitting task proof");
    } finally {
      setSubmitting(false);
    }
  };

  const closeActiveModal = () => {
    setActiveTask(null);
    setSessionToken(null);
    timerEndRef.current = null;
    setProofUrl("");
    setSubmitSuccessMsg(null);
  };

  const getYouTubeThumbnail = (url: string) => {
    try {
      const match = url.match(
        /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/
      );
      return match ? `https://img.youtube.com/vi/${match[1]}/hqdefault.jpg` : null;
    } catch {
      return null;
    }
  };

  const getLinkHost = (url: string) => {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch {
      return "External Link";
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
        <p className="text-sm font-medium">Loading Daily Tasks...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-surface-border">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-500/10 border border-gold-500/30 text-gold-400 text-xs font-semibold mb-2">
            <ClipboardCheck className="w-3.5 h-3.5" />
            <span>Link + Screenshot Proof Verification</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Daily Task Arena
          </h1>
          <p className="text-sm text-silver-400 mt-0.5">
            Click a task to open the link, follow the instructions while the timer runs, upload your screenshot proof, and get paid once approved by admin.
          </p>
        </div>

        {arenaData?.hasActivePlan && (
          <div className="flex items-center gap-4 p-3 rounded-2xl bg-surface border border-surface-border">
            <div className="text-right">
              <span className="text-[10px] text-silver-400 uppercase tracking-wider block">
                Today&apos;s Quota
              </span>
              <span className="text-sm font-bold text-white tabular-nums">
                {arenaData.completedCount} / {arenaData.totalQuota} Submitted
              </span>
            </div>
            <div className="h-8 w-px bg-surface-border" />
            <div>
              <span className="text-[10px] text-silver-400 uppercase tracking-wider block">
                Reward / Task
              </span>
              <span className="text-sm font-extrabold text-gold-400 tabular-nums">
                {formatPKR(arenaData.rewardPerTask)}
              </span>
            </div>
          </div>
        )}
      </div>

      {errorMsg && !activeTask && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Case 1: No Active Plan */}
      {!arenaData?.hasActivePlan && (
        <div className="p-8 sm:p-12 rounded-3xl bg-surface border border-amber-500/30 text-center max-w-xl mx-auto space-y-4 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold text-white">Investment Plan Required</h3>
          <p className="text-xs text-silver-400 leading-relaxed">
            The Task Arena is exclusively unlocked for active subscribers. Subscribe to any plan to receive your daily task quota.
          </p>
          <div className="pt-2">
            <Link
              href="/plans"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gold-500 text-black text-xs font-bold hover:bg-gold-400 transition-colors shadow-[0_0_15px_rgba(245,158,11,0.3)]"
            >
              <span>Explore Plans</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}

      {/* Case 2: All Tasks Submitted For Today */}
      {arenaData?.hasActivePlan && arenaData.remainingQuota <= 0 && (
        <div className="p-8 sm:p-12 rounded-3xl bg-surface border border-emerald-500/30 text-center max-w-xl mx-auto space-y-4 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
            <Award className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold text-white">Daily Task Quota Reached!</h3>
          <p className="text-xs text-silver-400 leading-relaxed">
            You have submitted your quota of{" "}
            <span className="font-bold text-white">{arenaData.totalQuota} tasks</span> for today. Once your screenshots are approved by admin, rewards will be credited to your wallet.
          </p>
          <div className="p-3 rounded-xl bg-background/80 border border-surface-border text-xs text-silver-400 inline-block font-mono">
            Next quota unlocks at 00:00 (Pakistan Standard Time)
          </div>
          <div className="pt-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-surface-border text-white text-xs font-semibold hover:bg-surface-hover transition-colors"
            >
              <span>Return to Dashboard</span>
            </Link>
          </div>
        </div>
      )}

      {/* Case 3: Available Tasks */}
      {arenaData?.hasActivePlan && arenaData.remainingQuota > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Zap className="w-4 h-4 text-gold-400" />
              Available Tasks ({arenaData.availableTasks.length} in queue)
            </h3>
            <span className="text-xs text-silver-400">
              Remaining quota today:{" "}
              <span className="font-bold text-gold-400">{arenaData.remainingQuota}</span>
            </span>
          </div>

          {arenaData.availableTasks.length === 0 ? (
            <div className="p-10 rounded-2xl bg-surface border border-surface-border text-center text-xs text-silver-400">
              No more tasks remaining in today&apos;s queue. Please check back later.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {arenaData.availableTasks.map((task) => {
                const thumbUrl = getYouTubeThumbnail(task.youtubeUrl);

                return (
                  <div
                    key={task.id}
                    className="p-5 rounded-2xl bg-surface border border-surface-border hover:border-gold-500/40 transition-all flex flex-col justify-between space-y-4 group shadow-xl"
                  >
                    <div className="space-y-3">
                      {/* Preview */}
                      <div className="w-full h-40 rounded-xl overflow-hidden bg-background border border-surface-border relative group-hover:scale-[1.01] transition-transform flex items-center justify-center">
                        {thumbUrl ? (
                          <img
                            src={thumbUrl}
                            alt={task.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="flex flex-col items-center gap-2 text-silver-400 px-4 text-center">
                            <div className="w-12 h-12 rounded-2xl bg-gold-500/10 border border-gold-500/30 flex items-center justify-center text-gold-400">
                              <Link2 className="w-6 h-6" />
                            </div>
                            <span className="text-xs font-mono text-silver-300 truncate max-w-[200px]">
                              {getLinkHost(task.youtubeUrl)}
                            </span>
                          </div>
                        )}
                        <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/80 backdrop-blur-sm text-[10px] font-mono text-white flex items-center gap-1">
                          <Clock className="w-3 h-3 text-gold-400" />
                          <span>{task.durationSec}s</span>
                        </div>
                      </div>

                      <h4 className="font-bold text-white text-sm line-clamp-1" title={task.title}>
                        {task.title}
                      </h4>

                      {task.instructions && (
                        <div className="p-2.5 rounded-xl bg-background/70 border border-surface-border text-[11px] text-silver-300 flex items-start gap-2">
                          <FileText className="w-3.5 h-3.5 text-gold-400 flex-shrink-0 mt-0.5" />
                          <p className="line-clamp-2 leading-relaxed">{task.instructions}</p>
                        </div>
                      )}

                      <div className="flex items-center justify-between text-xs text-silver-400 pt-1">
                        <span>Reward upon approval:</span>
                        <span className="font-bold text-emerald-400 tabular-nums">
                          {formatPKR(arenaData.rewardPerTask)}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleStartTask(task)}
                      disabled={starting === task.id}
                      className="w-full py-2.5 rounded-xl font-bold text-xs bg-gold-500 text-black hover:bg-gold-400 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 shadow-[0_0_12px_rgba(245,158,11,0.25)] cursor-pointer"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>{starting === task.id ? "Opening Link..." : "Start Task & Open Link"}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Submitted Task Proofs Tracker */}
      {arenaData?.hasActivePlan && arenaData.submissions && arenaData.submissions.length > 0 && (
        <div className="space-y-4 pt-4 border-t border-surface-border">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-emerald-400" />
            Your Task Proof Submissions
          </h3>

          <div className="bg-surface border border-surface-border rounded-2xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-background/80 text-silver-400 uppercase tracking-wider font-semibold border-b border-surface-border">
                  <tr>
                    <th className="px-4 py-3">Task</th>
                    <th className="px-4 py-3">Proof</th>
                    <th className="px-4 py-3">Reward</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Admin Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {arenaData.submissions.map((sub) => (
                    <tr key={sub.id} className="hover:bg-surface-hover/40">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-white">{sub.task.title}</div>
                        <div className="text-[11px] font-mono text-silver-500">{sub.completedDate}</div>
                      </td>
                      <td className="px-4 py-3">
                        {sub.proofUrl ? (
                          <a
                            href={sub.proofUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-block w-12 h-10 rounded-lg overflow-hidden border border-surface-border hover:border-gold-500"
                          >
                            <img
                              src={sub.proofUrl}
                              alt="Uploaded Proof"
                              className="w-full h-full object-cover"
                            />
                          </a>
                        ) : (
                          <span className="text-silver-500">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-bold text-gold-400 tabular-nums">
                        {formatPKR(sub.rewardAmount)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            sub.status === "PENDING"
                              ? "bg-amber-500/10 text-amber-400 border border-amber-500/30"
                              : sub.status === "APPROVED"
                              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                              : "bg-red-500/10 text-red-400 border border-red-500/30"
                          }`}
                        >
                          {sub.status === "PENDING"
                            ? "Pending Approval"
                            : sub.status === "APPROVED"
                            ? "Approved & Paid"
                            : "Rejected"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-silver-400 max-w-xs">
                        {sub.adminNote || (sub.status === "PENDING" ? "Awaiting admin review" : "—")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Active Task Modal: External Link + Instructions + Countdown + Proof Screenshot Upload */}
      {activeTask && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-xl max-h-[92vh] overflow-y-auto bg-surface border border-surface-border rounded-3xl overflow-hidden shadow-2xl flex flex-col">
            {/* Modal Header */}
            <div className="p-5 border-b border-surface-border flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-bold text-white text-base truncate">
                  {activeTask.title}
                </h3>
                <span className="text-[11px] text-silver-400">
                  Complete the task at the link, then upload your screenshot proof.
                </span>
              </div>

              <div className="flex items-center gap-2.5 flex-shrink-0">
                {countdown > 0 ? (
                  <div className="px-3.5 py-1.5 rounded-full bg-gold-500/15 border border-gold-500/40 text-gold-400 font-mono text-xs font-bold flex items-center gap-1.5 animate-pulse">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{countdown}s</span>
                  </div>
                ) : (
                  <div className="px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-xs font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Timer Done!</span>
                  </div>
                )}

                <button
                  onClick={() => {
                    if (
                      submitSuccessMsg ||
                      confirm("Closing now will discard your current task progress. Are you sure?")
                    ) {
                      closeActiveModal();
                    }
                  }}
                  className="p-1 rounded-lg text-silver-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-5 space-y-5 text-xs">
              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {submitSuccessMsg && (
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-semibold flex items-center gap-2.5">
                  <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                  <span>{submitSuccessMsg}</span>
                </div>
              )}

              {/* Step 1: Instructions & Open Link */}
              <div className="p-4 rounded-2xl bg-background/80 border border-surface-border space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-gold-400" />
                    Step 1: Task Instructions
                  </span>
                  <span className="text-[11px] font-bold text-emerald-400">
                    Reward: {formatPKR(arenaData?.rewardPerTask || 0)}
                  </span>
                </div>

                <p className="text-silver-300 leading-relaxed whitespace-pre-line">
                  {activeTask.instructions ||
                    "Open the task link below, complete the requested action, take a screenshot as proof, and upload it once the timer finishes."}
                </p>

                <a
                  href={activeTask.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gold-500/15 border border-gold-500/40 text-gold-300 hover:bg-gold-500 hover:text-black font-bold text-xs transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Task Link ({getLinkHost(activeTask.youtubeUrl)})</span>
                </a>
              </div>

              {/* Step 2: Counter & Upload Proof */}
              <div
                className={`p-4 rounded-2xl border space-y-3 transition-all ${
                  canSubmitProof
                    ? "bg-background/80 border-gold-500/40"
                    : "bg-background/40 border-surface-border opacity-75"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5 text-gold-400" />
                    Step 2: Upload Proof Screenshot
                  </span>
                  {!canSubmitProof ? (
                    <span className="text-[11px] font-mono text-amber-400">
                      Unlocks in {countdown}s
                    </span>
                  ) : (
                    <span className="text-[11px] font-semibold text-emerald-400">
                      Unlocked — Upload Now
                    </span>
                  )}
                </div>

                {!canSubmitProof ? (
                  <div className="py-4 text-center text-silver-400 space-y-1">
                    <Clock className="w-6 h-6 text-gold-400 mx-auto animate-spin" />
                    <p>
                      Complete the task on the opened link. Screenshot upload unlocks in{" "}
                      <span className="font-mono font-bold text-white">{countdown}s</span>.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleProofUpload}
                      accept="image/*"
                      className="hidden"
                    />

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading || submitting || Boolean(submitSuccessMsg)}
                        className="px-4 py-2.5 bg-surface-border hover:bg-surface-hover text-white text-xs font-semibold rounded-xl border border-surface-border transition-colors flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                      >
                        <Upload className="w-4 h-4 text-gold-400" />
                        <span>
                          {uploading
                            ? "Uploading Screenshot..."
                            : proofUrl
                            ? "Change Screenshot"
                            : "Select Proof Screenshot"}
                        </span>
                      </button>

                      {proofUrl && (
                        <span className="text-xs text-emerald-400 flex items-center gap-1 font-semibold">
                          <FileCheck className="w-4 h-4" />
                          Screenshot ready
                        </span>
                      )}
                    </div>

                    {proofUrl && (
                      <div className="w-36 h-24 rounded-xl overflow-hidden border border-surface-border bg-black">
                        <img
                          src={proofUrl}
                          alt="Uploaded Task Proof"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="p-5 border-t border-surface-border flex items-center justify-end gap-3 bg-background/50">
              <button
                type="button"
                onClick={closeActiveModal}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-silver-400 hover:text-white hover:bg-surface-border transition-colors"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleSubmitProof}
                disabled={
                  !canSubmitProof ||
                  !proofUrl ||
                  uploading ||
                  submitting ||
                  Boolean(submitSuccessMsg)
                }
                className={`px-6 py-2.5 rounded-xl font-bold text-xs transition-all flex items-center gap-2 ${
                  canSubmitProof && proofUrl && !submitSuccessMsg
                    ? "bg-gold-500 text-black hover:bg-gold-400 shadow-[0_0_20px_rgba(245,158,11,0.4)] cursor-pointer"
                    : "bg-surface-border text-silver-500 cursor-not-allowed"
                }`}
              >
                <ClipboardCheck className="w-4 h-4" />
                <span>
                  {submitting
                    ? "Submitting..."
                    : submitSuccessMsg
                    ? "Submitted!"
                    : !canSubmitProof
                    ? `Wait (${countdown}s)`
                    : "Submit Proof for Approval"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
