import { NextResponse } from "next/server";
import { saveUpload } from "@/lib/storage";
import { requireUser } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    await requireUser();

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const rawFolder = formData.get("folder") as string | null;
    const folder: "deposits" | "payouts" | "tasks" | "plans" =
      rawFolder === "payouts" || rawFolder === "tasks" || rawFolder === "plans"
        ? rawFolder
        : "deposits";

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const url = await saveUpload(file, folder);
    return NextResponse.json({ url });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Upload failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
