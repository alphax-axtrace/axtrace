/* ======================================================================
   src/lib/scheduler/notifyScheduler.ts

   PURPOSE
   ----------------------------------------------------------------------
   Gateway-first scheduler notify proxy helper.

   This module is responsible for:
   - resolving AxTrace API gateway base URL
   - normalizing notify request payload
   - forwarding scheduler notify request to upstream gateway
   - normalizing upstream response shape for route consumers

   DESIGN
   ----------------------------------------------------------------------
   - transport-only
   - no Twilio logic
   - no scheduler business logic
   - reusable by thin Next.js route handlers

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-07
   - ADD: extracted scheduler notify proxy logic from route.ts
   - ADD: tenant_id casing normalization before upstream forwarding
   - ADD: gateway base fallback support across server/public env names
   - KEEP: normalized notify response shape (sent / failed / skipped)

   2026-05-08
  - ADD: preserve upstream notify detail arrays for runtime delivery visibility
  - ADD: passthrough items / preview_items / skipped_items / failed_items / sent_items
  - KEEP: thin gateway-first proxy behavior unchanged
  - KEEP: existing sent / failed / skipped response contract backward compatible
  - RESULT: frontend can inspect delivery detail without owning Twilio logic
   ====================================================================== */

export type NotifySchedulerResult = {
  status: number;
  body:
  | {
    ok: true;
    sent: number;
    failed: number;
    skipped: number;
    items?: unknown[];
    preview_items?: unknown[];
    skipped_items?: unknown[];
    failed_items?: unknown[];
    sent_items?: unknown[];
  }
  | {
    ok: false;
    reason: string;
  };
};

function getGatewayBase(): string {
  const base =
    process.env.AXTRACE_API_BASE ||
    process.env.AUTH_GATEWAY_BASE_URL ||
    process.env.NEXT_PUBLIC_AXTRACE_API_BASE ||
    process.env.NEXT_PUBLIC_AUTH_GATEWAY_BASE_URL ||
    "";

  if (!base) {
    throw new Error(
      "AXTRACE_API_BASE or gateway base URL is not configured"
    );
  }

  return base.replace(/\/$/, "");
}

function normalizeTenantId(value: unknown): string {
  return typeof value === "string" ? value.trim().toUpperCase() : "";
}

export async function notifyScheduler(req: Request): Promise<NotifySchedulerResult> {
  const body = (await req.json()) as {
    tenant_id?: unknown;
    week_label?: unknown;
    notificationCandidates?: unknown;
  };

  const tenant_id = normalizeTenantId(body?.tenant_id);
  const week_label =
    typeof body?.week_label === "string" ? body.week_label.trim() : "";
  const notificationCandidates = Array.isArray(body?.notificationCandidates)
    ? body.notificationCandidates
    : null;

  if (!tenant_id || !notificationCandidates) {
    return {
      status: 400,
      body: {
        ok: false,
        reason: "tenant_id and notificationCandidates are required",
      },
    };
  }

  const gatewayBase = getGatewayBase();
  const upstreamUrl = `${gatewayBase}/scheduler/notify`;

  const resp = await fetch(upstreamUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      tenant_id,
      week_label,
      notificationCandidates,
    }),
  });

  const data = (await resp.json().catch(() => null)) as
    | {
      ok?: boolean;
      reason?: string;
      sent?: unknown;
      failed?: unknown;
      skipped?: unknown;
      items?: unknown;
      preview_items?: unknown;
      skipped_items?: unknown;
      failed_items?: unknown;
      sent_items?: unknown;
    }
    | null;

  if (!resp.ok || !data?.ok) {
    return {
      status: resp.status || 500,
      body: {
        ok: false,
        reason:
          typeof data?.reason === "string" && data.reason.trim()
            ? data.reason
            : "Notify failed",
      },
    };
  }

  return {
    status: 200,
    body: {
      ok: true,
      sent: Number(data?.sent ?? 0),
      failed: Number(data?.failed ?? 0),
      skipped: Number(data?.skipped ?? 0),
      items: Array.isArray(data?.items) ? data.items : undefined,
      preview_items: Array.isArray(data?.preview_items)
        ? data.preview_items
        : undefined,
      skipped_items: Array.isArray(data?.skipped_items)
        ? data.skipped_items
        : undefined,
      failed_items: Array.isArray(data?.failed_items)
        ? data.failed_items
        : undefined,
      sent_items: Array.isArray(data?.sent_items) ? data.sent_items : undefined,
    },
  };
}