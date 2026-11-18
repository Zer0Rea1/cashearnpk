# Project Context & Coding Agent Rules

## Overview
We are building a full-stack **Task-Based ROI (Return on Investment) Web Application** using **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Prisma ORM**, and **PostgreSQL**. Users register, purchase investment plans by uploading manual payment screenshots, complete daily YouTube watch tasks to earn rewards, and request withdrawals anytime once their balance meets a configurable minimum threshold.

## Tech Stack
- **Framework:** Next.js 15+ (App Router, Server Actions & Route Handlers)
- **Language:** Strict TypeScript (`noImplicitAny: true`)
- **Styling:** Tailwind CSS + Lucide React Icons
- **Database:** PostgreSQL + Prisma ORM
- **Auth:** JWT stored in `HttpOnly`, `Secure`, `SameSite=Lax` cookies (via `jose` library)
- **File Uploads:** Local storage in `/public/uploads/{deposits|payouts}` (abstracted via `src/lib/storage.ts` for easy S3/R2 swap)

## Non-Negotiable Engineering Rules
1. **Atomic Ledger Mutations:** NEVER update `Wallet.availableBalance` or `Wallet.lockedWithdrawal` outside of a `prisma.$transaction()`. Every balance change MUST simultaneously create an immutable `Transaction` record.
2. **Decimal Precision:** NEVER use JavaScript `number` for currency arithmetic. Use `Prisma.Decimal` or string-based decimal math (`decimal.js`) to prevent floating-point drift.
3. **Daily Task Uniqueness:** Task completions are keyed by `completedDate` formatted in **Asia/Karachi (PKT, UTC+5)** as `YYYY-MM-DD`. Enforce the composite unique constraint `@@unique([userId, taskId, completedDate])`.
4. **Anti-Cheat Timer Verification:** Never trust client-side timers alone. Always issue a signed HMAC/JWT `taskSessionToken` on `POST /api/tasks/start` and verify elapsed wall-clock time on `POST /api/tasks/claim`.
5. **Dormant Referral Readiness:** Keep `referralCode` and `referredById` wired during user registration, but keep commission payouts gated behind `SystemSetting.referralEnabled`.
6. **Role Enforcement:** Enforce `USER` vs `ADMIN` access both in `src/middleware.ts` AND inside every `/api/admin/*` route handler.

## Implementation Order
Execute tasks strictly in this sequence:
1. Initialize Next.js + Tailwind + Prisma (`docs/DATABASE.md`)
2. Implement Auth & Middleware (`docs/ARCHITECTURE.md`)
3. Build Admin Settings, Plans, and Task CRUD (`docs/ADMIN_PANEL.md` & `docs/API_SPEC.md`)
4. Build Client Deposit & YouTube Task Arena (`docs/DESIGN_SYSTEM.md` & `docs/API_SPEC.md`)
5. Build Withdrawal Queue & Cron Expiration Handler (`docs/API_SPEC.md`)