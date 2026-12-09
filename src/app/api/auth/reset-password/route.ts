import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit, getClientIp } from "@/lib/security";

export async function POST(request: Request) {
  try {
    const rateLimited = checkRateLimit(`reset-pw:${getClientIp(request)}`, 10, 60_000);
    if (rateLimited) return rateLimited;

    const { password } = await request.json();
    if (!password || typeof password !== "string" || password.length < 8) {
      return NextResponse.json(
        { error: "New password must be at least 8 characters long." },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
      error: userErr,
    } = await supabase.auth.getUser();

    if (userErr || !user) {
      return NextResponse.json(
        { error: "Your password reset session is missing or expired." },
        { status: 401 }
      );
    }

    // Require recovery/OTP session rather than an ordinary password login cookie
    const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    const methods = aalData?.currentAuthenticationMethods || [];
    const hasRecoveryMethod = methods.some((m) => {
      const method = typeof m === "string" ? m : m.method;
      return method === "recovery" || method === "otp";
    });

    if (!hasRecoveryMethod) {
      return NextResponse.json(
        { error: "Please use a valid password recovery email link, or change your password in Settings." },
        { status: 403 }
      );
    }

    const { error } = await supabase.auth.updateUser({
      password,
    });

    if (error) {
      return NextResponse.json(
        { error: error.message || "Failed to update password." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Password updated successfully. You can now access your account.",
    });
  } catch (error) {
    console.error("[RESET_PASSWORD_ERROR]", error);
    return NextResponse.json(
      { error: "Internal server error. Please try again later." },
      { status: 500 }
    );
  }
}
