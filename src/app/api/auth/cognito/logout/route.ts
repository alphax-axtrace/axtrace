import { NextRequest, NextResponse } from "next/server";
import { isEnabledLanguage } from "@/i18n/languages";

function getRequestOrigin(req: NextRequest): string {
  const host =
    req.headers.get("x-forwarded-host") ??
    req.headers.get("host");

  if (!host) {
    return new URL(req.url).origin;
  }

  const isLocalhost =
    host.startsWith("localhost") ||
    host.startsWith("127.0.0.1");

  const proto =
    req.headers.get("x-forwarded-proto") ??
    (isLocalhost ? "http" : "https");

  return `${proto}://${host}`;
}

function normalizeCognitoDomain(value?: string): string {
  return String(value || "")
    .trim()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "");
}

function isLocalhostOrigin(origin: string): boolean {
  return (
    origin.startsWith("http://localhost") ||
    origin.startsWith("https://localhost") ||
    origin.startsWith("http://127.0.0.1") ||
    origin.startsWith("https://127.0.0.1")
  );
}

function resolveLogoutLocale(req: NextRequest, url: URL): string {
  const referer = req.headers.get("referer") || "";

  let refererLocale = "";

  try {
    refererLocale = referer
      ? new URL(referer).searchParams.get("locale") || ""
      : "";
  } catch {
    refererLocale = "";
  }

  const requestedLocale =
    url.searchParams.get("locale") ||
    refererLocale ||
    "en";

  return isEnabledLanguage(requestedLocale) ? requestedLocale : "en";
}

export async function GET(req: NextRequest) {
  const requestOrigin = getRequestOrigin(req);
  const url = new URL(req.url);

  const domain = normalizeCognitoDomain(process.env.COGNITO_DOMAIN);
  const clientId = process.env.COGNITO_CLIENT_ID;

  const secure = requestOrigin.startsWith("https://");
  const isLocalSimulation = isLocalhostOrigin(requestOrigin);

  const tenant = url.searchParams.get("tenant") || "";
  const devHost = isLocalSimulation
    ? url.searchParams.get("dev_host") || ""
    : "";

  const locale = resolveLogoutLocale(req, url);

  const logoutContinueUrl = new URL(
    "/api/auth/cognito/logout/continue",
    requestOrigin
  );

  const logoutTarget =
    domain && clientId
      ? `https://${domain}/logout?client_id=${encodeURIComponent(
          clientId
        )}&logout_uri=${encodeURIComponent(logoutContinueUrl.toString())}`
      : logoutContinueUrl.toString();

  console.log("[auth/cognito/logout] redirect", {
    requestOrigin,
    isLocalSimulation,
    tenant,
    devHost,
    locale,
    logoutContinueUrl: logoutContinueUrl.toString(),
    logoutTarget,
  });

  const res = NextResponse.redirect(logoutTarget);

  res.cookies.set("ax_session", "", {
    path: "/",
    expires: new Date(0),
    httpOnly: true,
    sameSite: "lax",
    secure,
  });

  res.cookies.set("ax_logout_locale", locale, {
    path: "/",
    httpOnly: false,
    sameSite: "lax",
    secure,
    maxAge: 60 * 5,
  });

  if (tenant) {
    res.cookies.set("ax_dev_tenant", tenant, {
      path: "/",
      httpOnly: false,
      sameSite: "lax",
      secure,
      maxAge: 60 * 5,
    });
  }

  if (isLocalSimulation && devHost) {
    res.cookies.set("ax_dev_host", devHost, {
      path: "/",
      httpOnly: false,
      sameSite: "lax",
      secure,
      maxAge: 60 * 5,
    });
  }

  return res;
}