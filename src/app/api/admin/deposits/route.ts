import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { SubStatus } from "@prisma/client";

export async function GET(request: Request) {
  try {
    await requireAdmin();

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") as SubStatus | null;

    const where = status && Object.values(SubStatus).includes(status) ? { status } : {};

    const deposits = await prisma.subscription.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
        plan: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ deposits });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load deposits";
    const status = message === "FORBIDDEN" ? 403 : message === "UNAUTHORIZED" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
