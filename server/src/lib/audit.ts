import { prisma } from "./prisma.js";

export async function audit(params: {
  actorId?: string | null;
  actorRole?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  detail?: unknown;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: params.actorId ?? null,
        actorRole: params.actorRole ?? null,
        action: params.action,
        entity: params.entity,
        entityId: params.entityId ?? null,
        detail: params.detail == null ? null : JSON.stringify(params.detail),
      },
    });
  } catch (e) {
    console.error("audit log failed", e);
  }
}
