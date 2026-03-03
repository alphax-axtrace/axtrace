// src/lib/sharedCache.ts
/* ======================================================================
   AxTrace Shared Cache (SERVER-ONLY)
   - Supports API Gateway cache (preferred) + optional DynamoDB fallback
   - Strict types, no `any`
   - Backward compatible exports + signatures

   CHANGELOG (local timestamp: 2026-03-03 09:xx +08:00)
   - Standardised cache mode to canonical:
       Mode = "operational" | "conversation"
   - Backward-compatible cache reads:
       If canonical GET misses and mode==="conversation", also tries legacy "conversational" PK.
   - Cache writes are canonical only (no new legacy entries).
   - No any; strict types preserved.

   CHANGELOG (local timestamp: 2026-03-03 15:xx +08:00)
   - ✅ Prefer API Gateway cache when AX_CACHE_API_BASE + AX_CACHE_API_KEY are present
   - ✅ Prevents Amplify Compute error: "Could not load credentials from any providers"
   - ✅ Backward compatible: same exports + same cacheGet/cachePut signatures
   - ✅ cachePut returns boolean (true=stored, false=skipped/failed)
   - ✅ Safe debug logs: no secrets; shows selected backend (api|ddb|off)

   CHANGELOG (local timestamp: 2026-03-03 15:45 +08:00)
   - ✅ FIX: Do NOT freeze backend selection at module import time.
       Backend selection + DDB client init are resolved lazily (per call).
       Prevents "stale DDB backend" when env vars are injected at runtime.
   - ✅ Added VERSION proof log (safe) to confirm deployed compute bundle

   CHANGELOG (local timestamp: 2026-03-03 16:10 +08:00)
   - ✅ FIX: API Gateway body is now backward compatible with common Lambda schemas:
       Sends BOTH nested {ctx,input,payload} AND flat top-level fields in BOTH
       camelCase AND snake_case (tenant_id, app_key, policy_version, prompt_id, message, etc.)
       This resolves API 400s like: "tenant_id, app_key, message are required".
   - ✅ Better API error visibility: logs response body snippet (safe) on non-200
   ====================================================================== */

import crypto from "crypto";

/**
 * Optional DynamoDB deps (only used when explicitly configured).
 * If you are API Gateway-only, you may remove these imports later.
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
   Environment helpers (SERVER ONLY)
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

/* =========================================================
   Runtime config snapshot (evaluated at call time)
   ========================================================= */

type CacheBackend = "api" | "ddb" | "off";

type CacheRuntime = {
  enabled: boolean;
  debug: boolean;

  // api gateway cache
  apiBase: string;
  apiKeyPresent: boolean;

  // ddb fallback
  table: string;
  region: string;
  ttlSeconds: number;

  // allowlist
  allowlist: ReadonlyArray<string>;
};

function getRuntime(): CacheRuntime {
  const enabled = envFlag("AX_CACHE_ENABLED", false);
  const debug = envFlag("AX_CACHE_DEBUG", false);

  const apiBase = envStr("AX_CACHE_API_BASE").replace(/\/+$/, "");
  const apiKey = envStr("AX_CACHE_API_KEY");

  const table = envStr("AX_CACHE_TABLE");
  const region = envStr("AX_AWS_REGION");
  const ttlSeconds = Number(envStr("AX_CACHE_TTL_SECONDS") || "604800");

  const allowlist = envCsv("AX_CACHE_APP_ALLOWLIST");

  return {
    enabled,
    debug,
    apiBase,
    apiKeyPresent: Boolean(apiKey),
    table,
    region,
    ttlSeconds: Number.isFinite(ttlSeconds) && ttlSeconds > 0 ? ttlSeconds : 604800,
    allowlist,
  };
}

function selectBackend(rt: CacheRuntime): CacheBackend {
  if (!rt.enabled) return "off";
  if (rt.apiBase && rt.apiKeyPresent) return "api";
  if (rt.table) return "ddb";
  return "off";
}

function appAllowed(rt: CacheRuntime, appKey: string): boolean {
  if (rt.allowlist.length === 0) return true; // backward compatible
  return rt.allowlist.includes(appKey);
}

/* =========================================================
   Lazy DDB init (only if needed)
   ========================================================= */

let ddbDocCached: DynamoDBDocumentClient | null = null;
let ddbDocKey: string = "";

function getDdbDoc(rt: CacheRuntime): DynamoDBDocumentClient | null {
  if (!rt.table) return null;

  // Key by table+region to avoid cross-env reuse in long-lived processes
  const key = `${rt.table}::${rt.region || "(sdk-default)"}`;
  if (ddbDocCached && ddbDocKey === key) return ddbDocCached;

  const client = new DynamoDBClient(rt.region ? { region: rt.region } : {});
  ddbDocCached = DynamoDBDocumentClient.from(client);
  ddbDocKey = key;

  return ddbDocCached;
}

/* =========================================================
   Boot log (once per cold start)
   ========================================================= */

let printedBoot = false;

function bootLogOnce(rt: CacheRuntime) {
  if (!rt.debug) return;
  if (printedBoot) return;
  printedBoot = true;

  const backend = selectBackend(rt);

  console.log("[cache/lib] VERSION", "sharedCache@2026-03-03T16:10+08");
  console.log("[cache/lib] boot", {
    enabled: rt.enabled,
    backend,
    allowlist: rt.allowlist.length ? rt.allowlist : "(all)",
    apiBase: rt.apiBase ? "(present)" : "(missing)",
    apiKey: rt.apiKeyPresent ? "(present)" : "(missing)",
    table: rt.table || "(empty)",
    region: rt.region || "(sdk default)",
    ttlSeconds: rt.ttlSeconds,
    ddbReady: backend === "ddb" ? Boolean(getDdbDoc(rt)) : false,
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

  // cross-mode quick prompt
  if (pid) {
    return `TENANT#${tenant}#APP#${appKey}#AUD#${audience}#POLICY#${policy}`;
  }

  // mode-isolated normal message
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

/**
 * Build request body that is compatible with multiple Lambda/API schemas:
 * - nested: { ctx, input, payload }
 * - flat camelCase: tenantId, appKey, policyVersion, promptId, ...
 * - flat snake_case: tenant_id, app_key, policy_version, prompt_id, ...
 */
function buildCompatBody(
  ctx: CacheCtx,
  input: CacheKeyInput,
  payload?: Omit<CachedPayload, "cachedAt">,
  extra?: Record<string, unknown>
): Record<string, unknown> {
  const tenantId = ctx.tenantId;
  const appKey = ctx.appKey;
  const mode = ctx.mode;
  const audience = ctx.audience ?? "unknown";
  const policyVersion = ctx.policyVersion;
  const promptId = input.promptId ?? "";
  const message = input.message ?? "";

  const flat: Record<string, unknown> = {
    // camelCase
    tenantId,
    appKey,
    mode,
    audience,
    policyVersion,
    promptId,
    message,

    // snake_case (your API error proves these are REQUIRED)
    tenant_id: tenantId,
    app_key: appKey,
    policy_version: policyVersion,
    prompt_id: promptId,
  };

  if (payload) {
    const answer = payload.answer ?? "";
    const conversationId = payload.conversationId ?? "";
    const messageId = payload.messageId ?? "";

    Object.assign(flat, {
      // camelCase
      answer,
      conversationId,
      messageId,
      outputs: payload.outputs ?? undefined,
      usage: payload.usage ?? undefined,

      // snake_case
      conversation_id: conversationId,
      message_id: messageId,
    });
  }

  return {
    // structured (newer schema)
    ctx,
    input,
    ...(payload ? { payload } : {}),

    // flat (compat)
    ...flat,

    ...(extra ?? {}),
  };
}

async function apiPostJson<T>(
  rt: CacheRuntime,
  path: string,
  body: unknown
): Promise<T | null> {
  const base = rt.apiBase;
  const key = envStr("AX_CACHE_API_KEY"); // read at call time (avoid stale)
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
    const text = await resp.text().catch(() => "");
    console.log("[cache/api] non-200", {
      path,
      status: resp.status,
      body: text.slice(0, 800),
    });
    return null;
  }

  const json = (await resp.json()) as T;
  return json;
}

/* =========================================================
   Shared gating
   ========================================================= */

function skipReason(rt: CacheRuntime, ctx: CacheCtx): string | null {
  if (!rt.enabled) return "AX_CACHE_ENABLED!=1";
  if (!appAllowed(rt, ctx.appKey)) return "app not allowlisted";

  const backend = selectBackend(rt);

  if (backend === "off") return "backend=off (missing env)";
  if (backend === "api" && (!rt.apiBase || !rt.apiKeyPresent)) return "api not ready";
  if (backend === "ddb" && (!rt.table || !getDdbDoc(rt))) return "ddb not ready";

  return null;
}

/* =========================================================
   DDB internal GET/PUT
   ========================================================= */

async function ddbGetOnce(
  rt: CacheRuntime,
  cache_pk: string,
  cache_sk: string,
  hasPromptId: boolean
): Promise<CachedPayload | null> {
  if (rt.debug) {
    console.log("[cache/lib] DDB GET", {
      table: rt.table,
      pk: cache_pk,
      sk: cache_sk,
      hasPromptId,
    });
  }

  const ddbDoc = getDdbDoc(rt);
  if (!ddbDoc) return null;

  try {
    const resp = await ddbDoc.send(
      new GetCommand({
        TableName: rt.table,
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

    if (rt.debug) {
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
  rt: CacheRuntime,
  cache_pk: string,
  cache_sk: string,
  item: Record<string, unknown>
): Promise<boolean> {
  if (rt.debug) {
    console.log("[cache/lib] DDB PUT", { table: rt.table, pk: cache_pk, sk: cache_sk });
  }

  const ddbDoc = getDdbDoc(rt);
  if (!ddbDoc) return false;

  try {
    await ddbDoc.send(
      new PutCommand({
        TableName: rt.table,
        Item: item,
      })
    );

    if (rt.debug) console.log("[cache/lib] DDB PUT ok");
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
  const rt = getRuntime();
  bootLogOnce(rt);

  const reason = skipReason(rt, ctx);
  if (reason) {
    if (rt.debug) console.log("[cache/lib] GET skip", { reason });
    return null;
  }

  const backend = selectBackend(rt);
  const hasPromptId = Boolean(safeTrim(input.promptId));

  // =========================
  // API Gateway backend
  // =========================
  if (backend === "api") {
    if (rt.debug) console.log("[cache/lib] backend", { backend: "api" });

    // canonical first
    const res1 = await apiPostJson<ApiGetResponse>(
      rt,
      "/cache/get",
      buildCompatBody(ctx, input, undefined, { legacyModeFallback: false })
    );

    const p1 = res1?.payload ?? null;
    if (p1?.answer && p1.answer.trim()) return p1;

    const a1 = typeof res1?.answer === "string" ? res1.answer : "";
    if (a1.trim()) return { answer: a1 };

    // legacy fallback only if conversation
    if (ctx.mode !== "conversation") return null;

    const res2 = await apiPostJson<ApiGetResponse>(
      rt,
      "/cache/get",
      buildCompatBody({ ...ctx, mode: "conversation" }, input, undefined, {
        legacyModeFallback: true,
      })
    );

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
    const canonicalHit = await ddbGetOnce(rt, pkCanonical, cache_sk, hasPromptId);
    if (canonicalHit) return canonicalHit;

    // 2) Legacy fallback read (ONLY for conversation mode)
    if (ctx.mode !== "conversation") return null;

    const pkLegacy = buildCachePkForRequest(ctx, input, "conversational");
    return await ddbGetOnce(rt, pkLegacy, cache_sk, hasPromptId);
  }

  return null;
}

export async function cachePut(
  ctx: CacheCtx,
  input: CacheKeyInput,
  payload: Omit<CachedPayload, "cachedAt">
): Promise<boolean> {
  const rt = getRuntime();
  bootLogOnce(rt);

  const reason = skipReason(rt, ctx);
  if (reason) {
    if (rt.debug) console.log("[cache/lib] PUT skip", { reason });
    return false;
  }

  if (!payload.answer || !payload.answer.trim()) return false;

  const backend = selectBackend(rt);

  // =========================
  // API Gateway backend
  // =========================
  if (backend === "api") {
    if (rt.debug) console.log("[cache/lib] backend", { backend: "api" });

    const res = await apiPostJson<ApiPutResponse>(
      rt,
      "/cache/put",
      buildCompatBody(ctx, input, payload)
    );

    const stored = Boolean(res?.stored);
    if (rt.debug) console.log("[cache/lib] API PUT", { stored });
    return stored;
  }

  // =========================
  // DynamoDB backend (legacy)
  // =========================
  if (backend === "ddb") {
    const cache_pk = buildCachePkForRequest(ctx, input); // canonical only
    const cache_sk = buildCacheSk(input);

    const createdAt = nowEpochSeconds();
    const ttl = createdAt + rt.ttlSeconds;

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

    if (rt.debug) {
      console.log("[cache/lib] DDB PUT meta", {
        hasPromptId: Boolean(pid),
        answerChars: (payload.answer || "").length,
      });
    }

    return await ddbPutOnce(rt, cache_pk, cache_sk, item);
  }

  return false;
}