import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { writeAudit } from "@/lib/audit";

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  organization: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().max(40).optional().default(""),
  country: z.string().trim().max(80).optional().default(""),
  enquiryType: z.string().trim().min(2).max(80),
  solutionId: z.string().uuid().optional().or(z.literal("")),
  message: z.string().trim().min(10).max(4000),
  consent: z.union([z.literal("true"), z.literal("on"), z.boolean()]),
});

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const limited = await rateLimit(`enquiry:${ip}`, 8, 15 * 60 * 1000);
  if (!limited.ok) return NextResponse.json({ error: "Too many enquiries. Try again later." }, { status: 429 });

  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Please complete the required fields and consent." }, { status: 400 });
  if (parsed.data.consent !== true && parsed.data.consent !== "true" && parsed.data.consent !== "on") {
    return NextResponse.json({ error: "Consent is required." }, { status: 400 });
  }

  const enquiry = await prisma.enquiry.create({
    data: {
      name: parsed.data.name,
      organization: parsed.data.organization,
      email: parsed.data.email.toLowerCase(),
      phone: parsed.data.phone || "",
      country: parsed.data.country || "",
      enquiryType: parsed.data.enquiryType,
      solutionId: parsed.data.solutionId || null,
      message: parsed.data.message,
      consent: true,
    },
  });
  await writeAudit({
    action: "enquiry.create",
    entityType: "enquiry",
    entityId: enquiry.id,
    summary: "Public enquiry received",
  });
  return NextResponse.json({ ok: true });
}

export async function GET() {
  return NextResponse.json({ error: "Not found" }, { status: 404 });
}
