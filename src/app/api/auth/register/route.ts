import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import prisma from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, email, phone, password, referralCode } = body;

    // 1. Basic validation
    if (!name || typeof name !== "string" || name.trim().length < 2) {
      return NextResponse.json(
        { error: "Name must be at least 2 characters long." },
        { status: 400 }
      );
    }

    if (!email || typeof email !== "string" || !email.includes("@")) {
      return NextResponse.json(
        { error: "A valid email address is required." },
        { status: 400 }
      );
    }

    if (!phone || typeof phone !== "string" || phone.trim().length < 7) {
      return NextResponse.json(
        { error: "A valid contact phone number is required." },
        { status: 400 }
      );
    }

    if (!password || typeof password !== "string" || password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters long." },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();

    // 2. Check for duplicate phone in Prisma
    const existingPhone = await prisma.user.findUnique({
      where: { phone: cleanPhone },
    });

    if (existingPhone) {
      return NextResponse.json(
        { error: "An account with this phone number already exists." },
        { status: 409 }
      );
    }

    // 3. Resolve referrer if referral code provided
    let referredById: string | null = null;
    if (referralCode && typeof referralCode === "string") {
      const referrer = await prisma.user.findUnique({
        where: { referralCode: referralCode.trim() },
        select: { id: true },
      });
      if (referrer) {
        referredById = referrer.id;
      }
    }

    // 4. Create user directly with Supabase Admin Client
    // This auto-confirms the email (email_confirm: true) and skips sending emails,
    // which completely prevents the Supabase "email rate limit exceeded" error.
    const supabaseAdmin = createAdminClient();
    const { data: authData, error: authError } =
      await supabaseAdmin.auth.admin.createUser({
        email: cleanEmail,
        password,
        email_confirm: true,
        user_metadata: {
          name: name.trim(),
          phone: cleanPhone,
        },
      });

    if (authError || !authData.user) {
      const msg = authError?.message || "Registration failed with Supabase Auth.";
      const isDuplicate =
        msg.toLowerCase().includes("already") ||
        msg.toLowerCase().includes("exists") ||
        msg.toLowerCase().includes("registered");

      return NextResponse.json(
        {
          error: isDuplicate
            ? "An account with this email already exists. Please sign in."
            : msg,
        },
        { status: isDuplicate ? 409 : 400 }
      );
    }

    const authUserId = authData.user.id;

    // 5. Create user in Prisma with initialized wallet
    const user = await prisma.user.upsert({
      where: { email: cleanEmail },
      update: {
        id: authUserId,
        name: name.trim(),
        phone: cleanPhone,
        referredById,
      },
      create: {
        id: authUserId,
        name: name.trim(),
        email: cleanEmail,
        phone: cleanPhone,
        referredById,
        wallet: {
          create: {
            availableBalance: 0.0,
            lockedWithdrawal: 0.0,
            totalEarned: 0.0,
          },
        },
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        referralCode: true,
      },
    });

    // 6. Sign in with SSR client to establish session cookies for seamless client login
    const supabase = await createClient();
    const { data: signInData, error: signInError } =
      await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

    if (signInError) {
      console.warn("[AUTO_SIGNIN_AFTER_REGISTER_WARN]", signInError);
    }

    return NextResponse.json(
      {
        success: true,
        user,
        session: signInData?.session || null,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[SUPABASE_REGISTER_ERROR]", error);
    return NextResponse.json(
      { error: "Internal server error. Please try again later." },
      { status: 500 }
    );
  }
}
