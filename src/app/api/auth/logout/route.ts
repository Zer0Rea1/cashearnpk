import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST() {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();

    return NextResponse.json({
      success: true,
      message: "Signed out successfully",
    });
  } catch (err) {
    console.error("[SUPABASE_LOGOUT_ERROR]", err);
    return NextResponse.json({ success: true });
  }
}
