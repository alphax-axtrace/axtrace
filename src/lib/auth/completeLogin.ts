/* ======================================================================
   src/lib/auth/completeLogin.ts

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-20
   FIX: ignore generic shared-portal tenant values during redirect completion

   Problem
   -------
   Shared portal login may initially carry generic tenant-like values such as:
   - shared
   - public
   - common
   - default
   - root

   These are UI/context placeholders, not real provisioned tenant IDs.

   If redirect completion uses one of these values, the app may:
   - redirect with ?tenant=shared
   - render incorrect tenant chrome
   - confuse downstream page state after a successful local login

   Solution
   --------
   - add generic tenant sanitizer
   - ignore placeholder tenant values in all fallback inputs
   - preserve real tenant resolution priority:
       1) hostTenantId
       2) bootstrapTenantId
       3) queryTenantId
       4) tenant inside `next`

   Result
   ------
   Shared-host local login now prefers the real tenant returned by bootstrap
   and avoids polluting the redirect URL with generic placeholders.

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
  return String(value || "")
    .trim()
    .toLowerCase();
}

function isGenericTenantValue(value?: string | null): boolean {
  const normalized = normalizeTenant(value);
  return (
    normalized === "" ||
    normalized === "shared" ||
    normalized === "public" ||
    normalized === "common" ||
    normalized === "default" ||
    normalized === "root"
  );
}

function sanitizeTenant(value?: string | null): string {
  const normalized = normalizeTenant(value);
  return isGenericTenantValue(normalized) ? "" : normalized;
}

function deriveTenantFromNext(next: string): string {
  try {
    const nextUrl = new URL(next || "/", window.location.origin);
    return sanitizeTenant(nextUrl.searchParams.get("tenant"));
  } catch {
    return "";
  }
}

export function completeLogin(input: CompleteLoginInput): string {
  const target = new URL(input.next || "/", window.location.origin);

  const finalTenantId =
    sanitizeTenant(input.hostTenantId) ||
    sanitizeTenant(input.bootstrapTenantId) ||
    sanitizeTenant(input.queryTenantId) ||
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

  if (!target.searchParams.get("mode")) {
    target.searchParams.set("mode", "operational");
  }

  if (!target.searchParams.get("app")) {
    target.searchParams.set("app", "scheduler");
  }

  return target.toString();
}
