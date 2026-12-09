import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import prisma from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/security";

export async function POST(request: Request) {
  try {
    const rateLimited = checkRateLimit(`login:${getClientIp(request)}`, 15, 60_000);
    if (rateLimited) return rateLimited;

    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();

    // 1. Sign in with Supabase Auth
    const supabase = await createClient();
    const { data: authData, error: authError } =
      await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

    if (authError || !authData.user) {
      const errMsg = authError?.message || "";
      const isUnconfirmed =
        errMsg.toLowerCase().includes("not confirmed") ||
        errMsg.toLowerCase().includes("unconfirmed");

      return NextResponse.json(
        {
          error: isUnconfirmed
            ? "Please verify your email address before logging in. Check your email inbox or spam folder."
            : "Invalid email or password.",
          unconfirmed: isUnconfirmed,
          email: isUnconfirmed ? cleanEmail : undefined,
        },
        { status: isUnconfirmed ? 403 : 401 }
      );
    }

    // 2. Check if user is banned in database
    const dbUser = await prisma.user.findFirst({
      where: {
        OR: [{ id: authData.user.id }, { email: cleanEmail }],
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isBanned: true,
      },
    });

    if (dbUser?.isBanned) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { error: "Your account has been suspended. Please contact support." },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        id: authData.user.id,
        name: dbUser?.name || authData.user.user_metadata?.name || "User",
        email: authData.user.email,
        role: dbUser?.role || authData.user.app_metadata?.role || "USER",
      },
    });
  } catch (error) {
    console.error("[SUPABASE_LOGIN_ERROR]", error);
    return NextResponse.json(
      { error: "Internal server error. Please try again later." },
      { status: 500 }
    );
  }
}
