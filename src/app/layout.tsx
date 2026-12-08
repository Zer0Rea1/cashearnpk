import type { Metadata, Viewport } from "next";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "https://www.cashearnpk.site";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "cashearnpk — Earn Daily Rewards from Simple Online Tasks",
    template: "%s | cashearnpk",
  },
  description:
    "Pick an earning plan, complete daily online tasks with screenshot proof, and withdraw your earnings directly to EasyPaisa, JazzCash, or your bank account.",
  applicationName: "cashearnpk",
  keywords: [
    "cashearnpk",
    "online earning Pakistan",
    "daily tasks earning",
    "EasyPaisa earning app",
    "JazzCash earning",
    "task rewards Pakistan",
  ],
  authors: [{ name: "cashearnpk" }],
  creator: "cashearnpk",
  publisher: "cashearnpk",
  alternates: {
    canonical: "/",
  },
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    type: "website",
    locale: "en_PK",
    url: siteUrl,
    siteName: "cashearnpk",
    title: "cashearnpk — Earn Daily Rewards from Simple Online Tasks",
    description:
      "Complete daily tasks, upload your completion screenshot, and withdraw directly to EasyPaisa, JazzCash, or bank transfer.",
    images: [
      {
        url: "/logo.png",
        width: 1024,
        height: 1024,
        alt: "cashearnpk Logo",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "cashearnpk — Earn Daily Rewards from Simple Online Tasks",
    description:
      "Complete daily tasks, upload your completion screenshot, and withdraw directly to EasyPaisa, JazzCash, or bank transfer.",
    images: ["/logo.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: [
      { url: "/logo.webp", type: "image/webp" },
      { url: "/logo.png", type: "image/png" },
    ],
    apple: [{ url: "/logo.png", sizes: "1024x1024", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#07090E",
  width: "device-width",
  initialScale: 1,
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
