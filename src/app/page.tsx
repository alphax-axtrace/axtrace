/* ======================================================================
   app/page.tsx
   --------------------------------------------------------------
   ROOT ENTRY PAGE FOR AXTRACE PORTAL

   This file determines the initial UI mode for the portal before
   rendering PortalRoot.

   The mode controls whether the UI starts in:

      operational  → Workspace / dashboard-style execution
      conversation → Classic chat interface

   The value is derived from query parameters so that:
   - investor demos
   - legacy links
   - bookmarked URLs

   can control the UI mode without client-side state.

   ======================================================================

   Next.js 16 Notes
   ----------------------------------------------------------------------
   searchParams may now be a Promise in Server Components.
   Therefore we ALWAYS await it before using it.
   This prevents runtime hydration mismatches.

   ======================================================================

   Guarantees
   ----------------------------------------------------------------------
   ✅ SSR safe
   ✅ No hydration mismatch
   ✅ No client-only hooks at this level
   ✅ Strict TypeScript (no any)
   ✅ Backwards compatible with legacy URLs

   ======================================================================

   Supported URL parameters
   ----------------------------------------------------------------------
   ?mode=operational
   ?mode=conversation
   ?mode=conversational  (legacy support)
   ?ui=classic           (legacy support → maps to conversation)

   ======================================================================

   Default behaviour
   ----------------------------------------------------------------------
   If no parameters are present:
      mode = "operational"

   ======================================================================

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-04
   - ✅ Make Suspense fallback visible in local/staging to avoid "white screen"
     confusion when PortalRoot is still loading or throws during hydration.
   - No behavioral changes to mode normalization.
   ====================================================================== */

import { Suspense } from "react";
import PortalRoot from "@/components/portal/PortalRoot";
import { getSessionUser } from "@/lib/auth/getSessionUser";

/* =========================================================
   Types
   ========================================================= */

/**
 * Query parameters accepted by this page.
 *
 * Example:
 *   /?mode=operational
 *   /?mode=conversation
 *   /?ui=classic
 */
type Params = Record<string, string | string[] | undefined> & {
  ui?: string;
  mode?: string;
};

/**
 * Next.js 16 allows searchParams to be either:
 * - a resolved object
 * - a Promise resolving to that object
 *
 * This utility type ensures we can safely await it.
 */
type MaybePromise<T> = T | Promise<T>;

/**
 * Canonical UI modes used by the platform.
 *
 * IMPORTANT
 * ---------------------------------------------------------
 * These are the ONLY valid modes inside the application.
 * Any legacy values should be normalized to these.
 */
export type InitialMode = "operational" | "conversation";

/* =========================================================
   Mode Resolver
   ========================================================= */

/**
 * Converts query parameters into the canonical InitialMode.
 *
 * This function normalizes all legacy values so that
 * the rest of the application only deals with:
 *
 *    "operational"
 *    "conversation"
 *
 * This prevents UI inconsistencies.
 */
function toInitialMode(p?: Params): InitialMode {
  const mode = (p?.mode || "").toLowerCase().trim();

  // Primary supported values
  if (mode === "operational") return "operational";

  // Accept legacy conversational spelling
  if (mode === "conversation" || mode === "conversational") {
    return "conversation";
  }

  // Legacy support: ui=classic historically meant chat mode
  const ui = (p?.ui || "").toLowerCase().trim();
  if (ui === "classic") return "conversation";

  // Default mode
  return "operational";
}

/* =========================================================
   Page
   ========================================================= */

export default async function Page({
  searchParams,
}: {
  searchParams: MaybePromise<Params>;
}) {
  // Next.js 16: searchParams may be a Promise. Always await it.
  const params = await searchParams;

  // Resolve canonical UI mode
  const initialMode: InitialMode = toInitialMode(params);

  // Read authenticated session (RBAC MVP1)
  const sessionUser = await getSessionUser();
  /**
   * Suspense boundary
   *
   * IMPORTANT
   * ---------------------------------------------------------
   * Previously the fallback was an empty div which can appear
   * as a "white screen" if PortalRoot is still loading or if
   * a client-side error occurs during hydration.
   *
   * Making fallback visible helps debugging while preserving SSR safety.
   */
  return (
    <Suspense
      fallback={
        <div className="h-[100dvh] w-full flex items-center justify-center text-sm opacity-70">
          Loading AxTrace…
        </div>
      }
    >
      <PortalRoot
        initialMode={initialMode}
        searchParams={params}
        currentTenantId={sessionUser?.tenantId ?? null}
        currentUserRole={sessionUser?.role ?? null}
      />
    </Suspense>
  );
}
