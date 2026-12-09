import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit, getAppOrigin, getClientIp } from "@/lib/security";

export async function POST(request: Request) {
  try {
    const rateLimited = checkRateLimit(`forgot-pw:${getClientIp(request)}`, 5, 60_000);
    if (rateLimited) return rateLimited;

    const { email } = await request.json();
    if (!email || typeof email !== "string" || !email.includes("@")) {
      return NextResponse.json(
        { error: "A valid email address is required." },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    const origin = getAppOrigin(request.url);

    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: `${origin}/auth/callback?next=/reset-password`,
    });

    if (error) {
      console.error("[FORGOT_PASSWORD_SUPABASE_ERROR]", error.message);
    }

    // Generic response to prevent account enumeration
    return NextResponse.json({
      success: true,
      message:
        "If an account exists for that email, a password reset link has been sent. Please check your inbox and spam folder.",
    });
  } catch (error) {
    console.error("[FORGOT_PASSWORD_ERROR]", error);
    return NextResponse.json(
      { error: "Internal server error. Please try again later." },
      { status: 500 }
    );
  }
}
