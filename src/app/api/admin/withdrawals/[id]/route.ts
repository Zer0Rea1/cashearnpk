import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { TxStatus, TxType } from "@prisma/client";
import { isSafeUploadUrl } from "@/lib/security";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const { action, adminNote, payoutProofUrl } = await request.json();

    if (action !== "APPROVE" && action !== "REJECT") {
      return NextResponse.json({ error: "Invalid action. Must be APPROVE or REJECT" }, { status: 400 });
    }

    if (payoutProofUrl && !isSafeUploadUrl(payoutProofUrl)) {
      return NextResponse.json({ error: "Invalid payout proof URL" }, { status: 400 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const withdrawal = await tx.withdrawalRequest.findUnique({
        where: { id },
        include: {
          user: {
            include: { wallet: true },
          },
        },
      });

      if (!withdrawal) {
        throw new Error("Withdrawal request not found");
      }

      if (withdrawal.status !== TxStatus.PENDING) {
        throw new Error(`Cannot modify withdrawal with status ${withdrawal.status}`);
      }

      if (action === "APPROVE") {
        const approved = await tx.withdrawalRequest.update({
          where: { id },
          data: {
            status: TxStatus.APPROVED,
            payoutProofUrl: payoutProofUrl || null,
            adminNote: adminNote || null,
          },
        });

        // Deduct from locked balance (was already deducted from available balance on user request)
        if (withdrawal.user.wallet) {
          await tx.wallet.update({
            where: { id: withdrawal.user.wallet.id },
            data: {
              lockedWithdrawal: { decrement: withdrawal.amount },
            },
          });
        }

        // Record approved transaction
        await tx.transaction.create({
          data: {
            userId: withdrawal.userId,
            type: TxType.WITHDRAWAL,
            amount: withdrawal.amount,
            status: TxStatus.APPROVED,
            description: `Withdrawal paid to ${withdrawal.paymentMethod} (${withdrawal.accountTitle} - ${withdrawal.accountNumber})`,
          },
        });

        return approved;
      } else {
        // REJECT -> refund locked balance back to available balance
        const rejected = await tx.withdrawalRequest.update({
          where: { id },
          data: {
            status: TxStatus.REJECTED,
            adminNote: adminNote || "Withdrawal rejected by admin",
          },
        });

        if (withdrawal.user.wallet) {
          await tx.wallet.update({
            where: { id: withdrawal.user.wallet.id },
            data: {
              lockedWithdrawal: { decrement: withdrawal.amount },
              availableBalance: { increment: withdrawal.amount },
            },
          });
        }

        // Record rejected transaction
        await tx.transaction.create({
          data: {
            userId: withdrawal.userId,
            type: TxType.WITHDRAWAL,
            amount: withdrawal.amount,
            status: TxStatus.REJECTED,
            description: `Withdrawal rejected: ${adminNote || "Details incorrect"}. Funds refunded to available balance.`,
          },
        });

        return rejected;
      }
    });

    return NextResponse.json({ withdrawal: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to process withdrawal";
    const status = message === "FORBIDDEN" ? 403 : message === "UNAUTHORIZED" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
