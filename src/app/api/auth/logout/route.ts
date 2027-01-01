import { NextResponse } from "next/server";
import { destroySession, getSessionUser } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";

export async function POST(request: Request) {
  const user = await getSessionUser();
  await destroySession();
  if (user) {
    await writeAudit({ actorId: user.id, action: "auth.logout", entityType: "user", entityId: user.id, summary: `${user.email} signed out` });
  }
  return NextResponse.redirect(new URL("/admin/login", request.url), 303);
}
