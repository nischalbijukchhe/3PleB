import type { ContentStatus } from "@prisma/client";
import type { SessionUser } from "./auth";

export function nextStatuses(current: ContentStatus, user: SessionUser, publishPermission: string) {
  const canPublish = user.permissions.includes(publishPermission);
  if (current === "DRAFT" || current === "UNPUBLISHED") return ["REVIEW"] as ContentStatus[];
  if (current === "REVIEW") return (canPublish ? ["APPROVED", "DRAFT"] : ["DRAFT"]) as ContentStatus[];
  if (current === "APPROVED") return (canPublish ? ["PUBLISHED", "SCHEDULED", "DRAFT"] : []) as ContentStatus[];
  if (current === "SCHEDULED") return (canPublish ? ["PUBLISHED", "DRAFT"] : []) as ContentStatus[];
  if (current === "PUBLISHED") return (canPublish ? ["UNPUBLISHED"] : []) as ContentStatus[];
  return [] as ContentStatus[];
}

export function assertTransition(current: ContentStatus, next: ContentStatus, user: SessionUser, publishPermission: string) {
  if (current === next) return;
  if (!nextStatuses(current, user, publishPermission).includes(next)) {
    throw new Error("FORBIDDEN");
  }
}

export function assertOwnsDraft(user: SessionUser, createdById: string | null, writePermission: string, ownPermission?: string) {
  if (user.permissions.includes(writePermission)) return;
  if (ownPermission && user.permissions.includes(ownPermission) && createdById === user.id) return;
  throw new Error("FORBIDDEN");
}
