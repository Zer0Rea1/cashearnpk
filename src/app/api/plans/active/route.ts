import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const [plans, setting] = await Promise.all([
      prisma.plan.findMany({
        where: { isActive: true },
        orderBy: { price: "asc" },
      }),
      prisma.systemSetting.upsert({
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
      }),
    ]);

    return NextResponse.json({
      plans,
      receivingAccounts: setting.receivingAccounts || [],
      allowMultiplePlans: setting.allowMultiplePlans,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load active plans";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
