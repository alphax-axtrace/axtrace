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

function isLocalhostOrigin(origin: string): boolean {
  return (
    origin.startsWith("http://localhost") ||
    origin.startsWith("https://localhost") ||
    origin.startsWith("http://127.0.0.1") ||
    origin.startsWith("https://127.0.0.1")
  );
}

export async function GET(req: NextRequest) {
  const requestOrigin = getRequestOrigin(req);

  const isLocalSimulation = isLocalhostOrigin(requestOrigin);

  const tenant = req.cookies.get("ax_dev_tenant")?.value || "";

  const devHost = isLocalSimulation
    ? req.cookies.get("ax_dev_host")?.value || ""
    : "";

  const requestedLocale =
    req.cookies.get("ax_logout_locale")?.value || "en";

  const locale = isEnabledLanguage(requestedLocale)
    ? requestedLocale
    : "en";

  const loginUrl = new URL("/login", requestOrigin);

  if (tenant) {
    loginUrl.searchParams.set("tenant", tenant);
  }

  if (isLocalSimulation && devHost) {
    loginUrl.searchParams.set("dev_host", devHost);
  }

  loginUrl.searchParams.set("locale", locale);
  loginUrl.searchParams.set("logged_out", "1");

  console.log("[auth/cognito/logout/continue] redirect", {
    requestOrigin,
    isLocalSimulation,
    tenant,
    devHost,
    locale,
    loginUrl: loginUrl.toString(),
  });

  const res = NextResponse.redirect(loginUrl);

  const secure = requestOrigin.startsWith("https://");

  res.cookies.set("ax_logout_locale", "", {
    path: "/",
    expires: new Date(0),
    httpOnly: false,
    sameSite: "lax",
    secure,
  });

  res.cookies.set("ax_dev_tenant", "", {
    path: "/",
    expires: new Date(0),
    httpOnly: false,
    sameSite: "lax",
    secure,
  });

  res.cookies.set("ax_dev_host", "", {
    path: "/",
    expires: new Date(0),
    httpOnly: false,
    sameSite: "lax",
    secure,
  });

  return res;
}