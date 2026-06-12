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

function resolveCookieActor(req: NextRequest): string {
  const axEmail = normalize(req.cookies.get("ax_email")?.value);
  if (axEmail) return axEmail;

  const axUserId = normalize(req.cookies.get("ax_user_id")?.value);
  if (axUserId) return axUserId;

  const axUser = normalize(req.cookies.get("ax_user")?.value);
  if (axUser) return axUser;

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
    body.action === "list_by_worker_date"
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

    const isDemoRead = tenant === "demo" && isReadOnlyAction(body.action);

    const actor =
      contextActor ||
      cookieActor ||
      devActor ||
      (isSchedulerRuntimeRead(body) || isDemoRead ? RUNTIME_READ_ACTOR : "");

    console.log("[ax-cru/run] tenant + actor resolution", {
      tenant,
      tenantSource: cruTenantContext.source,
      tenantDebug: cruTenantContext.debug,
      contextTenant: context.resolvedTenantId,
      hasSessionUser: Boolean(context.sessionUser),
      sessionEmail: context.sessionUser?.email ?? null,
      contextActor: contextActor || null,
      cookieActor: cookieActor || null,
      devActor: devActor || null,
      fallbackActorUsed:
        !contextActor && !cookieActor && !devActor && Boolean(actor),
      action: body.action,
      isDemoRead,
      isSchedulerRuntimeRead: isSchedulerRuntimeRead(body),
      cookieAxEmail: req.cookies.get("ax_email")?.value ?? null,
      cookieAxUser: req.cookies.get("ax_user")?.value ?? null,
      cookieAxUserId: req.cookies.get("ax_user_id")?.value ?? null,
      cookieAxTenant: req.cookies.get("ax_tenant")?.value ?? null,
      cookieDevTenant: req.cookies.get("ax_dev_tenant")?.value ?? null,
      cookieDevHost: req.cookies.get("ax_dev_host")?.value ?? null,
    });

    if (!actor) {
      return NextResponse.json(
        {
          ok: false,
          error: "Authenticated user is required for Ax CRU request.",
        },
        { status: 401 },
      );
    }
    console.log("[ax-cru/run] final body before CRU", {
      tenant,
      actor,
      agent: body.agent,
      entity: body.entity,
      action: body.action,
      payload: body.payload,
    });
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
