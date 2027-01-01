"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ContentStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { assertCsrf, hashPassword, requirePermission, requireUser } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { blocksFromPlainText, sanitizeBlocks, sanitizeSectionConfig, SECTION_TYPES } from "@/lib/blocks";
import { lines, slugify } from "@/lib/slug";
import { refreshPublicContent } from "@/lib/revalidate";
import { saveRevision } from "@/lib/revisions";
import { assertMediaDeletable } from "@/lib/media-usage";
import { deleteObject, prepareUpload } from "@/lib/media-storage";
import { assertOwnsDraft, assertTransition } from "@/lib/workflow";

function text(form: FormData, key: string) {
  return String(form.get(key) ?? "").trim();
}

function bool(form: FormData, key: string) {
  return form.get(key) === "on" || form.get(key) === "true";
}

async function guard(form: FormData, permission: Parameters<typeof requirePermission>[0]) {
  await assertCsrf(text(form, "csrf"));
  return requirePermission(permission);
}

function seo(form: FormData) {
  return {
    seoTitle: text(form, "seoTitle"),
    seoDescription: text(form, "seoDescription"),
    canonicalUrl: text(form, "canonicalUrl"),
    ogTitle: text(form, "ogTitle"),
    ogDescription: text(form, "ogDescription"),
    noIndex: bool(form, "noIndex"),
  };
}

export async function savePage(form: FormData) {
  const user = await requireUser();
  await assertCsrf(text(form, "csrf"));
  if (!user.permissions.includes("pages.write")) throw new Error("FORBIDDEN");
  const id = text(form, "id");
  if (id && !user.permissions.includes("pages.publish")) {
    const existing = await prisma.page.findUniqueOrThrow({ where: { id } });
    if (existing.createdById !== user.id) throw new Error("FORBIDDEN");
  }
  const title = text(form, "title");
  const slug = slugify(text(form, "slug") || title);
  if (!title || !slug) throw new Error("Title and slug are required");
  const payload = {
    title,
    slug,
    template: text(form, "template") || "standard",
    featuredMediaId: text(form, "featuredMediaId") || null,
    scheduledAt: text(form, "scheduledAt") ? new Date(text(form, "scheduledAt")) : null,
    ...seo(form),
    updatedById: user.id,
  };
  const page = id
    ? await prisma.page.update({ where: { id }, data: payload })
    : await prisma.page.create({ data: { ...payload, createdById: user.id, status: "DRAFT" } });

  const sectionJson = text(form, "sections");
  if (sectionJson) {
    const sections = JSON.parse(sectionJson) as { type: string; visible?: boolean; config: object }[];
    await prisma.pageSection.deleteMany({ where: { pageId: page.id } });
    await prisma.pageSection.createMany({
      data: sections
        .filter((section) => (SECTION_TYPES as readonly string[]).includes(section.type))
        .map((section, index) => ({
          pageId: page.id,
          type: section.type,
          sortOrder: index,
          visible: section.visible !== false,
          config: sanitizeSectionConfig(section.type, section.config),
        })),
    });
  }
  const snapshot = await prisma.page.findUnique({ where: { id: page.id }, include: { sections: true } });
  await saveRevision({ entityType: "page", entityId: page.id, snapshot, createdById: user.id, note: "Saved page" });
  await writeAudit({ actorId: user.id, action: id ? "page.update" : "page.create", entityType: "page", entityId: page.id, summary: `${id ? "Updated" : "Created"} page ${page.title}` });
  revalidatePath("/admin/pages");
  redirect(`/admin/pages/${page.id}`);
}

export async function changePageStatus(form: FormData) {
  const user = await requireUser();
  await assertCsrf(text(form, "csrf"));
  const id = text(form, "id");
  const status = text(form, "status") as ContentStatus;
  const page = await prisma.page.findUniqueOrThrow({ where: { id } });
  assertOwnsDraft(user, page.createdById, "pages.write");
  assertTransition(page.status, status, user, "pages.publish");
  const updated = await prisma.page.update({
    where: { id },
    data: {
      status,
      scheduledAt: status === "SCHEDULED" ? page.scheduledAt : page.scheduledAt,
      publishedAt: status === "PUBLISHED" ? new Date() : page.publishedAt,
      approvedById: status === "APPROVED" || status === "PUBLISHED" ? user.id : page.approvedById,
      publishedById: status === "PUBLISHED" ? user.id : page.publishedById,
      updatedById: user.id,
    },
  });
  await writeAudit({ actorId: user.id, action: "page.status", entityType: "page", entityId: id, summary: `Page ${updated.title} set to ${status}` });
  refreshPublicContent();
  revalidatePath("/admin/pages");
  redirect(`/admin/pages/${id}`);
}

export async function duplicatePage(form: FormData) {
  const user = await guard(form, "pages.write");
  const source = await prisma.page.findUniqueOrThrow({ where: { id: text(form, "id") }, include: { sections: true } });
  const copy = await prisma.page.create({
    data: {
      title: `${source.title} copy`,
      slug: `${source.slug}-copy-${Date.now().toString().slice(-4)}`,
      template: source.template,
      status: "DRAFT",
      seoTitle: source.seoTitle,
      seoDescription: source.seoDescription,
      createdById: user.id,
      sections: {
        create: source.sections.map((section) => ({
          type: section.type,
          sortOrder: section.sortOrder,
          visible: section.visible,
          config: section.config as object,
        })),
      },
    },
  });
  await writeAudit({ actorId: user.id, action: "page.duplicate", entityType: "page", entityId: copy.id, summary: `Duplicated ${source.title}` });
  redirect(`/admin/pages/${copy.id}`);
}

export async function deletePage(form: FormData) {
  const user = await guard(form, "pages.write");
  const page = await prisma.page.findUniqueOrThrow({ where: { id: text(form, "id") } });
  if (page.systemKey) throw new Error("System pages cannot be deleted");
  await prisma.page.delete({ where: { id: page.id } });
  await writeAudit({ actorId: user.id, action: "page.delete", entityType: "page", entityId: page.id, summary: `Deleted page ${page.title}` });
  refreshPublicContent();
  redirect("/admin/pages");
}

export async function restoreRevision(form: FormData) {
  const user = await guard(form, "pages.write");
  const revision = await prisma.contentRevision.findUniqueOrThrow({ where: { id: text(form, "id") } });
  if (revision.entityType !== "page") throw new Error("Only page revisions can be restored here");
  const snapshot = revision.snapshot as { title: string; slug: string; seoTitle: string; seoDescription: string; sections: { type: string; sortOrder: number; visible: boolean; config: object }[] };
  await prisma.page.update({
    where: { id: revision.entityId },
    data: {
      title: snapshot.title,
      seoTitle: snapshot.seoTitle,
      seoDescription: snapshot.seoDescription,
      updatedById: user.id,
      status: "DRAFT",
    },
  });
  await prisma.pageSection.deleteMany({ where: { pageId: revision.entityId } });
  await prisma.pageSection.createMany({
    data: (snapshot.sections || []).map((section) => ({
      pageId: revision.entityId,
      type: section.type,
      sortOrder: section.sortOrder,
      visible: section.visible,
      config: section.config,
    })),
  });
  await writeAudit({ actorId: user.id, action: "page.restore", entityType: "page", entityId: revision.entityId, summary: "Restored a page revision" });
  redirect(`/admin/pages/${revision.entityId}`);
}

export async function saveSolution(form: FormData) {
  const user = await guard(form, "solutions.write");
  const id = text(form, "id");
  if (id) {
    const existing = await prisma.solution.findUniqueOrThrow({ where: { id } });
    assertOwnsDraft(user, existing.createdById, "solutions.write");
  }
  const name = text(form, "name");
  const slug = slugify(text(form, "slug") || name);
  const data = {
    name,
    slug,
    categoryId: text(form, "categoryId") || null,
    shortDescription: text(form, "shortDescription"),
    fullDescription: text(form, "fullDescription"),
    problems: lines(form.get("problems")),
    capabilities: lines(form.get("capabilities")),
    features: lines(form.get("features")),
    targetCustomers: lines(form.get("targetCustomers")),
    externalDomain: text(form, "externalDomain"),
    exploreCtaLabel: text(form, "exploreCtaLabel") || "Explore",
    exploreCtaHref: text(form, "exploreCtaHref"),
    demoCtaLabel: text(form, "demoCtaLabel") || "Request a demo",
    demoCtaHref: text(form, "demoCtaHref") || "/contact",
    sajiloflowEndorsement: text(form, "sajiloflowEndorsement") || "Powered by SajiloFlow",
    iconMediaId: text(form, "iconMediaId") || null,
    imageMediaId: text(form, "imageMediaId") || null,
    scheduledAt: text(form, "scheduledAt") ? new Date(text(form, "scheduledAt")) : null,
    ...seo(form),
    updatedById: user.id,
  };
  const solution = id
    ? await prisma.solution.update({ where: { id }, data })
    : await prisma.solution.create({ data: { ...data, createdById: user.id, status: "DRAFT" } });
  const industryIds = form.getAll("industryIds").map(String).filter(Boolean);
  await prisma.solutionIndustry.deleteMany({ where: { solutionId: solution.id } });
  if (industryIds.length) {
    await prisma.solutionIndustry.createMany({ data: industryIds.map((industryId) => ({ solutionId: solution.id, industryId })) });
  }
  await saveRevision({ entityType: "solution", entityId: solution.id, snapshot: solution, createdById: user.id });
  await writeAudit({ actorId: user.id, action: id ? "solution.update" : "solution.create", entityType: "solution", entityId: solution.id, summary: `Saved solution ${solution.name}` });
  refreshPublicContent();
  redirect(`/admin/solutions/${solution.id}`);
}

export async function changeSolutionStatus(form: FormData) {
  const user = await requireUser();
  await assertCsrf(text(form, "csrf"));
  const solution = await prisma.solution.findUniqueOrThrow({ where: { id: text(form, "id") } });
  const status = text(form, "status") as ContentStatus;
  assertTransition(solution.status, status, user, "solutions.publish");
  await prisma.solution.update({
    where: { id: solution.id },
    data: {
      status,
      publishedAt: status === "PUBLISHED" ? new Date() : solution.publishedAt,
      publishedById: status === "PUBLISHED" ? user.id : solution.publishedById,
      approvedById: status === "APPROVED" || status === "PUBLISHED" ? user.id : solution.approvedById,
      updatedById: user.id,
    },
  });
  await writeAudit({ actorId: user.id, action: "solution.status", entityType: "solution", entityId: solution.id, summary: `Solution ${solution.name} set to ${status}` });
  refreshPublicContent();
  redirect(`/admin/solutions/${solution.id}`);
}

export async function saveIndustry(form: FormData) {
  const user = await guard(form, "industries.write");
  const id = text(form, "id");
  const name = text(form, "name");
  const data = {
    name,
    slug: slugify(text(form, "slug") || name),
    description: text(form, "description"),
    challenges: lines(form.get("challenges")),
    useCases: lines(form.get("useCases")),
    platformCapabilities: lines(form.get("platformCapabilities")),
    imageMediaId: text(form, "imageMediaId") || null,
    ...seo(form),
    updatedById: user.id,
  };
  const industry = id
    ? await prisma.industry.update({ where: { id }, data })
    : await prisma.industry.create({ data: { ...data, createdById: user.id, status: "DRAFT" } });
  const solutionIds = form.getAll("solutionIds").map(String).filter(Boolean);
  await prisma.solutionIndustry.deleteMany({ where: { industryId: industry.id } });
  if (solutionIds.length) {
    await prisma.solutionIndustry.createMany({ data: solutionIds.map((solutionId) => ({ solutionId, industryId: industry.id })) });
  }
  await saveRevision({ entityType: "industry", entityId: industry.id, snapshot: industry, createdById: user.id });
  await writeAudit({ actorId: user.id, action: "industry.save", entityType: "industry", entityId: industry.id, summary: `Saved industry ${industry.name}` });
  refreshPublicContent();
  redirect(`/admin/industries/${industry.id}`);
}

export async function changeIndustryStatus(form: FormData) {
  const user = await requireUser();
  await assertCsrf(text(form, "csrf"));
  const industry = await prisma.industry.findUniqueOrThrow({ where: { id: text(form, "id") } });
  const status = text(form, "status") as ContentStatus;
  assertTransition(industry.status, status, user, "industries.publish");
  await prisma.industry.update({
    where: { id: industry.id },
    data: {
      status,
      publishedAt: status === "PUBLISHED" ? new Date() : industry.publishedAt,
      publishedById: status === "PUBLISHED" ? user.id : industry.publishedById,
      updatedById: user.id,
    },
  });
  refreshPublicContent();
  redirect(`/admin/industries/${industry.id}`);
}

export async function saveArticle(form: FormData) {
  const user = await requireUser();
  await assertCsrf(text(form, "csrf"));
  const id = text(form, "id");
  if (id) {
    const existing = await prisma.article.findUniqueOrThrow({ where: { id } });
    assertOwnsDraft(user, existing.createdById, "articles.write", "articles.write_own");
  } else if (!user.permissions.includes("articles.write") && !user.permissions.includes("articles.write_own")) {
    throw new Error("FORBIDDEN");
  }
  const title = text(form, "title");
  const data = {
    title,
    slug: slugify(text(form, "slug") || title),
    excerpt: text(form, "excerpt"),
    body: text(form, "bodyBlocks") ? sanitizeBlocks(JSON.parse(text(form, "bodyBlocks"))) : blocksFromPlainText(text(form, "body")),
    contentType: text(form, "contentType") || "article",
    authorName: text(form, "authorName") || user.name,
    categoryId: text(form, "categoryId") || null,
    featuredMediaId: text(form, "featuredMediaId") || null,
    ...seo(form),
    updatedById: user.id,
  };
  const article = id
    ? await prisma.article.update({ where: { id }, data })
    : await prisma.article.create({ data: { ...data, createdById: user.id, status: "DRAFT" } });
  const tagNames = text(form, "tags").split(",").map((tag) => tag.trim()).filter(Boolean);
  await prisma.articleTagRelation.deleteMany({ where: { articleId: article.id } });
  for (const name of tagNames) {
    const slug = slugify(name);
    const tag = await prisma.articleTag.upsert({ where: { slug }, update: { name }, create: { name, slug } });
    await prisma.articleTagRelation.create({ data: { articleId: article.id, tagId: tag.id } });
  }
  await saveRevision({ entityType: "article", entityId: article.id, snapshot: article, createdById: user.id });
  await writeAudit({ actorId: user.id, action: "article.save", entityType: "article", entityId: article.id, summary: `Saved article ${article.title}` });
  redirect(`/admin/insights/${article.id}`);
}

export async function changeArticleStatus(form: FormData) {
  const user = await requireUser();
  await assertCsrf(text(form, "csrf"));
  const article = await prisma.article.findUniqueOrThrow({ where: { id: text(form, "id") } });
  const status = text(form, "status") as ContentStatus;
  assertTransition(article.status, status, user, "articles.publish");
  await prisma.article.update({
    where: { id: article.id },
    data: {
      status,
      publishedAt: status === "PUBLISHED" ? new Date() : article.publishedAt,
      publishedById: status === "PUBLISHED" ? user.id : article.publishedById,
      updatedById: user.id,
    },
  });
  refreshPublicContent();
  redirect(`/admin/insights/${article.id}`);
}

export async function savePlatform(form: FormData) {
  const user = await guard(form, "platform.write");
  const profile = await prisma.platformProfile.findFirstOrThrow();
  await prisma.platformProfile.update({
    where: { id: profile.id },
    data: {
      introduction: text(form, "introduction"),
      positioning: text(form, "positioning"),
      orchestration: text(form, "orchestration"),
      agentsContent: text(form, "agentsContent"),
      peopleContent: text(form, "peopleContent"),
      systemsContent: text(form, "systemsContent"),
      deterministicExecution: text(form, "deterministicExecution"),
      rulesAndPolicies: text(form, "rulesAndPolicies"),
      governance: text(form, "governance"),
      integrations: text(form, "integrations"),
      demoCtaLabel: text(form, "demoCtaLabel"),
      demoCtaHref: text(form, "demoCtaHref"),
      ...seo(form),
      updatedById: user.id,
    },
  });
  refreshPublicContent();
  redirect("/admin/platform");
}

export async function publishPlatform(form: FormData) {
  const user = await guard(form, "platform.publish");
  const profile = await prisma.platformProfile.findFirstOrThrow();
  await prisma.platformProfile.update({
    where: { id: profile.id },
    data: { status: "PUBLISHED", publishedAt: new Date(), publishedById: user.id },
  });
  refreshPublicContent();
  redirect("/admin/platform");
}

export async function uploadMedia(form: FormData) {
  const user = await guard(form, "media.write");
  const file = form.get("file");
  if (!(file instanceof File)) throw new Error("Choose a file");
  const prepared = await prepareUpload(file);
  const asset = await prisma.mediaAsset.create({
    data: {
      ...prepared,
      altText: text(form, "altText"),
      category: text(form, "category") || "general",
      createdById: user.id,
    },
  });
  await writeAudit({ actorId: user.id, action: "media.upload", entityType: "media", entityId: asset.id, summary: `Uploaded ${asset.originalName}` });
  redirect("/admin/media");
}

export async function updateMedia(form: FormData) {
  const user = await guard(form, "media.write");
  const id = text(form, "id");
  await prisma.mediaAsset.update({
    where: { id },
    data: { altText: text(form, "altText"), category: text(form, "category") || "general" },
  });
  const file = form.get("file");
  if (file instanceof File && file.size > 0) {
    const prepared = await prepareUpload(file);
    const current = await prisma.mediaAsset.findUniqueOrThrow({ where: { id } });
    await prisma.mediaAsset.update({
      where: { id },
      data: {
        filename: prepared.filename,
        originalName: prepared.originalName,
        mimeType: prepared.mimeType,
        kind: prepared.kind,
        byteSize: prepared.byteSize,
        width: prepared.width,
        height: prepared.height,
        storageKey: prepared.storageKey,
        optimizedKey: prepared.optimizedKey,
        checksum: prepared.checksum,
      },
    });
    await deleteObject(current.storageKey);
    if (current.optimizedKey) await deleteObject(current.optimizedKey);
  }
  await writeAudit({ actorId: user.id, action: "media.update", entityType: "media", entityId: id, summary: "Updated media metadata" });
  redirect("/admin/media");
}

export async function deleteMedia(form: FormData) {
  const user = await guard(form, "media.write");
  const id = text(form, "id");
  await assertMediaDeletable(id);
  const asset = await prisma.mediaAsset.findUniqueOrThrow({ where: { id } });
  await prisma.mediaAsset.delete({ where: { id } });
  await deleteObject(asset.storageKey);
  if (asset.optimizedKey) await deleteObject(asset.optimizedKey);
  await writeAudit({ actorId: user.id, action: "media.delete", entityType: "media", entityId: id, summary: `Deleted ${asset.originalName}` });
  redirect("/admin/media");
}

export async function saveNavigationItem(form: FormData) {
  const user = await guard(form, "navigation.write");
  const id = text(form, "id");
  const data = {
    label: text(form, "label"),
    href: text(form, "href"),
    sortOrder: Number(text(form, "sortOrder") || 0),
    visible: bool(form, "visible"),
    external: bool(form, "external"),
    cta: bool(form, "cta"),
    parentId: text(form, "parentId") || null,
    menuId: text(form, "menuId"),
  };
  if (id) await prisma.navigationItem.update({ where: { id }, data });
  else await prisma.navigationItem.create({ data });
  await writeAudit({ actorId: user.id, action: "navigation.save", entityType: "navigation", entityId: id, summary: `Saved navigation item ${data.label}` });
  refreshPublicContent();
  redirect("/admin/navigation");
}

export async function deleteNavigationItem(form: FormData) {
  const user = await guard(form, "navigation.write");
  const item = await prisma.navigationItem.findUniqueOrThrow({ where: { id: text(form, "id") } });
  if (item.systemKey) throw new Error("Essential system routes cannot be deleted");
  await prisma.navigationItem.delete({ where: { id: item.id } });
  await writeAudit({ actorId: user.id, action: "navigation.delete", entityType: "navigation", entityId: item.id, summary: `Deleted navigation item ${item.label}` });
  refreshPublicContent();
  redirect("/admin/navigation");
}

export async function saveFormConfig(form: FormData) {
  const user = await guard(form, "forms.write");
  await prisma.formConfig.update({
    where: { key: "contact" },
    data: {
      title: text(form, "title"),
      intro: text(form, "intro"),
      consentLabel: text(form, "consentLabel"),
      successMessage: text(form, "successMessage"),
      enquiryTypes: lines(form.get("enquiryTypes")),
    },
  });
  await writeAudit({ actorId: user.id, action: "forms.update", entityType: "form", summary: "Updated contact form" });
  redirect("/admin/forms");
}

export async function updateEnquiry(form: FormData) {
  const user = await guard(form, "enquiries.write");
  const id = text(form, "id");
  const status = text(form, "status") as "NEW" | "ASSIGNED" | "IN_PROGRESS" | "RESPONDED" | "CLOSED";
  await prisma.enquiry.update({ where: { id }, data: { status } });
  const assigneeId = text(form, "assigneeId");
  if (assigneeId) {
    await prisma.enquiryAssignment.create({ data: { enquiryId: id, assigneeId, assignedById: user.id } });
    if (status === "NEW") await prisma.enquiry.update({ where: { id }, data: { status: "ASSIGNED" } });
  }
  const note = text(form, "note");
  if (note) await prisma.enquiryNote.create({ data: { enquiryId: id, authorId: user.id, body: note } });
  await writeAudit({ actorId: user.id, action: "enquiry.update", entityType: "enquiry", entityId: id, summary: `Updated enquiry status to ${status}` });
  redirect(`/admin/enquiries/${id}`);
}

export async function saveUser(form: FormData) {
  const actor = await guard(form, "users.manage");
  const id = text(form, "id");
  const email = text(form, "email").toLowerCase();
  const roleKey = text(form, "role") as "SUPER_ADMIN" | "ADMINISTRATOR" | "EDITOR" | "AUTHOR" | "VIEWER";
  if (roleKey === "SUPER_ADMIN" && !actor.roles.includes("SUPER_ADMIN")) throw new Error("FORBIDDEN");
  const password = text(form, "password");
  const user = id
    ? await prisma.user.update({
        where: { id },
        data: {
          name: text(form, "name"),
          email,
          active: bool(form, "active"),
          ...(password ? { passwordHash: await hashPassword(password) } : {}),
        },
      })
    : await prisma.user.create({
        data: {
          name: text(form, "name"),
          email,
          passwordHash: await hashPassword(password || ""),
          active: true,
        },
      });
  const role = await prisma.role.findUniqueOrThrow({ where: { key: roleKey } });
  await prisma.userRole.deleteMany({ where: { userId: user.id } });
  await prisma.userRole.create({ data: { userId: user.id, roleId: role.id } });
  await writeAudit({ actorId: actor.id, action: "user.save", entityType: "user", entityId: user.id, summary: `Saved user ${user.email}` });
  redirect("/admin/users");
}

export async function saveSettings(form: FormData) {
  const user = await guard(form, "settings.manage");
  for (const key of ["siteName", "tagline", "contactEmail", "footerNote"]) {
    await prisma.siteSetting.upsert({
      where: { key },
      update: { value: text(form, key) },
      create: { key, value: text(form, key) },
    });
  }
  await writeAudit({ actorId: user.id, action: "settings.update", entityType: "settings", summary: "Updated site settings" });
  refreshPublicContent();
  redirect("/admin/settings");
}

export async function createSolutionCategory(form: FormData) {
  await guard(form, "solutions.write");
  const name = text(form, "name");
  await prisma.solutionCategory.create({ data: { name, slug: slugify(name) } });
  redirect("/admin/solutions");
}

export async function createArticleCategory(form: FormData) {
  await guard(form, "articles.write");
  const name = text(form, "name");
  await prisma.articleCategory.create({
    data: { name, slug: slugify(name), seoTitle: text(form, "seoTitle"), seoDescription: text(form, "seoDescription") },
  });
  redirect("/admin/insights");
}

export async function savePlatformCapability(form: FormData) {
  const user = await guard(form, "platform.write");
  const profile = await prisma.platformProfile.findFirstOrThrow();
  const id = text(form, "id");
  const data = {
    groupKey: text(form, "groupKey") || "general",
    title: text(form, "title"),
    body: text(form, "body"),
    sortOrder: Number(text(form, "sortOrder") || 0),
  };
  if (!data.title) throw new Error("Title is required");
  if (id) await prisma.platformCapability.update({ where: { id }, data });
  else await prisma.platformCapability.create({ data: { ...data, profileId: profile.id } });
  await writeAudit({ actorId: user.id, action: "platform.capability.save", entityType: "platform", entityId: id, summary: `Saved capability ${data.title}` });
  refreshPublicContent();
  redirect("/admin/platform");
}

export async function deletePlatformCapability(form: FormData) {
  const user = await guard(form, "platform.write");
  const id = text(form, "id");
  await prisma.platformCapability.delete({ where: { id } });
  await writeAudit({ actorId: user.id, action: "platform.capability.delete", entityType: "platform", entityId: id, summary: "Deleted a platform capability" });
  refreshPublicContent();
  redirect("/admin/platform");
}

export async function savePlatformFaq(form: FormData) {
  const user = await guard(form, "platform.write");
  const profile = await prisma.platformProfile.findFirstOrThrow();
  const id = text(form, "id");
  const data = {
    question: text(form, "question"),
    answer: text(form, "answer"),
    sortOrder: Number(text(form, "sortOrder") || 0),
  };
  if (!data.question || !data.answer) throw new Error("Question and answer are required");
  if (id) await prisma.platformFaq.update({ where: { id }, data });
  else await prisma.platformFaq.create({ data: { ...data, profileId: profile.id } });
  await writeAudit({ actorId: user.id, action: "platform.faq.save", entityType: "platform", entityId: id, summary: `Saved FAQ ${data.question}` });
  refreshPublicContent();
  redirect("/admin/platform");
}

export async function deletePlatformFaq(form: FormData) {
  const user = await guard(form, "platform.write");
  const id = text(form, "id");
  await prisma.platformFaq.delete({ where: { id } });
  await writeAudit({ actorId: user.id, action: "platform.faq.delete", entityType: "platform", entityId: id, summary: "Deleted a platform FAQ" });
  refreshPublicContent();
  redirect("/admin/platform");
}

export async function saveReusableBlock(form: FormData) {
  const user = await guard(form, "pages.write");
  const name = text(form, "name");
  const blocks = sanitizeBlocks(JSON.parse(text(form, "blocks") || "[]"));
  if (!name) throw new Error("Name is required");
  const id = text(form, "id");
  if (id) await prisma.reusableBlock.update({ where: { id }, data: { name, blocks } });
  else await prisma.reusableBlock.create({ data: { name, blocks } });
  await writeAudit({ actorId: user.id, action: "reusable.save", entityType: "reusable", entityId: id, summary: `Saved reusable block ${name}` });
  redirect("/admin/pages");
}

export async function deleteReusableBlock(form: FormData) {
  const user = await guard(form, "pages.write");
  const id = text(form, "id");
  await prisma.reusableBlock.delete({ where: { id } });
  await writeAudit({ actorId: user.id, action: "reusable.delete", entityType: "reusable", entityId: id, summary: "Deleted a reusable block" });
  redirect("/admin/pages");
}
