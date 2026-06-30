/* ======================================================================
   src/lib/auth/authorizeRequest.ts
   ----------------------------------------------------------------------

   CHANGELOG

   2026-03-09
   ----------------------------------------------------------------------
   FIX: Public tenant access (demo) incorrectly blocked by provisioning

   Problem
   -------
   Previously the authorization flow required a provisioned user
   whenever a session cookie existed.

   This caused the following issue:

       demo.axtrace.ai
       requireLogin = false
       session cookie exists
       user not in AXTRACE_USERS
       → user_not_provisioned

   Demo tenants should allow anonymous or unprovisioned users.

   Solution
   --------
   Introduced early return rule:

       if (!context.requireLogin) → allow

   This allows:
       • demo.axtrace.ai
       • staging-demo.axtrace.ai
       • shared portals

   to work without provisioning.

   ----------------------------------------------------------------------

   Behavior Matrix
   ----------------------------------------------------------------------

   Tenant Type      requireLogin     Provisioning Required
   -------------------------------------------------------
   demo             false            NO
   alphaxtec        true             YES
   infinix          true             YES
   shared portal    false            NO

   ----------------------------------------------------------------------

   No behavior change for:
   - Microsoft login tenants
   - Provisioned enterprise users
   - Tenant mismatch protection

   ----------------------------------------------------------------------

   2026-03-17
   FIX: align authorization with shared authTypes.UserProfile contract

   Problem
   -------
   Authorization logic previously imported UserProfile from getUserProfile.ts
   and expected legacy fields:

       role
       status

   But gateway-first auth now uses the shared authTypes.UserProfile shape:

       userId
       email?
       displayName?
       tenantId?
       roles?
       permissions?
       modules?

   This caused TypeScript errors and contract drift.

   Solution
   --------
   - import UserProfile from ./authTypes
   - derive role from roles[0] safely
   - treat provisioned profile as active in the gateway-first path
   - keep tenant mismatch protection
   - preserve existing AuthorizationDecision shape

   ====================================================================== */

import {
  resolveRequestContext,
  type ResolvedRequestContext,
} from "./resolveRequestContext";
import { getUserProfile } from "./getUserProfile";
import type { UserProfile } from "./authTypes";

export type AuthorizationDecision =
  | {
      ok: true;
      reason: "allowed";
      resolvedTenantId: string | null;
      role: string | null;
      userProfile: UserProfile | null;
      context: ResolvedRequestContext;
    }
  | {
      ok: false;
      reason:
        | "login_required"
        | "user_not_provisioned"
        | "user_inactive"
        | "tenant_mismatch";
      resolvedTenantId: string | null;
      role: string | null;
      userProfile: UserProfile | null;
      context: ResolvedRequestContext;
    };

function firstRole(profile: UserProfile | null): string | null {
  if (!profile || !Array.isArray(profile.roles) || profile.roles.length === 0) {
    return null;
  }

  const role = String(profile.roles[0] || "")
    .trim()
    .toLowerCase();
  return role || null;
}

/**
 * Authorization rules:
 *
 * 1) Public tenant host (requireLogin=false) may proceed anonymously
 * 2) Private tenant host (requireLogin=true) must have session user
 * 3) If session user exists, user must be provisioned
 * 4) If host pins tenant, user profile tenant must match pinned tenant
 *
 * NOTE
 * ----
 * In the current gateway-first MVP path, a returned profile is treated as
 * provisioned + active. Legacy inactive-state handling is retained in the
 * decision union for compatibility, but is not enforced unless status is
 * reintroduced into the shared auth profile contract later.
 */
export async function authorizeRequest(
  input?:
    | Request
    | {
        req?: Request;
        searchParams?:
          | Record<string, string | string[] | undefined>
          | URLSearchParams
          | null;
      },
): Promise<AuthorizationDecision> {
  const context = await resolveRequestContext(input);

  /* =========================================================
     Public tenant access
     ---------------------------------------------------------
     If host does NOT require login (demo/public/shared portal),
     allow access even if the user is not provisioned.
  ========================================================= */

  if (!context.requireLogin) {
    return {
      ok: true,
      reason: "allowed",
      resolvedTenantId: context.resolvedTenantId,
      role: context.sessionUser ? "user" : null,
      userProfile: null,
      context,
    };
  }

  // Any route that requires an authenticated session but has no user
  if (!context.sessionUser) {
    return {
      ok: false,
      reason: "login_required",
      resolvedTenantId: context.resolvedTenantId,
      role: null,
      userProfile: null,
      context,
    };
  }

  const profile = await getUserProfile(
    context.sessionUser.email,
    context.sessionUser.provider,
  );

  if (!profile) {
    return {
      ok: false,
      reason: "user_not_provisioned",
      resolvedTenantId: context.resolvedTenantId,
      role: null,
      userProfile: null,
      context,
    };
  }

  if (
    context.hostTenantId &&
    context.sharedPortal !== true &&
    profile.tenantId !== context.hostTenantId
  ) {
    return {
      ok: false,
      reason: "tenant_mismatch",
      resolvedTenantId: context.hostTenantId,
      role: firstRole(profile),
      userProfile: profile,
      context,
    };
  }

  return {
    ok: true,
    reason: "allowed",
    resolvedTenantId:
      context.sharedPortal === true
        ? profile.tenantId || context.resolvedTenantId
        : context.hostTenantId || profile.tenantId || context.resolvedTenantId,
    role: firstRole(profile),
    userProfile: profile,
    context,
  };
}
