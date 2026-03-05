// src/app/api/run/route.ts
/* ======================================================================
   AxTrace /api/run – Dify proxy + optional shared-cache + local demo apps
   ----------------------------------------------------------------------
   This route:
   - Accepts UI requests from AxTrace Portal
   - Normalizes mode values (conversation vs conversational)
   - Resolves tenant + env (staging/prod) for cache scoping + logs
   - Calls Dify chatbot or chatflow endpoints
   - Optionally caches stateless / quick_prompt executions in DynamoDB
   - ✅ Supports local "demo" apps (e.g. Scheduler Agent MVP)

   ======================================================================

   CHANGELOG (local timestamp: 2026-03-05 +08:00)
   - ✅ ADD: local demo handler for app.type === "demo"
       • supports appKey="scheduler" (deterministic demo runner)
       • does NOT require Dify env vars for demo apps
   - ✅ FIX: isAppKey now includes "scheduler"
   - ✅ FIX: avoid TS error when demo runner type doesn't declare `raw`
       • treat demo result as unknown and extract fields safely (no any)
   - ✅ No any; strict types preserved

   CHANGELOG (2026-03-06 +08:00)
   - ✅ FIX (Scheduler demo / Operational UI):
       • When appKey="scheduler" AND mode="operational",
         return structured JSON as `answer` (stringified), so WorkspaceCanvas can JSON.parse()
         and render FULL SchedulerWorkspaceView.
       • Keep human-friendly text in outputs.text for backward compatibility.
       • Conversation mode remains unchanged (answer stays human-readable).

   CHANGELOG (2026-03-06 2nd patch +08:00)
   - ✅ FIX: robust structured payload extraction for Scheduler demo
       • Supports nested raw.outputs.output_json / raw.data.outputs.output_json
       • Supports output_json as object OR stringified JSON
       • Falls back to root payload when it already contains {state,policy,meta}
   - ✅ ADD: proof logs for scheduler operational (answer head + looksJson)
   - ✅ TEMP: keep cache disabled for scheduler to avoid stale cached text responses
   ====================================================================== */

import { NextResponse } from "next/server";
import { getAppDef, type AppKey } from "@/components/portal/apps";

import {
  cacheGet,
  cachePut,
  type AudienceMode as CacheAudienceMode,
  type CachedPayload,
} from "@/lib/sharedCache";

// ✅ Scheduler local demo runner
import { runSchedulerDemo } from "@/components/scheduler/demo/runSchedulerDemo";

/* =========================================================
   Types
   ========================================================= */

type DifyAppType = "chatbot" | "chatflow";
type AudienceMode = "employee" | "hr";

/** ✅ Canonical everywhere */
type Mode = "operational" | "conversation";

/** ✅ Inputs accepted (backward compatible) */
type ModeInput = "operational" | "conversation" | "conversational";

type RunReqRaw = {
  appKey: string;
  message: string;
  conversationId?: string;
  userId?: string;
  audience?: AudienceMode;
  promptId?: string;
  mode?: ModeInput;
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

/* =========================================================
   Guards / helpers
   ========================================================= */

function isAppKey(x: string): x is AppKey {
  // ✅ include demo apps that the UI can send
  return ["tracey", "hr", "finance_flow", "seo_flow", "asset", "scheduler"].includes(x);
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

/* =========================================================
   ✅ Mode normalization (single canonical output)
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
   ✅ Tenant + Env resolution (safe, backward compatible)
   ========================================================= */

type AxEnv = "prod" | "staging";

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

function resolveTenantId(req: Request): string {
  const headerTenant = (req.headers.get("x-ax-tenant") || "").trim().toLowerCase();
  if (headerTenant) return headerTenant;

  const envTenant = (process.env.AX_TENANT_ID || "").trim().toLowerCase();
  if (envTenant) return envTenant;

  return "demo";
}

/* =========================================================
   Cache eligibility (generalized)
   - Controlled via AX_CACHE_APP_ALLOWLIST (csv)
   - If allowlist empty -> allow all
   - Only cache when stateless OR quick_prompt(promptId present)
   ========================================================= */

function shouldUseCache(body: RunReq): boolean {
  // ✅ TEMP: disable cache for scheduler demo while iterating,
  // to prevent old text answers from blocking JSON workspace UI.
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

type CacheMeta = {
  hit: boolean;
  stored: boolean;
  agent: AppKey;
  keyType?: "promptId" | "hash";
};

type ApiRunResponse = CachedPayload & {
  cache?: CacheMeta;
  error?: string;
};

/* =========================================================
   ✅ Local demo app execution (strict)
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
 * Scheduler FULL workspace expects a payload shaped like:
 *   { state: {...}, policy: {...}, meta: {...} }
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
 * - also supports output_json as stringified JSON
 */
function pickSchedulerStructuredPayload(v: unknown): unknown | null {
  if (!isRecord(v)) return null;

  const candidates: unknown[] = [];

  // 1) root itself
  candidates.push(v);

  // 2) root.outputs.*
  const out = pickDemoOutputs(v);
  if (out) {
    candidates.push(out["output_json"], out["structured_output"]);
  }

  // 3) root.raw.*
  const raw = pickDemoRaw(v);
  if (raw) {
    candidates.push(raw);

    const rawOut = isRecord(raw["outputs"]) ? (raw["outputs"] as Record<string, unknown>) : null;
    if (rawOut) candidates.push(rawOut["output_json"], rawOut["structured_output"]);

    const rawData = isRecord(raw["data"]) ? (raw["data"] as Record<string, unknown>) : null;
    const rawDataOut =
      rawData && isRecord(rawData["outputs"]) ? (rawData["outputs"] as Record<string, unknown>) : null;
    if (rawDataOut) candidates.push(rawDataOut["output_json"], rawDataOut["structured_output"]);
  }

  for (const c of candidates) {
    if (!c) continue;

    // if already the full payload object
    if (looksLikeSchedulerFullPayload(c)) return c;

    // if output_json is object but wrapped
    if (isRecord(c) && looksLikeSchedulerFullPayload(c)) return c;

    // if stringified JSON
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
          : (answerText || "");

      const mergedOutputs: Record<string, unknown> = {
        ...(outputs ?? {}),
        text:
          (outputs?.text && typeof outputs.text === "string")
            ? outputs.text
            : (answerText || "Scheduler demo (operational)"),
      };

      // ✅ proof logs
      console.log("[demo] scheduler answer head", answerJson.slice(0, 32));
      console.log("[demo] scheduler answer looksJson", answerJson.trim().startsWith("{"));

      return {
        answer: answerJson,
        conversationId: "",
        messageId: "",
        outputs: mergedOutputs,
        ...(raw ? { raw } : {}),
      };
    }

    // conversation mode: keep human answer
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
    const raw = (await req.json()) as RunReqRaw;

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
      userId: raw.userId ? String(raw.userId) : "axtrace-mvp-user",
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
    });

    // ===============================
    // ✅ Tenant + Env context
    // ===============================
    const tenantId = resolveTenantId(req);
    const axEnv: AxEnv = inferEnvFromRequest(req);

    const policyVersion = (process.env.AX_HR_POLICY_VERSION || "default").trim() || "default";

    console.log("[/api/run] TENANT_CTX", {
      tenantId,
      env: axEnv,
      host: normalizeHost(req.headers.get("host") || ""),
      forwardedHost: normalizeHost(req.headers.get("x-forwarded-host") || ""),
    });

    // ===============================
    // Cache decision logs
    // ===============================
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

    // ===============================
    // ✅ DEMO APPS
    // ===============================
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

        if (stored) console.log("[cache] STORED", { appKey: body.appKey, answerChars: payload.answer.length });
        else console.log("[cache] STORE_FAILED", { appKey: body.appKey });
      }

      return NextResponse.json({
        ...payload,
        cache: { hit: false, stored, agent: body.appKey },
      } satisfies ApiRunResponse);
    }

    // ===============================
    // Dify config (only for chatbot/chatflow)
    // ===============================
    const DIFY_BASE_URL = process.env.DIFY_BASE_URL;
    const DIFY_API_KEY = process.env[app.envKey];

    if (!DIFY_BASE_URL || !DIFY_API_KEY) {
      return NextResponse.json(
        { answer: "", error: "Missing Dify configuration" } satisfies ApiRunResponse,
        { status: 500 }
      );
    }

    const appType = app.type as DifyAppType;

    // ===============================
    // CACHE GET (Dify)
    // ===============================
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
        } satisfies ApiRunResponse);
      }
    }

    // ===============================
    // CHATFLOW
    // ===============================
    if (appType === "chatflow") {
      const resp = await fetch(`${DIFY_BASE_URL}/workflows/run`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${DIFY_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          inputs: {
            query: body.message,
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

        if (stored) console.log("[cache] STORED", { appKey: body.appKey, answerChars: payload.answer.length });
        else console.log("[cache] STORE_FAILED", { appKey: body.appKey });
      }

      return NextResponse.json({
        ...payload,
        cache: { hit: false, stored, agent: body.appKey },
      } satisfies ApiRunResponse);
    }

    // ===============================
    // CHATBOT
    // ===============================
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

    console.log("[dify] response", { appKey: body.appKey, answerChars: payload.answer.length });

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

      if (stored) console.log("[cache] STORED", { appKey: body.appKey, answerChars: payload.answer.length });
      else console.log("[cache] STORE_FAILED", { appKey: body.appKey });
    }

    return NextResponse.json({
      ...payload,
      cache: { hit: false, stored, agent: body.appKey },
    } satisfies ApiRunResponse);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ answer: "", error: msg } satisfies ApiRunResponse, {
      status: 500,
    });
  }
}