/* ======================================================================
   src/tenants/resolveTenant.ts

   PURPOSE
   ----------------------------------------------------------------------
   Resolve tenant + environment from request host and optional URL.

   Supports AxTrace:

   Multi-tenant entry portal
       app.axtrace.ai
       staging-app.axtrace.ai
       → tenant from ?tenant=<slug>
       → default tenant = "app"

   Demo environments
       demo.axtrace.ai
       staging-demo.axtrace.ai

   Enterprise tenant vanity domains
       alphaxtec.axtrace.ai
       staging-alphaxtec.axtrace.ai
       staging-armstrong.axtrace.ai

   OUTPUT
   ----------------------------------------------------------------------
   tenant: tenant slug
   env:    "prod" | "staging"

   ======================================================================

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-05
   - Added support for ?tenant=<slug>
   - Default tenant = "app" when missing
   - Strict tenant validation
   - Maintains backward compatibility
   ====================================================================== */

export type TenantEnv = "prod" | "staging";

export type TenantInfo = {
  tenant: string;
  env: TenantEnv;
};

/* ----------------------------------------------------------------------
   Reserved hostnames
------------------------------------------------------------------------ */

const RESERVED_SLUGS: readonly string[] = [
  "app",
  "demo",
  "www",
  "admin",
  "api",
  "docs",
  "status",
];

/* ----------------------------------------------------------------------
   Normalize host
------------------------------------------------------------------------ */

function normalizeHost(host?: string | null): string {
  if (!host) return "";

  const lower = host.toLowerCase();
  const idx = lower.indexOf(":");

  if (idx === -1) return lower;

  return lower.slice(0, idx);
}

/* ----------------------------------------------------------------------
   Validate tenant slug
------------------------------------------------------------------------ */

function isValidTenantSlug(slug: string): boolean {
  const clean = slug.trim().toLowerCase();

  if (!clean) return false;

  if (RESERVED_SLUGS.includes(clean)) return false;

  return /^[a-z0-9-]{2,63}$/.test(clean);
}

/* ----------------------------------------------------------------------
   Extract tenant from URL
------------------------------------------------------------------------ */

function extractTenantFromUrl(url?: string | null): string | null {
  if (!url) return null;

  try {
    const parsed = new URL(url);
    const tenant = parsed.searchParams.get("tenant");

    if (!tenant) return null;

    const clean = tenant.trim().toLowerCase();

    if (isValidTenantSlug(clean)) {
      return clean;
    }

    return null;
  } catch {
    return null;
  }
}

/* ----------------------------------------------------------------------
   MAIN RESOLVER
------------------------------------------------------------------------ */

export function resolveTenant(
  host?: string | null,
  url?: string | null,
): TenantInfo {
  const cleanHost = normalizeHost(host);

  /* -------------------------------------------------------------
     Local development
  ------------------------------------------------------------- */

  if (cleanHost === "localhost" || cleanHost === "127.0.0.1") {
    const tenant = extractTenantFromUrl(url) ?? "app";

    return {
      tenant,
      env: "staging",
    };
  }

  /* -------------------------------------------------------------
     Demo environments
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
     Multi-tenant portals
  ------------------------------------------------------------- */

  if (cleanHost === "app.axtrace.ai") {
    const tenant = extractTenantFromUrl(url) ?? "app";

    return {
      tenant,
      env: "prod",
    };
  }

  if (cleanHost === "staging-app.axtrace.ai") {
    const tenant = extractTenantFromUrl(url) ?? "app";

    return {
      tenant,
      env: "staging",
    };
  }

  /* -------------------------------------------------------------
     Staging vanity tenant domains
     staging-tenant.axtrace.ai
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
     Production vanity tenant domains
     tenant.axtrace.ai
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
     Safe fallback
  ------------------------------------------------------------- */

  return {
    tenant: "app",
    env: "prod",
  };
}