/* =========================================================
   src/lib/env.ts
   Centralized Environment Configuration (SERVER-ONLY)

   CHANGELOG (local timestamp: 2026-03-03 14:xx +08:00)
   - ✅ Backward compatible env names:
       • apiBase: AX_API_BASE OR AX_CACHE_API_BASE
       • allowlist: AX_CACHE_APP_ALLOWLIST OR AX_CACHE_APP_ALLOWLIST
   - ✅ Safer staging/prod behavior: clearer error messages
   - ✅ No any; strict types preserved
   ========================================================= */

export type AxEnvironment = "local" | "staging" | "prod";

export type AxConfig = {
  env: AxEnvironment;

  // Cache API base (API Gateway custom domain)
  apiBase: string;

  // API key used to call API Gateway (x-api-key) — server-only
  cacheApiKey: string;

  tenantId: string;
  hrPolicyVersion: string;

  cacheEnabled: boolean;

  // pilot allowlist (e.g. ["hr"])
  cacheAppAllowlist: ReadonlyArray<string>;

  isLocal: boolean;
  isStaging: boolean;
  isProd: boolean;
};

/* =========================================================
   Internal helpers (no `any`)
   ========================================================= */

function asNonEmptyString(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim();
  return s ? s : null;
}

function optionalEnv(name: string, fallback: string): string {
  const value = asNonEmptyString(process.env[name]);
  return value ?? fallback;
}

/**
 * Ensures a required environment variable exists.
 * Fails fast during server startup instead of mid-request.
 */
function requireEnv(name: string): string {
  const value = asNonEmptyString(process.env[name]);
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

/**
 * Require one of multiple env keys (backward compatible migrations).
 * Example: requireOneOf(["AX_API_BASE","AX_CACHE_API_BASE"])
 */
function requireOneOf(names: ReadonlyArray<string>): { name: string; value: string } {
  for (const n of names) {
    const v = asNonEmptyString(process.env[n]);
    if (v) return { name: n, value: v };
  }
  throw new Error(`Missing required environment variable (any of): ${names.join(" | ")}`);
}

/**
 * Parse boolean-ish env values.
 * Accepts: "1","true","yes","on" as true.
 */
function envFlag(name: string, fallback = false): boolean {
  const raw = asNonEmptyString(process.env[name]);
  if (!raw) return fallback;
  const s = raw.toLowerCase();
  return s === "1" || s === "true" || s === "yes" || s === "on";
}

/**
 * Comma-separated allowlist -> array of trimmed tokens.
 * Empty string => [].
 */
function envCsv(name: string, fallbackCsv = ""): ReadonlyArray<string> {
  const raw = optionalEnv(name, fallbackCsv);
  return raw
    .split(",")
    .map((x) => x.trim())
    .filter((x) => x.length > 0);
}

/**
 * Resolves AX_ENV safely.
 * Defaults to "local" in development if not set.
 */
function resolveEnvironment(): AxEnvironment {
  const raw = optionalEnv("AX_ENV", "").toLowerCase();

  if (raw === "prod") return "prod";
  if (raw === "staging") return "staging";
  if (raw === "local") return "local";

  // Safe fallback for local development
  if (process.env.NODE_ENV !== "production") return "local";

  // In production builds, force explicit env to reduce misrouting
  throw new Error("AX_ENV must be explicitly set to 'prod' or 'staging' in production.");
}

/**
 * Normalize API base:
 * - trims trailing slash
 * - requires http(s)
 * - requires https in production
 */
function normalizeApiBase(s: string): string {
  const trimmed = s.trim().replace(/\/+$/, "");
  if (!trimmed) throw new Error("API base is empty after trimming.");

  const isHttp = trimmed.startsWith("http://");
  const isHttps = trimmed.startsWith("https://");
  if (!isHttp && !isHttps) throw new Error("API base must start with http:// or https://");
  if (process.env.NODE_ENV === "production" && isHttp) {
    throw new Error("API base must use https:// in production.");
  }
  return trimmed;
}

/* =========================================================
   Public accessor (SERVER ONLY)
   ========================================================= */

let cachedConfig: AxConfig | null = null;

export function getAxConfig(): AxConfig {
  if (cachedConfig) return cachedConfig;

  const env = resolveEnvironment();

  // ✅ Backward compatible: accept either AX_API_BASE or AX_CACHE_API_BASE
  const apiBasePick = requireOneOf(["AX_API_BASE", "AX_CACHE_API_BASE"]);
  const apiBase = normalizeApiBase(apiBasePick.value);

  // These should exist in Amplify Secrets for SSR runtime
  const cacheApiKey = requireEnv("AX_CACHE_API_KEY");
  const tenantId = requireEnv("AX_TENANT_ID");
  const hrPolicyVersion = requireEnv("AX_HR_POLICY_VERSION");

  const cacheEnabled = envFlag("AX_CACHE_ENABLED", false);

  // ✅ Backward compatible allowlist key
  const cacheAppAllowlist = (() => {
    const primary = envCsv("AX_CACHE_APP_ALLOWLIST", "");
    if (primary.length > 0) return primary;

    const legacy = envCsv("AX_CACHE_APP_ALLOWLIST", ""); // if you had older naming
    if (legacy.length > 0) return legacy;

    return ["hr"];
  })();

  cachedConfig = {
    env,

    apiBase,
    cacheApiKey,
    tenantId,
    hrPolicyVersion,

    cacheEnabled,
    cacheAppAllowlist,

    isLocal: env === "local",
    isStaging: env === "staging",
    isProd: env === "prod",
  };

  return cachedConfig;
}