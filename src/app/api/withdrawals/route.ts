import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { TxStatus, TxType } from "@prisma/client";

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
    const { amount, paymentMethod, accountTitle, accountNumber } = await request.json();

    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0) {
      return NextResponse.json({ error: "Valid withdrawal amount is required" }, { status: 400 });
    }

    if (!paymentMethod || !accountTitle || !accountNumber) {
      return NextResponse.json(
        { error: "Payment method, account title, and account number are required" },
        { status: 400 }
      );
    }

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
    if (numAmount < minAmount) {
      return NextResponse.json(
        { error: `Minimum withdrawal amount is ${minAmount} PKR` },
        { status: 400 }
      );
    }

    // 2. Atomic transaction to lock funds
    const withdrawal = await prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.findUnique({
        where: { userId: user.id },
      });

      if (!wallet || Number(wallet.availableBalance) < numAmount) {
        throw new Error(
          `Insufficient available balance. Available: ${Number(
            wallet?.availableBalance || 0
          )} PKR`
        );
      }

      // Deduct from available, lock in withdrawal
      await tx.wallet.update({
        where: { id: wallet.id },
        data: {
          availableBalance: { decrement: numAmount },
          lockedWithdrawal: { increment: numAmount },
        },
      });

      // Create withdrawal request
      const req = await tx.withdrawalRequest.create({
        data: {
          userId: user.id,
          amount: numAmount,
          paymentMethod,
          accountTitle: accountTitle.trim(),
          accountNumber: accountNumber.trim(),
          status: TxStatus.PENDING,
        },
      });

      // Create transaction log
      await tx.transaction.create({
        data: {
          userId: user.id,
          type: TxType.WITHDRAWAL,
          amount: numAmount,
          status: TxStatus.PENDING,
          description: `Withdrawal requested via ${paymentMethod} to ${accountNumber}`,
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
