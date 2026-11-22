"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import {
  LayoutDashboard,
  PlaySquare,
  Layers,
  Wallet,
  LogOut,
  Menu,
  X,
  Sparkles,
  ShieldCheck,
  User as UserIcon,
  CreditCard,
  Settings,
} from "lucide-react";

interface ClientNavbarProps {
  userName?: string;
  userEmail?: string;
  initialBalance?: number;
}

export default function ClientNavbar({
  userName,
  userEmail,
  initialBalance = 0,
}: ClientNavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [balance, setBalance] = useState(initialBalance);

  // Poll or refresh wallet balance
  useEffect(() => {
    async function loadBalance() {
      try {
        const res = await fetch("/api/user/wallet");
        if (res.ok) {
          const data = await res.json();
          if (data.wallet?.availableBalance != null) {
            setBalance(Number(data.wallet.availableBalance));
          }
        }
      } catch {
        // silent
      }
    }
    loadBalance();
    const interval = setInterval(loadBalance, 30000);
    return () => clearInterval(interval);
  }, [pathname]);

  const navLinks = [
    { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { label: "Task Arena", href: "/tasks", icon: PlaySquare, highlight: true },
    { label: "Investment Plans", href: "/plans", icon: Layers },
    { label: "My Wallet", href: "/wallet", icon: Wallet },
    { label: "Settings", href: "/settings", icon: Settings },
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

  const formatPKR = (val: number) => {
    return new Intl.NumberFormat("en-PK", {
      style: "currency",
      currency: "PKR",
      maximumFractionDigits: 0,
    }).format(val);
  };

  return (
    <header className="sticky top-0 z-40 bg-surface/90 backdrop-blur-md border-b border-surface-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <div className="flex items-center gap-8">
          <Link href="/dashboard" className="flex items-center gap-2.5 group">
            <div className="relative w-9 h-9 rounded-xl overflow-hidden border border-gold-500/30 group-hover:scale-105 transition-transform bg-background">
              <Image
                src="/logo.webp"
                alt="Promo Hive"
                fill
                sizes="36px"
                className="object-cover"
                priority
              />
            </div>
            <div className="flex items-center gap-1">
              <span className="font-extrabold text-base tracking-tight text-white">
                PROMO
              </span>
              <span className="font-extrabold text-base tracking-tight bg-gradient-to-r from-gold-400 via-amber-300 to-gold-500 bg-clip-text text-transparent">
                HIVE
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? "bg-gold-500/15 text-gold-400 border border-gold-500/30 shadow-[0_0_12px_rgba(245,158,11,0.2)]"
                      : link.highlight
                      ? "text-white hover:text-gold-400 hover:bg-surface-hover"
                      : "text-silver-400 hover:text-white hover:bg-surface-hover"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 ${
                      isActive
                        ? "text-gold-400"
                        : link.highlight
                        ? "text-gold-400"
                        : "text-silver-400"
                    }`}
                  />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right Section: Balance & User Actions */}
        <div className="hidden sm:flex items-center gap-3">
          {/* Available Balance Pill */}
          <Link
            href="/wallet"
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-background border border-surface-border hover:border-gold-500/40 transition-all group"
          >
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <div className="text-right">
              <div className="text-[10px] text-silver-500 font-medium uppercase tracking-wider">
                Balance
              </div>
              <div className="text-xs font-bold text-gold-400 tabular-nums">
                {formatPKR(balance)}
              </div>
            </div>
          </Link>

          {/* Member Name */}
          <Link
            href="/settings"
            className="px-3 py-1.5 rounded-xl bg-surface-border/50 hover:bg-surface-border border border-surface-border text-xs transition-colors flex items-center gap-1.5"
            title="Account & Settings"
          >
            <span className="font-semibold text-white truncate max-w-[120px] block">
              {userName || "Member"}
            </span>
            <Settings className="w-3.5 h-3.5 text-silver-400 hover:text-gold-400" />
          </Link>

          {/* Sign Out Button */}
          <button
            onClick={handleLogout}
            className="p-2 rounded-xl text-silver-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
            title="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>

        {/* Mobile Hamburger Button */}
        <div className="flex sm:hidden items-center gap-2">
          <Link
            href="/wallet"
            className="px-2.5 py-1 rounded-lg bg-background border border-surface-border text-xs font-bold text-gold-400 tabular-nums"
          >
            {formatPKR(balance)}
          </Link>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 rounded-lg text-silver-400 hover:text-white hover:bg-surface-border transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="sm:hidden border-t border-surface-border bg-surface px-4 py-4 space-y-2">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href;

            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  isActive
                    ? "bg-gold-500/15 text-gold-400 border border-gold-500/30"
                    : "text-silver-300 hover:text-white hover:bg-surface-hover"
                }`}
              >
                <Icon className="w-4 h-4 text-gold-400" />
                <span>{link.label}</span>
              </Link>
            );
          })}

          <div className="pt-3 border-t border-surface-border flex items-center justify-between">
            <div className="text-xs">
              <div className="font-bold text-white">{userName}</div>
              <div className="text-[11px] text-silver-500">{userEmail}</div>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/10 text-red-400 text-xs font-bold"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
