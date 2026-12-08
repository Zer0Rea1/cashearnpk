import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { getPKTDateString } from "@/lib/date";
import { SubStatus, TxStatus, TxType, Role } from "@prisma/client";

export async function GET() {
  try {
    await requireAdmin();

    const today = getPKTDateString();

    const [
      pendingDeposits,
      pendingWithdrawals,
      pendingTaskProofsCount,
      activeSubscriptionsCount,
      totalUsersCount,
      depositTxAggregate,
      withdrawalTxAggregate,
      todayTasksCount,
    ] = await Promise.all([
      prisma.subscription.findMany({
        where: { status: SubStatus.PENDING },
        select: { plan: { select: { price: true } } },
      }),
      prisma.withdrawalRequest.aggregate({
        where: { status: TxStatus.PENDING },
        _count: { id: true },
        _sum: { amount: true },
      }),
      prisma.taskLog.count({
        where: { status: TxStatus.PENDING },
      }),
      prisma.subscription.count({
        where: { status: SubStatus.ACTIVE },
      }),
      prisma.user.count({
        where: { role: Role.USER },
      }),
      prisma.transaction.aggregate({
        where: { type: TxType.DEPOSIT, status: TxStatus.APPROVED },
        _sum: { amount: true },
      }),
      prisma.transaction.aggregate({
        where: { type: TxType.WITHDRAWAL, status: TxStatus.APPROVED },
        _sum: { amount: true },
      }),
      prisma.taskLog.count({
        where: { completedDate: today, status: TxStatus.APPROVED },
      }),
    ]);

    const pendingDepositsCount = pendingDeposits.length;
    const pendingDepositsAmount = pendingDeposits.reduce(
      (sum, s) => sum + Number(s.plan.price),
      0
    );

    return NextResponse.json({
      pendingDepositsCount,
      pendingDepositsAmount,
      pendingWithdrawalsCount: pendingWithdrawals._count.id || 0,
      pendingWithdrawalsAmount: Number(pendingWithdrawals._sum.amount || 0),
      pendingTaskProofsCount,
      activeSubscriptionsCount,
      totalUsersCount,
      totalDepositsApproved: Number(depositTxAggregate._sum.amount || 0),
      totalWithdrawalsApproved: Number(withdrawalTxAggregate._sum.amount || 0),
      todayTasksCount,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load admin stats";
    const status = message === "FORBIDDEN" ? 403 : message === "UNAUTHORIZED" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
