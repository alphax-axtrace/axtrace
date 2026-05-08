/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/lib/messaging/sendMessagingDispatch.ts

   PURPOSE
   ----------------------------------------------------------------------
   Gateway-first messaging dispatch proxy handler.

   This lib:
   - validates inbound dispatch payload
   - forwards request to AxTrace API Gateway
   - returns normalized proxy result for Next.js route layer

   DESIGN
   ----------------------------------------------------------------------
   - no Twilio logic
   - no DynamoDB access
   - no messaging business logic
   - transport/proxy only
   - route stays thin and delegates to this lib

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-06
   - ADD: extracted messaging dispatch proxy logic from route.ts
   - ALIGN: thin-route pattern with scheduler/master route
   - KEEP: gateway-first architecture
   - KEEP: existing preview/send request contract

   2026-04-07
   - HARDEN: validate request body shape safely
   - HARDEN: improve upstream error propagation for send/preview failures
   - HARDEN: return debug-safe upstream metadata for easier troubleshooting
   - IMPROVE: handle non-JSON upstream responses without throwing
   - KEEP: request / response contract unchanged for callers

   2026-04-12
   - FIX: preserve and forward optional temporary phone overrides for partial notify flow
   - KEEP: backward compatibility for callers without overrides

   2026-04-17
   - KEEP: gateway-first proxy design
   - KEEP: existing preview / send request contract
   - KEEP: preview normalization that builds items[] from preview_items and
          skipped_items when upstream items[] is absent
   - FIX: preserve worker-level skipped items during preview normalization
          by removing slot_id-only filtering
   - KEEP: no Twilio logic, no DynamoDB access, no messaging business logic
   - KEEP: no response contract breaking change for callers

   2026-05-09
    - FIX: preserve worker_ids when proxying messaging dispatch requests to upstream gateway
    - ADD: worker_ids passthrough support in DispatchRequestBody
    - ADD: normalized worker_ids forwarding for single-worker weekly dispatch runtime
    - KEEP: existing preview/send request contract unchanged for batch flows
    - KEEP: gateway-first proxy architecture unchanged
    - KEEP: no Twilio logic, no DynamoDB access, no messaging business logic in frontend proxy layer
    - RESULT: single-worker Send WhatsApp flow now preserves worker-scoped dispatch targeting end-to-end
   ====================================================================== */

export type DispatchMode = "preview" | "send";

export type DispatchRequestBody = {
  tenant_id?: string;
  start_date?: string;
  end_date?: string;
  mode?: DispatchMode;
  overrides?: Record<string, string>;

  // ADDITIVE: single-worker scoped dispatch
  worker_ids?: string[];
};

export type MessagingDispatchProxyResult = {
  status: number;
  body: Record<string, unknown>;
};

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function normalizeOverrides(
  value: unknown
): Record<string, string> | undefined {
  if (!isRecord(value)) {
    return undefined;
  }

  const entries = Object.entries(value)
    .map(([key, raw]) => [key.trim(), asString(raw)] as const)
    .filter(([key, phone]) => key.length > 0 && phone.length > 0);

  if (!entries.length) {
    return undefined;
  }

  return Object.fromEntries(entries);
}

function resolveGatewayBase(): string {
  const envBase =
    process.env.AXTRACE_API_BASE ||
    process.env.AUTH_GATEWAY_BASE_URL ||
    process.env.NEXT_PUBLIC_AXTRACE_API_BASE ||
    process.env.NEXT_PUBLIC_AUTH_GATEWAY_BASE_URL;

  const normalized = typeof envBase === "string" ? envBase.trim() : "";

  if (!normalized) {
    throw new Error(
      "No API gateway base configured (AXTRACE_API_BASE / AUTH_GATEWAY_BASE_URL)"
    );
  }

  return normalized.replace(/\/+$/, "");
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (!isRecord(payload)) {
    return fallback;
  }

  if (typeof payload.reason === "string" && payload.reason.trim()) {
    return payload.reason.trim();
  }

  if (typeof payload.message === "string" && payload.message.trim()) {
    return payload.message.trim();
  }

  if (typeof payload.error === "string" && payload.error.trim()) {
    return payload.error.trim();
  }

  return fallback;
}

function parseJsonString(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

async function parseJsonSafe(res: Response): Promise<{
  parsed: unknown;
  rawText: string;
}> {
  const text = await res.text();
  if (!text) {
    return { parsed: null, rawText: "" };
  }

  return {
    parsed: parseJsonString(text),
    rawText: text,
  };
}

async function parseRequestBody(req: Request): Promise<DispatchRequestBody> {
  try {
    const body = (await req.json()) as unknown;

    if (!isRecord(body)) {
      return {};
    }

    return body as DispatchRequestBody;
  } catch {
    return {};
  }
}

export async function sendMessagingDispatch(
  req: Request
): Promise<MessagingDispatchProxyResult> {
  const body = await parseRequestBody(req);

  const tenantId = asString(body.tenant_id);
  const startDate = asString(body.start_date);
  const endDate = asString(body.end_date);
  const mode = body.mode;
  const overrides = normalizeOverrides(body.overrides);
  const workerIds = Array.isArray(body.worker_ids)
    ? Array.from(
      new Set(
        body.worker_ids
          .map((value) => asString(value))
          .filter(Boolean)
      )
    )
    : [];

  if (!tenantId || !startDate || !endDate || !mode) {
    return {
      status: 400,
      body: {
        ok: false,
        reason: "tenant_id, start_date, end_date, and mode are required",
      },
    };
  }

  if (mode !== "preview" && mode !== "send") {
    return {
      status: 400,
      body: {
        ok: false,
        reason: 'mode must be either "preview" or "send"',
      },
    };
  }

  const gatewayBase = resolveGatewayBase();
  const upstreamUrl = `${gatewayBase}/messaging/dispatch/send`;

  let upstreamRes: Response;

  try {
    upstreamRes = await fetch(upstreamUrl, {
      method: "POST",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        tenant_id: tenantId,
        start_date: startDate,
        end_date: endDate,
        mode,
        ...(overrides ? { overrides } : {}),

        // ADDITIVE: preserve worker scope for single-worker weekly send
        ...(workerIds.length ? { worker_ids: workerIds } : {}),
      }),
    });
  } catch (error: unknown) {
    const reason =
      error instanceof Error
        ? error.message
        : "Failed to reach upstream messaging dispatch service";

    return {
      status: 502,
      body: {
        ok: false,
        reason,
        mode,
        tenant_id: tenantId,
        start_date: startDate,
        end_date: endDate,
        upstream_url: upstreamUrl,
      },
    };
  }

  const { parsed, rawText } = await parseJsonSafe(upstreamRes);

  if (!upstreamRes.ok) {
    return {
      status: upstreamRes.status || 500,
      body: {
        ok: false,
        reason: extractErrorMessage(
          parsed,
          rawText || "Failed to dispatch WhatsApp messages"
        ),
        mode,
        tenant_id: tenantId,
        start_date: startDate,
        end_date: endDate,
        upstream_status: upstreamRes.status,
        upstream_url: upstreamUrl,
        ...(isRecord(parsed) ? parsed : {}),
      },
    };
  }

  if (!isRecord(parsed)) {
    return {
      status: 502,
      body: {
        ok: false,
        reason: "Upstream did not return a valid JSON object",
        mode,
        tenant_id: tenantId,
        start_date: startDate,
        end_date: endDate,
        upstream_status: upstreamRes.status,
        upstream_url: upstreamUrl,
        raw_response: rawText || "",
      },
    };
  }

  // ✅ ADD normalize (ONLY for preview mode)
  let finalBody = parsed;

  if (
    mode === "preview" &&
    isRecord(parsed) &&
    !Array.isArray(parsed.items)
  ) {
    const previewItems = Array.isArray(parsed.preview_items)
      ? parsed.preview_items
      : [];

    const skippedItems = Array.isArray(parsed.skipped_items)
      ? parsed.skipped_items
      : [];

    const toRawItem = (item: Record<string, unknown>) => ({
      slot_id: asString(item.slot_id),
      worker_id: asString(item.worker_id),
      worker_name: asString(item.worker_name),
      worker_phone: asString(item.worker_phone),
      restaurant_id: asString(item.restaurant_id),
      restaurant_name: asString(item.restaurant_name),
      date: asString(item.date),
      shift: asString(item.shift),

      // 🔥 REQUIRED FOR dispatchClient
      status: asString(item.status) || "ASSIGNED",
      dispatch_status: asString(item.dispatch_status) || "NOT_SENT",
      response_status: asString(item.response_status) || "",
      worker_response: asString(item.worker_response) || "",
      skip_reason: asString(item.skip_reason) || "",
    });

    finalBody = {
      ...parsed,

      items: [
        ...previewItems.map((i) => toRawItem(i)),

        ...skippedItems.map((i) => toRawItem(i)),
      ],
    };
  }

  return {
    status: upstreamRes.status,
    body: finalBody,
  };
}