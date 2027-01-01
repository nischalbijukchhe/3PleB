import { prisma } from "./db";

export async function saveRevision(input: {
  entityType: string;
  entityId: string;
  snapshot: unknown;
  createdById?: string | null;
  note?: string;
}) {
  await prisma.contentRevision.create({
    data: {
      entityType: input.entityType,
      entityId: input.entityId,
      snapshot: input.snapshot as object,
      createdById: input.createdById ?? null,
      note: input.note ?? "",
    },
  });
}
