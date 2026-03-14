"use client";

/* ======================================================================
   src/app/login/LoginPageClient.tsx

   CHANGELOG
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
   - During SSR, tenant may not be fully available yet
   - Tenant display is now gated by client mount to avoid:
       server: shared
       client: infinix

   2026-03-09
   - ✅ KEEP: demo host remains public and auto-redirects to home
   - ✅ KEEP: private tenant hosts still require Microsoft login
   - ✅ KEEP: successful login redirects to operational scheduler view

   ====================================================================== */

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";

type HostPolicy = {
  host: string;
  env: "staging" | "prod";
  tenantId?: string;
  sharedPortal: boolean;
  requireLogin: boolean;
  authProvider: "none" | "microsoft" | "cognito";
};

function normalizeHost(hostname: string): string {
  return (hostname || "").toLowerCase().trim().split(":")[0];
}

function resolveClientHostPolicy(hostname: string): HostPolicy {
  const host = normalizeHost(hostname);

  if (host === "alphaxtec.axtrace.ai") {
    return {
      host,
      env: "prod",
      tenantId: "alphaxtec",
      sharedPortal: false,
      requireLogin: true,
      authProvider: "microsoft",
    };
  }

  if (host === "staging-alphaxtec.axtrace.ai") {
    return {
      host,
      env: "staging",
      tenantId: "alphaxtec",
      sharedPortal: false,
      requireLogin: true,
      authProvider: "microsoft",
    };
  }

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
      requireLogin: false,
      authProvider: "microsoft",
    };
  }

  if (host === "app.axtrace.ai") {
    return {
      host,
      env: "prod",
      sharedPortal: true,
      requireLogin: false,
      authProvider: "microsoft",
    };
  }

  return {
    host,
    env: host.startsWith("staging-") ? "staging" : "prod",
    sharedPortal: true,
    requireLogin: false,
    authProvider: "microsoft",
  };
}

function buildHomeHref(
  searchParams: URLSearchParams,
  policy: HostPolicy
): string {
  const target = new URL("/", window.location.origin);

  const devHost = (searchParams.get("dev_host") || "").trim();
  if (devHost) {
    target.searchParams.set("dev_host", devHost);
  }

  const tenant = (searchParams.get("tenant") || "").trim();
  if (tenant) {
    target.searchParams.set("tenant", tenant);
  } else if (policy.tenantId) {
    target.searchParams.set("tenant", policy.tenantId);
  }

  return `${target.pathname}${target.search}`;
}

function deriveTenantFromNext(next: string): string {
  try {
    const nextUrl = new URL(next, window.location.origin);
    return (nextUrl.searchParams.get("tenant") || "").trim().toLowerCase();
  } catch {
    return "";
  }
}

export default function LoginPageClient() {
  const searchParams = useSearchParams();

  const [host, setHost] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);

  const next = searchParams.get("next") || "/";
  const tenantFromQuery = (searchParams.get("tenant") || "")
    .trim()
    .toLowerCase();

  const tenantFromNext = useMemo(() => {
    if (typeof window === "undefined") return "";
    return deriveTenantFromNext(next);
  }, [next]);

  const effectiveTenant = tenantFromQuery || tenantFromNext || "";

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const qpDevHost = (searchParams.get("dev_host") || "").trim();
    setHost(qpDevHost || window.location.host);
  }, [searchParams]);

  const policy = useMemo(() => resolveClientHostPolicy(host), [host]);

  useEffect(() => {
    if (!host) return;

    // Only pure public demo hosts should auto-redirect away from login.
    // Shared portal hosts must stay on login page.
    if (policy.sharedPortal) return;
    if (policy.requireLogin) return;
    if (policy.authProvider !== "none") return;

    const target = buildHomeHref(searchParams, policy);
    window.location.replace(target);
  }, [host, policy, searchParams]);

  async function onDemoMicrosoftLogin() {
    setError("");

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      setError("Please enter your email.");
      return;
    }

    const effectiveTenantId = effectiveTenant || policy.tenantId || "";

    if (!effectiveTenantId) {
      setError("Missing tenant context.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          provider: "microsoft",
          email: normalizedEmail,
          tenantId: effectiveTenantId,
        }),
        credentials: "include",
      });

      const json = (await res.json()) as {
        ok?: boolean;
        reason?: string;
      };

      if (!res.ok || !json.ok) {
        setError(json.reason || "Login failed");
        setLoading(false);
        return;
      }

      const qpDevHost = (searchParams.get("dev_host") || "").trim();
      const target = new URL(next || "/", window.location.origin);

      if (qpDevHost) {
        target.searchParams.set("dev_host", qpDevHost);
      }

      if (effectiveTenantId) {
        target.searchParams.set("tenant", effectiveTenantId);
      }

      target.searchParams.set("mode", "operational");
      target.searchParams.set("app", "scheduler");

      window.location.href = target.toString();
    } catch {
      setError("Unable to sign in");
      setLoading(false);
    }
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
            {mounted ? (effectiveTenant || policy.tenantId || "shared") : "..."}
          </div>
          <div>
            <span className="font-medium">Auth Provider:</span>{" "}
            {policy.authProvider}
          </div>
        </div>

        {policy.authProvider === "microsoft" ? (
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
              />
            </div>

            <button
              type="button"
              onClick={onDemoMicrosoftLogin}
              disabled={loading}
              className="w-full rounded-lg bg-slate-900 px-3 py-2 text-sm text-white disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign in with Microsoft"}
            </button>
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