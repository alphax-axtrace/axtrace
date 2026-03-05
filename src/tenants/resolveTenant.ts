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

   2026-03-05 (later)
   - Added helpers:
       • resolveRequestHost(headers) → prefers x-forwarded-host (CloudFront/Amplify safe)
       • fastExtractTenantFromUrl(url) → avoids new URL() parsing in hot paths

   2026-03-05 (latest)
   - Removed unused extractTenantFromUrl() to satisfy ESLint no-unused-vars
   - All tenant query parsing now uses fastExtractTenantFromUrl()

   2026-03-05 (latest-2)
   - FIX: resolveRequestHost now accepts Next.js ReadonlyHeaders (async headers())
     by using a minimal HeadersLike type with `.get()`.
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
] as const;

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
   Helper: safely read forwarded host (CloudFront / Amplify safe)

   Next.js server runtime provides ReadonlyHeaders (not DOM Headers).
   We accept a minimal "headers-like" interface with `.get()`.

   - x-forwarded-host may be a comma-separated list
   - prefer x-forwarded-host over host
------------------------------------------------------------------------ */

type HeadersLike = {
  get: (name: string) => string | null;
};

function firstHeaderValue(v?: string | null): string {
  if (!v) return "";
  const first = v.split(",")[0];
  return first ? first.trim() : "";
}

export function resolveRequestHost(headers: HeadersLike): string {
  const xfHost = firstHeaderValue(headers.get("x-forwarded-host"));
  const host = firstHeaderValue(headers.get("host"));
  return xfHost || host;
}

/* ----------------------------------------------------------------------
   Validate tenant slug

   - lowercase
   - must not be reserved
   - 2..63 chars
   - [a-z0-9-] only
------------------------------------------------------------------------ */

function isValidTenantSlug(slug: string): boolean {
  const clean = slug.trim().toLowerCase();
  if (!clean) return false;
  if (RESERVED_SLUGS.includes(clean)) return false;
  return /^[a-z0-9-]{2,63}$/.test(clean);
}

/* ----------------------------------------------------------------------
   Fast tenant extraction from URL (no URL constructor)

   Works for absolute and relative URLs because we only scan querystring.
------------------------------------------------------------------------ */

function fastExtractTenantFromUrl(url?: string | null): string | null {
  if (!url) return null;

  const qIdx = url.indexOf("?");
  if (qIdx === -1) return null;

  const qs = url.slice(qIdx + 1);
  const match = qs.match(/(?:^|&)tenant=([^&]+)/);

  if (!match) return null;

  const value = decodeURIComponent(match[1]).trim().toLowerCase();
  return value || null;
}

/* ----------------------------------------------------------------------
   MAIN RESOLVER
------------------------------------------------------------------------ */

export function resolveTenant(host?: string | null, url?: string | null): TenantInfo {
  const cleanHost = normalizeHost(host);

  /* -------------------------------------------------------------
     Local development
  ------------------------------------------------------------- */

  if (cleanHost === "localhost" || cleanHost === "127.0.0.1") {
    const raw = fastExtractTenantFromUrl(url);
    const tenant = raw && isValidTenantSlug(raw) ? raw : "app";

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
     - tenant from ?tenant=
     - default tenant = "app"
  ------------------------------------------------------------- */

  if (cleanHost === "app.axtrace.ai") {
    const raw = fastExtractTenantFromUrl(url);
    const tenant = raw && isValidTenantSlug(raw) ? raw : "app";

    return {
      tenant,
      env: "prod",
    };
  }

  if (cleanHost === "staging-app.axtrace.ai") {
    const raw = fastExtractTenantFromUrl(url);
    const tenant = raw && isValidTenantSlug(raw) ? raw : "app";

    return {
      tenant,
      env: "staging",
    };
  }

  /* -------------------------------------------------------------
     Staging vanity tenant domains
     staging-tenant.axtrace.ai
  ------------------------------------------------------------- */

  if (cleanHost.startsWith("staging-") && cleanHost.endsWith(".axtrace.ai")) {
    const subdomain = cleanHost.split(".")[0];
    const slug = subdomain.replace("staging-", "").trim().toLowerCase();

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
    const slug = (cleanHost.split(".")[0] || "").trim().toLowerCase();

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