// src/lib/claims/getClaimDetail.ts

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
    region: process.env.AX_AWS_REGION  || "ap-southeast-1",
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
  return arr;
}

/**
 * 统一生成 audit message
 * 兼容旧 schema:
 * - event_name / data.reason / data.old / data.new / data.field
 * 兼容新 schema:
 * - message / remark
 */
function buildAuditMessage(a: any): string {
  const direct = _trim(a?.message ?? a?.remark ?? "");
  if (direct) return direct;

  const eventName = _trim(a?.event_name ?? a?.action).toUpperCase();
  const data = a?.data ?? {};

  // reject reason
  if (
    eventName === "REJECTED" ||
    eventName === "STATUS_REJECTED" ||
    eventName === "REJECT"
  ) {
    const reason = _trim(data?.reason ?? a?.reason ?? "");
    if (reason) return `Reason: ${reason}`;
    return "";
  }

  // old -> new
  const oldVal = _trim(data?.old ?? "");
  const newVal = _trim(data?.new ?? "");
  const field = _trim(data?.field ?? "");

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

  // status from -> to
  const fromStatus = _trim(data?.from_status ?? "");
  const toStatus = _trim(data?.to_status ?? "");
  if (fromStatus || toStatus) {
    return `Status: ${fromStatus || "-"} → ${toStatus || "-"}`;
  }

  return "";
}

function mapAuditItem(a: any) {
  const by =
    _trim(a?.actor_name) ||
    _trim(a?.from_user) ||
    _trim(a?.by) ||
    "unknown";

  return {
    ts:
      a?.at != null
        ? Number(a.at)
        : a?.ts != null
        ? Number(a.ts)
        : null,

    action: _s(a?.event_name) || _s(a?.action) || null,

    by,

    message: buildAuditMessage(a),

    meta:
      a?.meta && typeof a.meta === "object" && !Array.isArray(a.meta)
        ? a.meta
        : a?.data && typeof a.data === "object" && !Array.isArray(a.data)
        ? a.data
        : null,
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

  // 1) Get claim
  const caseResp = await ddb.send(
    new GetCommand({
      TableName: CASES_TABLE,
      Key: { id: cleanId },
    })
  );

  const item = caseResp.Item ?? null;

  if (!item) {
    console.log("getClaimDetail: claim not found");
    return { claim: null, receipt: null, audit: [] };
  }

  // 2) Query audit logs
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

  const auditItems = Array.isArray(auditResp.Items) ? auditResp.Items : [];

  console.log("getClaimDetail: audit pk =", pk);
  console.log("getClaimDetail: audit count =", auditItems.length);
  console.log(
    "getClaimDetail: audit raw sample =",
    JSON.stringify(auditItems.slice(0, 3), null, 2)
  );

  // 3) Presign receipt URL
  const receiptKey = _trim((item as any).receiptS3Key);
  const receiptBucket = _trim((item as any).receiptBucket, DEFAULT_BUCKET);
  const receiptContentType = _trim((item as any).receiptContentType);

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

  // 4) Map claim
  const submittedBy =
    _trim((item as any).submittedBy) ||
    _trim((item as any).whatsappFrom) ||
    null;

  const employee = resolveEmployeeByPhone(submittedBy);

  const claim = {
    id: _s((item as any).id),
    workspace: _s((item as any).workspace) || null,
    status: _s((item as any).status) || null,

    employeeId:
      _trim((item as any).employeeId) ||
      employee?.employeeId ||
      null,

    employeeName:
      _trim((item as any).employeeName) ||
      employee?.employeeName ||
      null,

    submittedBy,

    categoryId: _s((item as any).categoryId) || null,
    categoryLabel: _s((item as any).categoryLabel) || null,

    categoryRemark:
      _s((item as any).categoryRemark) ||
      _s((item as any).remark) ||
      null,

    clientName: _s((item as any).clientName) || null,
    description: _s((item as any).description) || null,

    amount: _n((item as any).amount),
    currency: _s((item as any).currency) || null,

    submittedAt: _n((item as any).submittedAt),
    submittedAtLocalIso: _s((item as any).submittedAtLocalIso) || null,
    submittedAtUtcIso: _s((item as any).submittedAtUtcIso) || null,

    updatedAt: _n((item as any).updatedAt),

    tz: _s((item as any).tz) || null,
    whatsappFrom: _s((item as any).whatsappFrom) || null,

    receiptBucket: receiptBucket || null,
    receiptS3Key: receiptKey || null,
    receiptContentType: receiptContentType || null,

    approvalSnapshot:
      (item as any).approvalSnapshot &&
      typeof (item as any).approvalSnapshot === "object"
        ? {
            ruleId: _s((item as any).approvalSnapshot?.ruleId) || null,
            requiredStages:
              _strArr((item as any).approvalSnapshot?.requiredStages) || null,
            amountThresholdPath:
              _s((item as any).approvalSnapshot?.amountThresholdPath) || null,
          }
        : null,

    approvalState:
      (item as any).approvalState &&
      typeof (item as any).approvalState === "object"
        ? {
            currentStage:
              _s((item as any).approvalState?.currentStage) || null,
            completedStages:
              _strArr((item as any).approvalState?.completedStages) || null,
            rejectedAtStage:
              _s((item as any).approvalState?.rejectedAtStage) || null,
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

  // 5) Map audit
  const audit = auditItems.map(mapAuditItem);

  return { claim, receipt, audit };
}