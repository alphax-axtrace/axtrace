import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand } from "@aws-sdk/lib-dynamodb";

export type UserProfile = {
  email: string;
  tenantId: string;
  role: string;
  status: string;
};

type AxTraceUserItem = {
  pk?: string;
  sk?: string;
  email?: string;
  tenantId?: string;
  role?: string;
  status?: string;
};

const REGION = process.env.AWS_REGION || "ap-southeast-1";
const TABLE_NAME = (process.env.AXTRACE_USERS_TABLE || "AXTRACE_USERS").trim();

const ddb = DynamoDBDocumentClient.from(
  new DynamoDBClient({ region: REGION })
);

function normalizeEmail(email: string): string {
  return (email || "").trim().toLowerCase();
}

function normalizeUserProfile(item: AxTraceUserItem): UserProfile | null {
  const email = normalizeEmail(String(item.email || ""));
  if (!email) return null;

  const tenantId = String(item.tenantId || "").trim().toLowerCase();
  if (!tenantId) return null;

  return {
    email,
    tenantId,
    role: String(item.role || "").trim().toLowerCase() || "viewer",
    status: String(item.status || "").trim().toLowerCase() || "inactive",
  };
}

export async function getUserProfile(
  email: string
): Promise<UserProfile | null> {
  const normalized = normalizeEmail(email);
  if (!normalized) return null;

  const pk = `USER#${normalized}`;
  const sk = "PROFILE";

  try {
    const resp = await ddb.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: {
          pk,
          sk,
        },
      })
    );

    if (!resp.Item) {
      return null;
    }

    return normalizeUserProfile(resp.Item as AxTraceUserItem);
  } catch (error: unknown) {
    console.error("[getUserProfile] DynamoDB lookup failed", {
      table: TABLE_NAME,
      email: normalized,
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}