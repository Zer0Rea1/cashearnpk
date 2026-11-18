import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import ClientNavbar from "./ClientNavbar";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Promo Hive | Member Dashboard",
  description: "Promo Hive daily video task arena, high-yield investment subscriptions, and instant wallet ledger.",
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
