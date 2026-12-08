import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import ClientNavbar from "./ClientNavbar";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Member Dashboard",
  description:
    "Manage your cashearnpk daily tasks, active plan, and EasyPaisa or JazzCash withdrawals.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  // Fetch initial balance
  const wallet = await prisma.wallet.findUnique({
    where: { userId: user.id },
    select: { availableBalance: true },
  });

  const initialBalance = Number(wallet?.availableBalance || 0);

  return (
    <div className="min-h-screen bg-background text-silver-100 flex flex-col">
      <ClientNavbar
        userName={user.name}
        userEmail={user.email}
        initialBalance={initialBalance}
      />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}
