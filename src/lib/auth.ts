import { createHash, randomBytes, timingSafeEqual } from "crypto";
import { cookies, headers } from "next/headers";
import bcrypt from "bcryptjs";
import type { RoleKey } from "@prisma/client";
import { prisma } from "./db";
import { hasPermission, type PermissionKey } from "./permissions";

export const SESSION_COOKIE = "pc_session";
export const CSRF_COOKIE = "pc_csrf";
const SESSION_DAYS = 7;

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  roles: RoleKey[];
  permissions: string[];
};

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, passwordHash: string) {
  return bcrypt.compare(password, passwordHash);
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("hex");
  const csrf = randomBytes(24).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await prisma.session.create({
    data: { userId, tokenHash: hashToken(token), expiresAt },
  });
  const jar = await cookies();
  const secure = process.env.NODE_ENV === "production";
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    expires: expiresAt,
  });
  jar.set(CSRF_COOKIE, csrf, {
    httpOnly: false,
    sameSite: "lax",
    secure,
    path: "/",
    expires: expiresAt,
  });
  return { token, csrf, expiresAt };
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  }
  jar.delete(SESSION_COOKIE);
  jar.delete(CSRF_COOKIE);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: {
      user: {
        include: {
          roles: {
            include: {
              role: { include: { permissions: { include: { permission: true } } } },
            },
          },
        },
      },
    },
  });
  if (!session || session.expiresAt < new Date() || !session.user.active) {
    return null;
  }
  const permissions = new Set<string>();
  const roles: RoleKey[] = [];
  for (const link of session.user.roles) {
    roles.push(link.role.key);
    for (const grant of link.role.permissions) permissions.add(grant.permission.key);
  }
  return {
    id: session.user.id,
    email: session.user.email,
    name: session.user.name,
    roles,
    permissions: [...permissions],
  };
}

export async function requireUser() {
  const user = await getSessionUser();
  if (!user) {
    throw new Error("UNAUTHENTICATED");
  }
  return user;
}

export async function requirePermission(needed: PermissionKey | PermissionKey[]) {
  const user = await requireUser();
  if (!hasPermission(user.permissions, needed)) {
    throw new Error("FORBIDDEN");
  }
  return user;
}

export async function assertCsrf(formToken?: string | null) {
  const jar = await cookies();
  const cookieToken = jar.get(CSRF_COOKIE)?.value ?? "";
  const headerList = await headers();
  const headerToken = headerList.get("x-csrf-token") ?? "";
  const provided = formToken || headerToken;
  if (!cookieToken || !provided || cookieToken.length !== provided.length) {
    throw new Error("CSRF");
  }
  const a = Buffer.from(cookieToken);
  const b = Buffer.from(provided);
  if (!timingSafeEqual(a, b)) throw new Error("CSRF");

  const origin = headerList.get("origin");
  const host = headerList.get("host");
  if (origin && host) {
    const originHost = new URL(origin).host;
    if (originHost !== host) throw new Error("CSRF");
  }
}

export function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}
