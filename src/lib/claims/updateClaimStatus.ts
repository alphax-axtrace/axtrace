// src/lib/claims/updateClaimStatus.ts

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  UpdateCommand,
  GetCommandOutput,
} from "@aws-sdk/lib-dynamodb";

const ddb = DynamoDBDocumentClient.from(
  new DynamoDBClient({
    region: process.env.AX_AWS_REGION || "ap-southeast-1",
  })
);

const CASE_TABLE = process.env.AX_CLAIMS_CASES_TABLE || "CLAIMS_CASES";
const AUDIT_TABLE = process.env.AX_CLAIMS_AUDIT_TABLE || "CLAIMS_AUDIT";

/* =========================================================
   TYPES
========================================================= */

type Input = {
  id: string;
  action: "APPROVE" | "REJECT" | "PAID";
  reason?: string | null;
};

type ApprovalStage = "HOD" | "CEO" | "FINANCE";

type ApprovalState = {
  currentStage?: ApprovalStage | null;
  completedStages?: ApprovalStage[] | null;
  rejectedAtStage?: ApprovalStage | null;
};

type RawItem = Record<string, unknown>;

/* =========================================================
   NORMALIZERS
========================================================= */

function norm(v: unknown): string {
  if (v === null || v === undefined) return "";
  return String(v).trim();
}

function normStatus(v: unknown): string {
  return norm(v).toUpperCase();
}

/* =========================================================
   STAGE HELPERS
========================================================= */

function uniqueStages(arr: unknown[]): ApprovalStage[] {
  const out: ApprovalStage[] = [];

  for (const item of arr) {
    const s = normStatus(item);
    if (
      (s === "HOD" || s === "CEO" || s === "FINANCE") &&
      !out.includes(s as ApprovalStage)
    ) {
      out.push(s as ApprovalStage);
    }
  }

  return out;
}

function getRequiredStages(item: RawItem): ApprovalStage[] {
  const snapshot = item["approvalSnapshot"] as Record<string, unknown> | undefined;
  const raw = snapshot?.["requiredStages"];

  if (!Array.isArray(raw)) return [];
  return uniqueStages(raw);
}

function getCompletedStages(item: RawItem): ApprovalStage[] {
  const state = item["approvalState"] as Record<string, unknown> | undefined;
  const raw = state?.["completedStages"];

  if (!Array.isArray(raw)) return [];
  return uniqueStages(raw);
}

function hasStage(stages: ApprovalStage[], stage: ApprovalStage): boolean {
  return stages.includes(stage);
}

function addStage(
  stages: ApprovalStage[],
  stage: ApprovalStage
): ApprovalStage[] {
  return stages.includes(stage) ? stages : [...stages, stage];
}

/* =========================================================
   STAGE INFERENCE
========================================================= */

function inferCurrentStageFromStatus(
  status: string,
  requiredStages: ApprovalStage[],
  storedStage?: unknown
): ApprovalStage | null {
  const s = normStatus(storedStage);

  if (s === "HOD" || s === "CEO" || s === "FINANCE") {
    return s as ApprovalStage;
  }

  if (status === "PENDING_HOD") return "HOD";
  if (status === "PENDING_CEO") return "CEO";

  if (status === "SUBMITTED") {
    if (hasStage(requiredStages, "HOD")) return "HOD";
    if (hasStage(requiredStages, "CEO")) return "CEO";
  }

  return null;
}

/* =========================================================
   AUDIT
========================================================= */

async function putAudit(params: {
  id: string;
  action: string;
  by?: string;
  message?: string;
  data?: Record<string, unknown>;
}) {
  const now = Date.now();

  await ddb.send(
    new PutCommand({
      TableName: AUDIT_TABLE,
      Item: {
        pk: `CLAIM#${params.id}`,
        sk: `AUDIT#${now}#${params.action}`,
        ts: now,
        action: params.action,
        by: params.by || "admin",
        message: params.message ?? "",
        data: params.data ?? {},
      },
    })
  );
}

/* =========================================================
   TRANSITIONS
========================================================= */

function buildApproveTransition(item: RawItem) {
  const currentStatus = normStatus(item["status"]);
  const requiredStages = getRequiredStages(item);
  const completedStages = getCompletedStages(item);

  if (requiredStages.length === 0) {
    return {
      nextStatus: "APPROVED",
      auditAction: "APPROVED",
      approvalState: {
        currentStage: null,
        completedStages,
        rejectedAtStage: null,
      } as ApprovalState,
      message: "Claim approved",
    };
  }

  if (currentStatus === "SUBMITTED" || currentStatus === "PENDING_HOD") {
    const afterHod = addStage(completedStages, "HOD");

    if (hasStage(requiredStages, "CEO")) {
      return {
        nextStatus: "PENDING_CEO",
        auditAction: "HOD_APPROVED",
        approvalState: {
          currentStage: "CEO",
          completedStages: afterHod,
          rejectedAtStage: null,
        } as ApprovalState,
        message: "HOD approved. Claim routed to CEO.",
      };
    }

    return {
      nextStatus: "APPROVED",
      auditAction: "HOD_APPROVED",
      approvalState: {
        currentStage: null,
        completedStages: afterHod,
        rejectedAtStage: null,
      } as ApprovalState,
      message: "HOD approved. Claim fully approved.",
    };
  }

  if (currentStatus === "PENDING_CEO") {
    const afterCeo = addStage(completedStages, "CEO");

    return {
      nextStatus: "APPROVED",
      auditAction: "CEO_APPROVED",
      approvalState: {
        currentStage: null,
        completedStages: afterCeo,
        rejectedAtStage: null,
      } as ApprovalState,
      message: "CEO approved. Claim fully approved.",
    };
  }

  if (currentStatus === "APPROVED") {
    return {
      nextStatus: "APPROVED",
      auditAction: "APPROVED",
      approvalState: {
        currentStage: null,
        completedStages,
        rejectedAtStage: null,
      } as ApprovalState,
      message: "Claim already approved",
    };
  }

  throw new Error(
    `Cannot approve claim from status: ${currentStatus || "UNKNOWN"}`
  );
}

function buildRejectTransition(item: RawItem, reason?: string | null) {
  const currentStatus = normStatus(item["status"]);
  const requiredStages = getRequiredStages(item);
  const completedStages = getCompletedStages(item);

  const state = item["approvalState"] as Record<string, unknown> | undefined;

  const currentStage =
    inferCurrentStageFromStatus(
      currentStatus,
      requiredStages,
      state?.["currentStage"]
    ) ?? null;

  return {
    nextStatus: "REJECTED",
    auditAction: "REJECTED",
    approvalState: {
      currentStage: null,
      completedStages,
      rejectedAtStage: currentStage,
    } as ApprovalState,
    message: reason ? `Reason: ${reason}` : "Claim rejected",
    data: {
      reason: norm(reason),
      rejectedAtStage: currentStage,
      from_status: currentStatus || null,
      to_status: "REJECTED",
    },
  };
}

function buildPaidTransition(item: RawItem) {
  const currentStatus = normStatus(item["status"]);
  const completedStages = getCompletedStages(item);

  if (currentStatus !== "APPROVED") {
    throw new Error("Only APPROVED claim can be marked as PAID");
  }

  return {
    nextStatus: "PAID",
    auditAction: "PAID",
    approvalState: {
      currentStage: null,
      completedStages,
      rejectedAtStage: null,
    } as ApprovalState,
    message: "Claim marked as paid",
  };
}

/* =========================================================
   MAIN
========================================================= */

export async function updateClaimStatus(input: Input) {
  const id = norm(input.id);
  const action = input.action;
  const reason = norm(input.reason);

  if (!id) {
    return { ok: false, id: "", reason: "Missing claim id" };
  }

  if (action !== "APPROVE" && action !== "REJECT" && action !== "PAID") {
    return { ok: false, id, reason: "Invalid action" };
  }

  const existingResp: GetCommandOutput = await ddb.send(
    new GetCommand({
      TableName: CASE_TABLE,
      Key: { id },
    })
  );

  const existing = (existingResp.Item as RawItem | undefined) ?? null;

  if (!existing) {
    return { ok: false, id, reason: "Claim not found" };
  }

  const currentStatus = normStatus(existing["status"]);

  if (currentStatus === "PAID") {
    return { ok: false, id, reason: "Claim is already PAID" };
  }

  if (currentStatus === "REJECTED" && action !== "REJECT") {
    return {
      ok: false,
      id,
      reason: "Rejected claim cannot be updated to this status",
    };
  }

  const now = Date.now();

  let nextStatus = currentStatus;
  let auditAction = "";
  let approvalState: ApprovalState | null = null;
  let message = "";
  let auditData: Record<string, unknown> = {
    from_status: currentStatus || null,
  };

  if (action === "APPROVE") {
    const out = buildApproveTransition(existing);
    nextStatus = out.nextStatus;
    auditAction = out.auditAction;
    approvalState = out.approvalState;
    message = out.message;

    auditData = {
      ...auditData,
      to_status: nextStatus,
      currentStage: approvalState.currentStage ?? null,
      completedStages: approvalState.completedStages ?? [],
    };
  } else if (action === "REJECT") {
    const out = buildRejectTransition(existing, reason);
    nextStatus = out.nextStatus;
    auditAction = out.auditAction;
    approvalState = out.approvalState;
    message = out.message;
    auditData = out.data;
  } else if (action === "PAID") {
    const out = buildPaidTransition(existing);
    nextStatus = out.nextStatus;
    auditAction = out.auditAction;
    approvalState = out.approvalState;
    message = out.message;

    auditData = {
      ...auditData,
      to_status: nextStatus,
    };
  }

  await ddb.send(
    new UpdateCommand({
      TableName: CASE_TABLE,
      Key: { id },
      UpdateExpression: `
        SET #status = :status,
            #approvalState = :approvalState,
            #updatedAt = :updatedAt
      `,
      ExpressionAttributeNames: {
        "#status": "status",
        "#approvalState": "approvalState",
        "#updatedAt": "updatedAt",
      },
      ExpressionAttributeValues: {
        ":status": nextStatus,
        ":approvalState": approvalState,
        ":updatedAt": now,
      },
    })
  );

  await putAudit({
    id,
    action: auditAction,
    by: "admin",
    message,
    data: auditData,
  });

  return {
    ok: true,
    id,
    status: nextStatus,
  };
}