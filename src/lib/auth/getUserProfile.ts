/* ======================================================================
   src/lib/auth/getUserProfile.ts

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-17
   REFACTOR: prefer auth gateway profile lookup when enabled

   Problem
   -------
   Direct DynamoDB lookup from the app server can fail or drift from the
   new auth architecture, especially in staging where login/bootstrap is
   already moving through API Gateway.

   It can also read the wrong table if staging env variables are not set
   correctly.

   Solution
   --------
   - prefer gateway-backed profile lookup when gateway auth is enabled
   - fall back to direct DynamoDB lookup for legacy compatibility
   - preserve existing return contract

   Compatibility
   -------------
   - existing callers unchanged except optional hostname passthrough
   - legacy direct-DynamoDB path retained as fallback

   ----------------------------------------------------------------------

   2026-03-17
   FIX: normalize gateway user profile shape safely

   Problem
   -------
   Gateway profile payload may not match the local UserProfile contract
   exactly. In particular:
   - email may be optional
   - role may be absent while roles[] exists
   - status may be absent

   Solution
   --------
   Added safe gateway-profile normalization that:
   - uses fallback email when gateway email is missing
   - derives role from role or roles[0]
   - defaults status to "active" for authenticated gateway users
   - preserves local UserProfile shape

   ====================================================================== */

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand } from "@aws-sdk/lib-dynamodb";
import { isGatewayAuthEnabled } from "./isGatewayAuthEnabled";
import { fetchGatewayUserProfile } from "./fetchGatewayUserProfile";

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

type GatewayUserProfileLike = {
  email?: string | null;
  tenantId?: string | null;
  role?: string | null;
  roles?: string[] | null;
  status?: string | null;
};

const REGION =
  process.env.AWS_REGION || process.env.AX_AWS_REGION || "ap-southeast-1";

const TABLE_NAME = (
  process.env.AXTRACE_USERS_TABLE || "AXTRACE_USERS"
).trim();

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

function normalizeGatewayUserProfile(
  profile: GatewayUserProfileLike | null,
  fallbackEmail: string
): UserProfile | null {
  if (!profile) return null;

  const email = normalizeEmail(profile.email ?? fallbackEmail);
  if (!email) return null;

  const tenantId = String(profile.tenantId || "").trim().toLowerCase();
  if (!tenantId) return null;

  const firstRole =
    Array.isArray(profile.roles) && profile.roles.length > 0
      ? String(profile.roles[0] || "").trim().toLowerCase()
      : "";

  const role =
    String(profile.role || "").trim().toLowerCase() || firstRole || "viewer";

  const status =
    String(profile.status || "").trim().toLowerCase() || "active";

  return {
    email,
    tenantId,
    role,
    status,
  };
}

async function getUserProfileDirect(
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

export async function getUserProfile(
  email: string,
  hostname?: string | null
): Promise<UserProfile | null> {
  const normalized = normalizeEmail(email);
  if (!normalized) return null;

  if (await isGatewayAuthEnabled(hostname)) {
    try {
      const gatewayProfile = (await fetchGatewayUserProfile(
        normalized
      )) as GatewayUserProfileLike | null;

      const normalizedGatewayProfile = normalizeGatewayUserProfile(
        gatewayProfile,
        normalized
      );

      if (normalizedGatewayProfile) {
        return normalizedGatewayProfile;
      }
    } catch (error: unknown) {
      console.error("[getUserProfile] gateway lookup failed, falling back", {
        email: normalized,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return getUserProfileDirect(normalized);
}