"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import {
  LayoutDashboard,
  ClipboardCheck,
  Layers,
  Wallet,
  LogOut,
  Menu,
  X,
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
    { label: "Daily Tasks", href: "/tasks", icon: ClipboardCheck },
    { label: "Plans", href: "/plans", icon: Layers },
    { label: "Wallet", href: "/wallet", icon: Wallet },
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
    <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur-sm border-b border-surface-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo & Nav */}
        <div className="flex items-center gap-8">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="relative w-9 h-9 rounded-xl overflow-hidden border border-surface-border bg-black">
              <Image
                src="/logo.webp"
                alt="cashearnpk"
                fill
                sizes="36px"
                className="object-cover"
                priority
              />
            </div>
            <span className="font-bold text-base tracking-tight text-white">
              cashearn<span className="text-gold-400">pk</span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                    isActive
                      ? "bg-surface-hover text-gold-400 border border-gold-500/30"
                      : "text-silver-400 hover:text-white hover:bg-surface-hover/70 border border-transparent"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 ${
                      isActive ? "text-gold-400" : "text-silver-400"
                    }`}
                  />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right Section: Balance & User Actions */}
        <div className="hidden sm:flex items-center gap-2.5">
          <Link
            href="/wallet"
            className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-background border border-surface-border hover:border-gold-500/40 transition-colors"
            title="View Wallet & Withdrawals"
          >
            <span className="text-[11px] text-silver-400 font-medium">Balance</span>
            <span className="text-xs font-bold text-gold-400 tabular-nums">
              {formatPKR(balance)}
            </span>
          </Link>

          <Link
            href="/settings"
            className="px-3 py-1.5 rounded-xl bg-background border border-surface-border hover:border-silver-500/50 text-xs transition-colors flex items-center gap-1.5"
            title="Account & Settings"
          >
            <span className="font-semibold text-white truncate max-w-[120px] block">
              {userName || "Member"}
            </span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="p-2 rounded-xl text-silver-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
            title="Sign Out"
            aria-label="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>

        {/* Mobile Controls */}
        <div className="flex sm:hidden items-center gap-2">
          <Link
            href="/wallet"
            className="px-2.5 py-1 rounded-lg bg-background border border-surface-border text-xs font-bold text-gold-400 tabular-nums"
          >
            {formatPKR(balance)}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 rounded-lg text-silver-300 hover:text-white hover:bg-surface-border transition-colors"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-surface-border bg-surface px-4 py-4 space-y-1.5">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href;

            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  isActive
                    ? "bg-surface-hover text-gold-400 border border-gold-500/30"
                    : "text-silver-300 hover:text-white hover:bg-surface-hover"
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? "text-gold-400" : "text-silver-400"}`} />
                <span>{link.label}</span>
              </Link>
            );
          })}

          <div className="pt-3 mt-2 border-t border-surface-border flex items-center justify-between">
            <div className="text-xs min-w-0">
              <div className="font-semibold text-white truncate">{userName}</div>
              <div className="text-[11px] text-silver-400 truncate">{userEmail}</div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/10 text-red-400 text-xs font-semibold"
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
