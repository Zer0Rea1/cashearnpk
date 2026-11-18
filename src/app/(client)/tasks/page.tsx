"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import {
  PlaySquare,
  Clock,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  X,
  ExternalLink,
  Award,
  Zap,
} from "lucide-react";

interface TaskItem {
  id: string;
  title: string;
  youtubeUrl: string;
  durationSec: number;
}

interface TaskArenaData {
  hasActivePlan: boolean;
  planName?: string;
  rewardPerTask: number;
  completedCount: number;
  totalQuota: number;
  remainingQuota: number;
  availableTasks: TaskItem[];
  message?: string;
}

export default function ClientTasksPage() {
  const [arenaData, setArenaData] = useState<TaskArenaData | null>(null);
  const [loading, setLoading] = useState(true);

  // Active Task Session State
  const [activeTask, setActiveTask] = useState<TaskItem | null>(null);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number>(0);
  const [canClaim, setCanClaim] = useState(false);
  const [isTabActive, setIsTabActive] = useState(true);
  const [starting, setStarting] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);
  const [claimRewardMsg, setClaimRewardMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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

  // Browser visibility listener to pause anti-cheat countdown if user switches tabs
  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsTabActive(!document.hidden);
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  // Timer interval
  useEffect(() => {
    if (!activeTask || countdown <= 0 || !isTabActive) return;

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          setCanClaim(true);
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [activeTask, countdown, isTabActive]);

  const handleStartTask = async (task: TaskItem) => {
    setStarting(task.id);
    setErrorMsg(null);
    setClaimRewardMsg(null);
    setCanClaim(false);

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

      const { token, durationSec } = await res.json();
      setSessionToken(token);
      setActiveTask(task);
      setCountdown(durationSec || 30);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Error starting task");
    } finally {
      setStarting(null);
    }
  };

  const handleClaimReward = async () => {
    if (!sessionToken) return;

    setClaiming(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/tasks/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: sessionToken }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to claim task reward");
      }

      const result = await res.json();
      setClaimRewardMsg(
        `Reward of PKR ${result.rewardAmount} successfully credited to your wallet!`
      );

      // Close player after short delay
      setTimeout(() => {
        setActiveTask(null);
        setSessionToken(null);
        setClaimRewardMsg(null);
        fetchTodayTasks();
      }, 2000);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Error claiming reward");
    } finally {
      setClaiming(false);
    }
  };

  const getYouTubeEmbedUrl = (url: string) => {
    try {
      const match = url.match(
        /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/
      );
      if (match) {
        return `https://www.youtube.com/embed/${match[1]}?autoplay=1&enablejsapi=1&rel=0`;
      }
      return url;
    } catch {
      return url;
    }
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
        <p className="text-sm font-medium">Entering YouTube Task Arena...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-surface-border">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-semibold mb-2">
            <PlaySquare className="w-3.5 h-3.5" />
            <span>Anti-Cheat Video Verification</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Daily YouTube Task Arena
          </h1>
          <p className="text-sm text-silver-400 mt-0.5">
            Watch partner video commercials for the required duration to receive instant cash rewards.
          </p>
        </div>

        {arenaData?.hasActivePlan && (
          <div className="flex items-center gap-4 p-3 rounded-2xl bg-surface border border-surface-border">
            <div className="text-right">
              <span className="text-[10px] text-silver-400 uppercase tracking-wider block">
                Today&apos;s Quota
              </span>
              <span className="text-sm font-bold text-white tabular-nums">
                {arenaData.completedCount} / {arenaData.totalQuota} Done
              </span>
            </div>
            <div className="h-8 w-px bg-surface-border" />
            <div>
              <span className="text-[10px] text-silver-400 uppercase tracking-wider block">
                Reward / Video
              </span>
              <span className="text-sm font-extrabold text-gold-400 tabular-nums">
                {formatPKR(arenaData.rewardPerTask)}
              </span>
            </div>
          </div>
        )}
      </div>

      {errorMsg && (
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
            The Task Arena is exclusively unlocked for active subscribers. Subscribe to any investment package to receive your daily video task quota.
          </p>
          <div className="pt-2">
            <Link
              href="/plans"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gold-500 text-black text-xs font-bold hover:bg-gold-400 transition-colors shadow-[0_0_15px_rgba(245,158,11,0.3)]"
            >
              <span>Explore Investment Plans</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}

      {/* Case 2: All Tasks Completed For Today */}
      {arenaData?.hasActivePlan && arenaData.remainingQuota <= 0 && (
        <div className="p-8 sm:p-12 rounded-3xl bg-surface border border-emerald-500/30 text-center max-w-xl mx-auto space-y-4 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
            <Award className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold text-white">All Daily Tasks Completed!</h3>
          <p className="text-xs text-silver-400 leading-relaxed">
            You have successfully completed your entire quota of{" "}
            <span className="font-bold text-white">{arenaData.totalQuota} tasks</span> for today. All rewards have been credited directly to your available balance.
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

      {/* Case 3: Tasks Available To Watch */}
      {arenaData?.hasActivePlan && arenaData.remainingQuota > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Zap className="w-4 h-4 text-gold-400" />
              Available Video Tasks ({arenaData.availableTasks.length} in queue)
            </h3>
            <span className="text-xs text-silver-400">
              Remaining quota today:{" "}
              <span className="font-bold text-gold-400">{arenaData.remainingQuota}</span>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {arenaData.availableTasks.map((task) => {
              const thumbUrl = getYouTubeThumbnail(task.youtubeUrl);

              return (
                <div
                  key={task.id}
                  className="p-5 rounded-2xl bg-surface border border-surface-border hover:border-gold-500/40 transition-all flex flex-col justify-between space-y-4 group shadow-xl"
                >
                  <div className="space-y-3">
                    {/* Video Thumbnail */}
                    <div className="w-full h-44 rounded-xl overflow-hidden bg-background border border-surface-border relative group-hover:scale-[1.01] transition-transform">
                      {thumbUrl ? (
                        <img
                          src={thumbUrl}
                          alt={task.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <PlaySquare className="w-10 h-10 text-silver-500" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="p-3 rounded-full bg-red-600 text-white shadow-lg">
                          <PlaySquare className="w-6 h-6" />
                        </div>
                      </div>
                      <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/80 backdrop-blur-sm text-[10px] font-mono text-white flex items-center gap-1">
                        <Clock className="w-3 h-3 text-gold-400" />
                        <span>{task.durationSec}s</span>
                      </div>
                    </div>

                    <h4 className="font-bold text-white text-sm line-clamp-1" title={task.title}>
                      {task.title}
                    </h4>

                    <div className="flex items-center justify-between text-xs text-silver-400 pt-1">
                      <span>Reward upon completion:</span>
                      <span className="font-bold text-emerald-400 tabular-nums">
                        {formatPKR(arenaData.rewardPerTask)}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleStartTask(task)}
                    disabled={starting === task.id}
                    className="w-full py-2.5 rounded-xl font-bold text-xs bg-gold-500 text-black hover:bg-gold-400 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 shadow-[0_0_12px_rgba(245,158,11,0.25)]"
                  >
                    <PlaySquare className="w-4 h-4" />
                    <span>{starting === task.id ? "Initializing..." : "Watch & Earn"}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Active Task Watch Modal / Arena Player */}
      {activeTask && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-3xl bg-surface border border-surface-border rounded-3xl overflow-hidden shadow-2xl flex flex-col">
            {/* Player Header */}
            <div className="p-4 border-b border-surface-border flex items-center justify-between">
              <div>
                <h3 className="font-bold text-white text-sm truncate max-w-md">
                  {activeTask.title}
                </h3>
                <span className="text-[11px] text-silver-400">
                  Keep video active on screen until countdown reaches zero
                </span>
              </div>

              {/* Countdown or Claim pill */}
              <div className="flex items-center gap-3">
                {countdown > 0 ? (
                  <div className="px-3.5 py-1.5 rounded-full bg-gold-500/15 border border-gold-500/40 text-gold-400 font-mono text-xs font-bold flex items-center gap-1.5 animate-pulse">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{countdown}s remaining</span>
                  </div>
                ) : (
                  <div className="px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-xs font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Completed!</span>
                  </div>
                )}

                <button
                  onClick={() => {
                    if (confirm("Leaving now will cancel your task reward progress. Are you sure?")) {
                      setActiveTask(null);
                      setSessionToken(null);
                    }
                  }}
                  className="p-1 rounded-lg text-silver-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Inactive Tab Warning */}
            {!isTabActive && countdown > 0 && (
              <div className="bg-amber-500 text-black px-4 py-2 text-xs font-bold text-center flex items-center justify-center gap-2 animate-bounce">
                <AlertTriangle className="w-4 h-4" />
                <span>Timer paused! Please keep this browser window focused to resume countdown.</span>
              </div>
            )}

            {/* Embedded YouTube Iframe Player */}
            <div className="relative w-full aspect-video bg-black">
              <iframe
                src={getYouTubeEmbedUrl(activeTask.youtubeUrl)}
                title={activeTask.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0"
              />
            </div>

            {/* Player Footer / Claim Action */}
            <div className="p-5 border-t border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-background/50">
              <div className="text-xs">
                <span className="text-silver-400">Reward for this task: </span>
                <span className="font-extrabold text-gold-400 tabular-nums">
                  {formatPKR(arenaData?.rewardPerTask || 0)}
                </span>
                {claimRewardMsg && (
                  <div className="text-emerald-400 font-bold mt-1 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{claimRewardMsg}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTask(null);
                    setSessionToken(null);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-silver-400 hover:text-white hover:bg-surface-border transition-colors"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleClaimReward}
                  disabled={!canClaim || claiming || Boolean(claimRewardMsg)}
                  className={`px-6 py-2.5 rounded-xl font-bold text-xs transition-all flex items-center gap-2 ${
                    canClaim && !claimRewardMsg
                      ? "bg-gold-500 text-black hover:bg-gold-400 shadow-[0_0_20px_rgba(245,158,11,0.4)] animate-pulse"
                      : "bg-surface-border text-silver-500 cursor-not-allowed"
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {claiming
                      ? "Claiming..."
                      : claimRewardMsg
                      ? "Claimed!"
                      : canClaim
                      ? "Claim Task Reward"
                      : `Watch (${countdown}s)`}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
