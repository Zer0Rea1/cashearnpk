import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";

const steps = [
  {
    step: "1",
    title: "Pick an earning plan",
    description:
      "Choose a plan that fits your budget and activate it with a quick EasyPaisa, JazzCash, or bank transfer.",
  },
  {
    step: "2",
    title: "Complete daily tasks",
    description:
      "Open each daily task link, follow the simple instructions while the timer runs, and upload a screenshot as proof.",
  },
  {
    step: "3",
    title: "Withdraw your earnings",
    description:
      "Once your task proof is approved, your reward is added to your wallet and ready to withdraw anytime.",
  },
];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#07090E] text-slate-100 flex flex-col justify-between">
      {/* Top Navigation */}
      <header className="border-b border-[#1A2233] bg-[#07090E]/95 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="relative w-9 h-9 rounded-xl overflow-hidden border border-amber-500/30 bg-black">
              <Image
                src="/logo.webp"
                alt="cashearnpk Logo"
                fill
                sizes="36px"
                className="object-cover"
                priority
              />
            </div>
            <span className="font-bold text-lg tracking-tight text-white">
              cashearn<span className="text-amber-400">pk</span>
            </span>
          </Link>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="text-sm font-medium text-slate-300 hover:text-white transition-colors px-3.5 py-2 rounded-xl hover:bg-[#0D111A]"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="text-sm font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 px-4 py-2 rounded-xl transition-colors"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-14 sm:py-20 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-8 space-y-6">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-[-0.025em] text-white leading-[1.08] max-w-2xl">
                Earn daily rewards from simple online tasks.
              </h1>

              <p className="text-base sm:text-lg text-slate-300 max-w-xl leading-relaxed">
                Pick a plan, follow the daily task instructions, upload your completion screenshot, and withdraw directly to EasyPaisa, JazzCash, or your bank account.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                <Link
                  href="/register"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors"
                >
                  Create Free Account
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#0D111A] border border-[#1A2233] hover:border-slate-600 text-slate-200 hover:text-white font-semibold text-sm transition-colors"
                >
                  Open Member Dashboard
                </Link>
              </div>
            </div>

            <div className="lg:col-span-4 flex justify-start lg:justify-end">
              <div className="w-28 h-28 sm:w-40 sm:h-40 rounded-2xl overflow-hidden border border-[#1A2233] bg-black relative">
                <Image
                  src="/logo.webp"
                  alt="cashearnpk Emblem"
                  fill
                  sizes="(max-width: 640px) 112px, 160px"
                  className="object-cover"
                  priority
                />
              </div>
            </div>
          </div>

          {/* 3-Step Workflow Strip */}
          <div className="mt-16 pt-12 border-t border-[#1A2233] grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-10">
            {steps.map((item) => (
              <div key={item.step} className="space-y-2.5">
                <div className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#0D111A] border border-[#1A2233] text-amber-400 text-xs font-bold tabular-nums">
                  {item.step}
                </div>
                <h2 className="text-base font-semibold text-white">
                  {item.title}
                </h2>
                <p className="text-sm text-slate-400 leading-relaxed max-w-xs">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#1A2233] py-6 bg-[#05070B]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-md overflow-hidden relative border border-[#1A2233]">
              <Image
                src="/logo.webp"
                alt="cashearnpk"
                fill
                sizes="20px"
                className="object-cover"
              />
            </div>
            <span>© {new Date().getFullYear()} cashearnpk. All rights reserved.</span>
          </div>

          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
              Verified Task Rewards
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
              EasyPaisa &amp; JazzCash
            </span>
          </div>
        </div>
      </footer>
    </main>
  );
}
