// src/app/api/run/route.ts
import { NextResponse } from "next/server";
import { getAppDef, type AppKey } from "@/components/portal/apps";

// ✅ HR-only cache (pilot)
import { cacheGet, cachePut, type AudienceMode as CacheAudienceMode } from "@/lib/sharedCache";

/**
 * IMPORTANT:
 * We define our own safe union here so we are not dependent
 * on overly-narrow types inside AppDef.
 */
type DifyAppType = "chatbot" | "chatflow";

type AudienceMode = "employee" | "hr";

type RunReqRaw = {
  appKey: string;
  message: string;
  conversationId?: string;
  userId?: string;

  // ✅ optional (backward compatible)
  audience?: AudienceMode;

  // ✅ optional (future quick prompts)
  promptId?: string;

  // ✅ optional (future; else header x-ax-mode; else default operational)
  mode?: "operational" | "conversational";
};

type RunReq = {
  appKey: AppKey;
  message: string;
  conversationId?: string;
  userId?: string;
  audience?: AudienceMode;

  promptId?: string;
  mode?: "operational" | "conversational";
};

type WorkflowRunResponse = {
  data?: {
    id?: string;
    outputs?: Record<string, unknown>;
    status?: string;
    error?: string;
  };
};

type ChatMessageResponse = {
  answer?: string;
  conversation_id?: string;
  message_id?: string;
  metadata?: unknown;
};

function isAppKey(x: string): x is AppKey {
  return ["tracey", "hr", "finance_flow", "seo_flow"].includes(x);
}

function isAudience(x: unknown): x is AudienceMode {
  return x === "employee" || x === "hr";
}

function asString(v: unknown): string {
  return typeof v === "string" ? v : "";
}

function extractWorkflowText(outputs?: Record<string, unknown>): string {
  if (!outputs) return "";

  const candidates = [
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

function readMode(raw: RunReqRaw, req: Request): "operational" | "conversational" {
  const m1 = (raw.mode || "").toLowerCase();
  if (m1 === "operational" || m1 === "conversational") return m1;

  const m2 = (req.headers.get("x-ax-mode") || "").toLowerCase();
  if (m2 === "operational" || m2 === "conversational") return m2 as "operational" | "conversational";

  return "operational";
}

/**
 * ✅ Pilot rule:
 * Cache only for HR, and only when it is safe (stateless) OR explicit quick prompt.
 * - HR only: appKey === "hr"
 * - Safe default: cache only if conversationId is empty
 * - If you later add promptId from Quick Prompts, promptId also qualifies for caching
 */
function shouldUseHrCache(body: RunReq): boolean {
  const enabled = (process.env.AX_CACHE_ENABLED || "0") === "1";
  if (!enabled) return false;

  if (body.appKey !== "hr") return false;

  const isStateless = !body.conversationId;
  const isQuickPrompt = !!(body.promptId && body.promptId.trim());

  return isQuickPrompt || isStateless;
}

export async function POST(req: Request) {
  try {
    const raw = (await req.json()) as RunReqRaw;

    if (!raw?.appKey || !isAppKey(raw.appKey)) {
      return NextResponse.json(
        { answer: "", error: `Invalid appKey: ${raw?.appKey}` },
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

    console.log("[/api/run] app", {
      key: app.key,
      type: app.type,
      envKey: app.envKey,
      audience: body.audience,
      mode: body.mode,
      promptId: body.promptId,
      conversationId: body.conversationId ? "(present)" : "(empty)",
    });

    const DIFY_BASE_URL = process.env.DIFY_BASE_URL;
    const DIFY_API_KEY = process.env[app.envKey];

    if (!DIFY_BASE_URL) {
      return NextResponse.json(
        { answer: "", error: "Missing DIFY_BASE_URL" },
        { status: 500 }
      );
    }

    if (!DIFY_API_KEY) {
      return NextResponse.json(
        { answer: "", error: `Missing API key for ${app.key} (${app.envKey})` },
        { status: 500 }
      );
    }

    /**
     * SAFELY coerce app.type to union
     * This avoids TypeScript "no overlap" narrowing issues
     */
    const appType = app.type as DifyAppType;

    // ===============================
    // ✅ HR-ONLY: Cache GET (before Dify)
    // ===============================
    const useHrCache = shouldUseHrCache(body);

    const tenantId = (process.env.AX_TENANT_ID || "demo").trim() || "demo";
    const policyVersion = (process.env.AX_HR_POLICY_VERSION || "default").trim() || "default";

    if (useHrCache) {
      const cached = await cacheGet(
        {
          tenantId,
          appKey: body.appKey,
          mode: body.mode || "operational",
          audience: body.audience as CacheAudienceMode | undefined,
          policyVersion,
        },
        { promptId: body.promptId, message: body.message }
      );

      if (cached?.answer) {
        return NextResponse.json({
          ...cached,
          cache: {
            hit: true,
            stored: false,
            agent: body.appKey,
            keyType: body.promptId ? "promptId" : "hash",
          },
        });
      }
    }

    // ===============================
    // ✅ CHATFLOW (Workflow)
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
      const outputs = json?.data?.outputs ?? {};
      const text = extractWorkflowText(outputs);

      const payload = {
        answer: text,
        conversationId: "",
        messageId: json?.data?.id || "",
        outputs,
        raw: json,
      };

      if (useHrCache) {
        await cachePut(
          {
            tenantId,
            appKey: body.appKey,
            mode: body.mode || "operational",
            audience: body.audience as CacheAudienceMode | undefined,
            policyVersion,
          },
          { promptId: body.promptId, message: body.message },
          payload
        );
      }

      return NextResponse.json({
        ...payload,
        cache: {
          hit: false,
          stored: useHrCache,
          agent: body.appKey,
        },
      });
    }

    // ===============================
    // ✅ CHATBOT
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

    const payload = {
      answer: json.answer || "",
      conversationId: json.conversation_id || "",
      messageId: json.message_id || "",
      usage: json.metadata || null,
      raw: json,
    };

    if (useHrCache) {
      await cachePut(
        {
          tenantId,
          appKey: body.appKey,
          mode: body.mode || "operational",
          audience: body.audience as CacheAudienceMode | undefined,
          policyVersion,
        },
        { promptId: body.promptId, message: body.message },
        payload
      );
    }
    //console.log("raw answer:", json.answer);
    return NextResponse.json({
      ...payload,
      cache: {
        hit: false,
        stored: useHrCache,
        agent: body.appKey,
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ answer: "", error: msg }, { status: 500 });
  }
}