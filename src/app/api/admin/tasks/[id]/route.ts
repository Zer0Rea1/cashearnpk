import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { isSafeHttpUrl } from "@/lib/security";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = await request.json();

    if (body.youtubeUrl !== undefined && !isSafeHttpUrl(body.youtubeUrl)) {
      return NextResponse.json(
        { error: "Task link URL must use http:// or https://" },
        { status: 400 }
      );
    }

    const task = await prisma.task.update({
      where: { id },
      data: {
        ...(body.title !== undefined && { title: String(body.title).trim() }),
        ...(body.youtubeUrl !== undefined && { youtubeUrl: String(body.youtubeUrl).trim() }),
        ...(body.instructions !== undefined && {
          instructions:
            typeof body.instructions === "string" && body.instructions.trim()
              ? body.instructions.trim()
              : null,
        }),
        ...(body.durationSec !== undefined && { durationSec: Number(body.durationSec) }),
        ...(body.isActive !== undefined && { isActive: Boolean(body.isActive) }),
      },
    });

    return NextResponse.json({ task });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update task";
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

    const logCount = await prisma.taskLog.count({ where: { taskId: id } });
    if (logCount > 0) {
      const deactivated = await prisma.task.update({
        where: { id },
        data: { isActive: false },
      });
      return NextResponse.json({
        message: "Task has user history logs and was deactivated instead of deleted.",
        task: deactivated,
      });
    }

    await prisma.task.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to delete task";
    const status = message === "FORBIDDEN" ? 403 : message === "UNAUTHORIZED" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
