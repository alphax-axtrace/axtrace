// src/app/api/run/route.ts
/* ======================================================================
   CHANGELOG (local timestamp: 2026-02-27 17:10 +08:00)
   - Added PROOF LOGS for HR cache pilot:
     • [cache] decision
     • [cache] HIT
     • [cache] STORED
     • [cache] BYPASS
   - Logs are minimal and safe (no payload/raw dump)
   - Strict types, no any
   - Backward compatible

   CHANGELOG (local timestamp: 2026-03-02 08:xx +08:00)
   - ✅ cachePut now returns boolean (true=ddb wrote, false=skipped/failed)
   - ✅ [cache] STORED only logs when cachePut() returns true
   - ✅ Added [cache] STORE_FAILED log for visibility (no false positives)
   - ✅ Response cache.stored reflects actual write success
   - Backward compatible: request/response schema unchanged

   CHANGELOG (local timestamp: 2026-03-03 09:xx +08:00)
   - ✅ Mode standardisation: canonical mode is "conversation" | "operational"
   - ✅ Backward compatible input: accepts "conversational" as alias of "conversation"
   - ✅ Backward compatible header: x-ax-mode accepts "conversational" too
   - ✅ Cache keys stabilised: cacheGet/cachePut always receive canonical mode
   - No any; strict types preserved

   CHANGELOG (local timestamp: 2026-03-03 14:xx +08:00)
   - ✅ Added ENV visibility logs for Amplify Compute runtime debugging:
     • [cache] ENV_CHECK (existing)
     • [cache] AX_KEYS_PRESENT (safe)
     • [cache] AX_PRESENT_FLAGS (safe)
   - Restored chatflow path (workflows/run) to avoid breaking chatflow apps

   CHANGELOG (local timestamp: 2026-03-03 15:30 +08:00)
   - ✅ Added [/api/run] MODE_INPUTS log to prove what client sent (raw.mode / x-ax-mode)
   - Safe: logs only mode strings, no secrets

   CHANGELOG (local timestamp: 2026-03-03 16:10 +08:00)
   - ✅ FIX: allow appKey list to include "asset" (was missing; caused false 400 in some UIs)
   - ✅ FIX: Dify workflow id extraction simplified + type-safe
   - ✅ SAFETY: log MODE_INPUTS only after JSON parsed; keeps route stable

   CHANGELOG (local timestamp: 2026-03-03 16:35 +08:00)
   - ✅ UPGRADE: Generalised cache eligibility (no longer HR-only):
       • controlled by AX_CACHE_APP_ALLOWLIST (csv). If empty → allow all apps.
       • still only caches when stateless OR quick_prompt (promptId present)
       • keeps backward compatibility: existing env + payload unchanged
   ====================================================================== */

import { NextResponse } from "next/server";
import { getAppDef, type AppKey } from "@/components/portal/apps";

import {
  cacheGet,
  cachePut,
  type AudienceMode as CacheAudienceMode,
  type CachedPayload,
} from "@/lib/sharedCache";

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

function isAppKey(x: string): x is AppKey {
  // ✅ include asset if your UI calls it (safe)
  return ["tracey", "hr", "finance_flow", "seo_flow", "asset"].includes(x);
}

function isAudience(x: unknown): x is AudienceMode {
  return x === "employee" || x === "hr";
}

function asString(v: unknown): string {
  return typeof v === "string" ? v : "";
}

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
   Cache eligibility (Generalised)
   - Controlled via AX_CACHE_APP_ALLOWLIST (csv)
   - If allowlist empty -> allow all
   - Only cache when stateless OR quick_prompt(promptId present)
   ========================================================= */

function shouldUseCache(body: RunReq): boolean {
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

export async function POST(req: Request) {
  try {
    const raw = (await req.json()) as RunReqRaw;

    // ✅ TEMP proof: what did the client actually send?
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
    // ENV CHECK (Amplify Compute runtime proof)
    // ===============================
    const tenantId = (process.env.AX_TENANT_ID || "demo").trim() || "demo";
    const policyVersion =
      (process.env.AX_HR_POLICY_VERSION || "default").trim() || "default";

    console.log("[cache] ENV_CHECK", {
      AX_CACHE_ENABLED: process.env.AX_CACHE_ENABLED ?? "(undefined)",
      AX_CACHE_TABLE: process.env.AX_CACHE_TABLE ?? "(undefined)",
      AX_AWS_REGION: process.env.AX_AWS_REGION ?? "(undefined)",
      AX_CACHE_DEBUG: process.env.AX_CACHE_DEBUG ?? "(undefined)",
      tenantId,
      policyVersion,
    });

    // ✅ TEMP: list which AX_* keys exist (safe, no values)
    console.log("[cache] AX_KEYS_PRESENT", {
      keys: Object.keys(process.env)
        .filter((k) => k.startsWith("AX_"))
        .sort(),
    });

    // ✅ TEMP: presence flags (safe)
    console.log("[cache] AX_PRESENT_FLAGS", {
      AX_CACHE_ENABLED: process.env.AX_CACHE_ENABLED ? "(present)" : "(missing)",
      AX_CACHE_TABLE: process.env.AX_CACHE_TABLE ? "(present)" : "(missing)",
      AX_AWS_REGION: process.env.AX_AWS_REGION ? "(present)" : "(missing)",
      AX_CACHE_DEBUG: process.env.AX_CACHE_DEBUG ? "(present)" : "(missing)",
      AX_TENANT_ID: process.env.AX_TENANT_ID ? "(present)" : "(missing)",
      AX_HR_POLICY_VERSION: process.env.AX_HR_POLICY_VERSION ? "(present)" : "(missing)",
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

    if (!useCache) {
      console.log("[cache] BYPASS", { reason: "not eligible" });
    }

    // ===============================
    // CACHE GET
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
    // CHATFLOW (restored - DO NOT REMOVE)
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
      const outputs = (json?.data?.outputs ?? {}) as Record<string, unknown>;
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
          console.log("[cache] STORED", { appKey: body.appKey, answerChars: payload.answer.length });
        } else {
          console.log("[cache] STORE_FAILED", { appKey: body.appKey });
        }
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

      if (stored) {
        console.log("[cache] STORED", { appKey: body.appKey, answerChars: payload.answer.length });
      } else {
        console.log("[cache] STORE_FAILED", { appKey: body.appKey });
      }
    }

    return NextResponse.json({
      ...payload,
      cache: { hit: false, stored, agent: body.appKey },
    } satisfies ApiRunResponse);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ answer: "", error: msg } satisfies ApiRunResponse, { status: 500 });
  }
}