import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { SubStatus, TxStatus, TxType } from "@prisma/client";

export async function GET() {
  try {
    const user = await requireUser();

    const subscriptions = await prisma.subscription.findMany({
      where: { userId: user.id },
      include: { plan: true },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ subscriptions });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load subscriptions";
    const status = message === "UNAUTHORIZED" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const { planId, transactionRef, screenshotUrl } = await request.json();

    if (!planId || !screenshotUrl) {
      return NextResponse.json(
        { error: "Plan and Payment Screenshot are required" },
        { status: 400 }
      );
    }

    const plan = await prisma.plan.findUnique({
      where: { id: planId },
    });

    if (!plan || !plan.isActive) {
      return NextResponse.json(
        { error: "Selected plan is inactive or does not exist" },
        { status: 400 }
      );
    }

    const setting = await prisma.systemSetting.findUnique({
      where: { id: "global" },
    });

    if (!setting?.allowMultiplePlans) {
      const existingSub = await prisma.subscription.findFirst({
        where: {
          userId: user.id,
          status: { in: [SubStatus.ACTIVE, SubStatus.PENDING] },
        },
      });

      if (existingSub) {
        return NextResponse.json(
          {
            error:
              existingSub.status === SubStatus.PENDING
                ? "You already have a pending deposit awaiting admin verification."
                : "You already have an active plan. Multiple simultaneous plans are disabled.",
          },
          { status: 400 }
        );
      }
    }

    const subscription = await prisma.$transaction(async (tx) => {
      const sub = await tx.subscription.create({
        data: {
          userId: user.id,
          planId,
          transactionRef: transactionRef?.trim() || null,
          screenshotUrl,
          status: SubStatus.PENDING,
        },
        include: { plan: true },
      });

      await tx.transaction.create({
        data: {
          userId: user.id,
          type: TxType.DEPOSIT,
          amount: plan.price,
          status: TxStatus.PENDING,
          description: `Deposit submission for ${plan.name} Plan${transactionRef?.trim() ? ` (Ref: ${transactionRef.trim()})` : ""}`,
        },
      });

      return sub;
    });

    return NextResponse.json({ subscription }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to submit deposit";
    const status = message === "UNAUTHORIZED" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
