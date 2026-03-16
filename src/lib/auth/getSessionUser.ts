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

   No behavioral change for:
   - `demo-microsoft-session` legacy support
   - existing `ax_session` cookie name
   - existing SessionUser return contract

   ====================================================================== */

import { cookies } from "next/headers";

export type SessionUser = {
  userId: string;
  email: string;
  tenantId: string;
  role: string;
  status: string;
};

type DemoSessionPayload = {
  userId?: string;
  email?: string;
  tenantId?: string;
  role?: string;
  status?: string;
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
 * - stays cookie-only
 * - does not call AWS SDK
 * - remains safe for staging login bootstrap before API Gateway migration
 *
 * Later:
 * - Replace with Cognito / Entra verified session flow
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("ax_session")?.value;

  if (!token) {
    return null;
  }

  // Legacy demo token support
  if (token === "demo-microsoft-session") {
    return {
      userId: "danny@alphaxtec.com",
      email: "danny@alphaxtec.com",
      tenantId: "alphaxtec",
      role: "admin",
      status: "active",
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

  if (!userId || !email || !tenantId) {
    return null;
  }

  return {
    userId,
    email,
    tenantId,
    role,
    status,
  };
}