/* ======================================================================
   infra/lambda/claims/handler.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-18
   - ✅ FIX: support both stripped and non-stripped /claims base path routing
   - ✅ FIX: support GET /, GET /claims
   - ✅ FIX: support GET /employees and GET /claims/employees
   - ✅ FIX: support POST /employees and POST /claims/employees
   - ✅ FIX: support PATCH /{claimId}/status and /claims/{claimId}/status
   - ✅ ADD: debug logging for path troubleshooting
   ====================================================================== */

import {
  ScanCommand,
  PutCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";

import { db } from "../common/db";

type EventHeaders = Record<string, string | undefined>;
type QueryParams = Record<string, string>;

type LambdaEvent = {
  body?: string | null;
  rawPath?: string;
  path?: string;
  resource?: string;
  httpMethod?: string;
  headers?: EventHeaders | null;
  queryStringParameters?: QueryParams | null;
  requestContext?: {
    http?: {
      method?: string;
      path?: string;
    };
  };
};

type LambdaResponse = {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
};

type ClaimItem = {
  id: string;
  categoryLabel?: string;
  clientName?: string;
  status?: string;
  submittedAtLocalIso?: string;
  submittedAt?: number;
  whatsappFrom?: string;
  workspace?: string;
};

type EmployeeItem = {
  phone: string;
  employeeId?: string;
  employeeName?: string;
  active?: boolean;
};

function json(statusCode: number, body: unknown): LambdaResponse {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type,authorization,x-requested-with",
      "Access-Control-Allow-Methods": "GET,POST,PATCH,OPTIONS",
    },
    body: JSON.stringify(body),
  };
}

function parseBody<T>(event: LambdaEvent): T {
  if (!event.body) return {} as T;
  return JSON.parse(event.body) as T;
}

function getPath(event: LambdaEvent): string {
  return event.rawPath || event.requestContext?.http?.path || event.path || "";
}

function getMethod(event: LambdaEvent): string {
  return event.requestContext?.http?.method || event.httpMethod || "GET";
}

function normalizePath(input: string): string {
  const p = (input || "").trim();
  if (!p) return "/";
  const withLeading = p.startsWith("/") ? p : `/${p}`;
  const collapsed = withLeading.replace(/\/{2,}/g, "/");
  if (collapsed.length > 1 && collapsed.endsWith("/")) {
    return collapsed.slice(0, -1);
  }
  return collapsed;
}

function stripClaimsPrefix(path: string): string {
  const normalized = normalizePath(path);
  if (normalized === "/claims") return "/";
  if (normalized.startsWith("/claims/")) {
    return normalized.slice("/claims".length) || "/";
  }
  return normalized;
}

function isRootClaimsList(path: string): boolean {
  const normalized = normalizePath(path);
  return normalized === "/" || normalized === "/claims";
}

function isEmployeesPath(path: string): boolean {
  const normalized = normalizePath(path);
  return normalized === "/employees" || normalized === "/claims/employees";
}

function extractClaimId(path: string): string {
  const normalized = stripClaimsPrefix(path);
  const match = normalized.match(/^\/([^/]+)\/status$/);
  return match ? decodeURIComponent(match[1]) : "";
}

function isClaimStatusPath(path: string): boolean {
  const normalized = stripClaimsPrefix(path);
  return /^\/[^/]+\/status$/.test(normalized);
}

function buildSummary(items: ClaimItem[]) {
  const summary = {
    total: items.length,
    submitted: 0,
    approved: 0,
    paid: 0,
    rejected: 0,
  };

  for (const item of items) {
    const status = (item.status || "").toUpperCase();
    if (status === "SUBMITTED") summary.submitted++;
    if (status === "APPROVED") summary.approved++;
    if (status === "PAID") summary.paid++;
    if (status === "REJECTED") summary.rejected++;
  }

  return summary;
}

async function listClaims(): Promise<LambdaResponse> {
  const table = process.env.CLAIMS_TABLE;

  if (!table) {
    return json(500, { ok: false, reason: "CLAIMS_TABLE is not configured" });
  }

  const result = await db.send(
    new ScanCommand({
      TableName: table,
    })
  );

  const items = (result.Items || []) as ClaimItem[];

  const formatted = items.map((i) => ({
    claimId: i.id,
    employee: "",
    status: i.status || "",
    submitted: i.submittedAtLocalIso || "",
    category: i.categoryLabel || "",
    description: "",
    amount: "",
    client: i.clientName || "",
  }));

  return json(200, {
    ok: true,
    summary: buildSummary(items),
    items: formatted,
  });
}

async function listEmployees(): Promise<LambdaResponse> {
  const table = process.env.EMPLOYEE_TABLE;

  if (!table) {
    return json(500, { ok: false, reason: "EMPLOYEE_TABLE is not configured" });
  }

  const result = await db.send(
    new ScanCommand({
      TableName: table,
    })
  );

  const items = (result.Items || []) as EmployeeItem[];

  return json(200, {
    ok: true,
    items,
  });
}

async function saveEmployee(event: LambdaEvent): Promise<LambdaResponse> {
  const table = process.env.EMPLOYEE_TABLE;

  if (!table) {
    return json(500, { ok: false, reason: "EMPLOYEE_TABLE is not configured" });
  }

  const body = parseBody<EmployeeItem>(event);

  if (!body.phone || !body.phone.trim()) {
    return json(400, { ok: false, reason: "phone is required" });
  }

  const item: EmployeeItem = {
    phone: body.phone.trim(),
    employeeId: body.employeeId?.trim(),
    employeeName: body.employeeName?.trim(),
    active: body.active ?? true,
  };

  await db.send(
    new PutCommand({
      TableName: table,
      Item: item,
    })
  );

  return json(200, {
    ok: true,
    item,
  });
}

async function updateClaimStatus(event: LambdaEvent): Promise<LambdaResponse> {
  const table = process.env.CLAIMS_TABLE;

  if (!table) {
    return json(500, { ok: false, reason: "CLAIMS_TABLE is not configured" });
  }

  const claimId = extractClaimId(getPath(event));

  if (!claimId) {
    return json(400, { ok: false, reason: "Missing or invalid claimId" });
  }

  const body = parseBody<{ status?: string }>(event);
  const status = body.status?.trim();

  if (!status) {
    return json(400, { ok: false, reason: "Missing status" });
  }

  await db.send(
    new UpdateCommand({
      TableName: table,
      Key: { id: claimId },
      UpdateExpression: "SET #s = :s",
      ExpressionAttributeNames: {
        "#s": "status",
      },
      ExpressionAttributeValues: {
        ":s": status,
      },
    })
  );

  return json(200, {
    ok: true,
    claimId,
    status,
  });
}

export const handler = async (
  event: LambdaEvent
): Promise<LambdaResponse> => {
  try {
    const method = getMethod(event);
    const originalPath = getPath(event);
    const normalizedPath = normalizePath(originalPath);
    const strippedPath = stripClaimsPrefix(normalizedPath);

    console.log(
      "claims event",
      JSON.stringify({
        method,
        originalPath,
        normalizedPath,
        strippedPath,
        rawPath: event.rawPath,
        path: event.path,
        requestPath: event.requestContext?.http?.path,
        resource: event.resource,
      })
    );

    if (method === "OPTIONS") {
      return json(200, { ok: true });
    }

    if (method === "GET" && isRootClaimsList(normalizedPath)) {
      return listClaims();
    }

    if (method === "GET" && isEmployeesPath(normalizedPath)) {
      return listEmployees();
    }

    if (method === "POST" && isEmployeesPath(normalizedPath)) {
      return saveEmployee(event);
    }

    if (method === "PATCH" && isClaimStatusPath(normalizedPath)) {
      return updateClaimStatus(event);
    }

    return json(404, {
      ok: false,
      reason: "Route not found",
      method,
      originalPath,
      normalizedPath,
      strippedPath,
    });
  } catch (error) {
    console.error("Claims Lambda error", error);

    return json(500, {
      ok: false,
      reason: "Internal server error",
    });
  }
};