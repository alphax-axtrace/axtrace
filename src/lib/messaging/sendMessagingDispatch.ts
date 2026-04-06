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
   ====================================================================== */

export type DispatchMode = "preview" | "send";

export type DispatchRequestBody = {
  tenant_id?: string;
  start_date?: string;
  end_date?: string;
  mode?: DispatchMode;
};

export type MessagingDispatchProxyResult = {
  status: number;
  body: Record<string, unknown>;
};

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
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
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return fallback;
  }

  const obj = payload as Record<string, unknown>;

  if (typeof obj.reason === "string" && obj.reason.trim()) return obj.reason;
  if (typeof obj.message === "string" && obj.message.trim()) return obj.message;
  if (typeof obj.error === "string" && obj.error.trim()) return obj.error;

  return fallback;
}

function parseJsonString(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

async function parseJsonSafe(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text) return null;
  return parseJsonString(text);
}

export async function sendMessagingDispatch(
  req: Request
): Promise<MessagingDispatchProxyResult> {
  const body = (await req.json()) as DispatchRequestBody;

  const tenantId = asString(body.tenant_id);
  const startDate = asString(body.start_date);
  const endDate = asString(body.end_date);
  const mode = body.mode;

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

  const upstreamRes = await fetch(upstreamUrl, {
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
    }),
  });

  const parsed = await parseJsonSafe(upstreamRes);

  if (!upstreamRes.ok) {
    return {
      status: upstreamRes.status || 500,
      body: {
        ok: false,
        reason: extractErrorMessage(
          parsed,
          "Failed to dispatch WhatsApp messages"
        ),
      },
    };
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {
      status: 502,
      body: {
        ok: false,
        reason: "Upstream did not return a valid JSON object",
      },
    };
  }

  return {
    status: upstreamRes.status,
    body: parsed as Record<string, unknown>,
  };
}