import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { Role } from "@prisma/client";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentAdmin = await requireAdmin();
    const { id } = await params;
    const body = await request.json();

    if (id === currentAdmin.id) {
      return NextResponse.json(
        { error: "You cannot modify your own ban status or role." },
        { status: 400 }
      );
    }

    if (body.role !== undefined && !Object.values(Role).includes(body.role)) {
      return NextResponse.json({ error: "Invalid role value." }, { status: 400 });
    }

    const user = await prisma.user.update({
      where: { id },
      data: {
        ...(body.isBanned !== undefined && { isBanned: Boolean(body.isBanned) }),
        ...(body.role !== undefined && { role: body.role as Role }),
      },
      select: {
        id: true,
        name: true,
        email: true,
        isBanned: true,
        role: true,
      },
    });

    // Keep Supabase Auth metadata and ban state in sync with Prisma so middleware stays accurate
    if (
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
    ) {
      const supabaseAdmin = createAdminClient();
      const { error: syncErr } = await supabaseAdmin.auth.admin.updateUserById(
        id,
        {
          ...(body.role !== undefined ? { app_metadata: { role: user.role } } : {}),
          ...(body.isBanned !== undefined
            ? { ban_duration: user.isBanned ? "876000h" : "none" }
            : {}),
        }
      );
      if (syncErr) {
        console.error("[ADMIN_USER_SUPABASE_SYNC_ERROR]", syncErr);
      }
      if (body.isBanned === true) {
        await supabaseAdmin.auth.admin.signOut(id, "global").catch(() => {});
      }
    }

    return NextResponse.json({ user });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update user";
    const status = message === "FORBIDDEN" ? 403 : message === "UNAUTHORIZED" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
