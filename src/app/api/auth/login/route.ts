import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createSession, verifyPassword } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { writeAudit } from "@/lib/audit";

export async function POST(request: Request) {
  const form = await request.formData();
  const email = String(form.get("email") || "").trim().toLowerCase();
  const password = String(form.get("password") || "");
  const next = String(form.get("next") || "/admin");
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const limited = await rateLimit(`login:${ip}:${email}`, 8, 15 * 60 * 1000);
  const fail = () => NextResponse.redirect(new URL("/admin/login?error=1", request.url), 303);

  if (!limited.ok) return fail();
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.active || !(await verifyPassword(password, user.passwordHash))) {
    await writeAudit({ action: "auth.login_failed", entityType: "user", summary: `Failed login for ${email}` });
    return fail();
  }
  await createSession(user.id);
  await writeAudit({ actorId: user.id, action: "auth.login", entityType: "user", entityId: user.id, summary: `${user.email} signed in` });
  const destination = (next.startsWith("/admin") || next.startsWith("/preview")) && !next.startsWith("//") ? next : "/admin";
  return NextResponse.redirect(new URL(destination, request.url), 303);
}
