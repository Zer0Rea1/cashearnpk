import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await requireUser();

    const [wallet, setting, subscriptions, withdrawals, transactions] =
      await Promise.all([
        prisma.wallet.upsert({
          where: { userId: user.id },
          create: {
            userId: user.id,
            availableBalance: 0,
            lockedWithdrawal: 0,
            totalEarned: 0,
          },
          update: {},
        }),
        prisma.systemSetting.findUnique({ where: { id: "global" } }),
        prisma.subscription.findMany({
          where: { userId: user.id },
          include: { plan: true },
          orderBy: { createdAt: "desc" },
        }),
        prisma.withdrawalRequest.findMany({
          where: { userId: user.id },
          orderBy: { createdAt: "desc" },
        }),
        prisma.transaction.findMany({
          where: { userId: user.id },
          orderBy: { createdAt: "desc" },
          take: 50,
        }),
      ]);

    return NextResponse.json({
      wallet: {
        availableBalance: Number(wallet.availableBalance),
        lockedWithdrawal: Number(wallet.lockedWithdrawal),
        totalEarned: Number(wallet.totalEarned),
      },
      minWithdrawalAmount: Number(setting?.minWithdrawalAmount || 1000),
      subscriptions,
      withdrawals,
      transactions,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load wallet data";
    const status = message === "UNAUTHORIZED" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
