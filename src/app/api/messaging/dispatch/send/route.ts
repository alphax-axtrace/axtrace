/* ======================================================================
   src/app/api/messaging/dispatch/send/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Gateway-first messaging dispatch proxy.

   This route does NOT send WhatsApp directly.
   It forwards the request to the shared AxTrace API Gateway:

     POST {gatewayBase}/messaging/dispatch/send

   It supports:
   - mode = "preview"
   - mode = "send"

   DESIGN NOTES
   ----------------------------------------------------------------------
   - route remains proxy-only
   - no Twilio logic here
   - no AWS SDK usage
   - resolves gateway base from request host / dev_host
   - preserves upstream JSON response and HTTP status
   ====================================================================== */

import { NextResponse } from "next/server";

type DispatchMode = "preview" | "send";

type DispatchRequestBody = {
    tenant_id?: string;
    start_date?: string;
    end_date?: string;
    mode?: DispatchMode;
};

function asString(value: unknown): string {
    return typeof value === "string" ? value.trim() : "";
}

function normalizeHost(host: string): string {
    return host.trim().toLowerCase();
}

function getRequestHost(req: Request): string {
    const forwardedHost = asString(req.headers.get("x-forwarded-host"));
    const host = asString(req.headers.get("host"));
    return normalizeHost(forwardedHost || host);
}

function isLocalHost(host: string): boolean {
    const normalized = normalizeHost(host);
    return normalized === "localhost:3000" || normalized === "127.0.0.1:3000";
}

function getDevHostFromRequest(req: Request): string {
    const requestUrl = new URL(req.url);
    const directDevHost = normalizeHost(
        asString(requestUrl.searchParams.get("dev_host"))
    );

    if (directDevHost) {
        return directDevHost;
    }

    const referer = asString(req.headers.get("referer"));
    if (!referer) {
        return "";
    }

    try {
        const refererUrl = new URL(referer);
        return normalizeHost(asString(refererUrl.searchParams.get("dev_host")));
    } catch {
        return "";
    }
}

function resolveGatewayBase(): string {
    const envBase = process.env.AXTRACE_API_BASE?.trim();

    if (!envBase) {
        throw new Error(
            "[messaging/dispatch/send] AXTRACE_API_BASE is not configured."
        );
    }

    return envBase.replace(/\/+$/, "");
}

function extractErrorMessage(payload: unknown, fallback: string): string {
    if (!payload || typeof payload !== "object") return fallback;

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

export async function POST(req: Request) {
    try {
        const body = (await req.json()) as DispatchRequestBody;

        const tenantId = asString(body.tenant_id);
        const startDate = asString(body.start_date);
        const endDate = asString(body.end_date);
        const mode = body.mode;

        if (!tenantId || !startDate || !endDate || !mode) {
            return NextResponse.json(
                {
                    ok: false,
                    error: "tenant_id, start_date, end_date, and mode are required.",
                },
                { status: 400 }
            );
        }

        if (mode !== "preview" && mode !== "send") {
            return NextResponse.json(
                {
                    ok: false,
                    error: 'mode must be either "preview" or "send".',
                },
                { status: 400 }
            );
        }

        const gatewayBase = resolveGatewayBase();
        const upstreamUrl = `${gatewayBase}/messaging/dispatch/send`;

        console.log("[messaging/dispatch/send proxy] request host =", getRequestHost(req));
        console.log("[messaging/dispatch/send proxy] dev_host =", getDevHostFromRequest(req));
        console.log("[messaging/dispatch/send proxy] gatewayBase =", gatewayBase);
        console.log("[messaging/dispatch/send proxy] upstreamUrl =", upstreamUrl);
        console.log("[messaging/dispatch/send proxy] mode =", mode);
        console.log("[messaging/dispatch/send proxy] tenantId =", tenantId);
        console.log("[messaging/dispatch/send proxy] startDate =", startDate);
        console.log("[messaging/dispatch/send proxy] endDate =", endDate);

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

        console.log(
            "[messaging/dispatch/send proxy] upstream status =",
            upstreamRes.status
        );
        console.log(
            "[messaging/dispatch/send proxy] upstream content-type =",
            upstreamRes.headers.get("content-type")
        );

        if (!upstreamRes.ok) {
            return NextResponse.json(
                {
                    ok: false,
                    error: extractErrorMessage(
                        parsed,
                        "Failed to dispatch WhatsApp messages."
                    ),
                },
                { status: upstreamRes.status || 500 }
            );
        }

        if (
            !parsed ||
            typeof parsed !== "object" ||
            Array.isArray(parsed)
        ) {
            return NextResponse.json(
                {
                    ok: false,
                    error: "Upstream did not return a valid JSON object.",
                },
                { status: 502 }
            );
        }

        return NextResponse.json(parsed, { status: upstreamRes.status });
    } catch (error: unknown) {
        const message =
            error instanceof Error
                ? error.message
                : "Unexpected messaging dispatch proxy error.";

        return NextResponse.json(
            {
                ok: false,
                error: message,
            },
            { status: 500 }
        );
    }
}