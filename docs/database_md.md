# Database Schema (Prisma + PostgreSQL)

Copy this schema directly into `prisma/schema.prisma`.

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Role {
  USER
  ADMIN
}

enum SubStatus {
  PENDING
  ACTIVE
  EXPIRED
  REJECTED
}

enum TxType {
  DEPOSIT
  TASK_REWARD
  PRINCIPAL_RETURN
  WITHDRAWAL
  REFERRAL_BONUS
}

enum TxStatus {
  PENDING
  APPROVED
  REJECTED
}

model User {
  id            String   @id @default(cuid())
  name          String
  email         String   @unique
  phone         String   @unique
  passwordHash  String
  role          Role     @default(USER)
  isBanned      Boolean  @default(false)

  // Dormant referral wiring
  referralCode  String   @unique @default(cuid())
  referredById  String?
  referredBy    User?    @relation("UserReferrals", fields: [referredById], references: [id])
  referrals     User[]   @relation("UserReferrals")

  wallet        Wallet?
  subscriptions Subscription[]
  taskLogs      TaskLog[]
  transactions  Transaction[]
  withdrawals   WithdrawalRequest[]
  createdAt     DateTime @default(now())
}

model SystemSetting {
  id                  String  @id @default("global")
  minWithdrawalAmount Decimal @default(1000.00) @db.Decimal(12, 2)
  allowMultiplePlans  Boolean @default(false)
  referralEnabled     Boolean @default(false)
  referralPercent     Decimal @default(0.00) @db.Decimal(5, 2)
  // JSON shape: [{ bankName: string, accountTitle: string, accountNumber: string, instructions?: string }]
  receivingAccounts   Json    @default("[]")
}

model Wallet {
  id               String  @id @default(cuid())
  userId           String  @unique
  user             User    @relation(fields: [userId], references: [id], onDelete: Cascade)
  availableBalance Decimal @default(0.00) @db.Decimal(12, 2)
  lockedWithdrawal Decimal @default(0.00) @db.Decimal(12, 2)
  totalEarned      Decimal @default(0.00) @db.Decimal(12, 2)
  updatedAt        DateTime @updatedAt
}

model Plan {
  id              String         @id @default(cuid())
  name            String
  price           Decimal        @db.Decimal(12, 2)
  dailyTasks      Int
  rewardPerTask   Decimal        @db.Decimal(12, 2)
  durationDays    Int
  returnPrincipal Boolean        @default(true)
  isActive        Boolean        @default(true)
  subscriptions   Subscription[]
  createdAt       DateTime       @default(now())
}

model Subscription {
  id                String    @id @default(cuid())
  userId            String
  user              User      @relation(fields: [userId], references: [id])
  planId            String
  plan              Plan      @relation(fields: [planId], references: [id])
  status            SubStatus @default(PENDING)
  transactionRef    String
  screenshotUrl     String
  adminNote         String?
  principalReturned Boolean   @default(false)
  startDate         DateTime?
  endDate           DateTime?
  createdAt         DateTime  @default(now())
}

model Task {
  id          String    @id @default(cuid())
  title       String
  youtubeUrl  String
  durationSec Int       @default(30)
  isActive    Boolean   @default(true)
  taskLogs    TaskLog[]
  createdAt   DateTime  @default(now())
}

model TaskLog {
  id            String   @id @default(cuid())
  userId        String
  user          User     @relation(fields: [userId], references: [id])
  taskId        String
  task          Task     @relation(fields: [taskId], references: [id])
  completedDate String   // Format: "YYYY-MM-DD" in Asia/Karachi
  rewardAmount  Decimal  @db.Decimal(12, 2)
  createdAt     DateTime @default(now())

  @@unique([userId, taskId, completedDate])
}

model WithdrawalRequest {
  id             String   @id @default(cuid())
  userId         String
  user           User     @relation(fields: [userId], references: [id])
  amount         Decimal  @db.Decimal(12, 2)
  paymentMethod  String
  accountTitle   String
  accountNumber  String
  status         TxStatus @default(PENDING)
  payoutProofUrl String?
  adminNote      String?
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt
}

model Transaction {
  id          String   @id @default(cuid())
  userId      String
  user        User     @relation(fields: [userId], references: [id])
  type        TxType
  amount      Decimal  @db.Decimal(12, 2)
  status      TxStatus
  description String
  createdAt   DateTime @default(now())
}
```

## Seed Requirements (`prisma/seed.ts`)
1. Upsert `SystemSetting` with `id: "global"`, `minWithdrawalAmount: 1000`, and one sample receiving account.
2. Create an initial `ADMIN` user from `ADMIN_EMAIL` and `ADMIN_PASSWORD` env vars, along with an initialized `Wallet`.
3. Seed 3 sample `Plan` tiers and 5 sample `Task` YouTube videos.