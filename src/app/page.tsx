import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Youtube,
  Zap,
} from "lucide-react";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#07090E] text-slate-100 flex flex-col justify-between selection:bg-amber-500 selection:text-slate-950">
      {/* Top Navigation */}
      <header className="border-b border-slate-800/80 bg-[#07090E]/85 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="relative w-10 h-10 rounded-xl overflow-hidden shadow-lg shadow-amber-500/20 group-hover:scale-105 transition-transform border border-amber-500/30 bg-slate-950">
              <Image
                src="/logo.webp"
                alt="Promo Hive Logo"
                fill
                sizes="40px"
                className="object-cover"
                priority
              />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-xl tracking-tight text-white">
                Promo
              </span>
              <span className="font-bold text-xl tracking-tight bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 bg-clip-text text-transparent">
                Hive
              </span>
            </div>
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300">
              <Sparkles className="w-3 h-3 text-amber-400" />
              Official Platform
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm font-medium text-slate-300 hover:text-white transition-colors px-3.5 py-2 rounded-lg hover:bg-slate-800/60"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="text-sm font-bold bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-400 hover:to-yellow-400 text-slate-950 px-4 py-2 rounded-xl transition-all shadow-md shadow-amber-500/25 hover:shadow-amber-500/40"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden py-16 sm:py-24">
        {/* Ambient Gold Radial Glow */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[650px] bg-gradient-to-b from-amber-500/15 via-yellow-500/5 to-transparent rounded-full blur-[140px] pointer-events-none" />

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 text-center">
          {/* Hero Emblem Spotlight */}
          <div className="inline-block relative mb-6">
            <div className="w-24 h-24 sm:w-28 sm:h-28 mx-auto rounded-3xl overflow-hidden shadow-2xl shadow-amber-500/30 border-2 border-amber-400/40 bg-slate-950 p-1 relative">
              <Image
                src="/logo.webp"
                alt="Promo Hive Emblem"
                fill
                sizes="(max-width: 640px) 96px, 112px"
                className="object-cover rounded-2xl"
                priority
              />
            </div>
            <div className="absolute -inset-2 bg-gradient-to-r from-amber-500/20 to-yellow-500/20 blur-xl -z-10 rounded-full" />
          </div>

          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-300 text-xs font-semibold mb-6 shadow-sm shadow-amber-500/20">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>Watch Short Videos Daily • 100% Capital Return Guaranteed</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white mb-6 leading-tight">
            Earn Daily Profits Watching{" "}
            <span className="bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 bg-clip-text text-transparent">
              Simple Video Ads
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto mb-10 leading-relaxed font-normal">
            Choose your earning plan, watch short partner videos every day, and withdraw your earnings directly to your EasyPaisa, JazzCash, or bank account with complete peace of mind.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/register"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-bold text-base shadow-lg shadow-amber-500/30 hover:shadow-amber-500/50 transition-all hover:-translate-y-0.5"
            >
              Start Earning Today
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/dashboard"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-slate-900/90 border border-slate-700/80 hover:border-amber-500/40 text-slate-200 font-semibold text-base hover:bg-slate-850 hover:text-white transition-all"
            >
              Member Dashboard
            </Link>
          </div>

          {/* Value Propositions Bento */}
          <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
            <div className="p-6 rounded-2xl bg-[#0D111A]/90 border border-[#1A2233] hover:border-amber-500/30 transition-all backdrop-blur-sm group">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-amber-400 mb-4 group-hover:scale-105 transition-transform">
                <Youtube className="w-5 h-5" />
              </div>
              <h3 className="text-white font-semibold text-base mb-1">
                Easy Daily Video Tasks
              </h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Watch quick 30-second promotional videos right from your phone or laptop to earn instant daily cash rewards.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#0D111A]/90 border border-[#1A2233] hover:border-slate-500/40 transition-all backdrop-blur-sm group">
              <div className="w-10 h-10 rounded-xl bg-slate-700/20 border border-slate-600/30 flex items-center justify-center text-slate-200 mb-4 group-hover:scale-105 transition-transform">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-white font-semibold text-base mb-1">
                Fast &amp; Direct Withdrawals
              </h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Enjoy hassle-free payouts sent directly to your EasyPaisa, JazzCash, or bank account whenever you request.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#0D111A]/90 border border-[#1A2233] hover:border-amber-500/30 transition-all backdrop-blur-sm group">
              <div className="w-10 h-10 rounded-xl bg-yellow-500/10 border border-yellow-500/25 flex items-center justify-center text-yellow-400 mb-4 group-hover:scale-105 transition-transform">
                <TrendingUp className="w-5 h-5" />
              </div>
              <h3 className="text-white font-semibold text-base mb-1">
                100% Capital Refund
              </h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Your initial deposit is 100% protected and automatically returned in full to your wallet at the end of each plan cycle.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-8 bg-[#05070B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-md overflow-hidden relative border border-amber-500/30">
              <Image
                src="/logo.webp"
                alt="Promo Hive"
                fill
                sizes="20px"
                className="object-cover"
              />
            </div>
            <p>© {new Date().getFullYear()} Promo Hive. All rights reserved.</p>
          </div>
          <div className="flex items-center gap-6 text-slate-400">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
              Verified Daily Rewards
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
              EasyPaisa &amp; JazzCash Supported
            </span>
          </div>
        </div>
      </footer>
    </main>
  );
}
