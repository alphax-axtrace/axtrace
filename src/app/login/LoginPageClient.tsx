"use client";

/* ======================================================================
   src/app/login/LoginPageClient.tsx

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-20
   CHANGE: make local password the primary login method on all private hosts

   Problem
   -------
   Microsoft Entra is not enabled yet, but private tenant hosts still rendered
   as Microsoft-first or Microsoft-only based on host policy.

   This caused:
   - prod tenant hosts like alphaxtec.axtrace.ai to show Microsoft-only login
   - inconsistent login UX between shared and tenant-bound hosts
   - confusion during rollout before Entra is ready

   Solution
   --------
   - local password is now shown on every host that requires login
   - login form rendering is now driven by `requireLogin`, not only by
     `authProvider === "microsoft"`
   - Microsoft button is hidden for now
   - helper text updated to reflect local-password-first rollout
   - tenant is still optional for shared portal local login and resolved from
     the provisioned user profile when omitted

   Result
   ------
   - app.axtrace.ai -> local password first
   - alphaxtec.axtrace.ai -> local password first
   - staging-app.axtrace.ai -> local password first
   - staging-alphaxtec.axtrace.ai -> local password first
   - demo hosts remain public

   ----------------------------------------------------------------------

   2026-03-20
   FIX: allow shared portal local password login without tenant context

   Problem
   -------
   For generic shared hosts such as:
   - staging-app.axtrace.ai
   - app.axtrace.ai

   local password login should not require tenant context up front because
   tenantId is resolved from the user profile returned by the auth gateway
   bootstrap flow.

   Previous client logic incorrectly:
   - blocked local login when tenant was empty
   - always sent tenantId in the POST body
   - used bootstrapTenantId fallback from tentative tenant even when no real
     tenant was known yet

   Solution
   --------
   - local login no longer requires tenant on shared/staging hosts
   - tenantId is sent only when an explicit real tenant is present
   - completeLogin() now prefers tenant from server response
   - UI helper text updated to reflect DB-driven tenant resolution

   ----------------------------------------------------------------------

   2026-03-20
   ADD: local password login fallback for shared portal / staging hosts
   - ✅ ADD: password input field and local sign-in button
   - ✅ ADD: dual-mode login UX (Microsoft + Local Password)
   - ✅ ADD: local auth POST to /api/auth/login with provider="local"
   - ✅ KEEP: Microsoft login path continues using startLogin()
   - ✅ KEEP: completeLogin() still resolves final redirect target
   - ✅ SAFETY: local password fallback enabled only for shared portal or staging

   2026-03-20
   - ✅ HARDEN: trim email before Microsoft login submission
   - ✅ HARDEN: add Enter-key submit for email and password fields
   - ✅ HARDEN: prevent duplicate submit while loading
   - ✅ HARDEN: ensure loading state is always reset on failed auth paths
   - ✅ UX: disable Microsoft sign-in when email is blank
   - ✅ UX: clearer fallback helper text for local password login

   2026-03-20
   - ✅ CONFIRM: local login request explicitly sends password in POST body
   - ✅ KEEP: gateway-first login flow unchanged

   ----------------------------------------------------------------------

   2026-03-17
   REFACTOR: Extract login orchestration to auth service layer

   Introduced:

       src/lib/auth/startLogin.ts
       src/lib/auth/completeLogin.ts

   Responsibilities now split:

       LoginPageClient.tsx
           - UI rendering
           - email input
           - loading/error state
           - host/tenant display
           - calling startLogin()

       startLogin.ts
           - provider login orchestration
           - POST /api/auth/login
           - payload normalization

       completeLogin.ts
           - tenant resolution
           - redirect target construction

   Tenant Resolution Order
   -----------------------
       1) host tenant
       2) query / next tenant
       3) bootstrap/login tenant

   ----------------------------------------------------------------------

   2026-03-17
   FIX: Remove synchronous setState in effect

   React warning:

       Calling setState synchronously within an effect can trigger
       cascading renders.

   Previous approach used:

       setMounted(true)

   This has been removed and replaced with:

       suppressHydrationWarning

   to prevent hydration mismatch without triggering an extra render.

   ----------------------------------------------------------------------

   2026-03-17
   FIX: Prefer derived host policy over page props for env and auth provider

   Problem
   -------
   page.tsx may pass a stale or generic auth context during local simulation,
   causing staging hosts such as:

       staging-app.axtrace.ai

   to render incorrectly as:

       env: prod
       authProvider: none

   Solution
   --------
   Resolve env / authProvider / sharedPortal primarily from the derived host,
   while only preserving server-provided tenant binding via hostTenantId.

   Result
   ------
   staging-app.axtrace.ai now correctly resolves to:

       env: staging
       authProvider: microsoft
       sharedPortal: true

   ----------------------------------------------------------------------

   2026-03-09
   - ✅ FIX: shared portal hosts (app / staging-app) now render AxTrace Login
   - ✅ FIX: logout no longer bounces shared portal users back to home
   - ✅ FIX: login policy now supports dev_host-based local simulation
   - ✅ FIX: shared portal no longer treated like public demo host

   2026-03-09
   - ✅ FIX: derive tenant context from `next` when `tenant` query is missing
   - ✅ FIX: logout flow now shows correct tenant on AxTrace Login screen
   - Example:
       /login?dev_host=staging-app.axtrace.ai&next=/?tenant=infinix&app=scheduler
       -> Tenant now resolves to "infinix" instead of "shared"

   2026-03-09
   - ✅ FIX: prevent hydration mismatch for tenant label
   - Tenant label previously depended on client-only resolution.
   - Hydration-safe rendering is now used.

   2026-03-09
   - ✅ KEEP: demo host remains public and auto-redirects to home
   - ✅ KEEP: private tenant hosts still require Microsoft login
   - ✅ KEEP: successful login redirects to operational scheduler view
   ====================================================================== */

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { completeLogin } from "@/lib/auth/completeLogin";
import { isEnabledLanguage } from "@/i18n/languages";
import {
  resolveAuthProviderForTenant,
  tenantSupportsCognito,
  type AuthProvider,
} from "@/lib/auth/tenantAuthProviders";

type HostPolicy = {
  host: string;
  env: "staging" | "prod";
  tenantId?: string;
  sharedPortal: boolean;
  requireLogin: boolean;
  authProvider: AuthProvider;
};

type LoginPageClientProps = {
  host: string;
  env: "staging" | "prod";
  authProvider: AuthProvider;
  hostTenantId: string | null;
  sharedPortal: boolean;
};

type LocalLoginResponse = {
  ok?: boolean;
  reason?: string;
  message?: string;
  tenantId?: string | null;
  token?: string;
};

function normalizeHost(hostname: string): string {
  return (hostname || "").toLowerCase().trim().split(":")[0];
}

function normalizeTenant(value: string | null | undefined): string {
  return String(value || "")
    .trim()
    .toLowerCase();
}

function isGenericTenantValue(value: string | null | undefined): boolean {
  const normalized = normalizeTenant(value);
  return (
    normalized === "" ||
    normalized === "shared" ||
    normalized === "public" ||
    normalized === "common" ||
    normalized === "default" ||
    normalized === "root"
  );
}

function resolveClientHostPolicy(hostname: string): HostPolicy {
  const host = normalizeHost(hostname);

  if (host === "demo.axtrace.ai") {
    return {
      host,
      env: "prod",
      tenantId: "demo",
      sharedPortal: false,
      requireLogin: false,
      authProvider: "none",
    };
  }

  if (host === "staging-demo.axtrace.ai") {
    return {
      host,
      env: "staging",
      tenantId: "demo",
      sharedPortal: false,
      requireLogin: false,
      authProvider: "none",
    };
  }

  if (host === "staging-app.axtrace.ai") {
    return {
      host,
      env: "staging",
      sharedPortal: true,
      requireLogin: true,
      authProvider: "local",
    };
  }

  if (host === "app.axtrace.ai") {
    return {
      host,
      env: "prod",
      sharedPortal: true,
      requireLogin: true,
      authProvider: "local",
    };
  }

  const tenantId =
    host.startsWith("staging-") && host.endsWith(".axtrace.ai")
      ? host.replace("staging-", "").replace(".axtrace.ai", "")
      : host.endsWith(".axtrace.ai")
        ? host.replace(".axtrace.ai", "")
        : "";

  return {
    host,
    env: host.startsWith("staging-") ? "staging" : "prod",
    tenantId: tenantId || undefined,
    sharedPortal: !tenantId,
    requireLogin: true,
    authProvider: resolveAuthProviderForTenant(tenantId),
  };
}

function deriveTenantFromNext(next: string): string {
  try {
    const nextUrl = new URL(next, window.location.origin);
    return (nextUrl.searchParams.get("tenant") || "").trim().toLowerCase();
  } catch {
    return "";
  }
}

export default function LoginPageClient({
  host: initialHost,
  authProvider: initialAuthProvider,
  hostTenantId: initialHostTenantId,
}: LoginPageClientProps) {
  const searchParams = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const [loadingLocal, setLoadingLocal] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<"local" | "cognito">(
    "local",
  );
  const next = useMemo(() => {
    if (typeof window === "undefined") {
      return searchParams.get("next") || "/";
    }

    const rawNext = searchParams.get("next") || "/";
    const target = new URL(rawNext, window.location.origin);

    const passthroughKeys = [
      "app",
      "mode",
      "open",
      "ticket_ref",
      "locale",
    ] as const;

    passthroughKeys.forEach((key) => {
      const value = searchParams.get(key);

      if (value && !target.searchParams.get(key)) {
        target.searchParams.set(key, value);
      }
    });

    return `${target.pathname}${target.search}`;
  }, [searchParams]);

  const tenantFromQuery = normalizeTenant(searchParams.get("tenant") || "");

  const tenantFromNext = useMemo(() => {
    if (typeof window === "undefined") return "";
    return deriveTenantFromNext(next);
  }, [next]);

  const effectiveTenant = tenantFromQuery || tenantFromNext || "";

  const derivedHost = useMemo(() => {
    const qpDevHost = (searchParams.get("dev_host") || "").trim();

    if (qpDevHost) return qpDevHost;
    if (initialHost) return initialHost;
    if (typeof window !== "undefined") return window.location.host;

    return "";
  }, [searchParams, initialHost]);

  const policy = useMemo(() => {
    const resolved = resolveClientHostPolicy(derivedHost);

    return {
      ...resolved,
      host: derivedHost || resolved.host,
      tenantId: initialHostTenantId || resolved.tenantId,
      authProvider: initialAuthProvider,
    };
  }, [derivedHost, initialHostTenantId, initialAuthProvider]);

  const explicitTenantForLogin = useMemo(() => {
    const candidate = effectiveTenant || policy.tenantId || "";
    return isGenericTenantValue(candidate) ? "" : candidate;
  }, [effectiveTenant, policy.tenantId]);

  const canUseLocalPassword = useMemo(() => {
    return policy.authProvider === "local";
  }, [policy.authProvider]);

  const canShowCognitoOption = useMemo(() => {
    return policy.authProvider === "cognito";
  }, [policy.authProvider]);

  useEffect(() => {
    if (policy.authProvider !== "cognito") return;

    const target = new URL("/api/auth/cognito/login", window.location.origin);

    const devHost = searchParams.get("dev_host");
    const tenant = explicitTenantForLogin || policy.tenantId || effectiveTenant;
    const requestedLocale = searchParams.get("locale") || "en";

    const locale = isEnabledLanguage(requestedLocale) ? requestedLocale : "en";

    if (devHost) target.searchParams.set("dev_host", devHost);
    if (tenant) target.searchParams.set("tenant", tenant);
    target.searchParams.set("locale", locale);
    target.searchParams.set("next", next);

    window.location.replace(`${target.pathname}${target.search}`);
  }, [
    policy.authProvider,
    policy.tenantId,
    searchParams,
    explicitTenantForLogin,
    effectiveTenant,
    next,
  ]);

  async function onLocalPasswordLogin() {
    if (loadingLocal) return;

    setError("");

    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPassword = password;

    if (!trimmedEmail) {
      setError("Email is required");
      return;
    }

    if (!trimmedPassword) {
      setError("Password is required");
      return;
    }

    setLoadingLocal(true);

    try {
      const payload: Record<string, unknown> = {
        provider: "local",
        email: trimmedEmail,
        password: trimmedPassword,
        host: policy.host || null,
        env: policy.env,
      };

      if (explicitTenantForLogin) {
        payload.tenantId = explicitTenantForLogin;
      }

      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = (await res.json().catch(() => ({}))) as LocalLoginResponse;

      if (!res.ok || data.ok === false) {
        setError(data.reason || data.message || "Invalid email or password");
        return;
      }

      if (data.token) {
        try {
          localStorage.setItem("ax_token", data.token);
        } catch {
          // ignore storage failure
        }
      }

      const target = completeLogin({
        next,
        devHost: (searchParams.get("dev_host") || "").trim(),
        hostTenantId: policy.tenantId || null,
        queryTenantId: explicitTenantForLogin || null,
        bootstrapTenantId: data.tenantId || null,
      });

      window.location.href = target;
    } catch {
      setError("Unable to sign in with password");
    } finally {
      setLoadingLocal(false);
    }
  }

  const anyLoading = loadingLocal;

  if (policy.authProvider === "cognito") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <div className="text-sm text-slate-500">Redirecting to Cognito...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md rounded-2xl border bg-white p-6 shadow-sm">
        <div className="mb-6">
          <h1 className="text-xl font-semibold">AxTrace Login</h1>
          <p className="text-sm text-slate-500 mt-1">
            Sign in to access your workspace.
          </p>
        </div>

        <div className="space-y-2 text-sm mb-6">
          <div>
            <span className="font-medium">Host:</span> {policy.host || "..."}
          </div>

          <div>
            <span className="font-medium">Environment:</span> {policy.env}
          </div>

          <div>
            <span className="font-medium">Tenant:</span>{" "}
            <span suppressHydrationWarning>
              {effectiveTenant || policy.tenantId || "shared"}
            </span>
          </div>

          <div>
            <span className="font-medium">Auth Provider:</span>{" "}
            {policy.authProvider}
          </div>
        </div>

        {policy.requireLogin ? (
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium mb-1">
                Sign-in Method
              </label>
              <select
                value={selectedProvider}
                onChange={(e) =>
                  setSelectedProvider(e.target.value as "local" | "cognito")
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
                disabled={anyLoading}
              >
                <option value="local">Email & Password</option>

                {canShowCognitoOption ? (
                  <option value="cognito">Cognito</option>
                ) : null}
              </select>
            </div>

            {selectedProvider === "local" ? (
              <div>
                <label className="block text-sm font-medium mb-1">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  autoComplete="email"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !anyLoading) {
                      if (password.trim()) {
                        void onLocalPasswordLogin();
                      }
                    }
                  }}
                />
              </div>
            ) : null}

            {canUseLocalPassword && selectedProvider === "local" ? (
              <div>
                <label className="block text-sm font-medium mb-1">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  autoComplete="current-password"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !anyLoading) {
                      void onLocalPasswordLogin();
                    }
                  }}
                />
              </div>
            ) : null}

            {canUseLocalPassword && selectedProvider === "local" ? (
              <button
                type="button"
                onClick={onLocalPasswordLogin}
                disabled={anyLoading}
                className="w-full rounded-lg bg-slate-900 px-3 py-2 text-sm text-white disabled:opacity-60"
              >
                {loadingLocal ? "Signing in..." : "Sign in with Email"}
              </button>
            ) : null}

            {selectedProvider === "cognito" ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const target = new URL(
                      "/api/auth/cognito/login",
                      window.location.origin,
                    );

                    const devHost = searchParams.get("dev_host");
                    const tenant =
                      explicitTenantForLogin ||
                      policy.tenantId ||
                      effectiveTenant;
                    const requestedLocale = searchParams.get("locale") || "en";

                    const locale = isEnabledLanguage(requestedLocale)
                      ? requestedLocale
                      : "en";

                    if (devHost) target.searchParams.set("dev_host", devHost);
                    if (tenant) target.searchParams.set("tenant", tenant);
                    target.searchParams.set("locale", locale);
                    target.searchParams.set("next", next);

                    window.location.href = `${target.pathname}${target.search}`;
                  }}
                  disabled={anyLoading}
                  className="w-full rounded-lg bg-slate-900 px-3 py-2 text-sm text-white disabled:opacity-60"
                >
                  Continue with Cognito
                </button>
              </>
            ) : null}
          </div>
        ) : (
          <div className="text-sm text-slate-500">
            This host does not require login. Redirecting...
          </div>
        )}

        {error ? (
          <div className="text-sm text-red-600 mt-4">{error}</div>
        ) : null}
      </div>
    </div>
  );
}
