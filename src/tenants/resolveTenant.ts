/* ======================================================================
   src/tenants/resolveTenant.ts

   PURPOSE
   ----------------------------------------------------------------------
   Resolve tenant + environment from request host.

   This allows AxTrace to support:

   - Multi-tenant entry portal
       app.axtrace.ai
       staging-app.axtrace.ai

   - Demo environments
       demo.axtrace.ai
       staging-demo.axtrace.ai

   - Enterprise tenant vanity domains
       alphaxtec.axtrace.ai
       staging-alphaxtec.axtrace.ai
       staging-armstrong.axtrace.ai

   OUTPUT
   ----------------------------------------------------------------------
   tenant: tenant slug (ex: "alphaxtec")
   env:    "prod" | "staging"

   NOTE
   ----------------------------------------------------------------------
   This function is used by:
   - middleware
   - api routes (/api/run)
   - server components

   Keep this logic centralized to avoid inconsistent tenant detection.

   LOCAL DEVELOPMENT
   ----------------------------------------------------------------------
   Supports hosts file testing such as:

   127.0.0.1  staging-app.axtrace.ai
   127.0.0.1  staging-alphaxtec.axtrace.ai

   Then access:

   http://staging-app.axtrace.ai:3000
   ====================================================================== */

export type TenantEnv = "prod" | "staging";

export type TenantInfo = {
  tenant: string | null;
  env: TenantEnv;
};

/* ----------------------------------------------------------------------
   System reserved hostnames

   These must NEVER become tenant slugs.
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
   Normalize host header

   - lowercases
   - strips port
   - guards against empty values

   Example:
   staging-app.axtrace.ai:3000
   -> staging-app.axtrace.ai
------------------------------------------------------------------------ */

function normalizeHost(host?: string | null): string {
  if (!host) return "";

  const lower = host.toLowerCase();
  const idx = lower.indexOf(":");

  if (idx === -1) return lower;

  return lower.slice(0, idx);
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

export function resolveTenant(host?: string | null): TenantInfo {
  const cleanHost = normalizeHost(host);

  /* -------------------------------------------------------------
     Local dev fallback

     If running on localhost or 127.0.0.1, treat as staging app.
  ------------------------------------------------------------- */

  if (
    cleanHost === "localhost" ||
    cleanHost === "127.0.0.1"
  ) {
    return {
      tenant: null,
      env: "staging",
    };
  }

  /* -------------------------------------------------------------
     1. Explicit demo environments
  ------------------------------------------------------------- */

  if (cleanHost === "demo.axtrace.ai") {
    return {
      tenant: "demo",
      env: "prod",
    };
  }

  if (cleanHost === "staging-demo.axtrace.ai") {
    return {
      tenant: "demo",
      env: "staging",
    };
  }

  /* -------------------------------------------------------------
     2. Entry portals (multi-tenant app)
  ------------------------------------------------------------- */

  if (cleanHost === "app.axtrace.ai") {
    return {
      tenant: null,
      env: "prod",
    };
  }

  if (cleanHost === "staging-app.axtrace.ai") {
    return {
      tenant: null,
      env: "staging",
    };
  }

  /* -------------------------------------------------------------
     3. Staging enterprise vanity domains

     Pattern:
     staging-<tenant>.axtrace.ai
  ------------------------------------------------------------- */

  if (
    cleanHost.startsWith("staging-") &&
    cleanHost.endsWith(".axtrace.ai")
  ) {
    const subdomain = cleanHost.split(".")[0];
    const slug = subdomain.replace("staging-", "");

    if (isValidTenantSlug(slug)) {
      return {
        tenant: slug,
        env: "staging",
      };
    }
  }

  /* -------------------------------------------------------------
     4. Production tenant domains

     Pattern:
     <tenant>.axtrace.ai
  ------------------------------------------------------------- */

  if (cleanHost.endsWith(".axtrace.ai")) {
    const slug = cleanHost.split(".")[0];

    if (isValidTenantSlug(slug)) {
      return {
        tenant: slug,
        env: "prod",
      };
    }
  }

  /* -------------------------------------------------------------
     5. Fallback

     Unknown host → safe default
  ------------------------------------------------------------- */

  return {
    tenant: null,
    env: "prod",
  };
}