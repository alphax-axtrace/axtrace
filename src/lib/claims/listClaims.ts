// src/lib/claims/listClaims.ts

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, QueryCommand } from "@aws-sdk/lib-dynamodb";
import type { ClaimCase } from "@/components/claims/types";
import { resolveEmployeeByPhone } from "@/lib/claims/employeeDirectory";

const ddb = DynamoDBDocumentClient.from(
  new DynamoDBClient({
    region: process.env.AX_AWS_REGION  || "ap-southeast-1",
  })
);

const TABLE = process.env.AX_CLAIMS_CASES_TABLE || "CLAIMS_CASES";
const GSI = process.env.AX_CLAIMS_CASES_GSI || "byWorkspaceSubmittedAt";
const WORKSPACE_DEFAULT = process.env.AX_CLAIMS_WORKSPACE || "MAIN";

function decodeNextToken(nextToken?: string): Record<string, any> | undefined {
  if (!nextToken) return undefined;

  try {
    const decoded = Buffer.from(nextToken, "base64").toString("utf-8");
    return JSON.parse(decoded);
  } catch {
    try {
      return JSON.parse(nextToken);
    } catch {
      return undefined;
    }
  }
}

function encodeNextToken(lek?: Record<string, any>): string {
  if (!lek) return "";
  try {
    return Buffer.from(JSON.stringify(lek), "utf-8").toString("base64");
  } catch {
    return "";
  }
}

function asString(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const s = String(value).trim();
  return s || null;
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;

  if (typeof value === "string") {
    const s = value.trim();
    if (!s) return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }

  return null;
}

function asStringArray(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;

  const arr = value
    .map((v) => asString(v))
    .filter((v): v is string => !!v);

  return arr;
}

function toClaimCaseSummary(x: any): ClaimCase {
  const submittedBy = asString(x?.submittedBy) ?? asString(x?.whatsappFrom);
  const employee = resolveEmployeeByPhone(submittedBy);

  return {
    id: asString(x?.id) ?? "",
    workspace: asString(x?.workspace),
    status: asString(x?.status) as ClaimCase["status"],

    employeeId: asString(x?.employeeId) ?? employee?.employeeId ?? null,
    employeeName: asString(x?.employeeName) ?? employee?.employeeName ?? null,
    submittedBy,

    submittedAt: asNumber(x?.submittedAt),
    submittedAtLocalIso: asString(x?.submittedAtLocalIso),
    tz: asString(x?.tz),

    categoryId: asString(x?.categoryId),
    categoryLabel: asString(x?.categoryLabel),
    categoryRemark: asString(x?.categoryRemark),

    clientName: asString(x?.clientName),
    description: asString(x?.description),

    amount: asNumber(x?.amount),
    currency: asString(x?.currency),

    receiptBucket: asString(x?.receiptBucket),
    receiptS3Key: asString(x?.receiptS3Key),

    approvalSnapshot: x?.approvalSnapshot
      ? {
          ruleId: asString(x.approvalSnapshot?.ruleId),
          requiredStages:
            asStringArray(
              x.approvalSnapshot?.requiredStages
            ) as ClaimCase["approvalSnapshot"] extends infer T
              ? T extends { requiredStages?: infer R }
                ? R
                : never
              : never,
          amountThresholdPath: asString(
            x.approvalSnapshot?.amountThresholdPath
          ),
        }
      : null,

    approvalState: x?.approvalState
      ? {
          currentStage:
            asString(
              x.approvalState?.currentStage
            ) as ClaimCase["approvalState"] extends infer T
              ? T extends { currentStage?: infer R }
                ? R
                : never
              : never,
          completedStages:
            asStringArray(
              x.approvalState?.completedStages
            ) as ClaimCase["approvalState"] extends infer T
              ? T extends { completedStages?: infer R }
                ? R
                : never
              : never,
          rejectedAtStage:
            asString(
              x.approvalState?.rejectedAtStage
            ) as ClaimCase["approvalState"] extends infer T
              ? T extends { rejectedAtStage?: infer R }
                ? R
                : never
              : never,
        }
      : null,

    updatedAt: asNumber(x?.updatedAt),
  };
}

export type ListClaimsInput = {
  workspace?: string;
  limit?: number;
  nextToken?: string;
};

export type ListClaimsOutput = {
  items: ClaimCase[];
  nextToken: string;
};

export async function listClaims(
  input: ListClaimsInput = {}
): Promise<ListClaimsOutput> {
  const limitRaw = Number(input.limit ?? 20);
  const limit = Math.max(
    1,
    Math.min(Number.isFinite(limitRaw) ? limitRaw : 20, 50)
  );

  const workspace =
    String(input.workspace ?? WORKSPACE_DEFAULT).trim() || WORKSPACE_DEFAULT;

  const nextToken = String(input.nextToken ?? "").trim();
  const exclusiveStartKey = decodeNextToken(nextToken);

  const cmd = new QueryCommand({
    TableName: TABLE,
    IndexName: GSI,
    KeyConditionExpression: "#ws = :ws",
    ExpressionAttributeNames: {
      "#ws": "workspace",
    },
    ExpressionAttributeValues: {
      ":ws": workspace,
    },
    ScanIndexForward: false,
    Limit: limit,
    ExclusiveStartKey: exclusiveStartKey,
  });

  const resp = await ddb.send(cmd);

  const itemsRaw = Array.isArray(resp.Items) ? resp.Items : [];
  const items = itemsRaw.map(toClaimCaseSummary).filter((x) => x.id);

  return {
    items,
    nextToken: encodeNextToken(
      resp.LastEvaluatedKey as Record<string, any> | undefined
    ),
  };
}