/* ======================================================================
   src/lib/auth/fetchGatewayUserProfile.ts

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-17
   REFACTOR: derive gateway user profile from bootstrap response

   Problem
   -------
   Staging auth gateway currently exposes bootstrap and returns `userProfile`
   via the bootstrap response. The local helper must normalize that payload
   into the shared authTypes.UserProfile contract.

   Solution
   --------
   - reuse fetchGatewayBootstrap()
   - safely normalize nullable fields
   - align returned object to authTypes.UserProfile
   - avoid unsupported fields such as role/status on the returned object

   ----------------------------------------------------------------------

   2026-03-17
   FIX: align returned shape to authTypes.UserProfile

   authTypes.UserProfile requires:
   - userId
   and optionally supports:
   - email
   - displayName
   - tenantId
   - roles
   - permissions
   - modules

   ====================================================================== */

import { fetchGatewayBootstrap } from "./fetchGatewayBootstrap";
import type { GatewayBootstrapResponse, UserProfile } from "./authTypes";

function normalizeString(value: unknown): string {
  return String(value || "").trim();
}

export async function fetchGatewayUserProfile(
  accessToken: string
): Promise<UserProfile | null> {
  try {
    const data = (await fetchGatewayBootstrap(
      accessToken
    )) as GatewayBootstrapResponse;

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
          .filter((value) => Boolean(value))
      : [];

    const permissions = Array.isArray(profile.permissions)
      ? profile.permissions
          .map((value) => normalizeString(value))
          .filter((value) => Boolean(value))
      : [];

    const modules = Array.isArray(profile.modules)
      ? profile.modules
          .map((value) => normalizeString(value))
          .filter((value) => Boolean(value))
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
    console.error("[fetchGatewayUserProfile] bootstrap fetch failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}