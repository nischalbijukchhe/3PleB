import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";

export async function GET() {
  try {
    await requirePermission("enquiries.export");
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const rows = await prisma.enquiry.findMany({ orderBy: { createdAt: "desc" } });
  const header = "id,name,organization,email,phone,country,enquiryType,status,consent,createdAt";
  const body = rows
    .map((row) => [row.id, row.name, row.organization, row.email, row.phone, row.country, row.enquiryType, row.status, row.consent, row.createdAt.toISOString()].map((value) => `"${String(value).replaceAll('"', '""')}"`).join(","))
    .join("\n");
  return new NextResponse(`${header}\n${body}`, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": "attachment; filename=enquiries.csv",
    },
  });
}
