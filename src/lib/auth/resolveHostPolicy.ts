/* ======================================================================
   src/lib/auth/resolveHostPolicy.ts

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-20
   CHANGE: make local password the default auth provider on all private hosts

   Problem
   -------
   Microsoft Entra is not enabled yet, but private hosts still resolved to
   authProvider = "microsoft", which made the UI and login routing behave as
   if SSO were the primary auth method.

   Solution
   --------
   - keep demo hosts public with authProvider = "none"
   - change shared portal hosts to authProvider = "local"
   - change tenant-bound hosts to authProvider = "local"
   - preserve deterministic host resolution and existing return shape

   Result
   ------
   - app.axtrace.ai -> local
   - staging-app.axtrace.ai -> local
   - alphaxtec.axtrace.ai -> local
   - staging-alphaxtec.axtrace.ai -> local
   - demo hosts remain public

   ----------------------------------------------------------------------

   2026-03-20
   FIX: add local auth provider support

   Problem
   -------
   The gateway / login flow now supports local password login backed by
   DynamoDB user profiles, but AuthProvider type did not include "local".

   This caused:
   - Type '"local"' is not assignable to type 'AuthProvider'
   - comparisons against "local" to fail in resolveRequestContext

   Solution
   --------
   - extend AuthProvider union to include "local"
   - keep existing deterministic host policy behavior unchanged
   - allow downstream login flows to override effective provider safely

   ----------------------------------------------------------------------

   2026-03-09
   FIX: DynamoDB boolean parsing bug

   Problem
   -------
   DynamoDB items sometimes store booleans as strings:

       requireLogin = "false"

   Previous code used:

       Boolean("false") === true

   which incorrectly forced login for public tenants like demo.

   Solution
   --------
   Introduced safe boolean parser `toBoolean()` supporting:

       true / false
       "true" / "false"
       1 / 0
       "1" / "0"
       yes / no

   This ensures DynamoDB configuration behaves correctly.

   ----------------------------------------------------------------------

   ADD: staging-demo.axtrace.ai fallback host

   The fallback policy previously handled:

       demo.axtrace.ai
       alphaxtec.axtrace.ai
       staging-app.axtrace.ai

   but was missing:

       staging-demo.axtrace.ai

   which could incorrectly trigger login.

   ----------------------------------------------------------------------

   2026-03-16
   ADD: gateway-auth aware staging fallback support

   Problem
   -------
   During staging login migration, auth resolution may still pass through
   resolveHostPolicy(). When running in staging without direct AWS runtime
   credentials, DynamoDB lookup can fail before the app applies its safe
   fallback host behavior.

   Solution
   --------
   Added additive, non-breaking host policy fields:

       useGatewayAuth?: boolean
       loginEnabled?: boolean
       loginPath?: string

   Also added guarded fast-path fallback for known staging gateway hosts:

       staging-app.axtrace.ai
       staging-alphaxtec.axtrace.ai

   Compatibility
   -------------
   - Existing fields remain unchanged
   - Existing callers using the previous HostPolicy fields continue to work
   - New fields are optional and additive only

   ----------------------------------------------------------------------

   2026-03-17
   REFACTOR: remove direct DynamoDB lookup and make host policy deterministic

   Problem
   -------
   Server-side host policy resolution should not depend on direct DynamoDB
   access in Amplify SSR. It causes:
   - credential provider failures
   - inconsistent fallback behavior
   - unnecessary runtime coupling

   There is also no dedicated API Gateway host-policy endpoint yet, so a
   gateway-backed host policy cannot be fetched today.

   Solution
   --------
   - remove direct DynamoDB lookup entirely
   - resolve host policy deterministically from hostname
   - keep useGatewayAuth driven by environment flags
   - preserve HostPolicy return shape
   - add structured debug logging for staging verification

   Compatibility
   -------------
   - HostPolicy type unchanged
   - Existing callers unchanged
   - Demo hosts remain public
   - Private hosts remain login-enabled

   ----------------------------------------------------------------------

   2026-03-17
   DEBUG: add structured console logging

   Added:
   - input hostname logging
   - resolved policy logging
   - gateway flag visibility

   ----------------------------------------------------------------------

   2026-03-17
   FIX: local dev_host override support

   Problem
   -------
   In local development, UI may be opened like:

       localhost:3000/login?dev_host=staging-alphaxtec.axtrace.ai

   but server host resolution still sees only:

       localhost

   causing split-brain behavior.

   Solution
   --------
   Added additive options support:

       resolveHostPolicy(hostname, { devHost })

   When the incoming host is localhost/127.0.0.1 and a devHost override is
   provided, the resolver uses devHost as the effective host for deterministic
   policy resolution.

   ----------------------------------------------------------------------

   2026-03-17
   FIX: avoid Next.js dev red error overlay for debug logging

   Problem
   -------
   Using console.error() for normal debug output in Next.js server rendering
   surfaces the red error overlay in development even when there is no real
   runtime failure.

   Solution
   --------
   - replace console.error with debugLog()
   - debugLog uses console.log only when AUTH_DEBUG=true
   - no fake error overlay for normal resolver tracing

   ====================================================================== */

export type AuthProvider =
  | "none"
  | "local"
  | "microsoft"
  | "cognito"
  | "select";

export type HostPolicy = {
  host: string;
  env: "staging" | "prod";
  tenantId?: string;
  sharedPortal: boolean;
  requireLogin: boolean;
  authProvider: AuthProvider;
  useGatewayAuth?: boolean;
  loginEnabled?: boolean;
  loginPath?: string;
};

export type ResolveHostPolicyOptions = {
  devHost?: string | null;
};

const AUTH_USE_GATEWAY = process.env.AUTH_USE_GATEWAY === "true";
const NEXT_PUBLIC_USE_AUTH_GATEWAY =
  process.env.NEXT_PUBLIC_USE_AUTH_GATEWAY === "true";
const AUTH_DEBUG = process.env.AUTH_DEBUG === "true";

/* =========================================================
   Helpers
========================================================= */

function debugLog(message: string, payload: Record<string, unknown>): void {
  if (!AUTH_DEBUG) return;
  console.log(message, payload);
}

function normalizeHost(hostname: string): string {
  const s = String(hostname || "").toLowerCase().trim();
  return s
    .replace(/^https?:\/\//, "")
    .split("/")[0]
    .split("?")[0]
    .split("#")[0]
    .split(":")[0];
}

function isGatewayFlagEnabled(): boolean {
  return AUTH_USE_GATEWAY || NEXT_PUBLIC_USE_AUTH_GATEWAY;
}

function normalizeLoginPath(raw?: string): string {
  const value = String(raw || "").trim();
  if (!value) return "/login";
  return value.startsWith("/") ? value : `/${value}`;
}

function inferEnv(host: string): "staging" | "prod" {
  return host.startsWith("staging-") ? "staging" : "prod";
}

function isDemoHost(host: string): boolean {
  return host === "demo.axtrace.ai" || host === "staging-demo.axtrace.ai";
}

function isSharedPortalHost(host: string): boolean {
  return host === "app.axtrace.ai" || host === "staging-app.axtrace.ai";
}

function isLocalHost(host: string): boolean {
  const normalized = normalizeHost(host);

  const localMachineIp =
    process.env.NEXT_PUBLIC_AX_LOCAL_MACHINE_IP?.trim().toLowerCase() || "";

  return (
    normalized === "localhost" ||
    normalized === "127.0.0.1" ||
    normalized === "0.0.0.0" ||
    (localMachineIp !== "" && normalized === localMachineIp)
  );
}
function shouldUseDevHostOverride(args: {
  requestedHost: string;
  devHost?: string | null;
}): boolean {
  const requestedHost = normalizeHost(args.requestedHost);
  const devHost = normalizeHost(args.devHost || "");

  if (!devHost) return false;

  return isLocalHost(requestedHost);
}

function resolveEffectiveHost(args: {
  requestedHost: string;
  devHost?: string | null;
}): string {
  const requestedHost = normalizeHost(args.requestedHost);
  const devHost = normalizeHost(args.devHost || "");

  if (shouldUseDevHostOverride({ requestedHost, devHost })) {
    return devHost;
  }

  return requestedHost;
}

function inferTenantFromHost(host: string): string {
  if (host === "alphaxtec.axtrace.ai") return "alphaxtec";
  if (host === "staging-alphaxtec.axtrace.ai") return "alphaxtec";
  if (host === "demo.axtrace.ai") return "demo";
  if (host === "staging-demo.axtrace.ai") return "demo";

  if (host.startsWith("staging-") && host.endsWith(".axtrace.ai")) {
    return host.replace("staging-", "").replace(".axtrace.ai", "");
  }

  if (host.endsWith(".axtrace.ai")) {
    return host.replace(".axtrace.ai", "");
  }

  return "";
}
function resolveDefaultAuthProviderForTenant(
  tenantId: string
): AuthProvider {
  if (tenantId === "armstrong") {
    return "cognito";
  }

  return "select";
}
function buildPolicy(args: {
  host: string;
  env: "staging" | "prod";
  sharedPortal: boolean;
  requireLogin: boolean;
  authProvider: AuthProvider;
  tenantId?: string;
  useGatewayAuth?: boolean;
  loginEnabled?: boolean;
  loginPath?: string;
}): HostPolicy {
  const tenantId = String(args.tenantId || "").trim().toLowerCase();

  return {
    host: args.host,
    env: args.env,
    ...(tenantId ? { tenantId } : {}),
    sharedPortal: args.sharedPortal,
    requireLogin: args.requireLogin,
    authProvider: args.authProvider,
    useGatewayAuth: args.useGatewayAuth ?? false,
    loginEnabled: args.loginEnabled ?? args.requireLogin,
    loginPath: normalizeLoginPath(args.loginPath),
  };
}

function resolveHostPolicyDeterministic(hostname: string): HostPolicy {
  const host = normalizeHost(hostname);
  const env = inferEnv(host);
  const gatewayEnabled = isGatewayFlagEnabled();

  if (isDemoHost(host)) {
    return buildPolicy({
      host,
      env,
      tenantId: inferTenantFromHost(host),
      sharedPortal: false,
      requireLogin: false,
      authProvider: "none",
      useGatewayAuth: false,
      loginEnabled: false,
      loginPath: "/login",
    });
  }

  if (isSharedPortalHost(host)) {
    return buildPolicy({
      host,
      env,
      sharedPortal: true,
      requireLogin: true,
      authProvider: "local",
      useGatewayAuth: env === "staging" ? gatewayEnabled : false,
      loginEnabled: true,
      loginPath: "/login",
    });
  }

  if (
    host === "alphaxtec.axtrace.ai" ||
    host === "staging-alphaxtec.axtrace.ai"
  ) {
    return buildPolicy({
      host,
      env,
      tenantId: "alphaxtec",
      sharedPortal: false,
      requireLogin: true,
      authProvider: "local",
      useGatewayAuth: env === "staging" ? gatewayEnabled : false,
      loginEnabled: true,
      loginPath: "/login",
    });
  }

  if (host.endsWith(".axtrace.ai")) {
    const inferredTenantId = inferTenantFromHost(host);

    if (
      inferredTenantId &&
      inferredTenantId !== "app" &&
      inferredTenantId !== "demo"
    ) {
      return buildPolicy({
        host,
        env,
        tenantId: inferredTenantId,
        sharedPortal: false,
        requireLogin: true,
        authProvider: resolveDefaultAuthProviderForTenant(inferredTenantId),
        useGatewayAuth: env === "staging" ? gatewayEnabled : false,
        loginEnabled: true,
        loginPath: "/login",
      });
    }
  }

  return buildPolicy({
    host,
    env,
    sharedPortal: true,
    requireLogin: false,
    authProvider: "none",
    useGatewayAuth: false,
    loginEnabled: false,
    loginPath: "/login",
  });
}

/* =========================================================
   Resolver
========================================================= */

export async function resolveHostPolicy(
  hostname: string,
  options?: ResolveHostPolicyOptions
): Promise<HostPolicy> {
  const requestedHost = normalizeHost(hostname);
  const devHost = normalizeHost(options?.devHost || "");
  const effectiveHost = resolveEffectiveHost({
    requestedHost,
    devHost,
  });

  debugLog("[resolveHostPolicy] resolving", {
    hostname,
    requestedHost,
    devHost: devHost || null,
    effectiveHost,
    usingDevHostOverride:
      effectiveHost !== requestedHost && Boolean(devHost),
    authUseGateway: AUTH_USE_GATEWAY,
    publicUseGateway: NEXT_PUBLIC_USE_AUTH_GATEWAY,
    nodeEnv: process.env.NODE_ENV || "unknown",
  });

  const policy = resolveHostPolicyDeterministic(effectiveHost);

  debugLog("[resolveHostPolicy] resolved", {
    host: policy.host,
    env: policy.env,
    tenantId: policy.tenantId ?? null,
    sharedPortal: policy.sharedPortal,
    requireLogin: policy.requireLogin,
    authProvider: policy.authProvider,
    useGatewayAuth: policy.useGatewayAuth ?? false,
    loginEnabled: policy.loginEnabled ?? false,
    loginPath: policy.loginPath ?? "/login",
  });

  return policy;
}