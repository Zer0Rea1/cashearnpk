import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = await request.json();

    const plan = await prisma.plan.update({
      where: { id },
      data: {
        ...(body.name !== undefined && { name: body.name }),
        ...(body.thumbnailUrl !== undefined && {
          thumbnailUrl:
            typeof body.thumbnailUrl === "string" && body.thumbnailUrl.trim()
              ? body.thumbnailUrl.trim()
              : null,
        }),
        ...(body.price !== undefined && { price: Number(body.price) }),
        ...(body.dailyTasks !== undefined && { dailyTasks: Number(body.dailyTasks) }),
        ...(body.rewardPerTask !== undefined && { rewardPerTask: Number(body.rewardPerTask) }),
        ...(body.durationDays !== undefined && { durationDays: Number(body.durationDays) }),
        ...(body.returnPrincipal !== undefined && { returnPrincipal: Boolean(body.returnPrincipal) }),
        ...(body.isActive !== undefined && { isActive: Boolean(body.isActive) }),
      },
    });

    return NextResponse.json({ plan });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update plan";
    const status = message === "FORBIDDEN" ? 403 : message === "UNAUTHORIZED" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;

    // Check if subscriptions exist
    const subCount = await prisma.subscription.count({ where: { planId: id } });
    if (subCount > 0) {
      // Soft deactivate instead of hard delete to preserve foreign key constraints
      const deactivated = await prisma.plan.update({
        where: { id },
        data: { isActive: false },
      });
      return NextResponse.json({
        message: "Plan has existing subscriptions and was deactivated instead of deleted.",
        plan: deactivated,
      });
    }

    await prisma.plan.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to delete plan";
    const status = message === "FORBIDDEN" ? 403 : message === "UNAUTHORIZED" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
