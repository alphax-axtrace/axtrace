/* ======================================================================
   src/app/api/ax-cru/run/route.ts
   ====================================================================== */

import { NextRequest, NextResponse } from "next/server";

import { runAxCruAction } from "@/lib/axCru/runAxCruAction";
import {
  resolveCruTenantContext,
  type CruTenantContext,
} from "@/lib/axCru/resolveCruTenantContext";

import type { AxCruRunInput } from "@/lib/axCru/types";

export const runtime = "nodejs";

const DEV_FALLBACK_ACTOR =
  process.env.AX_CRU_DEV_ACTOR?.trim() || "danny.kwok@alphaxtec.com";

const RUNTIME_READ_ACTOR =
  process.env.AX_RUNTIME_READ_ACTOR?.trim() || "runtime_workspace";

const READ_ONLY_ACTIONS = new Set(["list", "get", "view", "search"]);

function normalize(value?: string | null): string {
  return String(value || "").trim();
}

function readJsonCookieValue(req: NextRequest, name: string): unknown {
  const raw = normalize(req.cookies.get(name)?.value);

  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(decodeURIComponent(raw)) as unknown;
  } catch {
    try {
      return JSON.parse(raw) as unknown;
    } catch {
      return null;
    }
  }
}

function readEmailFromJsonCookie(req: NextRequest, name: string): string {
  const value = readJsonCookieValue(req, name);

  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return "";
  }

  const candidate = value as {
    email?: unknown;
    userId?: unknown;
  };

  const email =
    typeof candidate.email === "string" ? candidate.email : "";

  if (email) {
    return normalize(email);
  }

  return typeof candidate.userId === "string"
    ? normalize(candidate.userId)
    : "";
}

function resolveCookieActor(req: NextRequest): string {
  const axEmail = normalize(req.cookies.get("ax_email")?.value);
  if (axEmail) return axEmail;

  const axUserId = normalize(req.cookies.get("ax_user_id")?.value);
  if (axUserId) return axUserId;

  const axUser = normalize(req.cookies.get("ax_user")?.value);
  if (axUser) return axUser;

  const axSessionActor = readEmailFromJsonCookie(req, "ax_session");
  if (axSessionActor) return axSessionActor;

  const axLangActor = readEmailFromJsonCookie(req, "ax_lang");
  if (axLangActor) return axLangActor;

  return "";
}

function resolveContextActor(
  context: CruTenantContext["requestContext"],
): string {
  return normalize(context.sessionUser?.email);
}

function resolveDevActor(req: NextRequest): string {
  const queryTenant = normalize(req.nextUrl.searchParams.get("tenant"));
  const queryDevHost = normalize(req.nextUrl.searchParams.get("dev_host"));

  const cookieDevTenant = normalize(req.cookies.get("ax_dev_tenant")?.value);
  const cookieDevHost = normalize(req.cookies.get("ax_dev_host")?.value);

  const isLocalhost =
    req.nextUrl.hostname === "localhost" ||
    req.nextUrl.hostname === "127.0.0.1";

  if (
    process.env.NODE_ENV !== "production" &&
    isLocalhost &&
    ((queryTenant && queryDevHost) || (cookieDevTenant && cookieDevHost))
  ) {
    return DEV_FALLBACK_ACTOR;
  }

  return "";
}

function isValidCruInput(value: unknown): value is AxCruRunInput {
  if (!value || typeof value !== "object") return false;

  const candidate = value as Partial<AxCruRunInput>;

  return (
    typeof candidate.agent === "string" &&
    candidate.agent.trim().length > 0 &&
    typeof candidate.entity === "string" &&
    candidate.entity.trim().length > 0 &&
    typeof candidate.action === "string" &&
    candidate.action.trim().length > 0
  );
}

function isReadOnlyAction(action: string): boolean {
  return READ_ONLY_ACTIONS.has(action.trim());
}

function isSchedulerRuntimeRead(body: AxCruRunInput): boolean {
  return (
    body.agent === "scheduler" &&
    body.entity === "runtime_assignment" &&
    (body.action === "list_by_worker_date" ||
      body.action === "list_by_date_range")
  );
}
function isSchedulerProjectionRead(body: AxCruRunInput): boolean {
  return (
    body.agent === "scheduler" &&
    body.entity === "schedule_projection" &&
    (body.action === "read_week" || body.action === "read_range")
  );
}
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as unknown;

    if (!isValidCruInput(body)) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Invalid Ax CRU request. agent, entity and action are required.",
        },
        { status: 400 },
      );
    }

    const cruTenantContext = await resolveCruTenantContext(req);

    const context = cruTenantContext.requestContext;
    const tenant = cruTenantContext.tenant;

    const contextActor = resolveContextActor(context);
    const cookieActor = resolveCookieActor(req);
    const devActor = resolveDevActor(req);
    console.log("[AX-CRU]", {
      tenant,
      contextActor,
      cookieActor,
      devActor,
      sessionUser: context.sessionUser,
      cookies: req.cookies.getAll().map((c) => c.name),
    });
    const isDemoRead = tenant === "demo" && isReadOnlyAction(body.action);

    const actor =
      contextActor ||
      cookieActor ||
      devActor ||
      (isSchedulerRuntimeRead(body) ||
        isSchedulerProjectionRead(body) ||
        isDemoRead
        ? RUNTIME_READ_ACTOR
        : "");

    console.log("[AX-CRU] resolved actor =", actor);
    if (!actor) {
      return NextResponse.json(
        {
          ok: false,
          error: "Authenticated user is required for Ax CRU request.",
        },
        { status: 401 },
      );
    }
    const result = await runAxCruAction({
      body,
      tenant,
      actor,
    });
    return NextResponse.json(result, {
      status: result.ok ? 200 : (result.status ?? 400),
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Ax CRU request failed",
      },
      { status: 500 },
    );
  }
}
