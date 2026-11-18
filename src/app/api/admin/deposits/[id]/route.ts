import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { SubStatus, TxStatus, TxType } from "@prisma/client";
import { addDays } from "@/lib/date";
import Decimal from "decimal.js";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const { action, adminNote } = await request.json();

    if (action !== "APPROVE" && action !== "REJECT") {
      return NextResponse.json({ error: "Invalid action. Must be APPROVE or REJECT" }, { status: 400 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const sub = await tx.subscription.findUnique({
        where: { id },
        include: {
          plan: true,
          user: {
            select: {
              id: true,
              name: true,
              referredById: true,
            },
          },
        },
      });

      if (!sub) {
        throw new Error("Deposit subscription not found");
      }

      if (sub.status !== SubStatus.PENDING) {
        throw new Error(`Cannot modify subscription with status ${sub.status}`);
      }

      if (action === "APPROVE") {
        const startDate = new Date();
        const endDate = addDays(startDate, sub.plan.durationDays);

        const activeSub = await tx.subscription.update({
          where: { id },
          data: {
            status: SubStatus.ACTIVE,
            startDate,
            endDate,
            adminNote: adminNote || null,
          },
        });

        // Record deposit transaction
        await tx.transaction.create({
          data: {
            userId: sub.userId,
            type: TxType.DEPOSIT,
            amount: sub.plan.price,
            status: TxStatus.APPROVED,
            description: `Deposit approved: ${sub.plan.name} Plan${sub.transactionRef ? ` (Ref: ${sub.transactionRef})` : ""}`,
          },
        });

        // Referral reward calculation
        const setting = await tx.systemSetting.findUnique({ where: { id: "global" } });
        if (
          setting?.referralEnabled &&
          sub.user.referredById &&
          Number(setting.referralPercent) > 0
        ) {
          const bonus = new Decimal(sub.plan.price.toString())
            .mul(new Decimal(setting.referralPercent.toString()))
            .div(100)
            .toDecimalPlaces(2);

          if (bonus.greaterThan(0)) {
            await tx.wallet.upsert({
              where: { userId: sub.user.referredById },
              create: {
                userId: sub.user.referredById,
                availableBalance: bonus.toNumber(),
                totalEarned: bonus.toNumber(),
              },
              update: {
                availableBalance: { increment: bonus.toNumber() },
                totalEarned: { increment: bonus.toNumber() },
              },
            });

            await tx.transaction.create({
              data: {
                userId: sub.user.referredById,
                type: TxType.REFERRAL_BONUS,
                amount: bonus.toNumber(),
                status: TxStatus.APPROVED,
                description: `Referral commission (${setting.referralPercent}%) from ${sub.user.name}'s ${sub.plan.name} plan`,
              },
            });
          }
        }

        return activeSub;
      } else {
        // REJECT
        const rejectedSub = await tx.subscription.update({
          where: { id },
          data: {
            status: SubStatus.REJECTED,
            adminNote: adminNote || "Transaction rejected by admin",
          },
        });

        await tx.transaction.create({
          data: {
            userId: sub.userId,
            type: TxType.DEPOSIT,
            amount: sub.plan.price,
            status: TxStatus.REJECTED,
            description: `Deposit rejected: ${sub.plan.name} Plan. Reason: ${adminNote || "Invalid transaction details"}`,
          },
        });

        return rejectedSub;
      }
    });

    return NextResponse.json({ subscription: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to process deposit";
    const status = message === "FORBIDDEN" ? 403 : message === "UNAUTHORIZED" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
