// src/app/api/run/route.ts
/* ======================================================================
   AxTrace /api/run – Dify proxy + optional shared-cache + local demo apps
   ----------------------------------------------------------------------
   This route:
   - Accepts UI requests from AxTrace Portal
   - Normalizes mode values (conversation vs conversational)
   - Resolves env (staging/prod) for cache scoping + logs
   - Uses authorizeRequest(req) as the trusted auth/tenant gate
   - Calls Dify chatbot or chatflow endpoints
   - Optionally caches stateless / quick_prompt executions in DynamoDB
   - Supports local "demo" apps (e.g. Scheduler Agent MVP)

   Security rules:
   - Trusted tenant comes ONLY from auth.resolvedTenantId
   - Query/body/header tenant is UI hint only, never security control
   - Demo/public host may proceed anonymously if authorizeRequest allows
   - Private tenants require authentication

   ====================================================================== */

import { NextResponse } from "next/server";
import { getAppDef, type AppKey } from "@/components/portal/apps";

import {
  cacheGet,
  cachePut,
  type AudienceMode as CacheAudienceMode,
  type CachedPayload,
} from "@/lib/sharedCache";

import { runSchedulerDemo } from "@/components/scheduler/demo/runSchedulerDemo";
import { authorizeRequest } from "@/lib/auth/authorizeRequest";

/* =========================================================
   Types
   ========================================================= */

type DifyAppType = "chatbot" | "chatflow";
type AudienceMode = "employee" | "hr";

/** Canonical internal mode */
type Mode = "operational" | "conversation";

/** Accepted inputs (backward compatible) */
type ModeInput = "operational" | "conversation" | "conversational";

type RunReqRaw = {
  appKey: string;
  message: string;
  conversationId?: string;
  userId?: string;
  audience?: AudienceMode;
  promptId?: string;
  mode?: ModeInput;
  tenant?: string; // UI hint only, never trusted
};

type RunReq = {
  appKey: AppKey;
  message: string;
  conversationId?: string;
  userId?: string;
  audience?: AudienceMode;
  promptId?: string;
  mode: Mode;
};

type WorkflowRunResponse = {
  data?: {
    id?: string;
    outputs?: Record<string, unknown>;
    status?: string;
    error?: string;
  };
  [k: string]: unknown;
};

type ChatMessageResponse = {
  answer?: string;
  conversation_id?: string;
  message_id?: string;
  metadata?: unknown;
  [k: string]: unknown;
};

type AxEnv = "prod" | "staging";

type CacheMeta = {
  hit: boolean;
  stored: boolean;
  agent: AppKey;
  keyType?: "promptId" | "hash";
};

type ApiRunResponse = CachedPayload & {
  cache?: CacheMeta;
  error?: string;
  auth?: {
    ok: boolean;
    reason?: string;
    resolvedTenantId?: string | null;
  };
};

/* =========================================================
   Guards / helpers
   ========================================================= */

function isAppKey(x: string): x is AppKey {
  return [
    "tracey",
    "asset",
    "hr",
    "finance_flow",
    "seo_flow",
    "scheduler",
    "claims",
    "control_tower",
    "room_control",
    "workforce_insight",
  ].includes(x);
}

function isAudience(x: unknown): x is AudienceMode {
  return x === "employee" || x === "hr";
}

function asString(v: unknown): string {
  return typeof v === "string" ? v : "";
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function tryParseJsonString(s: string): unknown | null {
  const t = (s ?? "").trim();
  if (!t) return null;
  try {
    return JSON.parse(t) as unknown;
  } catch {
    return null;
  }
}

/**
 * Extract a reasonable text answer from a workflow output object.
 * Different Dify flows may put the final answer into different keys.
 */
function extractWorkflowText(outputs?: Record<string, unknown>): string {
  if (!outputs) return "";

  const candidates: unknown[] = [
    outputs["text"],
    outputs["answer"],
    outputs["result"],
    outputs["final_answer"],
  ];

  for (const c of candidates) {
    const s = asString(c);
    if (s.trim()) return s;
  }

  const firstString = Object.values(outputs).find((x) => typeof x === "string");
  return typeof firstString === "string" ? firstString : "";
}
function buildAxTraceInjectedPrompt(body: RunReq, tenantId: string): string {
  const userMessage = body.message.trim();

  return [
    "AxTrace Operating Context:",
    "- You are responding inside AxTrace.",
    "- Follow AxTrace principles: Security by Design, Audit by Default, AI Traceability.",
    "- Rules first, scoring second, AI last.",
    "- Backend/source data is the source of truth.",
    "- Do not invent data. Explain assumptions clearly.",
    "",
    `Tenant: ${tenantId}`,
    `App: ${body.appKey}`,
    `Mode: ${body.mode}`,
    "",
    "User Prompt:",
    userMessage,
  ].join("\n");
}
/* =========================================================
   Mode normalization
   ========================================================= */

function toMode(s: unknown): Mode | null {
  if (typeof s !== "string") return null;

  const m = s.toLowerCase().trim();
  if (m === "operational") return "operational";
  if (m === "conversation" || m === "conversational") return "conversation";

  return null;
}

function readMode(raw: RunReqRaw, req: Request): Mode {
  const m1 = toMode(raw.mode);
  if (m1) return m1;

  const m2 = toMode(req.headers.get("x-ax-mode"));
  if (m2) return m2;

  return "operational";
}

/* =========================================================
   Host/env helpers
   ========================================================= */

function normalizeHost(h: string): string {
  const s = h.toLowerCase().trim();
  return s.includes(":") ? s.split(":")[0] : s;
}

function inferEnvFromRequest(req: Request): AxEnv {
  const forwardedHost = normalizeHost(req.headers.get("x-forwarded-host") || "");
  const host = normalizeHost(req.headers.get("host") || "");

  const hdr = (req.headers.get("x-ax-env") || "").toLowerCase().trim();
  if (hdr === "staging") return "staging";
  if (hdr === "prod" || hdr === "production") return "prod";

  const basis = forwardedHost || host;
  if (basis.startsWith("staging-")) return "staging";

  return "prod";
}

function readTenantHints(
  req: Request,
  raw?: RunReqRaw
): {
  headerTenant?: string;
  queryTenant?: string;
  bodyTenant?: string;
} {
  const url = new URL(req.url);

  const headerTenant =
    (req.headers.get("x-ax-tenant") || "").trim().toLowerCase() || undefined;

  const queryTenant =
    (url.searchParams.get("tenant") || "").trim().toLowerCase() || undefined;

  const bodyTenant =
    typeof raw?.tenant === "string" && raw.tenant.trim()
      ? raw.tenant.trim().toLowerCase()
      : undefined;

  return { headerTenant, queryTenant, bodyTenant };
}

/* =========================================================
   Cache eligibility
   - Controlled via AX_CACHE_APP_ALLOWLIST (csv)
   - If allowlist empty -> allow all
   - Only cache when stateless OR quick_prompt(promptId present)
   ========================================================= */

function shouldUseCache(body: RunReq): boolean {
  // TEMP: disable cache for scheduler while iterating,
  // to avoid stale text answers blocking operational JSON UI.
  if (body.appKey === "scheduler") return false;

  const enabled = (process.env.AX_CACHE_ENABLED || "0") === "1";
  if (!enabled) return false;

  const allowlist = String(process.env.AX_CACHE_APP_ALLOWLIST || "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

  if (allowlist.length > 0 && !allowlist.includes(body.appKey)) return false;

  const isStateless = !body.conversationId;
  const isQuickPrompt = Boolean(body.promptId && body.promptId.trim());

  return isQuickPrompt || isStateless;
}

function safeCacheAudience(a?: AudienceMode): CacheAudienceMode | undefined {
  if (a === "employee" || a === "hr") return a;
  return undefined;
}

/* =========================================================
   Local demo app execution
   ========================================================= */

function pickDemoAnswer(v: unknown): string {
  if (!isRecord(v)) return "";
  const a = v["answer"];
  return typeof a === "string" ? a : "";
}

function pickDemoOutputs(v: unknown): Record<string, unknown> | undefined {
  if (!isRecord(v)) return undefined;
  const o = v["outputs"];
  return isRecord(o) ? o : undefined;
}

function pickDemoRaw(v: unknown): Record<string, unknown> | undefined {
  if (!isRecord(v)) return undefined;
  const r = v["raw"];
  return isRecord(r) ? r : undefined;
}

/**
 * Scheduler FULL workspace expects:
 * { state: {...}, policy: {...}, meta: {...} }
 */
function looksLikeSchedulerFullPayload(x: unknown): x is Record<string, unknown> {
  if (!isRecord(x)) return false;
  return isRecord(x["state"]) && isRecord(x["policy"]) && isRecord(x["meta"]);
}

/**
 * Deep-pick structured payload from various wrappers:
 * - root
 * - root.outputs.output_json / structured_output
 * - root.raw.outputs.output_json / structured_output
 * - root.raw.data.outputs.output_json / structured_output
 * - output_json can be object or stringified JSON
 */
function pickSchedulerStructuredPayload(v: unknown): unknown | null {
  if (!isRecord(v)) return null;

  const candidates: unknown[] = [];

  candidates.push(v);

  const out = pickDemoOutputs(v);
  if (out) {
    candidates.push(out["output_json"], out["structured_output"]);
  }

  const raw = pickDemoRaw(v);
  if (raw) {
    candidates.push(raw);

    const rawOut = isRecord(raw["outputs"]) ? (raw["outputs"] as Record<string, unknown>) : null;
    if (rawOut) {
      candidates.push(rawOut["output_json"], rawOut["structured_output"]);
    }

    const rawData = isRecord(raw["data"]) ? (raw["data"] as Record<string, unknown>) : null;
    const rawDataOut =
      rawData && isRecord(rawData["outputs"])
        ? (rawData["outputs"] as Record<string, unknown>)
        : null;

    if (rawDataOut) {
      candidates.push(rawDataOut["output_json"], rawDataOut["structured_output"]);
    }
  }

  for (const c of candidates) {
    if (!c) continue;

    if (looksLikeSchedulerFullPayload(c)) return c;

    if (typeof c === "string") {
      const parsed = tryParseJsonString(c);
      if (parsed && looksLikeSchedulerFullPayload(parsed)) return parsed;
    }
  }

  return null;
}

function jsonStringifySafe(payload: unknown): string {
  try {
    return JSON.stringify(payload, null, 2);
  } catch {
    return "";
  }
}

function demoPayload(appKey: AppKey, message: string, mode: Mode): CachedPayload {
  if (appKey === "scheduler") {
    const resultUnknown: unknown = runSchedulerDemo(message);

    const answerText = pickDemoAnswer(resultUnknown);
    const outputs = pickDemoOutputs(resultUnknown);
    const raw = pickDemoRaw(resultUnknown);

    if (mode === "operational") {
      const structured = pickSchedulerStructuredPayload(resultUnknown);

      const answerJson =
        structured && typeof structured === "object"
          ? jsonStringifySafe(structured)
          : answerText || "";

      const mergedOutputs: Record<string, unknown> = {
        ...(outputs ?? {}),
        text:
          outputs?.text && typeof outputs.text === "string"
            ? outputs.text
            : answerText || "Scheduler demo (operational)",
      };

      return {
        answer: answerJson,
        conversationId: "",
        messageId: "",
        outputs: mergedOutputs,
        ...(raw ? { raw } : {}),
      };
    }

    return {
      answer: answerText || "",
      conversationId: "",
      messageId: "",
      ...(outputs ? { outputs } : {}),
      ...(raw ? { raw } : {}),
    };
  }

  const fallback = {
    mode: "demo",
    title: `${appKey} — Demo Mode`,
    summary: "Demo mode is enabled for this app, but no demo handler is configured.",
  };

  return {
    answer: JSON.stringify(fallback, null, 2),
    conversationId: "",
    messageId: "",
    outputs: { appKey, mode: "demo" },
    raw: { appKey, mode: "demo" },
  };
}

/* =========================================================
   Handler
   ========================================================= */

export async function POST(req: Request) {
  try {
    // 1) Authorize FIRST
    const auth = await authorizeRequest(req);

    if (!auth.ok) {
      const status = auth.reason === "login_required" ? 401 : 403;

      console.warn("[/api/run] AUTH_DENY", {
        reason: auth.reason,
        status,
        resolvedTenantId: auth.resolvedTenantId,
        host: normalizeHost(req.headers.get("host") || ""),
        forwardedHost: normalizeHost(req.headers.get("x-forwarded-host") || ""),
      });

      return NextResponse.json(
        {
          answer: "",
          error: auth.reason,
          auth: {
            ok: false,
            reason: auth.reason,
            resolvedTenantId: auth.resolvedTenantId,
          },
        } satisfies ApiRunResponse,
        { status }
      );
    }

    // 2) Parse body only after auth gate passes
    const raw = (await req.json()) as RunReqRaw;
    const tenantHints = readTenantHints(req, raw);

    console.log("[/api/run] MODE_INPUTS", {
      rawMode: raw?.mode ?? "(missing)",
      headerMode: req.headers.get("x-ax-mode") ?? "(missing)",
    });

    if (!raw?.appKey || !isAppKey(raw.appKey)) {
      return NextResponse.json(
        { answer: "", error: `Invalid appKey: ${raw?.appKey}` } satisfies ApiRunResponse,
        { status: 400 }
      );
    }

    const body: RunReq = {
      appKey: raw.appKey,
      message: String(raw.message ?? ""),
      conversationId: raw.conversationId ? String(raw.conversationId) : "",
      userId: auth.context.sessionUser?.email || (raw.userId ? String(raw.userId) : "axtrace-mvp-user"),
      audience: isAudience(raw.audience) ? raw.audience : undefined,
      promptId:
        typeof raw.promptId === "string" && raw.promptId.trim()
          ? raw.promptId.trim()
          : undefined,
      mode: readMode(raw, req),
    };

    const app = getAppDef(body.appKey);

    console.log("[/api/run]", {
      appKey: app.key,
      type: app.type,
      mode: body.mode,
      conversationId: body.conversationId ? "(present)" : "(empty)",
      promptId: body.promptId ? "(present)" : "(empty)",
      trustedTenantId: auth.resolvedTenantId,
    });

    // 3) Trusted tenant comes ONLY from auth result
    const tenantId = auth.resolvedTenantId || "demo";
const runtimePrompt = buildAxTraceInjectedPrompt(body, tenantId);
    const axEnv: AxEnv = inferEnvFromRequest(req);
    const policyVersion = (process.env.AX_HR_POLICY_VERSION || "default").trim() || "default";

    console.log("[/api/run] TENANT_CTX", {
      trustedTenantId: tenantId,
      env: axEnv,
      host: normalizeHost(req.headers.get("host") || ""),
      forwardedHost: normalizeHost(req.headers.get("x-forwarded-host") || ""),
      tenantHints,
    });

    if (tenantHints.headerTenant || tenantHints.queryTenant || tenantHints.bodyTenant) {
      console.log("[/api/run] TENANT_HINT_IGNORED", {
        trustedTenantId: tenantId,
        headerTenant: tenantHints.headerTenant ?? "(missing)",
        queryTenant: tenantHints.queryTenant ?? "(missing)",
        bodyTenant: tenantHints.bodyTenant ?? "(missing)",
      });
    }

    // 4) Cache decision
    const useCache = shouldUseCache(body);

    console.log("[cache] decision", {
      enabled: (process.env.AX_CACHE_ENABLED || "0") === "1",
      appKey: body.appKey,
      useCache,
      isStateless: !body.conversationId,
      hasPromptId: Boolean(body.promptId),
      tenantId,
      policyVersion,
      mode: body.mode,
      allowlist: (process.env.AX_CACHE_APP_ALLOWLIST || "").trim() || "(all)",
    });

    // ======================================================
    // DEMO APPS
    // ======================================================
    if (app.type === "demo") {
      if (useCache) {
        const cached = await cacheGet(
          {
            tenantId,
            appKey: body.appKey,
            mode: body.mode,
            audience: safeCacheAudience(body.audience),
            policyVersion,
          },
          { promptId: body.promptId, message: body.message }
        );

        if (cached?.answer) {
          console.log("[cache] HIT", {
            appKey: body.appKey,
            keyType: body.promptId ? "promptId" : "hash",
            answerChars: cached.answer.length,
          });

          return NextResponse.json({
            ...cached,
            cache: {
              hit: true,
              stored: false,
              agent: body.appKey,
              keyType: body.promptId ? "promptId" : "hash",
            },
            auth: {
              ok: true,
              resolvedTenantId: tenantId,
            },
          } satisfies ApiRunResponse);
        }
      }

      const payload = demoPayload(body.appKey, body.message, body.mode);

      let stored = false;
      if (useCache && payload.answer.trim()) {
        stored = await cachePut(
          {
            tenantId,
            appKey: body.appKey,
            mode: body.mode,
            audience: safeCacheAudience(body.audience),
            policyVersion,
          },
          { promptId: body.promptId, message: body.message },
          payload
        );

        if (stored) {
          console.log("[cache] STORED", {
            appKey: body.appKey,
            answerChars: payload.answer.length,
          });
        } else {
          console.log("[cache] STORE_FAILED", { appKey: body.appKey });
        }
      }

      return NextResponse.json({
        ...payload,
        cache: { hit: false, stored, agent: body.appKey },
        auth: {
          ok: true,
          resolvedTenantId: tenantId,
        },
      } satisfies ApiRunResponse);
    }

    // ======================================================
    // Dify config (chatbot/chatflow only)
    // ======================================================
    const DIFY_BASE_URL = process.env.DIFY_BASE_URL;
    const DIFY_API_KEY = process.env[app.envKey];

    if (!DIFY_BASE_URL || !DIFY_API_KEY) {
      return NextResponse.json(
        { answer: "", error: "Missing Dify configuration" } satisfies ApiRunResponse,
        { status: 500 }
      );
    }

    const appType = app.type as DifyAppType;

    // ======================================================
    // CACHE GET (Dify)
    // ======================================================
    if (useCache) {
      const cached = await cacheGet(
        {
          tenantId,
          appKey: body.appKey,
          mode: body.mode,
          audience: safeCacheAudience(body.audience),
          policyVersion,
        },
        { promptId: body.promptId, message: body.message }
      );

      if (cached?.answer) {
        console.log("[cache] HIT", {
          appKey: body.appKey,
          keyType: body.promptId ? "promptId" : "hash",
          answerChars: cached.answer.length,
        });

        return NextResponse.json({
          ...cached,
          cache: {
            hit: true,
            stored: false,
            agent: body.appKey,
            keyType: body.promptId ? "promptId" : "hash",
          },
          auth: {
            ok: true,
            resolvedTenantId: tenantId,
          },
        } satisfies ApiRunResponse);
      }
    }

    // ======================================================
    // CHATFLOW
    // ======================================================
    if (appType === "chatflow") {
      const resp = await fetch(`${DIFY_BASE_URL}/workflows/run`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${DIFY_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          inputs: {
            query: runtimePrompt,
            ...(body.audience ? { audience: body.audience } : {}),
          },
          response_mode: "blocking",
          user: body.userId,
        }),
      });

      const json = (await resp.json()) as WorkflowRunResponse;
      const outputsRaw = json?.data?.outputs;
      const outputs: Record<string, unknown> = isRecord(outputsRaw) ? outputsRaw : {};
      const text = extractWorkflowText(outputs);

      const payload: CachedPayload = {
        answer: text,
        conversationId: "",
        messageId: asString(json?.data?.id),
        outputs,
        raw: json,
      };

      let stored = false;

      if (useCache && payload.answer.trim()) {
        stored = await cachePut(
          {
            tenantId,
            appKey: body.appKey,
            mode: body.mode,
            audience: safeCacheAudience(body.audience),
            policyVersion,
          },
          { promptId: body.promptId, message: body.message },
          payload
        );

        if (stored) {
          console.log("[cache] STORED", {
            appKey: body.appKey,
            answerChars: payload.answer.length,
          });
        } else {
          console.log("[cache] STORE_FAILED", { appKey: body.appKey });
        }
      }

      return NextResponse.json({
        ...payload,
        cache: { hit: false, stored, agent: body.appKey },
        auth: {
          ok: true,
          resolvedTenantId: tenantId,
        },
      } satisfies ApiRunResponse);
    }

    // ======================================================
    // CHATBOT
    // ======================================================
    const resp = await fetch(`${DIFY_BASE_URL}/chat-messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${DIFY_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        inputs: body.audience ? { audience: body.audience } : {},
        query: body.message,
        response_mode: "blocking",
        conversation_id: body.conversationId || "",
        user: body.userId,
      }),
    });

    const json = (await resp.json()) as ChatMessageResponse;

    const payload: CachedPayload = {
      answer: typeof json.answer === "string" ? json.answer : "",
      conversationId: typeof json.conversation_id === "string" ? json.conversation_id : "",
      messageId: typeof json.message_id === "string" ? json.message_id : "",
      usage: "metadata" in json ? json.metadata : null,
      raw: json,
    };

    console.log("[dify] response", {
      appKey: body.appKey,
      answerChars: payload.answer.length,
    });

    let stored = false;

    if (useCache && payload.answer.trim()) {
      stored = await cachePut(
        {
          tenantId,
          appKey: body.appKey,
          mode: body.mode,
          audience: safeCacheAudience(body.audience),
          policyVersion,
        },
        { promptId: body.promptId, message: body.message },
        payload
      );

      if (stored) {
        console.log("[cache] STORED", {
          appKey: body.appKey,
          answerChars: payload.answer.length,
        });
      } else {
        console.log("[cache] STORE_FAILED", { appKey: body.appKey });
      }
    }

    return NextResponse.json({
      ...payload,
      cache: { hit: false, stored, agent: body.appKey },
      auth: {
        ok: true,
        resolvedTenantId: tenantId,
      },
    } satisfies ApiRunResponse);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { answer: "", error: msg } satisfies ApiRunResponse,
      { status: 500 }
    );
  }
}