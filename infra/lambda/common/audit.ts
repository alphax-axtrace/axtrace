import { PutCommand } from "@aws-sdk/lib-dynamodb";
import { db } from "./db";

type AuditInput = {
  eventId?: string;
  tenantId?: string;
  workspaceId?: string;
  module?: string;
  action?: string;
  entityType?: string;
  entityId?: string;
  actorId?: string;
  actorType?: string;
  source?: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  reason?: string;
  meta?: Record<string, unknown>;
};

export async function logAudit(input: AuditInput): Promise<void> {
  const tableName = process.env.AUDIT_TABLE;

  if (!tableName) {
    console.warn("AUDIT_TABLE is not set, skipping audit log");
    return;
  }

  const now = new Date().toISOString();

  const item = {
    eventId:
      input.eventId ||
      `evt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    timestamp: now,
    tenantId: input.tenantId || "default",
    workspaceId: input.workspaceId || "MAIN",
    module: input.module || "claims",
    action: input.action || "unknown",
    entityType: input.entityType || "unknown",
    entityId: input.entityId || "unknown",
    actorId: input.actorId || "system",
    actorType: input.actorType || "system",
    source: input.source || "api",
    before: input.before || null,
    after: input.after || null,
    reason: input.reason || "",
    meta: input.meta || {},
  };

  await db.send(
    new PutCommand({
      TableName: tableName,
      Item: item,
    })
  );
}