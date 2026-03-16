import {
  ScanCommand,
  PutCommand,
  UpdateCommand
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
      "Access-Control-Allow-Headers": "Content-Type",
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
  return event.rawPath || event.path || "";
}

function getMethod(event: LambdaEvent): string {
  return event.requestContext?.http?.method || event.httpMethod || "GET";
}

function extractClaimId(path: string): string {
  const match = path.match(/^\/claims\/([^/]+)\/status$/);
  return match ? match[1] : "";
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

  const result = await db.send(
    new ScanCommand({
      TableName: table,
    })
  );

  const items = (result.Items || []) as ClaimItem[];

  const formatted = items.map((i) => ({
    claimId: i.id,
    employee: "",
    status: i.status,
    submitted: i.submittedAtLocalIso,
    category: i.categoryLabel,
    description: "",
    amount: "",
    client: i.clientName,
  }));

  return json(200, {
    ok: true,
    summary: buildSummary(items),
    items: formatted,
  });
}

async function listEmployees(): Promise<LambdaResponse> {
  const table = process.env.EMPLOYEE_TABLE;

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

  const body = parseBody<EmployeeItem>(event);

  const item: EmployeeItem = {
    phone: body.phone,
    employeeId: body.employeeId,
    employeeName: body.employeeName,
    active: body.active ?? true,
  };

  await db.send(
    new PutCommand({
      TableName: table,
      Item: item,
    })
  );

  return json(200, { ok: true, item });
}

async function updateClaimStatus(event: LambdaEvent): Promise<LambdaResponse> {
  const table = process.env.CLAIMS_TABLE;

  const path = getPath(event);
  const claimId = extractClaimId(path);

  const body = parseBody<{ status: string }>(event);

  const status = body.status;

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
    const path = getPath(event);

    if (method === "OPTIONS") {
      return json(200, { ok: true });
    }

    if (method === "GET" && path === "/claims") {
      return listClaims();
    }

    if (method === "GET" && path === "/employees") {
      return listEmployees();
    }

    if (method === "POST" && path === "/employees") {
      return saveEmployee(event);
    }

    if (method === "PATCH" && path.startsWith("/claims/")) {
      return updateClaimStatus(event);
    }

    return json(404, {
      ok: false,
      reason: "Route not found",
    });
  } catch (error) {
    console.error("Claims Lambda error", error);

    return json(500, {
      ok: false,
      reason: "Internal server error",
    });
  }
};