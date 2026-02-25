// src/lib/sharedCache.ts
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
} from "@aws-sdk/lib-dynamodb";
import crypto from "crypto";

export type Mode = "operational" | "conversational";
export type AudienceMode = "employee" | "hr";

export type CacheCtx = {
  tenantId: string; // e.g. "demo"
  appKey: string; // e.g. "hr"
  mode: Mode;
  audience?: AudienceMode;
  policyVersion: string; // e.g. "EMA1968_demo_v1"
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

const CACHE_ENABLED = (process.env.AX_CACHE_ENABLED || "0") === "1";
const TABLE_NAME = (process.env.AX_CACHE_TABLE || "").trim();
const TTL_SECONDS = Number(process.env.AX_CACHE_TTL_SECONDS || "604800"); // default 7 days
const AWS_REGION = (process.env.AWS_REGION || "").trim();

const ddbDoc: DynamoDBDocumentClient | null =
  CACHE_ENABLED && TABLE_NAME
    ? DynamoDBDocumentClient.from(
        new DynamoDBClient(AWS_REGION ? { region: AWS_REGION } : {})
      )
    : null;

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

export function normalizeQuestion(q: string): string {
  return String(q || "")
    .toLowerCase()
    .trim()
    // keep unicode letters/numbers/spaces; remove punctuation
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ");
}

function sha256Hex(s: string): string {
  return crypto.createHash("sha256").update(s).digest("hex");
}

export function buildCachePk(ctx: CacheCtx): string {
  const tenant = ctx.tenantId || "demo";
  const appKey = ctx.appKey || "unknown";
  const mode = ctx.mode || "operational";
  const audience = ctx.audience || "unknown";
  const policy = ctx.policyVersion || "default";
  return `TENANT#${tenant}#APP#${appKey}#MODE#${mode}#AUD#${audience}#POLICY#${policy}`;
}

export function buildCacheSk(input: CacheKeyInput): string {
  if (input.promptId && input.promptId.trim()) {
    return `PROMPT#${input.promptId.trim()}`;
  }
  const nq = normalizeQuestion(input.message);
  return `QH#${sha256Hex(nq)}`;
}

/* =========================
   Public API
   ========================= */

export async function cacheGet(
  ctx: CacheCtx,
  input: CacheKeyInput
): Promise<CachedPayload | null> {
  if (!CACHE_ENABLED || !ddbDoc || !TABLE_NAME) return null;

  const cache_pk = buildCachePk(ctx);
  const cache_sk = buildCacheSk(input);

  const resp = await ddbDoc.send(
    new GetCommand({
      TableName: TABLE_NAME,
      Key: { cache_pk, cache_sk },
      ConsistentRead: false,
    })
  );

  const itemUnknown: unknown = resp.Item;
  if (!isRecord(itemUnknown)) return null;

  const ttl = asNumber(itemUnknown.ttl, 0);
  if (ttl > 0 && ttl <= nowEpochSeconds()) return null; // TTL is eventual; guard anyway

  const answer = asString(itemUnknown.answer, "");
  if (!answer.trim()) return null;

  return {
    answer,
    conversationId: asString(itemUnknown.conversationId, ""),
    messageId: asString(itemUnknown.messageId, ""),
    outputs: asRecord(itemUnknown.outputs),
    usage: itemUnknown.usage,
    raw: itemUnknown.raw,
    cachedAt: asNumber(itemUnknown.createdAt, 0) || undefined,
  };
}

export async function cachePut(
  ctx: CacheCtx,
  input: CacheKeyInput,
  payload: Omit<CachedPayload, "cachedAt">
): Promise<void> {
  if (!CACHE_ENABLED || !ddbDoc || !TABLE_NAME) return;

  const cache_pk = buildCachePk(ctx);
  const cache_sk = buildCacheSk(input);

  const createdAt = nowEpochSeconds();
  const ttl = createdAt + TTL_SECONDS;

  // Keep cache item slim to avoid DynamoDB 400KB limit.
  // Store `raw` only if you're sure it's small enough.
  const item: Record<string, unknown> = {
    cache_pk,
    cache_sk,
    createdAt,
    ttl,

    tenantId: ctx.tenantId,
    appKey: ctx.appKey,
    mode: ctx.mode,
    audience: ctx.audience || "unknown",
    policyVersion: ctx.policyVersion,

    // useful debug/audit
    promptId: input.promptId ? input.promptId.trim() : "",
    normalizedQuestion: input.promptId ? "" : normalizeQuestion(input.message),

    // payload
    answer: payload.answer || "",
    conversationId: payload.conversationId || "",
    messageId: payload.messageId || "",
    outputs: payload.outputs || undefined,
    usage: payload.usage ?? undefined,

    // ⚠️ optional — commented by default for safety
    // raw: payload.raw ?? undefined,
  };

  await ddbDoc.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: item,
    })
  );
}