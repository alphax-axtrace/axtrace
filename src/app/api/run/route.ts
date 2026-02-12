import { NextResponse } from "next/server";
import { getAppDef, type AppKey } from "@/components/portal/apps";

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

  // ✅ NEW (optional, backward compatible)
  audience?: AudienceMode;
};

type RunReq = {
  appKey: AppKey;
  message: string;
  conversationId?: string;
  userId?: string;

  // ✅ NEW
  audience?: AudienceMode;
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
      audience: isAudience(raw.audience) ? raw.audience : undefined, // ✅ safe
    };

    const app = getAppDef(body.appKey);
console.log("[/api/run] app", {
  key: app.key,
  type: app.type,
  envKey: app.envKey,
  audience: body.audience,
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
            // ✅ NEW: pass audience if provided
            ...(body.audience ? { audience: body.audience } : {}),
          },
          response_mode: "blocking",
          user: body.userId,
        }),
      });

      const json = (await resp.json()) as WorkflowRunResponse;
      const outputs = json?.data?.outputs ?? {};
      const text = extractWorkflowText(outputs);

      return NextResponse.json({
        answer: text,
        conversationId: "",
        messageId: json?.data?.id || "",
        outputs,
        raw: json,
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
        // ✅ NEW: safe optional inputs (Dify ignores unknown fields if not used)
        inputs: body.audience ? { audience: body.audience } : {},
        query: body.message,
        response_mode: "blocking",
        conversation_id: body.conversationId || "",
        user: body.userId,
      }),
    });

    const json = (await resp.json()) as ChatMessageResponse;

    return NextResponse.json({
      answer: json.answer || "",
      conversationId: json.conversation_id || "",
      messageId: json.message_id || "",
      usage: json.metadata || null,
      raw: json,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ answer: "", error: msg }, { status: 500 });
  }
}
