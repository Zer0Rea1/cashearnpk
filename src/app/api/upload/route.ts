import { NextResponse } from "next/server";
import { saveUpload } from "@/lib/storage";
import { requireUser } from "@/lib/auth";
import { Role } from "@prisma/client";
import { checkRateLimit } from "@/lib/security";

const ALLOWED_FOLDERS = new Set(["deposits", "payouts", "tasks", "plans"]);
const ADMIN_ONLY_FOLDERS = new Set(["payouts", "plans"]);

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const rateLimited = checkRateLimit(`upload:${user.id}`, 20, 60_000);
    if (rateLimited) return rateLimited;

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const rawFolder = (formData.get("folder") as string | null) || "deposits";

    if (!ALLOWED_FOLDERS.has(rawFolder)) {
      return NextResponse.json({ error: "Invalid upload folder" }, { status: 400 });
    }

    if (ADMIN_ONLY_FOLDERS.has(rawFolder) && user.role !== Role.ADMIN) {
      return NextResponse.json(
        { error: "Forbidden: Admin access required for this upload folder" },
        { status: 403 }
      );
    }

    const folder = rawFolder as "deposits" | "payouts" | "tasks" | "plans";

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const url = await saveUpload(file, folder);
    return NextResponse.json({ url });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Upload failed";
    const status = message === "UNAUTHORIZED" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
