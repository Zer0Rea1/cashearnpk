import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { isSafeHttpUrl, isSafeUploadUrl } from "@/lib/security";

export async function GET() {
  try {
    await requireAdmin();

    const plans = await prisma.plan.findMany({
      include: {
        _count: {
          select: { subscriptions: true },
        },
      },
      orderBy: { price: "asc" },
    });

    return NextResponse.json({ plans });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load plans";
    const status = message === "FORBIDDEN" ? 403 : message === "UNAUTHORIZED" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json();

    const {
      name,
      thumbnailUrl,
      price,
      dailyTasks,
      rewardPerTask,
      durationDays,
      returnPrincipal,
      isActive,
    } = body;

    if (!name || price == null || dailyTasks == null || rewardPerTask == null || durationDays == null) {
      return NextResponse.json(
        { error: "Name, price, daily tasks, reward per task, and duration are required" },
        { status: 400 }
      );
    }

    const cleanThumb =
      typeof thumbnailUrl === "string" && thumbnailUrl.trim()
        ? thumbnailUrl.trim()
        : null;
    if (cleanThumb && !isSafeUploadUrl(cleanThumb) && !isSafeHttpUrl(cleanThumb)) {
      return NextResponse.json({ error: "Invalid thumbnail URL" }, { status: 400 });
    }

    const plan = await prisma.plan.create({
      data: {
        name,
        thumbnailUrl: cleanThumb,
        price: Number(price),
        dailyTasks: Number(dailyTasks),
        rewardPerTask: Number(rewardPerTask),
        durationDays: Number(durationDays),
        returnPrincipal: returnPrincipal ?? false,
        isActive: isActive ?? true,
      },
    });

    return NextResponse.json({ plan }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create plan";
    const status = message === "FORBIDDEN" ? 403 : message === "UNAUTHORIZED" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
