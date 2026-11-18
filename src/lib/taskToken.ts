import { jwtVerify, SignJWT } from "jose";

export interface TaskSessionPayload {
  userId: string;
  taskId: string;
  startedAt: number;
  requiredDurationSec: number;
}

const getTaskSecret = () => {
  const secret = process.env.TASK_SECRET || "fallback-task-secret-for-development-32chars";
  return new TextEncoder().encode(secret);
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
