/* =========================================================
   src/lib/cacheClient.ts
   Safe Shared Cache Client (SERVER ONLY)

   Purpose
   - Calls AxTrace Shared Cache via API Gateway
   - Uses centralized config from env.ts
   - Timeout protected (never blocks primary LLM flow)
   - Graceful fallback (cache failure ≠ agent failure)
   - Strict types, no `any`
   - Backward compatible with existing HR pilot logic

   Behavior
   - Cache enabled only if:
       AX_CACHE_ENABLED=1
       AND appKey is in AX_CACHE_APP_ALLOWLIST (default: hr)
   - Never throws outward
   - Returns hit=false on any error

   ========================================================= */

import { getAxConfig } from "@/lib/env";

/* =========================================================
   Types
   ========================================================= */

export type CacheGetResult = {
  hit: boolean;
  answer?: string;
};

export type CachePutPayload = {
  appKey: string;
  question: string;
  answer: string;
};

type CacheGetApiResponse = {
  ok?: boolean;
  hit?: boolean;
  answer?: unknown;
  error?: unknown;
};

type CachePutApiResponse = {
  ok?: boolean;
  stored?: boolean;
  ttl?: unknown;
  error?: unknown;
};

/* =========================================================
   Constants
   ========================================================= */

const DEFAULT_TIMEOUT_MS = 1500;

/* =========================================================
   Utilities
   ========================================================= */

/**
 * Abortable fetch with timeout protection.
 * Prevents cache API from blocking main agent response.
 */
async function fetchWithTimeout(
  input: RequestInfo,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(input, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(id);
  }
}

/**
 * Normalize question for deterministic cache key alignment.
 * IMPORTANT: Must match Lambda normalization logic.
 */
function normalizeQuestion(q: string): string {
  return q.trim().toLowerCase();
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === "string" && v.trim().length > 0;
}

function safeJsonParse<T>(value: unknown): T | null {
  if (typeof value !== "object" || value === null) return null;
  return value as T;
}

function isCacheAllowed(appKey: string): boolean {
  const config = getAxConfig();

  if (!config.cacheEnabled) return false;

  return config.cacheAppAllowlist.includes(appKey);
}

/* =========================================================
   Public API
   ========================================================= */

/**
 * GET from shared cache
 * - Safe
 * - Never throws
 * - Returns hit=false on failure
 */
export async function cacheGet(
  appKey: string,
  question: string
): Promise<CacheGetResult> {
  try {
    if (!isCacheAllowed(appKey)) {
      return { hit: false };
    }

    const config = getAxConfig();
    const normalized = normalizeQuestion(question);

    const resp = await fetchWithTimeout(
      `${config.apiBase}/cache/get`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": config.cacheApiKey,
        },
        body: JSON.stringify({
          tenant_id: config.tenantId,
          app_key: appKey,
          message: normalized,
          policy_version: config.hrPolicyVersion,
        }),
      },
      DEFAULT_TIMEOUT_MS
    );

    if (!resp.ok) {
      return { hit: false };
    }

    const raw = await resp.json();
    const data = safeJsonParse<CacheGetApiResponse>(raw);

    if (!data || data.ok !== true) {
      return { hit: false };
    }

    if (data.hit === true && isNonEmptyString(data.answer)) {
      return { hit: true, answer: data.answer };
    }

    return { hit: false };
  } catch {
    // Cache failures must NEVER break the primary flow
    return { hit: false };
  }
}

/**
 * PUT into shared cache
 * - Fire-and-forget semantics
 * - Silent failure
 */
export async function cachePut(
  payload: CachePutPayload
): Promise<void> {
  try {
    if (!isCacheAllowed(payload.appKey)) {
      return;
    }

    if (!isNonEmptyString(payload.answer)) {
      return;
    }

    const config = getAxConfig();
    const normalized = normalizeQuestion(payload.question);

    await fetchWithTimeout(
      `${config.apiBase}/cache/put`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": config.cacheApiKey,
        },
        body: JSON.stringify({
          tenant_id: config.tenantId,
          app_key: payload.appKey,
          message: normalized,
          answer: payload.answer,
          policy_version: config.hrPolicyVersion,
        }),
      },
      DEFAULT_TIMEOUT_MS
    );

    // Intentionally ignore response for performance + resilience
  } catch {
    // Silent failure — never block LLM response
  }
}