/* ======================================================================
   src/lib/auth/getSessionUser.ts

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-16
   ADD: explicit staging-safe cookie session reader

   Problem
   -------
   During staging login migration, request bootstrap must avoid unnecessary
   AWS credential dependencies. Session resolution should therefore rely on
   local cookie parsing only, especially before API Gateway / Lambda auth
   bootstrap is fully wired.

   Solution
   --------
   Keep `getSessionUser()` as a simple cookie-based session reader with:

   - legacy plain-token support
   - JSON session payload support
   - strict null-safe parsing
   - additive comments clarifying MVP behavior

   This avoids introducing AWS SDK dependencies in session resolution.

   ----------------------------------------------------------------------

   2026-03-16
   FIX: normalize parsed session values safely

   Improvements
   ------------
   - lower-case normalized email
   - lower-case normalized tenantId
   - default role to `viewer`
   - default status to `active`
   - reject incomplete payloads consistently

   ----------------------------------------------------------------------

   2026-03-17
   FIX: allow temporary blank tenantId during shared portal login

   Problem
   -------
   Shared portal login (app.axtrace.ai / staging-app.axtrace.ai) may
   authenticate a user before the tenant is resolved.

   The session cookie may temporarily contain:

       tenantId: ""

   The previous validation rejected this session, causing the app to
   redirect back to /login immediately.

   Solution
   --------
   Session is now considered valid when:

       - userId exists
       - email exists

   tenantId may temporarily be blank and will be resolved later by:

       1) host tenant
       2) auth bootstrap
       3) query tenant fallback

   Compatibility
   -------------
   - existing session cookie structure unchanged
   - demo session behavior unchanged
   - SessionUser return type unchanged

   ====================================================================== */

import { cookies } from "next/headers";

export type SessionUser = {
  userId: string;
  email: string;
  tenantId: string;
  role: string;
  status: string;
  provider: "local" | "cognito" | "entra";
};

type DemoSessionPayload = {
  userId?: string;
  email?: string;
  tenantId?: string;
  role?: string;
  status?: string;
  provider?: "local" | "cognito" | "entra";
};

function tryParseJson<T>(raw: string): T | null {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/**
 * MVP session reader
 *
 * Current behavior:
 * - Reads `ax_session` cookie
 * - Supports either:
 *   1) legacy plain string token: "demo-microsoft-session"
 *   2) JSON payload string
 *
 * Current design intent:
 * - cookie-only session resolution
 * - no AWS SDK usage
 * - safe for staging login migration
 *
 * Later:
 * - Replace with Cognito / Entra verified session
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("ax_session")?.value;

  if (!token) {
    return null;
  }

  // Legacy demo token support (UPDATED)
if (token === "demo-microsoft-session") {
  return {
    userId: "demo@axtrace.ai",
    email: "demo@axtrace.ai",
    tenantId: "demo",
    role: "admin",
    status: "active",
    provider: "local",
  };
}

  // JSON session payload support
  const parsed = tryParseJson<DemoSessionPayload>(token);
  if (!parsed) {
    return null;
  }

  const email = String(parsed.email || "").trim().toLowerCase();
  const userId = String(parsed.userId || email).trim();
  const tenantId = String(parsed.tenantId || "").trim().toLowerCase();
  const role = String(parsed.role || "").trim() || "viewer";
  const status = String(parsed.status || "").trim() || "active";
const provider =
  parsed.provider === "cognito" || parsed.provider === "entra"
    ? parsed.provider
    : "local";

  /*
    IMPORTANT:
    tenantId may temporarily be blank for shared portal login.
    We only require userId and email to consider the session valid.
  */

  if (!userId || !email) {
    return null;
  }

return {
  userId,
  email,
  tenantId,
  role,
  status,
  provider,
};
}