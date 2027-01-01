import { cookies } from "next/headers";
import { CSRF_COOKIE } from "@/lib/auth";

export async function CsrfField() {
  const token = (await cookies()).get(CSRF_COOKIE)?.value ?? "";
  return <input type="hidden" name="csrf" value={token} />;
}
