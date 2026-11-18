import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  try {
    await requireAdmin();

    const settings = await prisma.systemSetting.upsert({
      where: { id: "global" },
      create: {
        id: "global",
        minWithdrawalAmount: 1000.0,
        allowMultiplePlans: false,
        referralEnabled: false,
        referralPercent: 0.0,
        receivingAccounts: [],
      },
      update: {},
    });

    return NextResponse.json({ settings });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load settings";
    const status = message === "FORBIDDEN" ? 403 : message === "UNAUTHORIZED" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json();

    const settings = await prisma.systemSetting.upsert({
      where: { id: "global" },
      create: {
        id: "global",
        minWithdrawalAmount: body.minWithdrawalAmount != null ? Number(body.minWithdrawalAmount) : 1000.0,
        allowMultiplePlans: Boolean(body.allowMultiplePlans),
        referralEnabled: Boolean(body.referralEnabled),
        referralPercent: body.referralPercent != null ? Number(body.referralPercent) : 0.0,
        receivingAccounts: body.receivingAccounts || [],
      },
      update: {
        ...(body.minWithdrawalAmount != null && {
          minWithdrawalAmount: Number(body.minWithdrawalAmount),
        }),
        ...(body.allowMultiplePlans !== undefined && {
          allowMultiplePlans: Boolean(body.allowMultiplePlans),
        }),
        ...(body.referralEnabled !== undefined && {
          referralEnabled: Boolean(body.referralEnabled),
        }),
        ...(body.referralPercent != null && {
          referralPercent: Number(body.referralPercent),
        }),
        ...(body.receivingAccounts !== undefined && {
          receivingAccounts: body.receivingAccounts,
        }),
      },
    });

    return NextResponse.json({ settings });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update settings";
    const status = message === "FORBIDDEN" ? 403 : message === "UNAUTHORIZED" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
