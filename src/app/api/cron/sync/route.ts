import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { SubStatus, TxStatus, TxType } from "@prisma/client";

export async function GET(request: Request) {
  return handleCron(request);
}

export async function POST(request: Request) {
  return handleCron(request);
}

async function handleCron(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const authHeader = request.headers.get("authorization");
    const queryKey = searchParams.get("key");

    const expectedSecret =
      process.env.CRON_SECRET || "promohive-cron-secret-key-2026";

    const isAuthorized =
      (authHeader && authHeader.replace(/^Bearer\s+/i, "") === expectedSecret) ||
      queryKey === expectedSecret;

    if (!isAuthorized) {
      return NextResponse.json({ error: "Unauthorized cron execution" }, { status: 401 });
    }

    const now = new Date();

    // 1. Find all active subscriptions that reached their end date
    const expiredSubs = await prisma.subscription.findMany({
      where: {
        status: SubStatus.ACTIVE,
        endDate: { lte: now },
      },
      include: {
        plan: true,
      },
    });

    let processedCount = 0;
    let totalPrincipalReturned = 0;

    for (const sub of expiredSubs) {
      await prisma.$transaction(async (tx) => {
        // Mark subscription expired
        await tx.subscription.update({
          where: { id: sub.id },
          data: {
            status: SubStatus.EXPIRED,
            principalReturned: sub.plan.returnPrincipal ? true : sub.principalReturned,
          },
        });

        // Refund principal if applicable and not already returned
        if (sub.plan.returnPrincipal && !sub.principalReturned) {
          const planPrice = Number(sub.plan.price);

          await tx.wallet.upsert({
            where: { userId: sub.userId },
            create: {
              userId: sub.userId,
              availableBalance: planPrice,
              lockedWithdrawal: 0,
              totalEarned: 0,
            },
            update: {
              availableBalance: { increment: planPrice },
            },
          });

          await tx.transaction.create({
            data: {
              userId: sub.userId,
              type: TxType.PRINCIPAL_RETURN,
              amount: planPrice,
              status: TxStatus.APPROVED,
              description: `Principal returned upon plan maturity: ${sub.plan.name} (${sub.plan.durationDays} Days)`,
            },
          });

          totalPrincipalReturned += planPrice;
        }

        processedCount++;
      });
    }

    return NextResponse.json({
      success: true,
      expiredSubscriptionsProcessed: processedCount,
      totalPrincipalReturned,
      executedAt: now.toISOString(),
    });
  } catch (err: unknown) {
    console.error("[CRON_SYNC_ERROR]", err);
    const message = err instanceof Error ? err.message : "Cron execution failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
