import { jwtVerify, SignJWT } from "jose";
import crypto from "crypto";

export interface TaskSessionPayload {
  userId: string;
  taskId: string;
  startedAt: number;
  requiredDurationSec: number;
}

const globalForTaskSecret = globalThis as unknown as {
  devTaskSecret?: Uint8Array;
};

const getTaskSecret = () => {
  const secret = process.env.TASK_SECRET?.trim();
  if (secret) {
    return new TextEncoder().encode(secret);
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("TASK_SECRET environment variable is required");
  }
  if (!globalForTaskSecret.devTaskSecret) {
    globalForTaskSecret.devTaskSecret = crypto.randomBytes(32);
  }
  return globalForTaskSecret.devTaskSecret;
};

/**
 * Signs an HMAC session token when the user starts watching a YouTube task.
 */
export async function signTaskSessionToken(
  payload: TaskSessionPayload
): Promise<string> {
  return await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("2h")
    .sign(getTaskSecret());
}

/**
 * Verifies the HMAC session token when the user claims their task reward.
 */
export async function verifyTaskSessionToken(
  token: string
): Promise<TaskSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getTaskSecret());
    return {
      userId: payload.userId as string,
      taskId: payload.taskId as string,
      startedAt: payload.startedAt as number,
      requiredDurationSec: payload.requiredDurationSec as number,
    };
  } catch {
    return null;
  }
}
