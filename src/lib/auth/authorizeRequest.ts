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

   ====================================================================== */

import { resolveRequestContext, type ResolvedRequestContext } from "./resolveRequestContext";
import { getUserProfile, type UserProfile } from "./getUserProfile";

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

/**
 * Authorization rules:
 *
 * 1) Public tenant host (requireLogin=false) may proceed anonymously
 * 2) Private tenant host (requireLogin=true) must have session user
 * 3) If session user exists, user must be provisioned in AXTRACE_USERS
 * 4) Provisioned user must be active
 * 5) If host pins tenant, user profile tenant must match pinned tenant
 */

export async function authorizeRequest(
  req?: Request
): Promise<AuthorizationDecision> {
  const context = await resolveRequestContext(req);

  /* =========================================================
     Public tenant access
     ---------------------------------------------------------
     If host does NOT require login (demo/public tenant),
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
    context.host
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

  if (profile.status !== "active") {
    return {
      ok: false,
      reason: "user_inactive",
      resolvedTenantId: context.resolvedTenantId,
      role: profile.role,
      userProfile: profile,
      context,
    };
  }

  if (context.hostTenantId && profile.tenantId !== context.hostTenantId) {
    return {
      ok: false,
      reason: "tenant_mismatch",
      resolvedTenantId: context.hostTenantId,
      role: profile.role,
      userProfile: profile,
      context,
    };
  }

  return {
    ok: true,
    reason: "allowed",
    resolvedTenantId:
      context.hostTenantId ||
      profile.tenantId ||
      context.resolvedTenantId,
    role: profile.role,
    userProfile: profile,
    context,
  };
}