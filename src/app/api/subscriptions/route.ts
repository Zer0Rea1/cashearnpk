import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { Prisma, SubStatus, TxStatus, TxType } from "@prisma/client";
import { isSafeUploadUrl } from "@/lib/security";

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

    if (!planId || typeof planId !== "string" || !isSafeUploadUrl(screenshotUrl)) {
      return NextResponse.json(
        { error: "Valid plan and uploaded payment screenshot are required" },
        { status: 400 }
      );
    }

    const cleanRef =
      typeof transactionRef === "string" && transactionRef.trim()
        ? transactionRef.trim().slice(0, 120)
        : null;

    const subscription = await prisma.$transaction(
      async (tx) => {
        const plan = await tx.plan.findUnique({
          where: { id: planId },
        });

        if (!plan || !plan.isActive) {
          throw new Error("Selected plan is inactive or does not exist");
        }

        const setting = await tx.systemSetting.findUnique({
          where: { id: "global" },
        });

        if (!setting?.allowMultiplePlans) {
          const existingSub = await tx.subscription.findFirst({
            where: {
              userId: user.id,
              status: { in: [SubStatus.ACTIVE, SubStatus.PENDING] },
            },
          });

          if (existingSub) {
            throw new Error(
              existingSub.status === SubStatus.PENDING
                ? "You already have a pending deposit awaiting admin verification."
                : "You already have an active plan. Multiple simultaneous plans are disabled."
            );
          }
        }

        const sub = await tx.subscription.create({
          data: {
            userId: user.id,
            planId,
            transactionRef: cleanRef,
            screenshotUrl: screenshotUrl.trim(),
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
            description: `Deposit submission for ${plan.name} Plan${cleanRef ? ` (Ref: ${cleanRef})` : ""}`,
          },
        });

        return sub;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );

    return NextResponse.json({ subscription }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to submit deposit";
    const status = message === "UNAUTHORIZED" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
