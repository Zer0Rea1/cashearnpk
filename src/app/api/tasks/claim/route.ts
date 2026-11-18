import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { getPKTDateString } from "@/lib/date";
import { verifyTaskSessionToken } from "@/lib/taskToken";
import { SubStatus, TxStatus, TxType } from "@prisma/client";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const { token } = await request.json();

    if (!token) {
      return NextResponse.json({ error: "Session token is required" }, { status: 400 });
    }

    // 1. Cryptographically verify task session token
    const payload = await verifyTaskSessionToken(token);
    if (!payload) {
      return NextResponse.json(
        { error: "Invalid or expired task session token. Please re-watch the video." },
        { status: 400 }
      );
    }

    if (payload.userId !== user.id) {
      return NextResponse.json(
        { error: "Session token user mismatch" },
        { status: 403 }
      );
    }

    // 2. Anti-cheat elapsed watch time verification (allowing 2s tolerance for network latency)
    const elapsedMs = Date.now() - payload.startedAt;
    const requiredMs = Math.max(0, (payload.requiredDurationSec - 2) * 1000);

    if (elapsedMs < requiredMs) {
      return NextResponse.json(
        {
          error: `Watch time requirement not met. Elapsed: ${Math.floor(
            elapsedMs / 1000
          )}s, Required: ${payload.requiredDurationSec}s.`,
        },
        { status: 400 }
      );
    }

    const today = getPKTDateString();

    // 3. Atomic database transaction
    const result = await prisma.$transaction(async (tx) => {
      // Verify active subscription
      const activeSubs = await tx.subscription.findMany({
        where: {
          userId: user.id,
          status: SubStatus.ACTIVE,
        },
        include: { plan: true },
      });

      if (activeSubs.length === 0) {
        throw new Error("No active subscription plan found");
      }

      const totalQuota = activeSubs.reduce((sum, s) => sum + s.plan.dailyTasks, 0);
      const todayLogsCount = await tx.taskLog.count({
        where: {
          userId: user.id,
          completedDate: today,
        },
      });

      if (todayLogsCount >= totalQuota) {
        throw new Error("Daily task quota already exhausted for today");
      }

      // Check task
      const task = await tx.task.findUnique({
        where: { id: payload.taskId },
      });

      if (!task || !task.isActive) {
        throw new Error("Task not found or is currently disabled");
      }

      // Check uniqueness for today
      const alreadyLogged = await tx.taskLog.findUnique({
        where: {
          userId_taskId_completedDate: {
            userId: user.id,
            taskId: payload.taskId,
            completedDate: today,
          },
        },
      });

      if (alreadyLogged) {
        throw new Error("Task already completed and rewarded today");
      }

      const rewardAmount = Number(activeSubs[0].plan.rewardPerTask);

      // Create TaskLog
      await tx.taskLog.create({
        data: {
          userId: user.id,
          taskId: payload.taskId,
          completedDate: today,
          rewardAmount,
        },
      });

      // Credit wallet
      const updatedWallet = await tx.wallet.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          availableBalance: rewardAmount,
          totalEarned: rewardAmount,
          lockedWithdrawal: 0,
        },
        update: {
          availableBalance: { increment: rewardAmount },
          totalEarned: { increment: rewardAmount },
        },
      });

      // Record transaction
      await tx.transaction.create({
        data: {
          userId: user.id,
          type: TxType.TASK_REWARD,
          amount: rewardAmount,
          status: TxStatus.APPROVED,
          description: `Task reward credited: "${task.title}"`,
        },
      });

      return {
        rewardAmount,
        newBalance: Number(updatedWallet.availableBalance),
        tasksCompletedToday: todayLogsCount + 1,
        remainingToday: Math.max(0, totalQuota - (todayLogsCount + 1)),
      };
    });

    return NextResponse.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to claim reward";
    const status = message === "UNAUTHORIZED" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
