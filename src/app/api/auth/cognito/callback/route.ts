import { NextRequest, NextResponse } from "next/server";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { isEnabledLanguage } from "@/i18n/languages";
const SESSION_COOKIE_NAME = "ax_session";

type GatewaySessionUser = {
  userId?: string;
  email?: string;
  tenantId?: string | null;
};

type GatewayUserProfile = {
  userId?: string;
  displayName?: string;
  email?: string;
  tenantId?: string | null;
  role?: string;
  status?: string;
};

type GatewayBootstrapResponse = {
  ok?: boolean;
  reason?: string;
  message?: string;
  tenantId?: string | null;
  role?: string;
  status?: string;
  user?: {
    userId?: string;
    email?: string;
    tenantId?: string | null;
    role?: string;
    status?: string;
  };
  sessionUser?: GatewaySessionUser;
  userProfile?: GatewayUserProfile;
};

type SessionPayload = {
  userId: string;
  email: string;
  tenantId: string;
  role: string;
  status: string;
  provider: "local" | "cognito" | "entra";
};

type CognitoTokenResponse = {
  id_token?: string;
  access_token?: string;
  refresh_token?: string;
  error?: string;
  error_description?: string;
};

function normalizeText(value: unknown): string {
  return String(value || "")
    .trim()
    .toLowerCase();
}

function normalizeOptionalText(value: unknown): string | null {
  const v = String(value || "")
    .trim()
    .toLowerCase();
  return v.length > 0 ? v : null;
}

function normalizeHostValue(host: string): string {
  return (host || "").toLowerCase().trim().split(":")[0];
}

function resolveGatewayBase(portalHost: string): string {
  const env = portalHost.startsWith("staging-") ? "staging" : "prod";

  if (env === "staging") {
    return (
      process.env.AUTH_GATEWAY_BASE_URL ||
      process.env.NEXT_PUBLIC_AUTH_GATEWAY_BASE_URL ||
      "https://staging-api.axtrace.ai"
    ).replace(/\/+$/, "");
  }

  return (
    process.env.AUTH_GATEWAY_BASE_URL ||
    process.env.NEXT_PUBLIC_AUTH_GATEWAY_BASE_URL ||
    "https://api.axtrace.ai"
  ).replace(/\/+$/, "");
}

function resolveGatewayBootstrapPath(): string {
  return (
    process.env.AUTH_GATEWAY_BOOTSTRAP_PATH || "/auth/login/bootstrap"
  ).trim();
}

function getCognitoIssuer(): string {
  const region = process.env.COGNITO_REGION;
  const userPoolId = process.env.COGNITO_USER_POOL_ID;

  if (!region || !userPoolId) {
    throw new Error("Missing COGNITO_REGION or COGNITO_USER_POOL_ID");
  }

  return `https://cognito-idp.${region}.amazonaws.com/${userPoolId}`;
}

async function verifyCognitoIdToken(idToken: string): Promise<{
  email: string;
}> {
  const issuer = getCognitoIssuer();
  const clientId = process.env.COGNITO_CLIENT_ID;

  if (!clientId) {
    throw new Error("Missing COGNITO_CLIENT_ID");
  }

  const jwks = createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`));

  const { payload } = await jwtVerify(idToken, jwks, {
    issuer,
    audience: clientId,
  });

  const email = normalizeText(payload.email);
  const emailVerified = payload.email_verified === true;

  if (!email) {
    throw new Error("COGNITO_EMAIL_MISSING");
  }

  if (!emailVerified) {
    throw new Error("COGNITO_EMAIL_NOT_VERIFIED");
  }

  return { email };
}

async function callGatewayBootstrap(args: {
  gatewayBase: string;
  bootstrapPath: string;
  portalHost: string;
  email: string;
}): Promise<
  | { ok: true; data: GatewayBootstrapResponse }
  | { ok: false; status: number; reason: string; detail?: unknown }
> {
  const url = new URL(args.bootstrapPath, `${args.gatewayBase}/`);

  const res = await fetch(url.toString(), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-portal-host": args.portalHost,
      "x-ax-portal-host": args.portalHost,
      "x-user-email": args.email,
      "x-ax-login-email": args.email,
    },
    body: JSON.stringify({
      provider: "cognito",
      email: args.email,
      portalHost: args.portalHost,
    }),
    cache: "no-store",
  });

  let data: unknown = null;

  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      reason: "Gateway bootstrap failed",
      detail: data,
    };
  }

  return {
    ok: true,
    data: (data || {}) as GatewayBootstrapResponse,
  };
}

function buildRedirectWithError(origin: string, error: string): NextResponse {
  return NextResponse.redirect(new URL(`/login?error=${error}`, origin));
}

function buildSessionRedirect(args: {
  req: NextRequest;
  origin: string;
  sessionPayload: SessionPayload;
  stateData?: {
    tenant?: string | null;
    dev_host?: string | null;
    locale?: string | null;
    next?: string | null;
  };
}): NextResponse {
  const tenant = args.stateData?.tenant || args.sessionPayload.tenantId;
  const devHost = args.stateData?.dev_host || null;
  const requestedLocale = args.stateData?.locale || "en";

  const locale = isEnabledLanguage(requestedLocale) ? requestedLocale : "en";

  const redirectTarget = args.stateData?.next?.trim() || "/";

  const redirectUrl = new URL(redirectTarget, args.origin);

  if (tenant) {
    redirectUrl.searchParams.set("tenant", tenant);
  }

  if (devHost) {
    redirectUrl.searchParams.set("dev_host", devHost);
  }

  redirectUrl.searchParams.set("locale", locale);

  const res = NextResponse.redirect(redirectUrl);
  res.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: JSON.stringify(args.sessionPayload),
    httpOnly: true,
    sameSite: "lax",
    secure: args.origin.startsWith("https://"),
    path: "/",
    maxAge: 60 * 60 * 8,
  });
  if (devHost) {
    res.cookies.set({
      name: "ax_dev_host",
      value: devHost,
      httpOnly: false,
      sameSite: "lax",
      secure: args.origin.startsWith("https://"),
      path: "/",
      maxAge: 60 * 60 * 8,
    });
  }

  if (tenant) {
    res.cookies.set({
      name: "ax_dev_tenant",
      value: tenant,
      httpOnly: false,
      sameSite: "lax",
      secure: args.origin.startsWith("https://"),
      path: "/",
      maxAge: 60 * 60 * 8,
    });
  }

  return res;
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);

  const forwardedHost =
    req.headers.get("x-forwarded-host") || req.headers.get("host") || url.host;

  const forwardedProto = req.headers.get("x-forwarded-proto") || "https";

  const origin = `${forwardedProto}://${forwardedHost}`;

  let stateData: {
    tenant?: string | null;
    dev_host?: string | null;
    locale?: string | null;
    next?: string | null;
  } = {};

  const stateParam = url.searchParams.get("state");

  if (stateParam) {
    try {
      stateData = JSON.parse(
        Buffer.from(stateParam, "base64url").toString("utf-8"),
      );
    } catch {
      stateData = {};
    }
  }

  try {
    const code = url.searchParams.get("code");

    if (!code) {
      return buildRedirectWithError(origin, "missing_code");
    }

    const cognitoDomain = process.env.COGNITO_DOMAIN;
    const clientId = process.env.COGNITO_CLIENT_ID;

    if (!cognitoDomain || !clientId) {
      return buildRedirectWithError(origin, "missing_cognito_config");
    }

    const redirectUri = `${origin}/api/auth/cognito/callback`;

    const tokenRes = await fetch(`https://${cognitoDomain}/oauth2/token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        client_id: clientId,
        code,
        redirect_uri: redirectUri,
      }),
      cache: "no-store",
    });

    const tokenJson = (await tokenRes
      .json()
      .catch(() => ({}))) as CognitoTokenResponse;

    if (!tokenRes.ok || !tokenJson.id_token) {
      console.error("[auth/cognito/callback] token exchange failed", tokenJson);
      return buildRedirectWithError(origin, "token_exchange_failed");
    }

    const { email } = await verifyCognitoIdToken(tokenJson.id_token);

    const portalHost = normalizeHostValue(
      stateData.dev_host ||
        req.headers.get("x-forwarded-host") ||
        req.headers.get("host") ||
        url.host ||
        "",
    );

    const gatewayBase = resolveGatewayBase(portalHost);
    const bootstrapPath = resolveGatewayBootstrapPath();

    const upstream = await callGatewayBootstrap({
      gatewayBase,
      bootstrapPath,
      portalHost,
      email,
    });

    if (!upstream.ok) {
      console.error("[auth/cognito/callback] gateway bootstrap failed", {
        email,
        portalHost,
        status: upstream.status,
        detail: upstream.detail,
      });

      return buildRedirectWithError(origin, "gateway_auth_failed");
    }

    const data = upstream.data;
    const sessionUser = data.sessionUser || {};
    const userProfile = data.userProfile || {};
    const genericUser = data.user || {};

    const provisionedEmail = normalizeText(
      userProfile.email ||
        sessionUser.email ||
        genericUser.email ||
        genericUser.userId ||
        email,
    );

    const provisionedTenantId = normalizeOptionalText(
      userProfile.tenantId ||
        sessionUser.tenantId ||
        genericUser.tenantId ||
        data.tenantId,
    );

    const provisionedRole = normalizeText(
      userProfile.role || genericUser.role || data.role || "user",
    );

    const provisionedStatus = normalizeText(
      userProfile.status || genericUser.status || data.status || "inactive",
    );

    if (!provisionedTenantId) {
      return buildRedirectWithError(origin, "missing_tenant");
    }

    if (provisionedStatus !== "active") {
      return buildRedirectWithError(origin, "inactive_user");
    }

    const sessionPayload: SessionPayload = {
      userId: provisionedEmail || email,
      email: provisionedEmail || email,
      tenantId: provisionedTenantId,
      role: provisionedRole || "user",
      status: provisionedStatus,
      provider: "cognito",
    };

    return buildSessionRedirect({
      req,
      origin,
      sessionPayload,
      stateData,
    });
  } catch (err) {
    console.error("[auth/cognito/callback] unexpected error", err);
    return buildRedirectWithError(origin, "unexpected_error");
  }
}
