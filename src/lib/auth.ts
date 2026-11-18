import { createClient } from "@/lib/supabase/server";
import prisma from "@/lib/prisma";
import { Role } from "@prisma/client";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  isBanned?: boolean;
}

/**
 * Retrieves the currently authenticated Supabase user and their Prisma database profile.
 */
export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  try {
    const supabase = await createClient();
    const {
      data: { user: authUser },
      error,
    } = await supabase.auth.getUser();

    if (error || !authUser || !authUser.email) {
      return null;
    }

    // Lookup user in Prisma database
    const dbUser = await prisma.user.findFirst({
      where: {
        OR: [{ id: authUser.id }, { email: authUser.email }],
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isBanned: true,
      },
    });

    if (dbUser) {
      if (dbUser.isBanned) return null;
      return dbUser;
    }

    // Fallback using Supabase app_metadata
    const role = (authUser.app_metadata?.role as Role) || Role.USER;
    const name =
      (authUser.user_metadata?.name as string) ||
      authUser.email.split("@")[0] ||
      "User";

    return {
      id: authUser.id,
      email: authUser.email,
      name,
      role,
      isBanned: false,
    };
  } catch (err) {
    console.error("[GET_CURRENT_USER_ERROR]", err);
    return null;
  }
}

/**
 * Enforces authenticated user access. Throws UNAUTHORIZED if not logged in.
 */
export async function requireUser(): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}

/**
 * Enforces admin role access. Throws FORBIDDEN if not an admin.
 */
export async function requireAdmin(): Promise<AuthenticatedUser> {
  const user = await requireUser();
  if (user.role !== Role.ADMIN) {
    throw new Error("FORBIDDEN");
  }
  return user;
}
