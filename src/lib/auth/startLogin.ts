/* ======================================================================
   src/lib/auth/startLogin.ts

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-17
   ADD: initial login start helper

   PURPOSE
   -------
   Start login for the current auth provider.

   MVP behavior:
   - supports current /api/auth/login route
   - keeps shared-host login compatible
   - does not require tenant before login

   Future:
   - Microsoft Entra redirect
   - Cognito Hosted UI redirect

   ----------------------------------------------------------------------

   2026-03-17
   FIX: enrich tenantId from auth bootstrap after shared-host login

   Problem
   -------
   Shared portal login may succeed without tenantId during the initial
   /api/auth/login request. This causes redirect URLs to miss:

       ?tenant=<resolved-tenant>

   even though the backend can resolve tenant later from the user profile.

   Solution
   --------
   After /api/auth/login succeeds:
   - if tenantId is already present, keep existing behavior
   - if tenantId is blank, attempt auth bootstrap lookup
   - use bootstrap response tenantId when available

   This keeps tenant-bound hosts unchanged while improving shared-host
   login behavior such as:

       app.axtrace.ai
       staging-app.axtrace.ai

   Compatibility
   -------------
   - Existing function signature unchanged
   - Existing /api/auth/login contract unchanged
   - Existing microsoft provider simulation unchanged
   - If bootstrap fails, login still succeeds and falls back safely

   ====================================================================== */

import { fetchGatewayBootstrap } from "@/lib/auth/fetchGatewayBootstrap";

export type StartLoginInput = {
  provider: "microsoft" | "cognito" | "none" | "local";
  email: string;
  tenantId?: string | null;
};

export type StartLoginResult = {
  ok: boolean;
  tenantId?: string;
  reason?: string;
};

type LoginApiResponse = {
  ok?: boolean;
  reason?: string;
  tenantId?: string;
};

function normalizeTenant(value?: string | null): string {
  return String(value || "").trim().toLowerCase();
}

async function tryResolveTenantFromBootstrap(
  accessToken: string
): Promise<string> {
  try {
    const bootstrap = await fetchGatewayBootstrap(accessToken);

    return normalizeTenant(
      bootstrap.userProfile?.tenantId || bootstrap.sessionUser?.tenantId || ""
    );
  } catch {
    return "";
  }
}

export async function startLogin(
  input: StartLoginInput
): Promise<StartLoginResult> {
  const email = input.email.trim().toLowerCase();

  if (!email) {
    return {
      ok: false,
      reason: "Please enter your email.",
    };
  }

  if (input.provider !== "microsoft") {
    return {
      ok: false,
      reason: `Unsupported auth provider: ${input.provider}`,
    };
  }

  const payload: {
    provider: "microsoft";
    email: string;
    tenantId?: string;
  } = {
    provider: "microsoft",
    email,
  };

  const inputTenantId = normalizeTenant(input.tenantId);

  if (inputTenantId) {
    payload.tenantId = inputTenantId;
  }

  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    credentials: "include",
  });

  const json = (await res.json()) as LoginApiResponse;

  if (!res.ok || !json.ok) {
    return {
      ok: false,
      reason: json.reason || "Login failed",
    };
  }

  // Prefer explicit tenant returned by login API first
  let resolvedTenantId = normalizeTenant(json.tenantId);

  // Shared portal login may need a second-step bootstrap resolution
  if (!resolvedTenantId) {
    resolvedTenantId = await tryResolveTenantFromBootstrap(email);
  }

  // Final fallback to input tenant if bootstrap is unavailable
  if (!resolvedTenantId) {
    resolvedTenantId = inputTenantId;
  }

  return {
    ok: true,
    tenantId: resolvedTenantId,
  };
}