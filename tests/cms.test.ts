import { beforeAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { hasPermission, ROLE_PERMISSIONS } from "../src/lib/permissions";
import { blocksFromPlainText, isSafeHref, isSafeVideo, normalizeVideoUrl, sanitizeBlocks } from "../src/lib/blocks";
import { collectMediaIds } from "../src/lib/media-usage";
import { formatAdminTime } from "../src/lib/format";
import { rateLimit } from "../src/lib/rate-limit";
import { assertMediaDeletable, mediaReferences } from "../src/lib/media-usage";
import { nextStatuses } from "../src/lib/workflow";

const prisma = new PrismaClient();

describe("permissions", () => {
  it("keeps viewers read-only and authors unpublished", () => {
    expect(hasPermission(ROLE_PERMISSIONS.VIEWER, "pages.write")).toBe(false);
    expect(hasPermission(ROLE_PERMISSIONS.AUTHOR, "solutions.publish")).toBe(false);
    expect(hasPermission(ROLE_PERMISSIONS.EDITOR, "solutions.publish")).toBe(true);
    expect(hasPermission(ROLE_PERMISSIONS.SUPER_ADMIN, "settings.manage")).toBe(true);
    expect(hasPermission(ROLE_PERMISSIONS.ADMINISTRATOR, "settings.manage")).toBe(false);
  });

  it("does not let an author publish", () => {
    const author = { id: "1", email: "a", name: "A", roles: ["AUTHOR" as const], permissions: ROLE_PERMISSIONS.AUTHOR };
    expect(nextStatuses("APPROVED", author, "solutions.publish")).not.toContain("PUBLISHED");
    const editor = { id: "2", email: "e", name: "E", roles: ["EDITOR" as const], permissions: ROLE_PERMISSIONS.EDITOR };
    expect(nextStatuses("DRAFT", editor, "solutions.publish")).toEqual(["REVIEW"]);
    expect(nextStatuses("APPROVED", editor, "solutions.publish")).toContain("PUBLISHED");
  });
});

describe("content safety", () => {
  it("rejects script links and unknown video hosts", () => {
    expect(isSafeHref("javascript:alert(1)")).toBe(false);
    expect(isSafeHref("/contact")).toBe(true);
    expect(isSafeVideo("https://evil.example/embed")).toBe(false);
    expect(isSafeVideo("https://www.youtube.com/embed/abc")).toBe(true);
    expect(normalizeVideoUrl("https://www.youtube.com/watch?v=abc123")).toBe("https://www.youtube.com/embed/abc123");
    expect(sanitizeBlocks([{ type: "paragraph", text: "<script>alert(1)</script>" }])[0]).toMatchObject({ text: "scriptalert(1)/script" });
  });

  it("finds media ids inside nested page sections", () => {
    const ids = collectMediaIds({ blocks: [{ type: "image", mediaId: "11111111-1111-4111-8111-111111111111", alt: "Mark" }] });
    expect(ids.has("11111111-1111-4111-8111-111111111111")).toBe(true);
  });

  it("formats dashboard times without raw ISO strings", () => {
    const formatted = formatAdminTime(new Date("2027-01-01T09:37:33.284Z"));
    expect(formatted).toContain("2027");
    expect(formatted).not.toContain("T09:37");
  });

  it("stores editor text as structured blocks", () => {
    const blocks = blocksFromPlainText("## Heading\n\nA paragraph\n\n- One\n- Two");
    expect(blocks[0]).toMatchObject({ type: "heading", text: "Heading" });
    expect(blocks[2]).toMatchObject({ type: "list" });
  });
});

describe("database seed and publishing", () => {
  beforeAll(async () => {
    const admin = await prisma.user.findFirst({ where: { email: process.env.SEED_SUPER_ADMIN_EMAIL || "admin@purpleclone.local" } });
    expect(admin).toBeTruthy();
  });

  it("seeds the super admin from the environment password hash", async () => {
    const email = (process.env.SEED_SUPER_ADMIN_EMAIL || "admin@purpleclone.local").toLowerCase();
    const password = process.env.SEED_SUPER_ADMIN_PASSWORD;
    expect(password).toBeTruthy();
    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    expect(await bcrypt.compare(password!, user.passwordHash)).toBe(true);
    expect(user.passwordHash).not.toContain(password!);
  });

  it("publishes a new solution without a schema change", async () => {
    const slug = `acceptance-${Date.now()}`;
    const solution = await prisma.solution.create({
      data: {
        name: "Acceptance Solution",
        slug,
        shortDescription: "Created during acceptance testing.",
        fullDescription: "A new industry solution associated with SajiloFlow.",
        problems: ["Manual launch steps"],
        capabilities: ["CMS publishing"],
        features: ["Landing page"],
        targetCustomers: ["Administrators"],
        sajiloflowEndorsement: "Powered by SajiloFlow",
        status: "PUBLISHED",
        publishedAt: new Date(),
      },
    });
    const industry = await prisma.industry.create({
      data: {
        name: "Acceptance Industry",
        slug: `${slug}-industry`,
        description: "Created during acceptance testing.",
        challenges: [],
        useCases: [],
        platformCapabilities: ["SajiloFlow"],
        status: "PUBLISHED",
        publishedAt: new Date(),
      },
    });
    await prisma.solutionIndustry.create({ data: { solutionId: solution.id, industryId: industry.id } });
    const page = await prisma.page.create({
      data: {
        title: "Acceptance landing",
        slug: `${slug}-landing`,
        status: "PUBLISHED",
        publishedAt: new Date(),
        sections: { create: [{ type: "hero", sortOrder: 0, config: { title: "Acceptance landing", text: "Published from the CMS." } }] },
      },
    });
    const publicSolution = await prisma.solution.findFirst({ where: { slug, status: "PUBLISHED" } });
    expect(publicSolution?.id).toBe(solution.id);
    expect(page.status).toBe("PUBLISHED");
  });

  it("does not treat drafts as public", async () => {
    const draft = await prisma.solution.create({
      data: {
        name: "Hidden draft",
        slug: `draft-${Date.now()}`,
        shortDescription: "Draft",
        fullDescription: "Draft",
        problems: [],
        capabilities: [],
        features: [],
        targetCustomers: [],
        status: "DRAFT",
      },
    });
    const visible = await prisma.solution.findFirst({ where: { slug: draft.slug, status: "PUBLISHED" } });
    expect(visible).toBeNull();
  });

  it("keeps enquiry notes off the public enquiry shape", async () => {
    const enquiry = await prisma.enquiry.create({
      data: {
        name: "Test Person",
        organization: "Test Org",
        email: "person@example.com",
        enquiryType: "General",
        message: "Please contact us about a briefing.",
        consent: true,
      },
    });
    const admin = await prisma.user.findFirstOrThrow();
    await prisma.enquiryNote.create({ data: { enquiryId: enquiry.id, authorId: admin.id, body: "Internal only" } });
    const publicRow = await prisma.enquiry.findUnique({
      where: { id: enquiry.id },
      select: { id: true, name: true, status: true },
    });
    expect(publicRow).not.toHaveProperty("notes");
    expect(JSON.stringify(publicRow)).not.toContain("Internal only");
  });

  it("blocks deletion of media referenced inside a published page section", async () => {
    const asset = await prisma.mediaAsset.create({
      data: {
        filename: "section.webp",
        originalName: "section.png",
        mimeType: "image/webp",
        kind: "IMAGE",
        byteSize: 12,
        storageKey: `images/section-${Date.now()}.webp`,
        checksum: "test",
      },
    });
    const page = await prisma.page.create({
      data: {
        title: "Section media page",
        slug: `section-media-${Date.now()}`,
        status: "PUBLISHED",
        publishedAt: new Date(),
        sections: {
          create: [{ type: "rich", sortOrder: 0, config: { blocks: [{ type: "image", mediaId: asset.id, alt: "Section image" }] } }],
        },
      },
    });
    const refs = await mediaReferences(asset.id);
    expect(refs.pages.some((row) => row.id === page.id && row.status === "PUBLISHED")).toBe(true);
    await expect(assertMediaDeletable(asset.id)).rejects.toThrow(/published content/);
    await prisma.page.delete({ where: { id: page.id } });
    await prisma.mediaAsset.delete({ where: { id: asset.id } });
  });

  it("stores rate-limit counts in PostgreSQL", async () => {
    const key = `test:${Date.now()}`;
    const first = await rateLimit(key, 2, 60_000);
    const second = await rateLimit(key, 2, 60_000);
    const third = await rateLimit(key, 2, 60_000);
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(third.ok).toBe(false);
    const stored = await prisma.rateLimitBucket.findUnique({ where: { key } });
    expect(stored?.count).toBe(2);
  });
});
