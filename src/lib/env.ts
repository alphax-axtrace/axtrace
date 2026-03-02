/* =========================================================
   src/lib/env.ts
   Centralized Environment Configuration (SERVER-ONLY)

   Purpose
   - Single source of truth for AxTrace runtime configuration
   - Works across Local / Staging / Prod (Amplify + Next.js route handlers)
   - Avoids scattered `process.env.*` usage across the codebase
   - Strict types, no `any`, ESLint-friendly

   Security Notes
   - This module is SERVER-ONLY. Do NOT import into client components.
   - Secrets (AX_CACHE_API_KEY, DIFY keys, etc.) must remain server-side.
   - If you need client-visible config, create a separate `publicEnv.ts`
     that reads ONLY NEXT_PUBLIC_* values.

   Conventions
   - Required variables fail fast at startup (or first import) to reduce
     mid-request outages.
   - AX_ENV defaults to "local" only in non-production NODE_ENV.

   Agile / DevOps Notes
   - Keep env keys consistent across:
     - .env.local (developer machine)
     - Amplify env vars (staging/prod apps)
     - CI/CD secrets store (if used)
   - Prefer changing values in environment, not code.
   ========================================================= */

export type AxEnvironment = "local" | "staging" | "prod";

export type AxConfig = {
  // deployment environment
  env: AxEnvironment;

  // where the cache API lives (API Gateway custom domain)
  // examples:
  // - https://api.axtrace.ai
  // - https://staging-api.axtrace.ai
  apiBase: string;

  // API key used to call API Gateway (x-api-key)
  // NOTE: keep server-only
  cacheApiKey: string;

  // demo tenant scoping
  tenantId: string;

  // HR policy version used for cache scoping (prevents cross-policy collisions)
  hrPolicyVersion: string;

  // HR cache pilot toggles
  cacheEnabled: boolean;

  // allowlist controls which apps can use cache (pilot: ["hr"])
  cacheAppAllowlist: ReadonlyArray<string>;

  // convenience flags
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

/**
 * Ensures a required environment variable exists.
 * Fails fast during server startup instead of mid-request.
 */
function requireEnv(name: string): string {
  const value = asNonEmptyString(process.env[name]);
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

/**
 * Optional env var with a default (trimmed).
 */
function optionalEnv(name: string, fallback: string): string {
  const value = asNonEmptyString(process.env[name]);
  return value ?? fallback;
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
  const parts = raw
    .split(",")
    .map((x) => x.trim())
    .filter((x) => x.length > 0);
  return parts;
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
  if (process.env.NODE_ENV !== "production") {
    return "local";
  }

  // In production builds, force explicit env to reduce misrouting
  throw new Error("AX_ENV must be explicitly set to 'prod' or 'staging' in production.");
}

/**
 * Normalize API base.
 * - trims trailing slash
 * - allows https://... only (best practice for prod/staging)
 */
function normalizeApiBase(s: string): string {
  const trimmed = s.trim().replace(/\/+$/, "");
  if (!trimmed) throw new Error("AX_API_BASE is empty after trimming.");
  // allow http only in local development if you really need it
  const isHttp = trimmed.startsWith("http://");
  const isHttps = trimmed.startsWith("https://");
  if (!isHttp && !isHttps) {
    throw new Error("AX_API_BASE must start with http:// or https://");
  }
  if (process.env.NODE_ENV === "production" && isHttp) {
    throw new Error("AX_API_BASE must use https:// in production.");
  }
  return trimmed;
}

/* =========================================================
   Public accessor (SERVER ONLY)
   ========================================================= */

let cachedConfig: AxConfig | null = null;

/**
 * getAxConfig()
 * - memoized (safe because env vars are static per process)
 * - use in route handlers / server actions only
 */
export function getAxConfig(): AxConfig {
  if (cachedConfig) return cachedConfig;

  const env = resolveEnvironment();

  const apiBase = normalizeApiBase(requireEnv("AX_API_BASE"));
  const cacheApiKey = requireEnv("AX_CACHE_API_KEY");
  const tenantId = requireEnv("AX_TENANT_ID");
  const hrPolicyVersion = requireEnv("AX_HR_POLICY_VERSION");

  const cacheEnabled = envFlag("AX_CACHE_ENABLED", false);

  // Pilot default: HR only if not provided
  const cacheAppAllowlist = envCsv("AX_CACHE_APP_ALLOWLIST", "hr");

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