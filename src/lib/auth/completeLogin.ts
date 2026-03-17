/* ======================================================================
   src/lib/auth/completeLogin.ts

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-17
   ADD: initial login completion helper

   Purpose
   -------
   Complete login after initial provider sign-in succeeds.

   MVP behavior:
   - finalize tenant with fallback order
   - build redirect target

   Resolution order:
   1) hostTenantId
   2) login/bootstrap tenantId
   3) query/next tenant

   ----------------------------------------------------------------------

   2026-03-17
   FIX: normalize tenant fallback more safely for shared portal login

   Problem
   -------
   Shared portal login may not know tenant during the initial login POST.
   In some cases, tenant is only available in:
   - bootstrap/login response
   - the `next` URL query string
   - explicit query fallback

   If redirect target is built without tenant, the app may still load the
   correct data later but UI chrome can continue to display "multi".

   Solution
   --------
   - Added safe tenant normalization helper
   - Added tenant extraction from `next`
   - Preserved fallback priority:
       1) hostTenantId
       2) bootstrapTenantId
       3) queryTenantId
       4) tenant inside `next`

   Compatibility
   -------------
   - Existing function signature remains backward compatible
   - Existing redirect behavior remains unchanged
   - Existing callers do not need to change

   ====================================================================== */

export type CompleteLoginInput = {
  next: string;
  devHost?: string | null;
  hostTenantId?: string | null;
  queryTenantId?: string | null;
  bootstrapTenantId?: string | null;
};

function normalizeTenant(value?: string | null): string {
  return String(value || "").trim().toLowerCase();
}

function deriveTenantFromNext(next: string): string {
  try {
    const nextUrl = new URL(next || "/", window.location.origin);
    return normalizeTenant(nextUrl.searchParams.get("tenant"));
  } catch {
    return "";
  }
}

export function completeLogin(input: CompleteLoginInput): string {
  const target = new URL(input.next || "/", window.location.origin);

  const finalTenantId =
    normalizeTenant(input.hostTenantId) ||
    normalizeTenant(input.bootstrapTenantId) ||
    normalizeTenant(input.queryTenantId) ||
    deriveTenantFromNext(input.next) ||
    "";

  if (input.devHost && input.devHost.trim()) {
    target.searchParams.set("dev_host", input.devHost.trim());
  }

  if (finalTenantId) {
    target.searchParams.set("tenant", finalTenantId);
  } else {
    target.searchParams.delete("tenant");
  }

  target.searchParams.set("mode", "operational");
  target.searchParams.set("app", "scheduler");

  return target.toString();
}