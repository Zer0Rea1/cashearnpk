import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { getPKTDateString } from "@/lib/date";
import { signTaskSessionToken } from "@/lib/taskToken";
import { SubStatus, TxStatus } from "@prisma/client";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const { taskId } = await request.json();

    if (!taskId) {
      return NextResponse.json({ error: "Task ID is required" }, { status: 400 });
    }

    const now = new Date();
    const today = getPKTDateString(now);

    // 1. Verify active non-expired plan and daily quota
    const activeSubs = await prisma.subscription.findMany({
      where: {
        userId: user.id,
        status: SubStatus.ACTIVE,
        OR: [{ endDate: null }, { endDate: { gt: now } }],
      },
      include: { plan: true },
    });

    if (activeSubs.length === 0) {
      return NextResponse.json(
        { error: "Active plan required to perform tasks" },
        { status: 403 }
      );
    }

    const totalQuota = activeSubs.reduce((sum, s) => sum + s.plan.dailyTasks, 0);
    const todayLogsCount = await prisma.taskLog.count({
      where: {
        userId: user.id,
        completedDate: today,
        status: { in: [TxStatus.PENDING, TxStatus.APPROVED] },
      },
    });

    if (todayLogsCount >= totalQuota) {
      return NextResponse.json(
        { error: "You have reached your maximum task quota for today" },
        { status: 400 }
      );
    }

    // 2. Verify task existence and check if already submitted/approved today
    const task = await prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!task || !task.isActive) {
      return NextResponse.json(
        { error: "Task is not active or does not exist" },
        { status: 404 }
      );
    }

    const existingLog = await prisma.taskLog.findUnique({
      where: {
        userId_taskId_completedDate: {
          userId: user.id,
          taskId: task.id,
          completedDate: today,
        },
      },
    });

    if (existingLog && existingLog.status !== TxStatus.REJECTED) {
      return NextResponse.json(
        { error: "You have already submitted or completed this task today" },
        { status: 400 }
      );
    }

    // 3. Issue HMAC-signed task session token
    const token = await signTaskSessionToken({
      userId: user.id,
      taskId: task.id,
      startedAt: Date.now(),
      requiredDurationSec: task.durationSec,
    });

    return NextResponse.json({
      token,
      durationSec: task.durationSec,
      youtubeUrl: task.youtubeUrl,
      title: task.title,
      instructions: task.instructions,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to start task";
    const status = message === "UNAUTHORIZED" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
