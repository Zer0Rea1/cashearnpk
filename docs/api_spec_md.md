# API Endpoints & Business Logic Contracts

## 1. Deposit Submission (`POST /api/deposits`)
- **Auth:** Authenticated `USER`
- **Content-Type:** `multipart/form-data` (`planId`, `transactionRef`, `screenshot` file)
- **Logic:**
  1. Validate `planId` exists and `isActive === true`.
  2. If `SystemSetting.allowMultiplePlans === false`, reject if user already has an `ACTIVE` or `PENDING` subscription.
  3. Save screenshot via `storage.ts` -> `screenshotUrl`.
  4. Inside `prisma.$transaction`:
     - Create `Subscription` (`status: PENDING`).
     - Create `Transaction` (`type: DEPOSIT`, `status: PENDING`, `amount: plan.price`).

## 2. Admin Deposit Review (`PATCH /api/admin/deposits/[id]`)
- **Auth:** `ADMIN`
- **Body:** `{ action: "APPROVE" | "REJECT", adminNote?: string }`
- **Logic (Inside `prisma.$transaction`):**
  - **If REJECT:** Update `Subscription.status = REJECTED`, save `adminNote`, update matching `Transaction.status = REJECTED`.
  - **If APPROVE:**
    1. Set `startDate = new Date()`, `endDate = addDays(startDate, plan.durationDays)`, `status = ACTIVE`.
    2. Create/Update `Transaction` to `APPROVED`.
    3. Check `SystemSetting`: if `referralEnabled && user.referredById`, calculate `bonus = plan.price * (referralPercent / 100)`, increment referrer's `Wallet.availableBalance` & `totalEarned`, and log `REFERRAL_BONUS` transaction.

## 3. Start Daily Task (`POST /api/tasks/start`)
- **Auth:** Authenticated `USER`
- **Body:** `{ taskId: string }`
- **Validation:**
  1. Verify user has at least one `ACTIVE` subscription where `endDate > now()`.
  2. Calculate user's daily task allowance = sum of `plan.dailyTasks` across their active subscriptions.
  3. Count user's `TaskLog` entries for `todayPKT`. If `count >= dailyAllowance`, return `403 Daily task limit reached`.
  4. Verify `TaskLog` does not already exist for `(userId, taskId, todayPKT)`.
- **Response:** `{ taskSessionToken: string, requiredDurationSec: number }` (JWT signed with `TASK_SECRET`, payload: `{ userId, taskId, startedAt: Date.now(), requiredDurationSec }`).

## 4. Claim Task Reward (`POST /api/tasks/claim`)
- **Auth:** Authenticated `USER`
- **Body:** `{ taskSessionToken: string }`
- **Validation:**
  1. Verify `taskSessionToken` signature and ensure `payload.userId === currentUser.id`.
  2. Verify `(Date.now() - payload.startedAt) / 1000 >= payload.requiredDurationSec - 2` (2-second network tolerance).
  3. Determine `rewardAmount` from the user's active plan (`plan.rewardPerTask`).
- **Execution (Inside `prisma.$transaction`):**
  1. Insert `TaskLog` (`userId`, `taskId`, `completedDate: todayPKT`, `rewardAmount`). Catch `P2002` unique violation -> return `409 Already claimed`.
  2. Increment `Wallet.availableBalance` and `Wallet.totalEarned` by `rewardAmount`.
  3. Insert `Transaction` (`type: TASK_REWARD`, `status: APPROVED`, `amount: rewardAmount`).

## 5. Request Withdrawal (`POST /api/withdrawals`)
- **Auth:** Authenticated `USER`
- **Body:** `{ amount: string, paymentMethod: string, accountTitle: string, accountNumber: string }`
- **Validation:**
  1. Fetch `SystemSetting.minWithdrawalAmount`. Reject if `Decimal(amount) < minWithdrawalAmount`.
  2. Reject if `Decimal(amount) > Wallet.availableBalance`.
- **Execution (Inside `prisma.$transaction`):**
  1. Decrement `Wallet.availableBalance` by `amount`.
  2. Increment `Wallet.lockedWithdrawal` by `amount`.
  3. Create `WithdrawalRequest` (`status: PENDING`).
  4. Create `Transaction` (`type: WITHDRAWAL`, `status: PENDING`, `amount`).

## 6. Admin Process Withdrawal (`PATCH /api/admin/withdrawals/[id]`)
- **Auth:** `ADMIN`
- **Content-Type:** `multipart/form-data` (`action: "APPROVE" | "REJECT"`, `adminNote?: string`, `payoutProof?: File`)
- **Execution (Inside `prisma.$transaction`):**
  - **If APPROVE:**
    1. Decrement `Wallet.lockedWithdrawal` by `request.amount`.
    2. Save `payoutProof` if provided -> `payoutProofUrl`.
    3. Update `WithdrawalRequest.status = APPROVED` and log `APPROVED` `Transaction`.
  - **If REJECT:**
    1. Decrement `Wallet.lockedWithdrawal` by `request.amount`.
    2. Increment `Wallet.availableBalance` by `request.amount` (refund locked funds).
    3. Update `WithdrawalRequest.status = REJECTED` with `adminNote`.

## 7. Daily Cron Sync (`POST /api/cron/daily-sync`)
- **Auth:** Header `Authorization: Bearer ${CRON_SECRET}`
- **Logic:** Find all `Subscription` records where `status === 'ACTIVE'` and `endDate <= new Date()`. For each:
  - Inside `prisma.$transaction`:
    - Set `status = 'EXPIRED'`.
    - If `plan.returnPrincipal && !sub.principalReturned`, increment `Wallet.availableBalance` by `plan.price`, set `principalReturned = true`, and create `Transaction` (`type: PRINCIPAL_RETURN`, `status: APPROVED`).