/* ======================================================================
   src/lib/auth/fetchGatewayUserProfile.ts

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-17
   FIX: support email + host passthrough to gateway bootstrap

   Problem
   -------
   Gateway bootstrap now requires:
     - email
     - host

   But this function only accepted:

     fetchGatewayUserProfile(accessToken)

   causing:
     Expected 1 arguments, but got 2

   Solution
   --------
   - extend function signature to accept options
   - pass email + host into fetchGatewayBootstrap()

   Result
   ------
   Gateway now receives:
     email + host → can query AXTRACE_USERS_TABLE correctly

   ====================================================================== */

import { fetchGatewayBootstrap } from "./fetchGatewayBootstrap";
import type { GatewayBootstrapResponse, UserProfile } from "./authTypes";

export type FetchGatewayUserProfileOptions = {
  email?: string | null;
  host?: string | null;
  provider?: "local" | "cognito" | "entra" | null;
};

function normalizeString(value: unknown): string {
  return String(value || "").trim();
}

export async function fetchGatewayUserProfile(
  accessToken: string,
  options?: FetchGatewayUserProfileOptions
): Promise<UserProfile | null> {
  try {
const data = (await fetchGatewayBootstrap(accessToken, {
  email: options?.email ?? null,
  host: options?.host ?? null,
  provider: options?.provider ?? "local",
})) as GatewayBootstrapResponse;

    const profile = data.userProfile;

    if (!profile) {
      console.warn("[fetchGatewayUserProfile] missing userProfile in response");
      return null;
    }

    const email = normalizeString(profile.email).toLowerCase() || null;

    const userId =
      normalizeString(profile.userId) ||
      normalizeString(profile.email).toLowerCase();

    const displayName = normalizeString(profile.displayName) || null;

    const tenantId = normalizeString(profile.tenantId).toLowerCase() || null;

    const roles = Array.isArray(profile.roles)
      ? profile.roles
          .map((value) => normalizeString(value).toLowerCase())
          .filter(Boolean)
      : [];

    const permissions = Array.isArray(profile.permissions)
      ? profile.permissions
          .map((value) => normalizeString(value))
          .filter(Boolean)
      : [];

    const modules = Array.isArray(profile.modules)
      ? profile.modules
          .map((value) => normalizeString(value))
          .filter(Boolean)
      : [];

    if (!userId) {
      console.warn("[fetchGatewayUserProfile] invalid userProfile payload", {
        email,
        tenantId,
      });
      return null;
    }

    return {
      userId,
      email,
      displayName,
      tenantId,
      roles,
      permissions,
      modules,
    };
  } catch (error: unknown) {
    console.log("[fetchGatewayUserProfile] bootstrap fetch failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}