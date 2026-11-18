# System Architecture & Directory Structure

## Folder Layout
```text
src/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── (client)/                    # Protected: role in ['USER', 'ADMIN']
│   │   ├── layout.tsx               # Responsive shell: bottom nav (mobile) + sidebar (desktop)
│   │   ├── dashboard/page.tsx       # Balance cards, active plan progress, quick actions
│   │   ├── plans/page.tsx           # Plan tiers + manual deposit modal
│   │   ├── tasks/page.tsx           # Daily tasks + YouTube IFrame player modal
│   │   └── wallet/page.tsx          # Withdrawal request form + transaction history
│   ├── admin/                       # Protected: role === 'ADMIN'
│   │   ├── layout.tsx               # Admin sidebar + pending counts badge
│   │   ├── page.tsx                 # KPIs: Total Deposits, Pending Payouts, Daily Liability
│   │   ├── deposits/page.tsx        # Screenshot review + Approve/Reject
│   │   ├── withdrawals/page.tsx     # Payout queue + receipt upload
│   │   ├── plans/page.tsx           # CRUD for Investment Plans
│   │   ├── tasks/page.tsx           # CRUD for YouTube Tasks
│   │   ├── users/page.tsx           # User list, ban toggle, manual balance inspection
│   │   └── settings/page.tsx        # Global config (min withdrawal, receiving accounts)
│   └── api/
│       ├── auth/
│       │   ├── login/route.ts
│       │   ├── register/route.ts
│       │   └── logout/route.ts
│       ├── deposits/route.ts
│       ├── tasks/
│       │   ├── start/route.ts
│       │   └── claim/route.ts
│       ├── withdrawals/route.ts
│       ├── cron/daily-sync/route.ts
│       └── admin/
│           ├── deposits/[id]/route.ts
│           ├── withdrawals/[id]/route.ts
│           ├── plans/route.ts
│           ├── tasks/route.ts
│           └── settings/route.ts
├── components/
│   ├── ui/                          # Reusable buttons, modals, badges, file dropzone
│   ├── client/                      # YouTubeTaskPlayer.tsx, PlanCard.tsx, WithdrawModal.tsx
│   └── admin/                       # ScreenshotLightbox.tsx, ApprovalActions.tsx
├── lib/
│   ├── prisma.ts                    # Singleton PrismaClient
│   ├── auth.ts                      # JWT sign/verify + getCurrentUser() helper
│   ├── taskToken.ts                 # Signed session token for video watch verification
│   ├── storage.ts                   # Image upload validation (MIME, size <= 5MB) & saving
│   └── date.ts                      # PKT (UTC+5) date formatting helpers
└── middleware.ts                    # Route guard & role-based redirects
```

## Security & Upload Rules (`src/lib/storage.ts`)
- Allowed MIME types: `image/jpeg`, `image/png`, `image/webp`.
- Max file size: `5 * 1024 * 1024` (5 MB).
- Rename uploaded files using `crypto.randomUUID()` + extension to prevent path traversal or overwrites.
- Never trust client-provided filenames.

## Environment Variables (`.env`)
```env
DATABASE_URL="postgresql://user:password@localhost:5432/roi_task_app?schema=public"
JWT_SECRET="replace-with-strong-32-char-secret"
TASK_SECRET="replace-with-separate-32-char-secret"
CRON_SECRET="replace-with-cron-bearer-secret"
ADMIN_EMAIL="admin@example.com"
ADMIN_PASSWORD="ChangeMe123!"
```