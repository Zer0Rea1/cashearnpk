"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  PlaySquare,
  Plus,
  Edit2,
  Trash2,
  ExternalLink,
  Clock,
  ShieldAlert,
  X,
  ClipboardCheck,
  FileText,
  Link2,
} from "lucide-react";

interface TaskItem {
  id: string;
  title: string;
  youtubeUrl: string;
  instructions?: string | null;
  durationSec: number;
  isActive: boolean;
  createdAt: string;
  _count?: {
    taskLogs: number;
  };
}

export default function AdminTasksPage() {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingTask, setEditingTask] = useState<Partial<TaskItem> | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/tasks");
      if (res.ok) {
        const data = await res.json();
        setTasks(data.tasks || []);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg("Failed to load tasks");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const getYouTubeId = (url: string) => {
    try {
      const match = url.match(
        /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/
      );
      return match ? match[1] : null;
    } catch {
      return null;
    }
  };

  const openCreateModal = () => {
    setEditingTask({
      title: "",
      youtubeUrl: "",
      instructions: "",
      durationSec: 30,
      isActive: true,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (t: TaskItem) => {
    setEditingTask({ ...t, instructions: t.instructions || "" });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask) return;

    setSaving(true);
    setErrorMsg(null);
    try {
      const isEdit = Boolean(editingTask.id);
      const url = isEdit ? `/api/admin/tasks/${editingTask.id}` : "/api/admin/tasks";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingTask),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to save task");
      }

      setIsModalOpen(false);
      setEditingTask(null);
      await fetchTasks();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Error saving task");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (task: TaskItem) => {
    try {
      const res = await fetch(`/api/admin/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !task.isActive }),
      });
      if (res.ok) {
        await fetchTasks();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this task? If users have submitted it, it will be deactivated instead.")) return;
    try {
      const res = await fetch(`/api/admin/tasks/${id}`, { method: "DELETE" });
      if (res.ok) {
        await fetchTasks();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-surface-border">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <PlaySquare className="w-6 h-6 text-gold-400" />
            Daily Task Library
          </h1>
          <p className="text-sm text-silver-400 mt-1">
            Add task links, step-by-step instructions, and countdown timers. Users upload screenshot proof for your approval.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/admin/task-proofs"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surface border border-surface-border text-silver-200 text-xs font-semibold hover:border-emerald-500/40 hover:text-emerald-400 transition-colors"
          >
            <ClipboardCheck className="w-4 h-4 text-emerald-400" />
            <span>Review Task Proofs</span>
          </Link>

          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gold-500 text-black text-xs font-bold hover:bg-gold-400 transition-colors shadow-[0_0_15px_rgba(245,158,11,0.3)]"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Task</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm flex items-center gap-3">
          <ShieldAlert className="w-5 h-5 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Tasks Table */}
      <div className="bg-surface border border-surface-border rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-background/80 text-silver-400 uppercase tracking-wider font-semibold border-b border-surface-border">
              <tr>
                <th className="px-4 py-3">Preview</th>
                <th className="px-4 py-3">Task Title, Link &amp; Instructions</th>
                <th className="px-4 py-3">Counter Timer</th>
                <th className="px-4 py-3">Submissions</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-silver-400">
                    <Clock className="w-6 h-6 animate-spin mx-auto mb-2 text-gold-400" />
                    Loading task library...
                  </td>
                </tr>
              ) : tasks.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-silver-400">
                    No tasks found. Add a task link and instructions to enable user earnings.
                  </td>
                </tr>
              ) : (
                tasks.map((task) => {
                  const ytId = getYouTubeId(task.youtubeUrl);
                  const thumbUrl = ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : null;

                  return (
                    <tr key={task.id} className="hover:bg-surface-hover/50 transition-colors">
                      {/* Thumbnail */}
                      <td className="px-4 py-3.5">
                        <div className="w-24 h-14 rounded-lg overflow-hidden bg-background border border-surface-border relative group flex items-center justify-center">
                          {thumbUrl ? (
                            <img
                              src={thumbUrl}
                              alt={task.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                          ) : (
                            <Link2 className="w-5 h-5 text-gold-400" />
                          )}
                          <a
                            href={task.youtubeUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        </div>
                      </td>

                      {/* Title, URL & Instructions */}
                      <td className="px-4 py-3.5 max-w-sm">
                        <div className="font-semibold text-white truncate text-sm" title={task.title}>
                          {task.title}
                        </div>
                        <a
                          href={task.youtubeUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] font-mono text-silver-400 hover:text-gold-400 flex items-center gap-1 mt-0.5 truncate"
                        >
                          <span className="truncate">{task.youtubeUrl}</span>
                          <ExternalLink className="w-3 h-3 flex-shrink-0" />
                        </a>
                        {task.instructions && (
                          <div className="mt-1.5 flex items-start gap-1 text-[11px] text-silver-300 bg-background/60 px-2 py-1 rounded border border-surface-border/60">
                            <FileText className="w-3 h-3 text-gold-400 flex-shrink-0 mt-0.5" />
                            <span className="line-clamp-2">{task.instructions}</span>
                          </div>
                        )}
                      </td>

                      {/* Duration */}
                      <td className="px-4 py-3.5">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface-border text-silver-300 font-mono font-medium">
                          <Clock className="w-3 h-3 text-gold-400" />
                          <span>{task.durationSec} Seconds</span>
                        </div>
                      </td>

                      {/* Completions */}
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-white tabular-nums">
                          {task._count?.taskLogs || 0}
                        </div>
                        <div className="text-[10px] text-silver-500">submissions</div>
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3.5">
                        <button
                          onClick={() => toggleActive(task)}
                          className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider transition-colors ${
                            task.isActive
                              ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                              : "bg-red-500/15 text-red-400 border border-red-500/30"
                          }`}
                        >
                          {task.isActive ? "Active" : "Disabled"}
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openEditModal(task)}
                            className="p-2 rounded-lg bg-surface-border text-silver-300 hover:text-white hover:bg-surface-hover transition-colors"
                            title="Edit Task"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(task.id)}
                            className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors"
                            title="Delete Task"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Task Modal */}
      {isModalOpen && editingTask && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-surface border border-surface-border rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-surface-border">
              <h3 className="text-lg font-bold text-white">
                {editingTask.id ? "Edit Task" : "Add New Task"}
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
                <label className="font-semibold text-silver-300 block mb-1">Task Title</label>
                <input
                  type="text"
                  required
                  value={editingTask.title || ""}
                  onChange={(e) => setEditingTask({ ...editingTask, title: e.target.value })}
                  placeholder="e.g. Like & Subscribe Partner Channel"
                  className="w-full p-2.5 bg-background border border-surface-border rounded-xl text-white focus:outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <label className="font-semibold text-silver-300 block mb-1">Task Link (URL)</label>
                <input
                  type="url"
                  required
                  value={editingTask.youtubeUrl || ""}
                  onChange={(e) => setEditingTask({ ...editingTask, youtubeUrl: e.target.value })}
                  placeholder="https://youtube.com/... or any website/social link"
                  className="w-full p-2.5 bg-background border border-surface-border rounded-xl text-white focus:outline-none focus:border-gold-500 font-mono"
                />
                <p className="text-[11px] text-silver-500 mt-1">
                  Users will be taken to this link in a new tab when they click the task.
                </p>
              </div>

              <div>
                <label className="font-semibold text-silver-300 block mb-1">
                  Instructions for User
                </label>
                <textarea
                  rows={3}
                  value={editingTask.instructions || ""}
                  onChange={(e) => setEditingTask({ ...editingTask, instructions: e.target.value })}
                  placeholder="e.g. 1. Open link & watch/like the post&#10;2. Subscribe/Follow the page&#10;3. Take a clear screenshot showing confirmation and upload it after the timer."
                  className="w-full p-2.5 bg-background border border-surface-border rounded-xl text-white focus:outline-none focus:border-gold-500 placeholder:text-silver-500"
                />
                <p className="text-[11px] text-silver-500 mt-1">
                  Shown to users so they know what action to perform and what screenshot proof to upload.
                </p>
              </div>

              <div>
                <label className="font-semibold text-silver-300 block mb-1">Counter Duration (Seconds)</label>
                <input
                  type="number"
                  required
                  min="5"
                  max="300"
                  value={editingTask.durationSec || ""}
                  onChange={(e) => setEditingTask({ ...editingTask, durationSec: Number(e.target.value) })}
                  className="w-full p-2.5 bg-background border border-surface-border rounded-xl text-white focus:outline-none focus:border-gold-500 tabular-nums"
                />
                <p className="text-[11px] text-silver-500 mt-1">
                  Countdown required before the screenshot proof upload unlocks.
                </p>
              </div>

              <div className="pt-2">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingTask.isActive ?? true}
                    onChange={(e) => setEditingTask({ ...editingTask, isActive: e.target.checked })}
                    className="w-4 h-4 rounded accent-gold-500"
                  />
                  <div>
                    <div className="font-semibold text-white">Active Task</div>
                    <div className="text-[11px] text-silver-400">
                      Show in daily task queue for eligible subscribers.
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
                  {saving ? "Saving..." : "Save Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
