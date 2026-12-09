import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { TxStatus, TxType } from "@prisma/client";
import Decimal from "decimal.js";
import { checkRateLimit } from "@/lib/security";

export async function GET() {
  try {
    const user = await requireUser();

    const withdrawals = await prisma.withdrawalRequest.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ withdrawals });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load withdrawals";
    const status = message === "UNAUTHORIZED" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const rateLimited = checkRateLimit(`withdraw:${user.id}`, 10, 60_000);
    if (rateLimited) return rateLimited;

    const { amount, paymentMethod, accountTitle, accountNumber } = await request.json();

    const rawAmount = Number(amount);
    if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
      return NextResponse.json({ error: "Valid withdrawal amount is required" }, { status: 400 });
    }
    const cleanAmount = new Decimal(rawAmount).toDecimalPlaces(2).toNumber();
    if (cleanAmount <= 0) {
      return NextResponse.json({ error: "Valid withdrawal amount is required" }, { status: 400 });
    }

    if (
      typeof paymentMethod !== "string" ||
      !paymentMethod.trim() ||
      typeof accountTitle !== "string" ||
      !accountTitle.trim() ||
      typeof accountNumber !== "string" ||
      !accountNumber.trim()
    ) {
      return NextResponse.json(
        { error: "Payment method, account title, and account number are required" },
        { status: 400 }
      );
    }

    const cleanMethod = paymentMethod.trim().slice(0, 64);
    const cleanTitle = accountTitle.trim().slice(0, 120);
    const cleanNumber = accountNumber.trim().slice(0, 64);

    // 1. Verify minimum withdrawal limit
    const setting = await prisma.systemSetting.upsert({
      where: { id: "global" },
      create: {
        id: "global",
        minWithdrawalAmount: 1000,
        allowMultiplePlans: false,
        referralEnabled: false,
        referralPercent: 0,
        receivingAccounts: [],
      },
      update: {},
    });

    const minAmount = Number(setting.minWithdrawalAmount);
    if (cleanAmount < minAmount) {
      return NextResponse.json(
        { error: `Minimum withdrawal amount is ${minAmount} PKR` },
        { status: 400 }
      );
    }

    // 2. Atomic conditional debit inside transaction to prevent concurrent double-spend
    const withdrawal = await prisma.$transaction(async (tx) => {
      const debited = await tx.wallet.updateMany({
        where: {
          userId: user.id,
          availableBalance: { gte: cleanAmount },
        },
        data: {
          availableBalance: { decrement: cleanAmount },
          lockedWithdrawal: { increment: cleanAmount },
        },
      });

      if (debited.count === 0) {
        const wallet = await tx.wallet.findUnique({
          where: { userId: user.id },
          select: { availableBalance: true },
        });
        throw new Error(
          `Insufficient available balance. Available: ${Number(
            wallet?.availableBalance || 0
          )} PKR`
        );
      }

      // Create withdrawal request
      const req = await tx.withdrawalRequest.create({
        data: {
          userId: user.id,
          amount: cleanAmount,
          paymentMethod: cleanMethod,
          accountTitle: cleanTitle,
          accountNumber: cleanNumber,
          status: TxStatus.PENDING,
        },
      });

      // Create transaction log
      await tx.transaction.create({
        data: {
          userId: user.id,
          type: TxType.WITHDRAWAL,
          amount: cleanAmount,
          status: TxStatus.PENDING,
          description: `Withdrawal requested via ${cleanMethod} to ${cleanNumber}`,
        },
      });

      return req;
    });

    return NextResponse.json({ withdrawal }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to request withdrawal";
    const status = message === "UNAUTHORIZED" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
