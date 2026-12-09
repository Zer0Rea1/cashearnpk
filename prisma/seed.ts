import { PrismaClient, Role } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting database seeding...");

  // 1. Upsert Global System Settings
  const settings = await prisma.systemSetting.upsert({
    where: { id: "global" },
    update: {},
    create: {
      id: "global",
      minWithdrawalAmount: 1000.0,
      allowMultiplePlans: false,
      referralEnabled: false,
      referralPercent: 5.0,
      receivingAccounts: [
        {
          bankName: "EasyPaisa",
          accountTitle: "Promo Hive Official",
          accountNumber: "03001234567",
          instructions:
            "Please send the exact plan amount to this EasyPaisa account and upload the screenshot with the Transaction ID (TID).",
        },
        {
          bankName: "JazzCash",
          accountTitle: "Promo Hive Official",
          accountNumber: "03011234567",
          instructions:
            "Please transfer via JazzCash and attach a clear screenshot showing TID and date.",
        },
      ],
    },
  });
  console.log("✅ SystemSetting upserted:", settings.id);

  // 2. Upsert Initial ADMIN User in Supabase Auth & Prisma
  const adminEmail = process.env.ADMIN_EMAIL?.trim();
  const adminPassword = process.env.ADMIN_PASSWORD?.trim();
  if (!adminEmail || !adminPassword) {
    throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD environment variables are required for seeding.");
  }

  let supabaseAdminId: string | undefined;

  if (
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    const { data: usersData } = await supabase.auth.admin.listUsers();
    const existingAuth = usersData?.users.find((u) => u.email === adminEmail);

    if (existingAuth) {
      supabaseAdminId = existingAuth.id;
      await supabase.auth.admin.updateUserById(existingAuth.id, {
        password: adminPassword,
        app_metadata: { role: "ADMIN" },
        email_confirm: true,
      });
      console.log("✅ Supabase Auth Admin synchronized:", adminEmail);
    } else {
      const { data: newAuth, error } = await supabase.auth.admin.createUser({
        email: adminEmail,
        password: adminPassword,
        email_confirm: true,
        app_metadata: { role: "ADMIN" },
        user_metadata: { name: "Super Admin" },
      });
      if (newAuth?.user) {
        supabaseAdminId = newAuth.user.id;
        console.log("✅ Supabase Auth Admin created:", adminEmail);
      } else if (error) {
        console.warn("⚠️ Supabase Auth Admin warning:", error.message);
      }
    }
  }

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      role: Role.ADMIN,
      ...(supabaseAdminId ? { id: supabaseAdminId } : {}),
    },
    create: {
      ...(supabaseAdminId ? { id: supabaseAdminId } : {}),
      name: "Super Admin",
      email: adminEmail,
      phone: "+923000000000",
      role: Role.ADMIN,
      wallet: {
        create: {
          availableBalance: 0.0,
          lockedWithdrawal: 0.0,
          totalEarned: 0.0,
        },
      },
    },
    include: {
      wallet: true,
    },
  });

  // Ensure Admin has a wallet if already existed without one
  if (!admin.wallet) {
    await prisma.wallet.create({
      data: {
        userId: admin.id,
        availableBalance: 0.0,
        lockedWithdrawal: 0.0,
        totalEarned: 0.0,
      },
    });
  }
  console.log("✅ Admin user ready:", admin.email);

  // 3. Seed 3 Sample Investment Plans
  const samplePlans = [
    {
      name: "Starter Plan",
      price: 2000.0,
      dailyTasks: 2,
      rewardPerTask: 50.0,
      durationDays: 30,
      returnPrincipal: false,
      isActive: true,
    },
    {
      name: "Silver Plan",
      price: 5000.0,
      dailyTasks: 4,
      rewardPerTask: 75.0,
      durationDays: 30,
      returnPrincipal: false,
      isActive: true,
    },
    {
      name: "Gold VIP Plan",
      price: 10000.0,
      dailyTasks: 8,
      rewardPerTask: 85.0,
      durationDays: 30,
      returnPrincipal: false,
      isActive: true,
    },
  ];

  for (const plan of samplePlans) {
    const existing = await prisma.plan.findFirst({
      where: { name: plan.name },
    });
    if (!existing) {
      await prisma.plan.create({ data: plan });
    }
  }
  console.log("✅ 3 Sample investment plans seeded.");

  // 4. Seed 5 Sample YouTube Video Tasks
  const sampleTasks = [
    {
      title: "How Cryptocurrency Blockchains Work - Tech Overview",
      youtubeUrl: "https://www.youtube.com/watch?v=SSo_EIwHSd4",
      durationSec: 30,
      isActive: true,
    },
    {
      title: "Understanding Micro-Investments and ROI Compounding",
      youtubeUrl: "https://www.youtube.com/watch?v=bte8LzLzN0g",
      durationSec: 30,
      isActive: true,
    },
    {
      title: "Digital Wallets and Fintech Security Fundamentals",
      youtubeUrl: "https://www.youtube.com/watch?v=rYQgy8QDEBI",
      durationSec: 30,
      isActive: true,
    },
    {
      title: "Smart Budgeting & Daily Passive Income Streams",
      youtubeUrl: "https://www.youtube.com/watch?v=O1hCLBTD5RM",
      durationSec: 30,
      isActive: true,
    },
    {
      title: "NextGen Financial Independence: Habits That Pay Off",
      youtubeUrl: "https://www.youtube.com/watch?v=kMY4tE06x-A",
      durationSec: 30,
      isActive: true,
    },
  ];

  for (const task of sampleTasks) {
    const existing = await prisma.task.findFirst({
      where: { title: task.title },
    });
    if (!existing) {
      await prisma.task.create({ data: task });
    }
  }
  console.log("✅ 5 Sample YouTube tasks seeded.");
  console.log("🎉 Seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error("❌ Seeding failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
