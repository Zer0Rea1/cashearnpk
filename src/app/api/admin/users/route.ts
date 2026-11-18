import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { SubStatus } from "@prisma/client";

export async function GET() {
  try {
    await requireAdmin();

    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isBanned: true,
        referralCode: true,
        createdAt: true,
        wallet: {
          select: {
            availableBalance: true,
            lockedWithdrawal: true,
            totalEarned: true,
          },
        },
        subscriptions: {
          where: { status: SubStatus.ACTIVE },
          select: {
            id: true,
            plan: { select: { name: true } },
            startDate: true,
            endDate: true,
          },
          take: 1,
        },
        _count: {
          select: {
            referrals: true,
            taskLogs: true,
            withdrawals: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ users });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load users";
    const status = message === "FORBIDDEN" ? 403 : message === "UNAUTHORIZED" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
