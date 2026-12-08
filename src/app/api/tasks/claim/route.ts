import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { getPKTDateString } from "@/lib/date";
import { verifyTaskSessionToken } from "@/lib/taskToken";
import { SubStatus, TxStatus } from "@prisma/client";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const { token, proofUrl } = await request.json();

    if (!token) {
      return NextResponse.json({ error: "Session token is required" }, { status: 400 });
    }

    if (!proofUrl || typeof proofUrl !== "string" || !proofUrl.trim()) {
      return NextResponse.json(
        { error: "Please upload a proof screenshot before submitting." },
        { status: 400 }
      );
    }

    // 1. Cryptographically verify task session token
    const payload = await verifyTaskSessionToken(token);
    if (!payload) {
      return NextResponse.json(
        { error: "Invalid or expired task session token. Please restart the task." },
        { status: 400 }
      );
    }

    if (payload.userId !== user.id) {
      return NextResponse.json(
        { error: "Session token user mismatch" },
        { status: 403 }
      );
    }

    // 2. Anti-cheat elapsed time verification (allowing 2s tolerance for network latency)
    const elapsedMs = Date.now() - payload.startedAt;
    const requiredMs = Math.max(0, (payload.requiredDurationSec - 2) * 1000);

    if (elapsedMs < requiredMs) {
      return NextResponse.json(
        {
          error: `Timer requirement not met. Elapsed: ${Math.floor(
            elapsedMs / 1000
          )}s, Required: ${payload.requiredDurationSec}s.`,
        },
        { status: 400 }
      );
    }

    const today = getPKTDateString();

    // 3. Atomic database transaction: record PENDING proof submission (paid only after admin approval)
    const result = await prisma.$transaction(async (tx) => {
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
          status: { in: [TxStatus.PENDING, TxStatus.APPROVED] },
        },
      });

      if (todayLogsCount >= totalQuota) {
        throw new Error("Daily task quota already reached for today");
      }

      const task = await tx.task.findUnique({
        where: { id: payload.taskId },
      });

      if (!task || !task.isActive) {
        throw new Error("Task not found or is currently disabled");
      }

      const existingLog = await tx.taskLog.findUnique({
        where: {
          userId_taskId_completedDate: {
            userId: user.id,
            taskId: payload.taskId,
            completedDate: today,
          },
        },
      });

      if (existingLog && existingLog.status !== TxStatus.REJECTED) {
        throw new Error("Task already submitted or completed today");
      }

      const rewardAmount = Number(activeSubs[0].plan.rewardPerTask);

      // Upsert allows re-submitting a task on the same day if a previous attempt was REJECTED
      await tx.taskLog.upsert({
        where: {
          userId_taskId_completedDate: {
            userId: user.id,
            taskId: payload.taskId,
            completedDate: today,
          },
        },
        create: {
          userId: user.id,
          taskId: payload.taskId,
          completedDate: today,
          rewardAmount,
          status: TxStatus.PENDING,
          proofUrl: proofUrl.trim(),
        },
        update: {
          rewardAmount,
          status: TxStatus.PENDING,
          proofUrl: proofUrl.trim(),
          adminNote: null,
          reviewedAt: null,
          createdAt: new Date(),
        },
      });

      return {
        rewardAmount,
        status: TxStatus.PENDING,
        tasksCompletedToday: todayLogsCount + 1,
        remainingToday: Math.max(0, totalQuota - (todayLogsCount + 1)),
        message: "Proof submitted! Your reward will be credited once approved by admin.",
      };
    });

    return NextResponse.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to submit task proof";
    const status = message === "UNAUTHORIZED" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
