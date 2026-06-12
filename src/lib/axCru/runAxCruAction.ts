/* ======================================================================
   src/lib/axCru/runAxCruAction.ts
   ====================================================================== */

import type { AxCruRunResult, RunAxCruActionInput } from "./types";

function normalizeBaseUrl(value?: string): string {
  return String(value || "")
    .trim()
    .replace(/\/+$/, "");
}

export async function runAxCruAction({
  body,
  tenant,
  actor,
}: RunAxCruActionInput): Promise<AxCruRunResult> {
  const apiBase = normalizeBaseUrl(process.env.NEXT_PUBLIC_AXTRACE_API_BASE);

  if (!apiBase) {
    return {
      ok: false,
      error: "Missing NEXT_PUBLIC_AXTRACE_API_BASE environment variable",
    };
  }

  const response = await fetch(`${apiBase}/cru/run`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-ax-tenant": tenant,
      "x-ax-user": actor,
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });

  let data: unknown;

  try {
    data = (await response.json()) as unknown;
  } catch {
    return {
      ok: false,
      status: response.status,
      error: "Invalid CRU gateway response",
    };
  }
  console.log("[runAxCruAction] upstream response", {
    status: response.status,
    ok: response.ok,
    tenant,
    actor,
    agent: body.agent,
    entity: body.entity,
    action: body.action,
    payload: body.payload,
    data,
  });
  if (!response.ok) {
    return {
      ok: false,
      status: response.status,
      ...(typeof data === "object" && data !== null
        ? data
        : {
            error: "CRU gateway request failed",
          }),
    };
  }

  return data as AxCruRunResult;
}
