import assert from "node:assert/strict";
import {
  sanitizeRedirectPath,
  getAppOrigin,
  isSafeHttpUrl,
  isSafeUploadUrl,
  checkRateLimit,
} from "../src/lib/security";
import { signTaskSessionToken, verifyTaskSessionToken } from "../src/lib/taskToken";

async function run() {
  // 1. Open-redirect sanitization
  assert.equal(sanitizeRedirectPath("/dashboard"), "/dashboard");
  assert.equal(sanitizeRedirectPath("/admin/users?page=1"), "/admin/users?page=1");
  assert.equal(sanitizeRedirectPath("https://evil.com"), "/dashboard");
  assert.equal(sanitizeRedirectPath("//evil.com"), "/dashboard");
  assert.equal(sanitizeRedirectPath("/\\evil.com"), "/dashboard");
  assert.equal(sanitizeRedirectPath("/ok\r\nevil"), "/dashboard");

  // 2. Origin derivation ignores spoofed client headers (takes URL/env only)
  const prevAppUrl = process.env.NEXT_PUBLIC_APP_URL;
  process.env.NEXT_PUBLIC_APP_URL = "https://app.example.com/path";
  assert.equal(getAppOrigin("https://other.example.com/api"), "https://app.example.com");
  delete process.env.NEXT_PUBLIC_APP_URL;
  assert.equal(getAppOrigin("https://site.example.com/api/auth"), "https://site.example.com");
  if (prevAppUrl !== undefined) process.env.NEXT_PUBLIC_APP_URL = prevAppUrl;

  // 3. URL scheme validation
  assert.equal(isSafeHttpUrl("https://youtube.com/watch?v=123"), true);
  assert.equal(isSafeHttpUrl("http://example.com"), true);
  assert.equal(isSafeHttpUrl("javascript:alert(1)"), false);
  assert.equal(isSafeHttpUrl("data:text/html,<script>alert(1)</script>"), false);

  // 4. Upload proof URL validation
  assert.equal(
    isSafeUploadUrl("/uploads/deposits/123e4567-e89b-12d3-a456-426614174000.webp"),
    true
  );
  assert.equal(
    isSafeUploadUrl("https://abc.supabase.co/storage/v1/object/public/promohive/tasks/1.webp"),
    true
  );
  assert.equal(isSafeUploadUrl("https://evil.com/tracker.png"), false);
  assert.equal(isSafeUploadUrl("javascript:alert(1)"), false);
  assert.equal(isSafeUploadUrl("/uploads/deposits/../../secret.txt"), false);

  // 5. Rate limiter enforcement
  const key = `test:${Date.now()}`;
  assert.equal(checkRateLimit(key, 2, 60_000), null);
  assert.equal(checkRateLimit(key, 2, 60_000), null);
  const blocked = checkRateLimit(key, 2, 60_000);
  assert.equal(blocked?.status, 429);

  // 6. Task token signing requires TASK_SECRET in production
  const prevNodeEnv = process.env.NODE_ENV;
  const prevTaskSecret = process.env.TASK_SECRET;
  process.env.TASK_SECRET = "unit-test-task-secret-at-least-32-chars";
  const token = await signTaskSessionToken({
    userId: "u1",
    taskId: "t1",
    startedAt: 1000,
    requiredDurationSec: 30,
  });
  const verified = await verifyTaskSessionToken(token);
  assert.equal(verified?.userId, "u1");
  assert.equal(verified?.taskId, "t1");

  delete process.env.TASK_SECRET;
  (process.env as Record<string, string | undefined>).NODE_ENV = "production";
  await assert.rejects(
    () =>
      signTaskSessionToken({
        userId: "u1",
        taskId: "t1",
        startedAt: 1000,
        requiredDurationSec: 30,
      }),
    /TASK_SECRET/
  );
  if (prevTaskSecret !== undefined) process.env.TASK_SECRET = prevTaskSecret;
  (process.env as Record<string, string | undefined>).NODE_ENV = prevNodeEnv;

  console.log("All security self-checks passed.");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
