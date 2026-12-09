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

    // 1. Fetch active non-expired subscriptions for user
    const activeSubs = await prisma.subscription.findMany({
      where: {
        userId: user.id,
        status: SubStatus.ACTIVE,
        OR: [{ endDate: null }, { endDate: { gt: now } }],
      },
      include: { plan: true },
      orderBy: [{ plan: { rewardPerTask: "desc" } }, { createdAt: "desc" }],
    });

    if (activeSubs.length === 0) {
      return NextResponse.json({
        hasActivePlan: false,
        completedCount: 0,
        totalQuota: 0,
        remainingQuota: 0,
        rewardPerTask: 0,
        availableTasks: [],
        submissions: [],
        message: "No active investment plan. Subscribe to a plan to unlock daily tasks.",
      });
    }

    const totalQuota = activeSubs.reduce((sum, s) => sum + s.plan.dailyTasks, 0);
    const rewardPerTask = Number(activeSubs[0].plan.rewardPerTask);

    // 2. Fetch today's non-rejected task logs (PENDING or APPROVED consume today's quota)
    const todayActiveLogs = await prisma.taskLog.findMany({
      where: {
        userId: user.id,
        completedDate: today,
        status: { in: [TxStatus.PENDING, TxStatus.APPROVED] },
      },
      select: { taskId: true },
    });

    const completedTaskIds = new Set(todayActiveLogs.map((l) => l.taskId));
    const completedCount = todayActiveLogs.length;
    const remainingQuota = Math.max(0, totalQuota - completedCount);

    // 3. Fetch active tasks not yet submitted/approved today
    const allActiveTasks = await prisma.task.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "asc" },
    });

    const availableTasks = allActiveTasks.filter(
      (t) => !completedTaskIds.has(t.id)
    );

    // 4. Fetch recent submissions (today's + any pending) so user can track review status
    const submissions = await prisma.taskLog.findMany({
      where: {
        userId: user.id,
        OR: [{ completedDate: today }, { status: TxStatus.PENDING }],
      },
      include: {
        task: {
          select: {
            id: true,
            title: true,
            youtubeUrl: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    });

    return NextResponse.json({
      hasActivePlan: true,
      planName: activeSubs.map((s) => s.plan.name).join(", "),
      rewardPerTask,
      completedCount,
      totalQuota,
      remainingQuota,
      availableTasks,
      submissions,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load tasks";
    const status = message === "UNAUTHORIZED" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
