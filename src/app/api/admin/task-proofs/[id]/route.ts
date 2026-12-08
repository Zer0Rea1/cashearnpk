import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { TxStatus, TxType } from "@prisma/client";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const { action, adminNote } = await request.json();

    if (action !== "APPROVE" && action !== "REJECT") {
      return NextResponse.json(
        { error: "Invalid action. Must be APPROVE or REJECT" },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const log = await tx.taskLog.findUnique({
        where: { id },
        include: {
          task: { select: { title: true } },
        },
      });

      if (!log) {
        throw new Error("Task proof submission not found");
      }

      if (log.status !== TxStatus.PENDING) {
        throw new Error(`Cannot modify submission with status ${log.status}`);
      }

      if (action === "APPROVE") {
        const rewardAmount = Number(log.rewardAmount);

        const approvedLog = await tx.taskLog.update({
          where: { id },
          data: {
            status: TxStatus.APPROVED,
            adminNote: adminNote?.trim() || null,
            reviewedAt: new Date(),
          },
        });

        await tx.wallet.upsert({
          where: { userId: log.userId },
          create: {
            userId: log.userId,
            availableBalance: rewardAmount,
            totalEarned: rewardAmount,
            lockedWithdrawal: 0,
          },
          update: {
            availableBalance: { increment: rewardAmount },
            totalEarned: { increment: rewardAmount },
          },
        });

        await tx.transaction.create({
          data: {
            userId: log.userId,
            type: TxType.TASK_REWARD,
            amount: rewardAmount,
            status: TxStatus.APPROVED,
            description: `Task approved & reward credited: "${log.task.title}"`,
          },
        });

        return approvedLog;
      } else {
        const reason = adminNote?.trim() || "Proof screenshot rejected by admin";

        const rejectedLog = await tx.taskLog.update({
          where: { id },
          data: {
            status: TxStatus.REJECTED,
            adminNote: reason,
            reviewedAt: new Date(),
          },
        });

        return rejectedLog;
      }
    });

    return NextResponse.json({ proof: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to review task proof";
    const status = message === "FORBIDDEN" ? 403 : message === "UNAUTHORIZED" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
