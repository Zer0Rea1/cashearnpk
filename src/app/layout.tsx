import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "cashearnpk - Task-Based Earning Platform",
  description:
    "Daily task-based investment returns platform with verified video watch tasks, automated ledger transactions, and fast payouts.",
  icons: {
    icon: "/logo.webp",
    apple: "/logo.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#07090E",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#07090E] text-slate-100 font-sans selection:bg-amber-500 selection:text-slate-950 antialiased">
        {children}
      </body>
    </html>
  );
}
