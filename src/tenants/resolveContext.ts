/* ======================================================================
   src/tenants/resolveContext.ts

   PURPOSE
   ----------------------------------------------------------------------
   Centralize *environment + tenant* detection from the request Host header.

   This file is the single source of truth for resolving:
   - env: "prod" | "staging"
   - tenantFromHost: tenant slug inferred from vanity domains (optional)

   WHY THIS EXISTS
   ----------------------------------------------------------------------
   We have multiple entry domains:

   1) Multi-tenant entry portals (no tenant pinned by host)
      - app.axtrace.ai
      - staging-app.axtrace.ai

   2) Demo environments (tenant pinned to "demo")
      - demo.axtrace.ai
      - staging-demo.axtrace.ai

   3) Enterprise vanity domains (tenant pinned by host)
      - alphaxtec.axtrace.ai
      - staging-alphaxtec.axtrace.ai
      - staging-armstrong.axtrace.ai

   The app *must not* hardcode this logic in multiple places (middleware,
   api routes, server components). Use this module everywhere.

   OUTPUT
   ----------------------------------------------------------------------
   resolveContextFromHost(hostHeader) returns:
   - env: "prod" | "staging"
   - tenantFromHost: string | null

   NOTE
   ----------------------------------------------------------------------
   - For "app" / "staging-app": tenantFromHost is null
     (tenant is selected via cookie/path after login/chooser).
   - For demo: tenantFromHost is "demo".
   - For enterprise vanity staging: tenantFromHost is extracted from
     "staging-<tenant>.axtrace.ai".
   ====================================================================== */

export type AxEnv = "prod" | "staging";

/**
 * Context resolved from Host header.
 *
 * tenantFromHost:
 * - null for entry portals (app / staging-app)
 * - "demo" for demo domains
 * - "<tenantSlug>" for enterprise vanity domains
 */
export type AxContext = {
  env: AxEnv;
  tenantFromHost: string | null;
  host: string; // normalized host, lowercase, no port
};

/* ----------------------------------------------------------------------
   Reserved slugs / system domains
   ----------------------------------------------------------------------
   These are not tenants. If they appear as a subdomain, do NOT treat them
   as tenant slugs.
------------------------------------------------------------------------ */

const RESERVED_SLUGS: readonly string[] = [
  "app",
  "demo",
  "www",
  "admin",
  "api",
  "docs",
  "status",
] as const;

/* ----------------------------------------------------------------------
   Helper: normalize host header
   ----------------------------------------------------------------------
   - lowercases
   - strips port if present
   Example:
     "Staging-App.AxTrace.AI:3000" -> "staging-app.axtrace.ai"
------------------------------------------------------------------------ */
function normalizeHost(hostHeader: string | null): string {
  const raw = (hostHeader || "").trim().toLowerCase();
  if (!raw) return "";

  const colonIdx = raw.indexOf(":");
  if (colonIdx === -1) return raw;

  return raw.slice(0, colonIdx);
}

/* ----------------------------------------------------------------------
   Helper: check if slug is allowed
------------------------------------------------------------------------ */
function isValidTenantSlug(slug: string): boolean {
  if (!slug) return false;
  if (RESERVED_SLUGS.includes(slug)) return false;
  return true;
}

/* ----------------------------------------------------------------------
   Main resolver
------------------------------------------------------------------------ */
export function resolveContextFromHost(hostHeader: string | null): AxContext {
  const host = normalizeHost(hostHeader);

  // Default assumptions
  let env: AxEnv = "prod";
  let tenantFromHost: string | null = null;

  // Empty host (rare) -> safe fallback
  if (!host) {
    return { env, tenantFromHost, host: "" };
  }

  /* -------------------------------------------------------------
     1) Explicit entry portals (multi-tenant)
        Tenant is NOT inferred from host.
  ------------------------------------------------------------- */
  if (host === "app.axtrace.ai") {
    return { env: "prod", tenantFromHost: null, host };
  }
  if (host === "staging-app.axtrace.ai") {
    return { env: "staging", tenantFromHost: null, host };
  }

  /* -------------------------------------------------------------
     2) Demo domains (pin tenant = "demo")
  ------------------------------------------------------------- */
  if (host === "demo.axtrace.ai") {
    return { env: "prod", tenantFromHost: "demo", host };
  }
  if (host === "staging-demo.axtrace.ai") {
    return { env: "staging", tenantFromHost: "demo", host };
  }

  /* -------------------------------------------------------------
     3) Staging enterprise vanity domains
        Pattern: staging-<tenant>.axtrace.ai
  ------------------------------------------------------------- */
  if (host.startsWith("staging-") && host.endsWith(".axtrace.ai")) {
    env = "staging";
    const firstLabel = host.split(".")[0]; // "staging-alphaxtec"
    const slug = firstLabel.replace("staging-", "");

    if (isValidTenantSlug(slug)) {
      tenantFromHost = slug;
    }

    return { env, tenantFromHost, host };
  }

  /* -------------------------------------------------------------
     4) Production tenant vanity domains
        Pattern: <tenant>.axtrace.ai
  ------------------------------------------------------------- */
  if (host.endsWith(".axtrace.ai")) {
    env = "prod";
    const slug = host.split(".")[0];

    if (isValidTenantSlug(slug)) {
      tenantFromHost = slug;
    }

    return { env, tenantFromHost, host };
  }

  /* -------------------------------------------------------------
     5) Unknown host
        Stay safe: prod + no tenant pinned.
        (We may be behind a proxy / custom domain not yet registered.)
  ------------------------------------------------------------- */
  return { env: "prod", tenantFromHost: null, host };
}