// src/lib/sharedCache.ts
// 🔁 DUMMY_COMPUTE_REFRESH: 2026-03-03 cache env injection test
import crypto from "crypto";

/**
 * Optional DynamoDB deps (only used when explicitly configured).
 * IMPORTANT: If you are API Gateway-only, you can remove these imports.
 */
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
} from "@aws-sdk/lib-dynamodb";

/* =========================================================
   Types
   ========================================================= */

/**
 * CHANGELOG (local timestamp: 2026-03-03 09:xx +08:00)
 * - Standardised cache mode to canonical:
 *     Mode = "operational" | "conversation"
 * - Backward-compatible cache reads:
 *     If canonical GET misses and mode==="conversation", also tries legacy "conversational" PK.
 * - Cache writes are canonical only (no new legacy entries).
 * - No any; strict types preserved.
 *
 * CHANGELOG (local timestamp: 2026-03-03 15:xx +08:00)
 * - ✅ FIX: Prefer API Gateway cache when AX_CACHE_API_BASE + AX_CACHE_API_KEY are present
 * - ✅ Prevents Amplify Compute error: "Could not load credentials from any providers"
 * - ✅ Backward compatible: same exports + same cacheGet/cachePut signatures
 * - ✅ cachePut returns boolean (true=stored, false=skipped/failed)
 * - ✅ Safe debug logs: no secrets; shows selected backend (api|ddb|off)
 */
export type Mode = "operational" | "conversation";
type LegacyMode = "conversational";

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
   Environment Config (SERVER ONLY)
   ========================================================= */

function envStr(name: string): string {
  const v = process.env[name];
  return typeof v === "string" ? v.trim() : "";
}

function envFlag(name: string, fallback = false): boolean {
  const raw = envStr(name);
  if (!raw) return fallback;
  const s = raw.toLowerCase();
  return s === "1" || s === "true" || s === "yes" || s === "on";
}

function envCsv(name: string): ReadonlyArray<string> {
  const raw = envStr(name);
  if (!raw) return [];
  return raw
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}

const CACHE_ENABLED = envFlag("AX_CACHE_ENABLED", false);
const CACHE_DEBUG = envFlag("AX_CACHE_DEBUG", false);

// API Gateway cache (preferred)
const CACHE_API_BASE = envStr("AX_CACHE_API_BASE").replace(/\/+$/, "");
const CACHE_API_KEY = envStr("AX_CACHE_API_KEY");

// DynamoDB fallback (only if you really want it)
const TABLE_NAME = envStr("AX_CACHE_TABLE");
const TTL_SECONDS = Number(envStr("AX_CACHE_TTL_SECONDS") || "604800"); // default 7 days
const AX_AWS_REGION = envStr("AX_AWS_REGION");

// Allowlist: if empty => allow all (backward compatible)
const APP_ALLOWLIST = envCsv("AX_CACHE_APP_ALLOWLIST");

/**
 * Backend selection:
 * - "api" if enabled + api base/key present
 * - else "ddb" if enabled + table present (and code can init)
 * - else "off"
 */
type CacheBackend = "api" | "ddb" | "off";
function selectBackend(): CacheBackend {
  if (!CACHE_ENABLED) return "off";
  if (CACHE_API_BASE && CACHE_API_KEY) return "api";
  if (TABLE_NAME) return "ddb";
  return "off";
}

function appAllowed(appKey: string): boolean {
  if (APP_ALLOWLIST.length === 0) return true;
  return APP_ALLOWLIST.includes(appKey);
}

/* =========================================================
   DynamoDB init (only used when backend === "ddb")
   ========================================================= */

const ddbDoc: DynamoDBDocumentClient | null =
  selectBackend() === "ddb" && TABLE_NAME
    ? DynamoDBDocumentClient.from(
        new DynamoDBClient(AX_AWS_REGION ? { region: AX_AWS_REGION } : {})
      )
    : null;

/* =========================================================
   Boot log (once)
   ========================================================= */

let printedBoot = false;
function bootLogOnce() {
  if (!CACHE_DEBUG) return;
  if (printedBoot) return;
  printedBoot = true;

  const backend = selectBackend();

  console.log("[cache/lib] boot", {
    enabled: CACHE_ENABLED,
    backend,
    allowlist: APP_ALLOWLIST.length ? APP_ALLOWLIST : "(all)",
    apiBase: CACHE_API_BASE ? "(present)" : "(missing)",
    apiKey: CACHE_API_KEY ? "(present)" : "(missing)",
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
   Keying Strategy (DDB shape preserved)
   =========================================================
   - promptId present → cross-mode PK (MODE omitted)
   - no promptId     → mode-isolated PK (MODE included)
   ========================================================= */

/**
 * Legacy export (kept for compatibility). Always includes MODE.
 * NOTE: This now uses canonical Mode values.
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
 * Internal PK builder (canonical by default)
 */
function buildCachePkForRequest(
  ctx: CacheCtx,
  input: CacheKeyInput,
  modeOverride?: Mode | LegacyMode
): string {
  const tenant = safeTrim(ctx.tenantId) || "demo";
  const appKey = safeTrim(ctx.appKey) || "unknown";
  const audience = safeTrim(ctx.audience) || "unknown";
  const policy = safeTrim(ctx.policyVersion) || "default";

  const modeRaw = modeOverride ?? ctx.mode;
  const mode = safeTrim(modeRaw) || "operational";

  const pid = safeTrim(input.promptId);

  // ✅ cross-mode quick prompt
  if (pid) {
    return `TENANT#${tenant}#APP#${appKey}#AUD#${audience}#POLICY#${policy}`;
  }

  // ✅ mode-isolated normal message
  return `TENANT#${tenant}#APP#${appKey}#MODE#${mode}#AUD#${audience}#POLICY#${policy}`;
}

/* =========================================================
   API Gateway client
   ========================================================= */

type ApiGetResponse = {
  payload?: CachedPayload | null;
  answer?: string; // legacy/compat
};

type ApiPutResponse = {
  stored?: boolean;
};

async function apiPostJson<T>(path: string, body: unknown): Promise<T | null> {
  const base = CACHE_API_BASE;
  const key = CACHE_API_KEY;

  if (!base || !key) return null;

  const url = `${base}${path.startsWith("/") ? "" : "/"}${path}`;

  const resp = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": key,
    },
    body: JSON.stringify(body),
  });

  if (!resp.ok) {
    console.log("[cache/api] non-200", { path, status: resp.status });
    return null;
  }

  const json = (await resp.json()) as T;
  return json;
}

/* =========================================================
   Shared gating
   ========================================================= */

function skipReason(ctx: CacheCtx): string | null {
  if (!CACHE_ENABLED) return "AX_CACHE_ENABLED!=1";
  if (!appAllowed(ctx.appKey)) return "app not allowlisted";
  const backend = selectBackend();
  if (backend === "off") return "backend=off (missing env)";
  if (backend === "ddb" && (!TABLE_NAME || !ddbDoc)) return "ddb not ready";
  if (backend === "api" && (!CACHE_API_BASE || !CACHE_API_KEY)) return "api not ready";
  return null;
}

/* =========================================================
   DDB internal GET/PUT
   ========================================================= */

async function ddbGetOnce(
  cache_pk: string,
  cache_sk: string,
  hasPromptId: boolean
): Promise<CachedPayload | null> {
  if (CACHE_DEBUG) {
    console.log("[cache/lib] DDB GET", {
      table: TABLE_NAME,
      pk: cache_pk,
      sk: cache_sk,
      hasPromptId,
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
      console.log("[cache/lib] DDB GET hit", { answerChars: answer.length });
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
    console.log("[cache/lib] DDB GET error", { msg });
    return null;
  }
}

async function ddbPutOnce(
  cache_pk: string,
  cache_sk: string,
  item: Record<string, unknown>
): Promise<boolean> {
  if (CACHE_DEBUG) {
    console.log("[cache/lib] DDB PUT", { table: TABLE_NAME, pk: cache_pk, sk: cache_sk });
  }

  try {
    await ddbDoc!.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: item,
      })
    );

    if (CACHE_DEBUG) console.log("[cache/lib] DDB PUT ok");
    return true;
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    console.log("[cache/lib] DDB PUT error", { msg });
    return false;
  }
}

/* =========================================================
   Public API
   ========================================================= */

export async function cacheGet(
  ctx: CacheCtx,
  input: CacheKeyInput
): Promise<CachedPayload | null> {
  bootLogOnce();

  const reason = skipReason(ctx);
  if (reason) {
    if (CACHE_DEBUG) console.log("[cache/lib] GET skip", { reason });
    return null;
  }

  const backend = selectBackend();
  const hasPromptId = Boolean(safeTrim(input.promptId));

  // =========================
  // API Gateway backend
  // =========================
  if (backend === "api") {
    if (CACHE_DEBUG) console.log("[cache/lib] backend", { backend: "api" });

    // send canonical first
    const res1 = await apiPostJson<ApiGetResponse>("/cache/get", {
      ctx,
      input,
      legacyModeFallback: false,
    });

    const p1 = res1?.payload ?? null;
    if (p1?.answer && p1.answer.trim()) return p1;

    const a1 = typeof res1?.answer === "string" ? res1.answer : "";
    if (a1.trim()) return { answer: a1 };

    // legacy fallback only if conversation
    if (ctx.mode !== "conversation") return null;

    const res2 = await apiPostJson<ApiGetResponse>("/cache/get", {
      ctx: { ...ctx, mode: "conversation" },
      input,
      legacyModeFallback: true, // let API optionally try "conversational"
    });

    const p2 = res2?.payload ?? null;
    if (p2?.answer && p2.answer.trim()) return p2;

    const a2 = typeof res2?.answer === "string" ? res2.answer : "";
    return a2.trim() ? { answer: a2 } : null;
  }

  // =========================
  // DynamoDB backend (legacy)
  // =========================
  if (backend === "ddb") {
    const cache_sk = buildCacheSk(input);

    // 1) Canonical read
    const pkCanonical = buildCachePkForRequest(ctx, input);
    const canonicalHit = await ddbGetOnce(pkCanonical, cache_sk, hasPromptId);
    if (canonicalHit) return canonicalHit;

    // 2) Legacy fallback read (ONLY for conversation mode)
    if (ctx.mode !== "conversation") return null;

    const pkLegacy = buildCachePkForRequest(ctx, input, "conversational");
    return await ddbGetOnce(pkLegacy, cache_sk, hasPromptId);
  }

  return null;
}

export async function cachePut(
  ctx: CacheCtx,
  input: CacheKeyInput,
  payload: Omit<CachedPayload, "cachedAt">
): Promise<boolean> {
  bootLogOnce();

  const reason = skipReason(ctx);
  if (reason) {
    if (CACHE_DEBUG) console.log("[cache/lib] PUT skip", { reason });
    return false;
  }

  const backend = selectBackend();

  if (!payload.answer || !payload.answer.trim()) return false;

  // =========================
  // API Gateway backend
  // =========================
  if (backend === "api") {
    if (CACHE_DEBUG) console.log("[cache/lib] backend", { backend: "api" });

    const res = await apiPostJson<ApiPutResponse>("/cache/put", {
      ctx, // canonical write only
      input,
      payload,
    });

    const stored = Boolean(res?.stored);
    if (CACHE_DEBUG) console.log("[cache/lib] API PUT", { stored });
    return stored;
  }

  // =========================
  // DynamoDB backend (legacy)
  // =========================
  if (backend === "ddb") {
    const cache_pk = buildCachePkForRequest(ctx, input); // canonical only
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
      console.log("[cache/lib] DDB PUT meta", {
        hasPromptId: Boolean(pid),
        answerChars: (payload.answer || "").length,
      });
    }

    return await ddbPutOnce(cache_pk, cache_sk, item);
  }

  return false;
}