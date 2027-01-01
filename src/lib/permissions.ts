import type { RoleKey } from "@prisma/client";

export const PERMISSIONS = [
  "dashboard.read",
  "pages.read",
  "pages.write",
  "pages.publish",
  "platform.write",
  "platform.publish",
  "solutions.read",
  "solutions.write",
  "solutions.publish",
  "industries.read",
  "industries.write",
  "industries.publish",
  "articles.read",
  "articles.write",
  "articles.write_own",
  "articles.publish",
  "media.read",
  "media.write",
  "navigation.write",
  "forms.write",
  "enquiries.read",
  "enquiries.write",
  "enquiries.export",
  "users.manage",
  "settings.manage",
  "audit.read",
] as const;

export type PermissionKey = (typeof PERMISSIONS)[number];

const all = [...PERMISSIONS];

export const ROLE_PERMISSIONS: Record<RoleKey, PermissionKey[]> = {
  SUPER_ADMIN: all,
  ADMINISTRATOR: all.filter((key) => key !== "settings.manage"),
  EDITOR: [
    "dashboard.read",
    "pages.read",
    "pages.write",
    "pages.publish",
    "platform.write",
    "platform.publish",
    "solutions.read",
    "solutions.write",
    "solutions.publish",
    "industries.read",
    "industries.write",
    "industries.publish",
    "articles.read",
    "articles.write",
    "articles.publish",
    "media.read",
    "media.write",
    "navigation.write",
    "enquiries.read",
    "audit.read",
  ],
  AUTHOR: [
    "dashboard.read",
    "pages.read",
    "pages.write",
    "solutions.read",
    "solutions.write",
    "industries.read",
    "industries.write",
    "articles.read",
    "articles.write_own",
    "media.read",
    "media.write",
  ],
  VIEWER: [
    "dashboard.read",
    "pages.read",
    "solutions.read",
    "industries.read",
    "articles.read",
    "media.read",
    "enquiries.read",
    "audit.read",
  ],
};

export function hasPermission(granted: string[], needed: PermissionKey | PermissionKey[]) {
  const required = Array.isArray(needed) ? needed : [needed];
  return required.every((key) => granted.includes(key));
}

export function canPublish(granted: string[], module: "pages" | "solutions" | "industries" | "articles" | "platform") {
  return granted.includes(`${module}.publish`);
}
