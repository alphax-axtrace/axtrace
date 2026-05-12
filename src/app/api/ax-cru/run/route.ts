/* ======================================================================
   src/app/api/ax-cru/run/route.ts
   ====================================================================== */

import { NextRequest, NextResponse } from "next/server";

import { runAxCruAction } from "@/lib/axCru/runAxCruAction";

import type { AxCruRunInput } from "@/lib/axCru/types";

export const runtime = "nodejs";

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

function resolveActor(req: NextRequest): string {
  const axUserId = normalize(req.cookies.get("ax_user_id")?.value);
  if (axUserId) return axUserId;

  const axUser = normalize(req.cookies.get("ax_user")?.value);
  if (axUser) return axUser;

  const axEmail = normalize(req.cookies.get("ax_email")?.value);
  if (axEmail) return axEmail;

  return "staging-test";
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
        { status: 400 }
      );
    }

    const result = await runAxCruAction({
      body,
      tenant: resolveTenant(req),
      actor: resolveActor(req),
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
      { status: 500 }
    );
  }
}