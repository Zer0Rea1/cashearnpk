import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { isSafeHttpUrl } from "@/lib/security";

export async function GET() {
  try {
    await requireAdmin();

    const tasks = await prisma.task.findMany({
      include: {
        _count: {
          select: { taskLogs: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ tasks });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load tasks";
    const status = message === "FORBIDDEN" ? 403 : message === "UNAUTHORIZED" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json();

    const { title, youtubeUrl, instructions, durationSec, isActive } = body;

    if (!title || !isSafeHttpUrl(youtubeUrl)) {
      return NextResponse.json(
        { error: "Title and a valid http(s) task link URL are required" },
        { status: 400 }
      );
    }

    const task = await prisma.task.create({
      data: {
        title: String(title).trim(),
        youtubeUrl: String(youtubeUrl).trim(),
        instructions: typeof instructions === "string" && instructions.trim() ? instructions.trim() : null,
        durationSec: Number(durationSec) || 30,
        isActive: isActive ?? true,
      },
    });

    return NextResponse.json({ task }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create task";
    const status = message === "FORBIDDEN" ? 403 : message === "UNAUTHORIZED" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
