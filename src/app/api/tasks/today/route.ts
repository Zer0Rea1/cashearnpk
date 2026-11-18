import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { getPKTDateString } from "@/lib/date";
import { SubStatus } from "@prisma/client";

export async function GET() {
  try {
    const user = await requireUser();
    const today = getPKTDateString();

    // 1. Fetch active subscriptions for user
    const activeSubs = await prisma.subscription.findMany({
      where: {
        userId: user.id,
        status: SubStatus.ACTIVE,
      },
      include: { plan: true },
    });

    if (activeSubs.length === 0) {
      return NextResponse.json({
        hasActivePlan: false,
        completedCount: 0,
        totalQuota: 0,
        remainingQuota: 0,
        rewardPerTask: 0,
        availableTasks: [],
        message: "No active investment plan. Subscribe to a plan to unlock daily video tasks.",
      });
    }

    // Sum quotas and pick active reward
    const totalQuota = activeSubs.reduce((sum, s) => sum + s.plan.dailyTasks, 0);
    const rewardPerTask = Number(activeSubs[0].plan.rewardPerTask);

    // 2. Fetch tasks completed by user today
    const completedLogs = await prisma.taskLog.findMany({
      where: {
        userId: user.id,
        completedDate: today,
      },
      select: { taskId: true },
    });

    const completedTaskIds = new Set(completedLogs.map((l) => l.taskId));
    const completedCount = completedLogs.length;
    const remainingQuota = Math.max(0, totalQuota - completedCount);

    // 3. Fetch active tasks not yet completed today
    const allActiveTasks = await prisma.task.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "asc" },
    });

    const availableTasks = allActiveTasks.filter(
      (t) => !completedTaskIds.has(t.id)
    );

    return NextResponse.json({
      hasActivePlan: true,
      planName: activeSubs.map((s) => s.plan.name).join(", "),
      rewardPerTask,
      completedCount,
      totalQuota,
      remainingQuota,
      availableTasks,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load tasks";
    const status = message === "UNAUTHORIZED" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
