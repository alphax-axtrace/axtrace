// src/lib/claims/updateClaimInfo.ts

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";

const ddb = DynamoDBDocumentClient.from(
  new DynamoDBClient({
    region: process.env.AX_AWS_REGION  || "ap-southeast-1",
  })
);

const CASE_TABLE = process.env.AX_CLAIMS_CASES_TABLE || "CLAIMS_CASES";
const AUDIT_TABLE = process.env.AX_CLAIMS_AUDIT_TABLE || "CLAIMS_AUDIT";

type Input = {
  id: string;
  categoryLabel?: string | null;
  categoryRemark?: string | null;
  clientName?: string | null;
  description?: string | null;

  employeeId?: string | null;
  employeeName?: string | null;
  submittedBy?: string | null;

  amount?: number | null;
  currency?: string | null;
};

function norm(v: unknown): string {
  if (v === null || v === undefined) return "";
  return String(v).trim();
}

function normNumber(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;

  if (typeof v === "number") {
    return Number.isFinite(v) ? v : null;
  }

  if (typeof v === "string") {
    const s = v.trim();
    if (!s) return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }

  return null;
}

function sameNumber(a: number | null, b: number | null): boolean {
  return a === b;
}

async function putAudit(params: {
  id: string;
  event_name: string;
  field?: string;
  oldValue?: string;
  newValue?: string;
  message?: string;
  data?: Record<string, unknown>;
}) {
  const now = Date.now();

  await ddb.send(
    new PutCommand({
      TableName: AUDIT_TABLE,
      Item: {
        pk: `CLAIM#${params.id}`,
        sk: `AUDIT#${now}#${params.event_name}`,
        at: now,
        event_name: params.event_name,
        actor_name: "finance_admin",
        message: params.message ?? "",
        data:
          params.data ??
          (params.field || params.oldValue || params.newValue
            ? {
                field: params.field ?? "",
                old: params.oldValue ?? "",
                new: params.newValue ?? "",
              }
            : {}),
      },
    })
  );
}

export async function updateClaimInfo(input: Input) {
  const id = norm(input.id);
  if (!id) {
    return { ok: false, id: "", reason: "Missing claim id" };
  }

  const existingResp = await ddb.send(
    new GetCommand({
      TableName: CASE_TABLE,
      Key: { id },
    })
  );

  const existing = existingResp.Item ?? null;
  if (!existing) {
    return { ok: false, id, reason: "Claim not found" };
  }

  const oldCategoryLabel = norm(existing.categoryLabel);
  const oldCategoryRemark = norm(existing.categoryRemark || existing.remark);
  const oldClientName = norm(existing.clientName);
  const oldDescription = norm(existing.description);

  const oldEmployeeId = norm(existing.employeeId);
  const oldEmployeeName = norm(existing.employeeName);
  const oldSubmittedBy = norm(existing.submittedBy || existing.whatsappFrom);

  const oldAmount = normNumber(existing.amount);
  const oldCurrency = norm(existing.currency);

  const newCategoryLabel =
    input.categoryLabel !== undefined
      ? norm(input.categoryLabel)
      : oldCategoryLabel;

  const newCategoryRemark =
    input.categoryRemark !== undefined
      ? norm(input.categoryRemark)
      : oldCategoryRemark;

  const newClientName =
    input.clientName !== undefined ? norm(input.clientName) : oldClientName;

  const newDescription =
    input.description !== undefined ? norm(input.description) : oldDescription;

  const newEmployeeId =
    input.employeeId !== undefined ? norm(input.employeeId) : oldEmployeeId;

  const newEmployeeName =
    input.employeeName !== undefined
      ? norm(input.employeeName)
      : oldEmployeeName;

  const newSubmittedBy =
    input.submittedBy !== undefined ? norm(input.submittedBy) : oldSubmittedBy;

  const newAmount =
    input.amount !== undefined ? normNumber(input.amount) : oldAmount;

  const newCurrency =
    input.currency !== undefined ? norm(input.currency) : oldCurrency;

  const now = Date.now();

  await ddb.send(
    new UpdateCommand({
      TableName: CASE_TABLE,
      Key: { id },
      UpdateExpression: `
        SET categoryLabel = :categoryLabel,
            categoryRemark = :categoryRemark,
            clientName = :clientName,
            description = :description,
            employeeId = :employeeId,
            employeeName = :employeeName,
            submittedBy = :submittedBy,
            amount = :amount,
            currency = :currency,
            updatedAt = :updatedAt
      `,
      ExpressionAttributeValues: {
        ":categoryLabel": newCategoryLabel || null,
        ":categoryRemark": newCategoryRemark || null,
        ":clientName": newClientName || null,
        ":description": newDescription || null,

        ":employeeId": newEmployeeId || null,
        ":employeeName": newEmployeeName || null,
        ":submittedBy": newSubmittedBy || null,

        ":amount": newAmount,
        ":currency": newCurrency || null,

        ":updatedAt": now,
      },
    })
  );

  // 写 audit：只记录变化字段
  if (oldCategoryLabel !== newCategoryLabel) {
    await putAudit({
      id,
      event_name: "CATEGORY_UPDATED",
      field: "categoryLabel",
      oldValue: oldCategoryLabel,
      newValue: newCategoryLabel,
    });
  }

  if (oldCategoryRemark !== newCategoryRemark) {
    await putAudit({
      id,
      event_name: "DESCRIPTION_UPDATED",
      field: "categoryRemark",
      oldValue: oldCategoryRemark,
      newValue: newCategoryRemark,
    });
  }

  if (oldClientName !== newClientName) {
    await putAudit({
      id,
      event_name: "CLIENT_UPDATED",
      field: "clientName",
      oldValue: oldClientName,
      newValue: newClientName,
    });
  }

  if (oldDescription !== newDescription) {
    await putAudit({
      id,
      event_name: "DESCRIPTION_UPDATED",
      field: "description",
      oldValue: oldDescription,
      newValue: newDescription,
    });
  }

  if (oldEmployeeId !== newEmployeeId || oldEmployeeName !== newEmployeeName) {
    await putAudit({
      id,
      event_name: "EMPLOYEE_UPDATED",
      message: `Employee: ${oldEmployeeName || oldEmployeeId || "-"} → ${
        newEmployeeName || newEmployeeId || "-"
      }`,
      data: {
        field: "employee",
        oldEmployeeId,
        newEmployeeId,
        oldEmployeeName,
        newEmployeeName,
      },
    });
  }

  if (oldSubmittedBy !== newSubmittedBy) {
    await putAudit({
      id,
      event_name: "SUBMITTED_BY_UPDATED",
      field: "submittedBy",
      oldValue: oldSubmittedBy,
      newValue: newSubmittedBy,
    });
  }

  if (!sameNumber(oldAmount, newAmount) || oldCurrency !== newCurrency) {
    await putAudit({
      id,
      event_name: "AMOUNT_UPDATED",
      message: `Amount: ${oldCurrency || "-"} ${
        oldAmount ?? "-"
      } → ${newCurrency || "-"} ${newAmount ?? "-"}`,
      data: {
        field: "amount",
        oldAmount,
        newAmount,
        oldCurrency,
        newCurrency,
      },
    });
  }

  return {
    ok: true,
    id,
  };
}