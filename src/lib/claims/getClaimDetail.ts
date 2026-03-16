// src/lib/claims/getClaimDetail.ts

/**
 * CHANGELOG
 * ----------------------------------------------------------------------
 * 2026-03-16
 * - Refined claim detail loader for stricter TypeScript compatibility
 * - Removed all explicit `any` usage
 * - Added safe object guards for audit and claim mapping
 * - Preserved existing return shape: { claim, receipt, audit }
 * - Kept S3 signed URL generation for receipt preview
 * - Kept employee directory enrichment by submittedBy / whatsappFrom
 * - Improved null-safe handling for approvalSnapshot / approvalState
 */

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  QueryCommand,
} from "@aws-sdk/lib-dynamodb";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { resolveEmployeeByPhone } from "@/lib/claims/employeeDirectory";

const ddb = DynamoDBDocumentClient.from(
  new DynamoDBClient({
    region: process.env.AX_AWS_REGION || "ap-southeast-1",
  })
);

const s3 = new S3Client({});

const CASES_TABLE = process.env.AX_CLAIMS_CASES_TABLE || "CLAIMS_CASES";
const AUDIT_TABLE = process.env.AX_CLAIMS_AUDIT_TABLE || "CLAIMS_AUDIT";
const DEFAULT_BUCKET = (process.env.AX_CLAIMS_BUCKET || "").trim();
const SIGNED_URL_EXPIRES_SEC = parseInt(
  (process.env.SIGNED_URL_EXPIRES_SEC || "900").trim(),
  10
);

type UnknownRecord = Record<string, unknown>;

type ClaimRecord = {
  id?: unknown;
  workspace?: unknown;
  status?: unknown;
  employeeId?: unknown;
  employeeName?: unknown;
  submittedBy?: unknown;
  whatsappFrom?: unknown;
  categoryId?: unknown;
  categoryLabel?: unknown;
  categoryRemark?: unknown;
  remark?: unknown;
  clientName?: unknown;
  description?: unknown;
  amount?: unknown;
  currency?: unknown;
  submittedAt?: unknown;
  submittedAtLocalIso?: unknown;
  submittedAtUtcIso?: unknown;
  updatedAt?: unknown;
  tz?: unknown;
  receiptBucket?: unknown;
  receiptS3Key?: unknown;
  receiptContentType?: unknown;
  approvalSnapshot?: unknown;
  approvalState?: unknown;
};

type AuditRecord = {
  at?: unknown;
  ts?: unknown;
  event_name?: unknown;
  action?: unknown;
  actor_name?: unknown;
  from_user?: unknown;
  by?: unknown;
  message?: unknown;
  remark?: unknown;
  reason?: unknown;
  data?: unknown;
  meta?: unknown;
};

type ApprovalSnapshotRecord = {
  ruleId?: unknown;
  requiredStages?: unknown;
  amountThresholdPath?: unknown;
};

type ApprovalStateRecord = {
  currentStage?: unknown;
  completedStages?: unknown;
  rejectedAtStage?: unknown;
};

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function _s(v: unknown, d = ""): string {
  if (v === null || v === undefined) return d;
  return String(v);
}

function _trim(v: unknown, d = ""): string {
  return _s(v, d).trim();
}

function _n(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;

  if (typeof v === "string") {
    const s = v.trim();
    if (!s) return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }

  return null;
}

function _strArr(v: unknown): string[] | null {
  if (!Array.isArray(v)) return null;
  const arr = v.map((x) => _trim(x)).filter(Boolean);
  return arr.length ? arr : null;
}

/**
 * 统一生成 audit message
 * 兼容旧 schema:
 * - event_name / data.reason / data.old / data.new / data.field
 * 兼容新 schema:
 * - message / remark
 */
function buildAuditMessage(audit: AuditRecord): string {
  const direct = _trim(audit.message ?? audit.remark ?? "");
  if (direct) return direct;

  const eventName = _trim(audit.event_name ?? audit.action).toUpperCase();
  const data = isRecord(audit.data) ? audit.data : {};

  if (
    eventName === "REJECTED" ||
    eventName === "STATUS_REJECTED" ||
    eventName === "REJECT"
  ) {
    const reason = _trim(data.reason ?? audit.reason ?? "");
    if (reason) return `Reason: ${reason}`;
    return "";
  }

  const oldVal = _trim(data.old ?? "");
  const newVal = _trim(data.new ?? "");
  const field = _trim(data.field ?? "");

  if (oldVal || newVal) {
    let label = "";
    if (field === "clientName") label = "Client";
    else if (field === "categoryRemark") label = "Description";
    else if (field === "categoryLabel") label = "Category";
    else if (field === "description") label = "Description";
    else if (field === "amount") label = "Amount";
    else if (field === "currency") label = "Currency";
    else if (field === "employeeName") label = "Employee";

    const change = `${oldVal || "-"} → ${newVal || "-"}`;
    return label ? `${label}: ${change}` : change;
  }

  const fromStatus = _trim(data.from_status ?? "");
  const toStatus = _trim(data.to_status ?? "");
  if (fromStatus || toStatus) {
    return `Status: ${fromStatus || "-"} → ${toStatus || "-"}`;
  }

  return "";
}

function mapAuditItem(audit: AuditRecord) {
  const by =
    _trim(audit.actor_name) ||
    _trim(audit.from_user) ||
    _trim(audit.by) ||
    "unknown";

  const meta = isRecord(audit.meta)
    ? audit.meta
    : isRecord(audit.data)
    ? audit.data
    : null;

  return {
    ts:
      audit.at != null
        ? Number(audit.at)
        : audit.ts != null
        ? Number(audit.ts)
        : null,
    action: _s(audit.event_name) || _s(audit.action) || null,
    by,
    message: buildAuditMessage(audit),
    meta,
  };
}

export async function getClaimDetail(id: string) {
  const cleanId = _trim(id);

  if (!cleanId) {
    return { claim: null, receipt: null, audit: [] };
  }

  console.log("getClaimDetail: claimId =", cleanId);
  console.log("getClaimDetail: CASES_TABLE =", CASES_TABLE);
  console.log("getClaimDetail: AUDIT_TABLE =", AUDIT_TABLE);

  const caseResp = await ddb.send(
    new GetCommand({
      TableName: CASES_TABLE,
      Key: { id: cleanId },
    })
  );

  const rawItem = caseResp.Item;
  const item: ClaimRecord | null = isRecord(rawItem)
    ? (rawItem as ClaimRecord)
    : null;

  if (!item) {
    console.log("getClaimDetail: claim not found");
    return { claim: null, receipt: null, audit: [] };
  }

  const pk = `CLAIM#${cleanId}`;

  const auditResp = await ddb.send(
    new QueryCommand({
      TableName: AUDIT_TABLE,
      KeyConditionExpression: "#pk = :pk",
      ExpressionAttributeNames: {
        "#pk": "pk",
      },
      ExpressionAttributeValues: {
        ":pk": pk,
      },
      ScanIndexForward: false,
      Limit: 50,
    })
  );

  const auditItems = Array.isArray(auditResp.Items)
    ? auditResp.Items.filter(isRecord).map((x) => x as AuditRecord)
    : [];

  console.log("getClaimDetail: audit pk =", pk);
  console.log("getClaimDetail: audit count =", auditItems.length);
  console.log(
    "getClaimDetail: audit raw sample =",
    JSON.stringify(auditItems.slice(0, 3), null, 2)
  );

  const receiptKey = _trim(item.receiptS3Key);
  const receiptBucket = _trim(item.receiptBucket, DEFAULT_BUCKET);
  const receiptContentType = _trim(item.receiptContentType);

  let previewUrl = "";
  if (receiptBucket && receiptKey) {
    previewUrl = await getSignedUrl(
      s3,
      new GetObjectCommand({
        Bucket: receiptBucket,
        Key: receiptKey,
      }),
      { expiresIn: SIGNED_URL_EXPIRES_SEC }
    );
  }

  const submittedBy =
    _trim(item.submittedBy) || _trim(item.whatsappFrom) || null;

  const employee = resolveEmployeeByPhone(submittedBy);

  const rawApprovalSnapshot = isRecord(item.approvalSnapshot)
    ? (item.approvalSnapshot as ApprovalSnapshotRecord)
    : null;

  const rawApprovalState = isRecord(item.approvalState)
    ? (item.approvalState as ApprovalStateRecord)
    : null;

  const claim = {
    id: _s(item.id),
    workspace: _s(item.workspace) || null,
    status: _s(item.status) || null,

    employeeId: _trim(item.employeeId) || employee?.employeeId || null,

    employeeName:
      _trim(item.employeeName) || employee?.employeeName || null,

    submittedBy,

    categoryId: _s(item.categoryId) || null,
    categoryLabel: _s(item.categoryLabel) || null,

    categoryRemark: _s(item.categoryRemark) || _s(item.remark) || null,

    clientName: _s(item.clientName) || null,
    description: _s(item.description) || null,

    amount: _n(item.amount),
    currency: _s(item.currency) || null,

    submittedAt: _n(item.submittedAt),
    submittedAtLocalIso: _s(item.submittedAtLocalIso) || null,
    submittedAtUtcIso: _s(item.submittedAtUtcIso) || null,

    updatedAt: _n(item.updatedAt),

    tz: _s(item.tz) || null,
    whatsappFrom: _s(item.whatsappFrom) || null,

    receiptBucket: receiptBucket || null,
    receiptS3Key: receiptKey || null,
    receiptContentType: receiptContentType || null,

    approvalSnapshot: rawApprovalSnapshot
      ? {
          ruleId: _s(rawApprovalSnapshot.ruleId) || null,
          requiredStages: _strArr(rawApprovalSnapshot.requiredStages) || null,
          amountThresholdPath:
            _s(rawApprovalSnapshot.amountThresholdPath) || null,
        }
      : null,

    approvalState: rawApprovalState
      ? {
          currentStage: _s(rawApprovalState.currentStage) || null,
          completedStages: _strArr(rawApprovalState.completedStages) || null,
          rejectedAtStage: _s(rawApprovalState.rejectedAtStage) || null,
        }
      : null,
  };

  const receipt =
    receiptBucket && receiptKey
      ? {
          bucket: receiptBucket,
          key: receiptKey,
          contentType: receiptContentType || null,
          previewUrl,
        }
      : null;

  const audit = auditItems.map(mapAuditItem);

  return { claim, receipt, audit };
}