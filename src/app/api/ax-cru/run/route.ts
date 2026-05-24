/* ======================================================================
   src/app/api/ax-cru/run/route.ts
   ====================================================================== */

import { NextRequest, NextResponse } from "next/server";

import { runAxCruAction } from "@/lib/axCru/runAxCruAction";
import { resolveRequestContext } from "@/lib/auth/resolveRequestContext";

import type { AxCruRunInput } from "@/lib/axCru/types";

export const runtime = "nodejs";

const DEV_FALLBACK_ACTOR =
  process.env.AX_CRU_DEV_ACTOR?.trim() ||
  "danny.kwok@alphaxtec.com";

function normalize(value?: string | null): string {
  return String(value || "").trim();
}

function resolveTenant(req: NextRequest): string {
  const axTenant = normalize(req.cookies.get("ax_tenant")?.value);
  if (axTenant) return axTenant;

  const devTenant = normalize(req.cookies.get("ax_dev_tenant")?.value);
  if (devTenant) return devTenant;

  return "alphaxtec";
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
  context: Awaited<ReturnType<typeof resolveRequestContext>>,
): string {
  return normalize(context.sessionUser?.email);
}

function resolveDevActor(req: NextRequest): string {
  const devTenant = normalize(req.cookies.get("ax_dev_tenant")?.value);
  const devHost = normalize(req.cookies.get("ax_dev_host")?.value);

  const isLocalhost =
    req.nextUrl.hostname === "localhost" ||
    req.nextUrl.hostname === "127.0.0.1";

  if (
    process.env.NODE_ENV !== "production" &&
    isLocalhost &&
    devTenant &&
    devHost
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

    const context = await resolveRequestContext({ req });

const contextTenant =
  normalize(context.resolvedTenantId);

const tenant =
  contextTenant && contextTenant !== "demo"
    ? contextTenant
    : resolveTenant(req);

    const contextActor = resolveContextActor(context);
    const cookieActor = resolveCookieActor(req);
    const devActor = resolveDevActor(req);
const isSchedulerRuntimeRead =
  body.agent === "scheduler" &&
  body.entity === "runtime_assignment" &&
  body.action === "list_by_worker_date";

const runtimeReadActor =
  process.env.AX_RUNTIME_READ_ACTOR?.trim() ||
  "runtime_workspace";

const actor =
  contextActor ||
  cookieActor ||
  devActor ||
  (isSchedulerRuntimeRead ? runtimeReadActor : "");

    console.log("[ax-cru/run] actor resolution", {
      tenant,
      contextTenant: context.resolvedTenantId,
      hasSessionUser: Boolean(context.sessionUser),
      sessionEmail: context.sessionUser?.email ?? null,
      contextActor: contextActor || null,
      cookieActor: cookieActor || null,
      devActor: devActor || null,
      cookieAxEmail: req.cookies.get("ax_email")?.value ?? null,
      cookieAxUser: req.cookies.get("ax_user")?.value ?? null,
      cookieAxUserId: req.cookies.get("ax_user_id")?.value ?? null,
      cookieDevTenant: req.cookies.get("ax_dev_tenant")?.value ?? null,
      cookieDevHost: req.cookies.get("ax_dev_host")?.value ?? null,
    });

    if (!actor) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Authenticated user is required for Ax CRU request.",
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
      status: result.ok ? 200 : result.status ?? 400,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Ax CRU request failed",
      },
      { status: 500 },
    );
  }
}