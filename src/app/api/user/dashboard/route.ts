import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { getPKTDateString } from "@/lib/date";
import { SubStatus, TxStatus } from "@prisma/client";

export async function GET() {
  try {
    const user = await requireUser();
    const now = new Date();
    const today = getPKTDateString(now);

    const [dbUser, wallet, activeSubs, todayLogsCount, recentTransactions] =
      await Promise.all([
        prisma.user.findUnique({
          where: { id: user.id },
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            referralCode: true,
            createdAt: true,
            referrals: {
              select: {
                id: true,
                name: true,
                createdAt: true,
                subscriptions: {
                  where: {
                    status: SubStatus.ACTIVE,
                    OR: [{ endDate: null }, { endDate: { gt: now } }],
                  },
                  select: { id: true },
                  take: 1,
                },
              },
              orderBy: { createdAt: "desc" },
              take: 25,
            },
            _count: {
              select: {
                referrals: true,
                taskLogs: true,
              },
            },
          },
        }),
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
        prisma.subscription.findMany({
          where: {
            userId: user.id,
            status: SubStatus.ACTIVE,
            OR: [{ endDate: null }, { endDate: { gt: now } }],
          },
          include: {
            plan: true,
          },
          orderBy: { createdAt: "desc" },
        }),
        prisma.taskLog.count({
          where: {
            userId: user.id,
            completedDate: today,
            status: { in: [TxStatus.PENDING, TxStatus.APPROVED] },
          },
        }),
        prisma.transaction.findMany({
          where: { userId: user.id },
          orderBy: { createdAt: "desc" },
          take: 5,
        }),
      ]);

    // Calculate total daily quota from all active subscriptions
    const dailyQuota = activeSubs.reduce((sum, s) => sum + s.plan.dailyTasks, 0);
    const dailyPotentialReward = activeSubs.reduce(
      (sum, s) => sum + s.plan.dailyTasks * Number(s.plan.rewardPerTask),
      0
    );

    const invitedFriends = (dbUser?.referrals || []).map((f) => ({
      id: f.id,
      name: f.name,
      joinedAt: f.createdAt,
      hasActivePlan: f.subscriptions.length > 0,
    }));

    return NextResponse.json({
      user: dbUser
        ? {
            id: dbUser.id,
            name: dbUser.name,
            email: dbUser.email,
            phone: dbUser.phone,
            referralCode: dbUser.referralCode,
            createdAt: dbUser.createdAt,
            _count: dbUser._count,
          }
        : null,
      invitedFriends,
      wallet: {
        availableBalance: Number(wallet.availableBalance),
        lockedWithdrawal: Number(wallet.lockedWithdrawal),
        totalEarned: Number(wallet.totalEarned),
      },
      activeSubscriptions: activeSubs,
      tasksProgress: {
        todayCompleted: todayLogsCount,
        dailyQuota,
        dailyPotentialReward,
      },
      recentTransactions,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load dashboard data";
    const status = message === "UNAUTHORIZED" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
