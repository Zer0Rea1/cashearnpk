import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { TxStatus } from "@prisma/client";

export async function GET(request: Request) {
  try {
    await requireAdmin();

    const { searchParams } = new URL(request.url);
    const statusFilter = searchParams.get("status") as TxStatus | null;

    const proofs = await prisma.taskLog.findMany({
      where: statusFilter && Object.values(TxStatus).includes(statusFilter)
        ? { status: statusFilter }
        : undefined,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
        task: {
          select: {
            id: true,
            title: true,
            youtubeUrl: true,
            instructions: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ proofs });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load task proofs";
    const status = message === "FORBIDDEN" ? 403 : message === "UNAUTHORIZED" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
