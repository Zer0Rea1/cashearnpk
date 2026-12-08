"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  ArrowDownToLine,
  ArrowUpFromLine,
  Layers,
  PlaySquare,
  Users,
  Settings,
  LogOut,
  ShieldCheck,
  Menu,
  X,
  ExternalLink,
  ClipboardCheck,
} from "lucide-react";

interface AdminSidebarProps {
  adminEmail?: string;
  adminName?: string;
}

export default function AdminSidebar({ adminEmail, adminName }: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [stats, setStats] = useState<{
    pendingDeposits: number;
    pendingWithdrawals: number;
    pendingTaskProofs: number;
  }>({
    pendingDeposits: 0,
    pendingWithdrawals: 0,
    pendingTaskProofs: 0,
  });

  useEffect(() => {
    async function fetchCounts() {
      try {
        const res = await fetch("/api/admin/stats");
        if (res.ok) {
          const data = await res.json();
          setStats({
            pendingDeposits: data.pendingDepositsCount || 0,
            pendingWithdrawals: data.pendingWithdrawalsCount || 0,
            pendingTaskProofs: data.pendingTaskProofsCount || 0,
          });
        }
      } catch {
        // shortcut: silence polling network error on layout, upgrade: toast notification
      }
    }
    fetchCounts();
    const interval = setInterval(fetchCounts, 30000);
    return () => clearInterval(interval);
  }, [pathname]);

  const navItems = [
    { label: "Overview", href: "/admin", icon: LayoutDashboard },
    {
      label: "Deposits",
      href: "/admin/deposits",
      icon: ArrowDownToLine,
      badge: stats.pendingDeposits,
      badgeColor: "bg-gold-500 text-black",
    },
    {
      label: "Withdrawals",
      href: "/admin/withdrawals",
      icon: ArrowUpFromLine,
      badge: stats.pendingWithdrawals,
      badgeColor: "bg-amber-400 text-black",
    },
    {
      label: "Task Proofs",
      href: "/admin/task-proofs",
      icon: ClipboardCheck,
      badge: stats.pendingTaskProofs,
      badgeColor: "bg-emerald-400 text-black",
    },
    { label: "Plans", href: "/admin/plans", icon: Layers },
    { label: "Tasks", href: "/admin/tasks", icon: PlaySquare },
    { label: "Users", href: "/admin/users", icon: Users },
    { label: "Settings", href: "/admin/settings", icon: Settings },
  ];

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
    router.push("/login");
    router.refresh();
  };

  return (
    <>
      {/* Mobile top bar */}
      <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-surface border-b border-surface-border sticky top-0 z-40">
        <Link href="/admin" className="flex items-center gap-2.5">
          <Image
            src="/logo.webp"
            alt="Promo Hive"
            width={32}
            height={32}
            className="rounded-full shadow-[0_0_12px_rgba(245,158,11,0.3)]"
          />
          <span className="font-bold tracking-tight text-white flex items-center gap-1.5">
            Promo Hive <span className="text-xs px-1.5 py-0.5 rounded bg-gold-500/20 text-gold-400 font-mono">ADMIN</span>
          </span>
        </Link>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 rounded-lg text-silver-300 hover:text-white hover:bg-surface-border transition-colors"
          aria-label="Toggle Navigation"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Backdrop for mobile */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-surface border-r border-surface-border flex flex-col justify-between transition-transform duration-200 lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div>
          {/* Logo / Branding */}
          <div className="px-5 py-5 border-b border-surface-border flex items-center justify-between">
            <Link href="/admin" className="flex items-center gap-3 group">
              <div className="relative">
                <Image
                  src="/logo.webp"
                  alt="Promo Hive"
                  width={38}
                  height={38}
                  className="rounded-full shadow-[0_0_16px_rgba(245,158,11,0.4)] group-hover:scale-105 transition-transform"
                />
                <div className="absolute -bottom-1 -right-1 bg-gold-500 rounded-full p-0.5">
                  <ShieldCheck className="w-2.5 h-2.5 text-black" />
                </div>
              </div>
              <div>
                <h1 className="font-extrabold text-sm tracking-wide text-white flex items-center gap-1.5">
                  PROMO HIVE
                </h1>
                <span className="text-[11px] font-mono text-gold-400 flex items-center gap-1">
                  Control Center
                </span>
              </div>
            </Link>
            {mobileOpen && (
              <button
                onClick={() => setMobileOpen(false)}
                className="lg:hidden p-1 text-silver-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Nav Items */}
          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    isActive
                      ? "bg-gold-500/15 text-gold-400 border border-gold-500/30 shadow-[0_0_15px_rgba(245,158,11,0.15)]"
                      : "text-silver-300 hover:text-white hover:bg-surface-hover"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className={`w-4 h-4 ${
                        isActive ? "text-gold-400" : "text-silver-400"
                      }`}
                    />
                    <span>{item.label}</span>
                  </div>
                  {item.badge != null && item.badge > 0 && (
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-bold tabular-nums ${item.badgeColor}`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer: User profile & controls */}
        <div className="p-3 border-t border-surface-border space-y-2">
          <Link
            href="/dashboard"
            target="_blank"
            className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-silver-400 hover:text-white hover:bg-surface-hover transition-colors"
          >
            <span className="flex items-center gap-2">
              <ExternalLink className="w-3.5 h-3.5" />
              Client Dashboard
            </span>
          </Link>

          <div className="px-3 py-2 rounded-lg bg-background/60 border border-surface-border/50">
            <div className="text-xs font-semibold text-white truncate">
              {adminName || "Super Administrator"}
            </div>
            <div className="text-[11px] font-mono text-silver-400 truncate">
              {adminEmail || "admin@promohive.com"}
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
