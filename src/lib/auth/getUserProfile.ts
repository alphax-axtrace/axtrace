/* ======================================================================
   src/lib/auth/getUserProfile.ts

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-17
   BREAKING CHANGE: remove DynamoDB fallback, enforce gateway-first auth

   Problem
   -------
   Previous implementation attempted:

       1) Gateway lookup
       2) Fallback to direct DynamoDB

   This caused:
       - credential errors in Amplify SSR
       - inconsistent auth behavior
       - masking of gateway issues

   Solution
   --------
   - remove DynamoDB fallback completely
   - fail fast if gateway fails
   - enforce single source of truth (API Gateway)

   ----------------------------------------------------------------------

   2026-03-17
   FIX: pass email and host to gateway bootstrap

   Problem
   -------
   Gateway bootstrap now expects:
     - email
     - host

   Without these values, bootstrap cannot resolve the user deterministically
   from AXTRACE_USERS_TABLE.

   Solution
   --------
   - normalize email
   - resolve host from browser hostname or env fallback
   - pass both into fetchGatewayUserProfile()

   ----------------------------------------------------------------------

   2026-03-17
   FIX: restore named export getUserProfile

   Problem
   -------
   Importers use:

     import { getUserProfile } from "./getUserProfile";

   but the module did not export a matching named member.

   Solution
   --------
   - explicitly export named function getUserProfile

   ====================================================================== */

import { fetchGatewayUserProfile } from "./fetchGatewayUserProfile";
import type { UserProfile } from "./authTypes";

function normalizeEmail(email: string): string {
  return String(email || "").trim().toLowerCase();
}

function resolveHost(): string | null {
  try {
    if (typeof window !== "undefined") {
      return window.location.hostname || null;
    }

    return process.env.NEXT_PUBLIC_APP_HOST || null;
  } catch {
    return process.env.NEXT_PUBLIC_APP_HOST || null;
  }
}

export async function getUserProfile(
  email: string,
  provider: "local" | "cognito" | "entra"
): Promise<UserProfile | null> {
  const normalized = normalizeEmail(email);

  if (!normalized) {
    return null;
  }

  const host = resolveHost();

  try {
const profile = await fetchGatewayUserProfile(normalized, {
  email: normalized,
  host,
  provider,
});

    if (!profile) {
      console.warn("[getUserProfile] gateway returned null profile", {
        email: normalized,
        host,
      });
      return null;
    }

    return profile;
  } catch (error: unknown) {
    console.log("[getUserProfile] gateway lookup failed", {
      email: normalized,
      host,
      error: error instanceof Error ? error.message : String(error),
    });

    return null;
  }
}