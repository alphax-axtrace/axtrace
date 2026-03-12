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
 * - Reads ax_session cookie
 * - Supports either:
 *   1) legacy plain string token: "demo-microsoft-session"
 *   2) JSON payload string
 *
 * Later:
 * - Replace with Cognito / Entra verified session
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("ax_session")?.value;

  if (!token) return null;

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
  if (!parsed) return null;

  const email = String(parsed.email || "").trim().toLowerCase();
  const userId = String(parsed.userId || email).trim();
  const tenantId = String(parsed.tenantId || "").trim().toLowerCase();
  const role = String(parsed.role || "").trim() || "viewer";
  const status = String(parsed.status || "").trim() || "active";

  if (!userId || !email || !tenantId) return null;

  return {
    userId,
    email,
    tenantId,
    role,
    status,
  };
}