// src/lib/sharedCache.ts
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
} from "@aws-sdk/lib-dynamodb";
import crypto from "crypto";

/* =========================================================
   Types
   ========================================================= */

export type Mode = "operational" | "conversational";
export type AudienceMode = "employee" | "hr";

export type CacheCtx = {
  tenantId: string;
  appKey: string;
  mode: Mode;
  audience?: AudienceMode;
  policyVersion: string;
};

export type CacheKeyInput = {
  promptId?: string;
  message: string;
};

export type CachedPayload = {
  answer: string;
  conversationId?: string;
  messageId?: string;
  outputs?: Record<string, unknown>;
  usage?: unknown;
  raw?: unknown;
  cachedAt?: number; // epoch seconds (createdAt)
};

/* =========================================================
   Environment Config
   ========================================================= */

const CACHE_ENABLED = (process.env.AX_CACHE_ENABLED || "0") === "1";
const CACHE_DEBUG = (process.env.AX_CACHE_DEBUG || "0") === "1";
const TABLE_NAME = (process.env.AX_CACHE_TABLE || "").trim();
const TTL_SECONDS = Number(process.env.AX_CACHE_TTL_SECONDS || "604800"); // default 7 days
const AX_AWS_REGION = (process.env.AX_AWS_REGION || "").trim();

const ddbDoc: DynamoDBDocumentClient | null =
  CACHE_ENABLED && TABLE_NAME
    ? DynamoDBDocumentClient.from(
        new DynamoDBClient(AX_AWS_REGION ? { region: AX_AWS_REGION } : {})
      )
    : null;

// Print config ONCE per server start (or per cold start)
let printedBoot = false;
function bootLogOnce() {
  if (!CACHE_DEBUG) return;
  if (printedBoot) return;
  printedBoot = true;

  console.log("[cache/lib] boot", {
    enabled: CACHE_ENABLED,
    table: TABLE_NAME || "(empty)",
    region: AX_AWS_REGION || "(sdk default)",
    ttlSeconds: TTL_SECONDS,
    ddbReady: Boolean(ddbDoc),
  });
}

/* =========================
   Small helpers (no any)
   ========================= */

function nowEpochSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function asString(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

function asNumber(v: unknown, fallback = 0): number {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}

function asRecord(v: unknown): Record<string, unknown> | undefined {
  return isRecord(v) ? v : undefined;
}

function safeTrim(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

export function normalizeQuestion(q: string): string {
  return String(q || "")
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ");
}

function sha256Hex(s: string): string {
  return crypto.createHash("sha256").update(s).digest("hex");
}

/* =========================================================
   Keying Strategy
   =========================================================
   - promptId present → cross-mode PK (MODE omitted)
   - no promptId     → mode-isolated PK (MODE included)
   ========================================================= */

/**
 * Legacy export (kept for compatibility). Always includes MODE.
 */
export function buildCachePk(ctx: CacheCtx): string {
  const tenant = ctx.tenantId || "demo";
  const appKey = ctx.appKey || "unknown";
  const mode = ctx.mode || "operational";
  const audience = ctx.audience || "unknown";
  const policy = ctx.policyVersion || "default";
  return `TENANT#${tenant}#APP#${appKey}#MODE#${mode}#AUD#${audience}#POLICY#${policy}`;
}

/**
 * SK builder (unchanged)
 */
export function buildCacheSk(input: CacheKeyInput): string {
  const pid = safeTrim(input.promptId);
  if (pid) return `PROMPT#${pid}`;

  const nq = normalizeQuestion(input.message);
  return `QH#${sha256Hex(nq)}`;
}

/**
 * Internal PK builder (NEW logic)
 */
function buildCachePkForRequest(ctx: CacheCtx, input: CacheKeyInput): string {
  const tenant = safeTrim(ctx.tenantId) || "demo";
  const appKey = safeTrim(ctx.appKey) || "unknown";
  const audience = safeTrim(ctx.audience) || "unknown";
  const policy = safeTrim(ctx.policyVersion) || "default";
  const mode = safeTrim(ctx.mode) || "operational";

  const pid = safeTrim(input.promptId);

  // ✅ cross-mode quick prompt
  if (pid) {
    return `TENANT#${tenant}#APP#${appKey}#AUD#${audience}#POLICY#${policy}`;
  }

  // ✅ mode-isolated normal message
  return `TENANT#${tenant}#APP#${appKey}#MODE#${mode}#AUD#${audience}#POLICY#${policy}`;
}

function skipReason(): string | null {
  if (!CACHE_ENABLED) return "AX_CACHE_ENABLED!=1";
  if (!TABLE_NAME) return "AX_CACHE_TABLE empty";
  if (!ddbDoc) return "ddbDoc not initialized";
  return null;
}

/* =========================
   Public API
   ========================= */

export async function cacheGet(
  ctx: CacheCtx,
  input: CacheKeyInput
): Promise<CachedPayload | null> {
  bootLogOnce();

  const reason = skipReason();
  if (reason) {
    if (CACHE_DEBUG) console.log("[cache/lib] GET skip", { reason });
    return null;
  }

  const cache_pk = buildCachePkForRequest(ctx, input);
  const cache_sk = buildCacheSk(input);

  if (CACHE_DEBUG) {
    console.log("[cache/lib] GET", {
      table: TABLE_NAME,
      pk: cache_pk,
      sk: cache_sk,
      hasPromptId: Boolean(safeTrim(input.promptId)),
    });
  }

  try {
    const resp = await ddbDoc!.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: { cache_pk, cache_sk },
        ConsistentRead: false,
      })
    );

    const itemUnknown: unknown = resp.Item;
    if (!isRecord(itemUnknown)) return null;

    const ttl = asNumber(itemUnknown.ttl, 0);
    if (ttl > 0 && ttl <= nowEpochSeconds()) return null;

    const answer = asString(itemUnknown.answer, "");
    if (!answer.trim()) return null;

    if (CACHE_DEBUG) {
      console.log("[cache/lib] GET hit", { answerChars: answer.length });
    }

    return {
      answer,
      conversationId: asString(itemUnknown.conversationId, ""),
      messageId: asString(itemUnknown.messageId, ""),
      outputs: asRecord(itemUnknown.outputs),
      usage: itemUnknown.usage,
      raw: itemUnknown.raw,
      cachedAt: asNumber(itemUnknown.createdAt, 0) || undefined,
    };
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    console.log("[cache/lib] GET error", { msg });
    return null;
  }
}

export async function cachePut(
  ctx: CacheCtx,
  input: CacheKeyInput,
  payload: Omit<CachedPayload, "cachedAt">
): Promise<boolean> {
  bootLogOnce();

  const reason = skipReason();
  if (reason) {
    if (CACHE_DEBUG) console.log("[cache/lib] PUT skip", { reason });
    return false;
  }

  const cache_pk = buildCachePkForRequest(ctx, input);
  const cache_sk = buildCacheSk(input);

  const createdAt = nowEpochSeconds();
  const ttl = createdAt + TTL_SECONDS;

  const pid = safeTrim(input.promptId);

  const item: Record<string, unknown> = {
    cache_pk,
    cache_sk,
    createdAt,
    ttl,

    tenantId: ctx.tenantId,
    appKey: ctx.appKey,

    // stored for audit even if omitted from PK for quick prompts
    mode: ctx.mode,

    audience: ctx.audience || "unknown",
    policyVersion: ctx.policyVersion,

    promptId: pid,
    normalizedQuestion: pid ? "" : normalizeQuestion(input.message),

    answer: payload.answer || "",
    conversationId: payload.conversationId || "",
    messageId: payload.messageId || "",
    outputs: payload.outputs || undefined,
    usage: payload.usage ?? undefined,
  };

  if (CACHE_DEBUG) {
    console.log("[cache/lib] PUT", {
      table: TABLE_NAME,
      pk: cache_pk,
      sk: cache_sk,
      hasPromptId: Boolean(pid),
      answerChars: (payload.answer || "").length,
    });
  }

  try {
    await ddbDoc!.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: item,
      })
    );

    if (CACHE_DEBUG) console.log("[cache/lib] PUT ok");

    return true;
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    console.log("[cache/lib] PUT error", { msg });
    return false;
  }
}