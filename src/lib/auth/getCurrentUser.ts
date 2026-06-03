/* ======================================================================
   src/lib/auth/getCurrentUser.ts
   ====================================================================== */

export type CurrentUserResponse = {
  ok: boolean;

  currentEmail?: string | null;
  currentUserId?: string | null;

  authorization?: {
    ok?: boolean;
    reason?: string;
    resolvedTenantId?: string | null;
    role?: string | null;
  };

  context?: {
    host?: string;
    env?: string;
    hostTenantId?: string | null;
    uiTenantHint?: string | null;
    resolvedTenantId?: string | null;
    sharedPortal?: boolean;
    requireLogin?: boolean;
    authProvider?: string | null;

    sessionUser?: {
      userId?: string | null;
      email?: string | null;
    } | null;
  };

  userProfile?: {
    userId?: string | null;
    displayName?: string | null;
    email?: string | null;
    tenantId?: string | null;
    role?: string | null;
    status?: string | null;
  } | null;
};

function buildCurrentUserUrl(): string {
  if (typeof window === "undefined") {
    return "/api/debug/context";
  }

  const currentUrl = new URL(
    window.location.href,
  );

  const apiUrl = new URL(
    "/api/debug/context",
    window.location.origin,
  );

  const devHost =
    currentUrl.searchParams
      .get("dev_host")
      ?.trim() ?? "";

  const tenant =
    currentUrl.searchParams
      .get("tenant")
      ?.trim() ?? "";

  if (devHost) {
    apiUrl.searchParams.set(
      "dev_host",
      devHost,
    );
  }

  if (tenant) {
    apiUrl.searchParams.set(
      "tenant",
      tenant,
    );
  }

  return `${apiUrl.pathname}${apiUrl.search}`;
}

export async function getCurrentUser():
  Promise<CurrentUserResponse | null> {
  try {
    const response = await fetch(
      buildCurrentUserUrl(),
      {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      },
    );

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as CurrentUserResponse;
  } catch {
    return null;
  }
}