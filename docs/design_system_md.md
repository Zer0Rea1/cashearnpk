# UI / UX Design Sheet

## Visual Identity & Palette
- **Theme:** Modern Fintech Slate & Emerald
- **Background Primary:** `#0B1120` (Deep Slate) / `#F8FAFC` (Light mode option; default to Dark Slate for high contrast)
- **Surface / Cards:** `#111827` with `1px solid #1F2937` borders
- **Primary Accent (Earnings / CTA):** `#10B981` (Emerald 500), hover `#059669`
- **Pending / Warning State:** `#F59E0B` (Amber 500)
- **Danger / Rejected:** `#EF4444` (Red 500)
- **Typography:** `Inter` or `Plus Jakarta Sans`. Apply CSS `font-variant-numeric: tabular-nums` to all currency figures and countdown timers.

## Client Portal Components
1. **Dashboard (`/dashboard`):**
   - **Hero Wallet Card:** Shows `Available Balance`, `Locked in Withdrawal`, and `Total Earned`. Primary buttons: `Invest Now` (`/plans`) and `Withdraw` (`/wallet`).
   - **Active Plan Widget:** Plan name, days remaining progress bar, and today's task completion counter (e.g., `3 / 5 Tasks Completed Today`).
2. **Task Arena (`/tasks`):**
   - Grid/list of daily tasks with status pills (`Ready`, `Completed`).
   - Clicking `Watch & Earn` calls `/api/tasks/start` and opens `YouTubeTaskPlayer.tsx`:
     - Uses YouTube IFrame API (`enablejsapi=1`).
     - Countdown ring ticks down **ONLY** when `playerState === YT.PlayerState.PLAYING` AND `document.visibilityState === 'visible'`.
     - When countdown hits `0`, unlocks the `Claim Reward` button which posts `taskSessionToken` to `/api/tasks/claim`.
3. **Wallet & Withdrawals (`/wallet`):**
   - Displays current `Minimum Withdrawal Limit` fetched from `SystemSetting`.
   - Form disabled with clear helper text if `availableBalance < minWithdrawalAmount`.
   - Below form: Tabbed history showing `Withdrawal Requests` (with Admin payout proof image preview if approved) and `Full Ledger`.

## Admin Panel Components
1. **Deposits Queue (`/admin/deposits`):**
   - Table displaying User Name, Phone, Selected Plan, Price, Entered TID, Timestamp, and a thumbnail of `screenshotUrl`.
   - Clicking thumbnail opens a zoomable **Lightbox Modal** alongside `Approve` and `Reject (with Note)` buttons.
2. **Withdrawals Queue (`/admin/withdrawals`):**
   - Displays User, Requested Amount, Method, Account Title, Account Number (with one-click copy button), and `Approve` (with optional receipt image upload) / `Reject` actions.