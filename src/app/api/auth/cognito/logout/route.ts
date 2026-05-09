import { NextRequest, NextResponse } from "next/server";
import { isEnabledLanguage } from "@/i18n/languages";

function getRequestOrigin(req: NextRequest): string {
  const host =
    req.headers.get("x-forwarded-host") ??
    req.headers.get("host");

  const proto =
    req.headers.get("x-forwarded-proto") ??
    "https";

  if (!host) return new URL(req.url).origin;

  return `${proto}://${host}`;
}
function normalizeCognitoDomain(value?: string): string {
  return String(value || "")
    .trim()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "");
}

export async function GET(req: NextRequest) {
  const origin = getRequestOrigin(req);
  const url = new URL(req.url);

  const domain = normalizeCognitoDomain(process.env.COGNITO_DOMAIN);
  const clientId = process.env.COGNITO_CLIENT_ID;

  const tenant = url.searchParams.get("tenant") || "";
  const devHost = url.searchParams.get("dev_host") || "";
const referer = req.headers.get("referer") || "";

let refererLocale = "";

try {
  refererLocale = new URL(referer).searchParams.get("locale") || "";
} catch {
  refererLocale = "";
}

const requestedLocale =
  url.searchParams.get("locale") ||
  refererLocale ||
  "en";

const locale = isEnabledLanguage(requestedLocale)
  ? requestedLocale
  : "en";

const logoutContinueUrl = new URL(
  "/api/auth/cognito/logout/continue",
  origin
);
if (tenant) logoutContinueUrl.searchParams.set("tenant", tenant);
if (devHost) logoutContinueUrl.searchParams.set("dev_host", devHost);
if (locale) logoutContinueUrl.searchParams.set("locale", locale);
const logoutTarget =
  domain && clientId
    ? `https://${domain}/oauth2/logout?client_id=${encodeURIComponent(
        clientId
      )}&logout_uri=${encodeURIComponent(logoutContinueUrl.toString())}`
    : logoutContinueUrl.toString();

console.log("[auth/cognito/logout] redirect", logoutTarget);

const res = NextResponse.redirect(logoutTarget);

  res.cookies.set("ax_session", "", {
    path: "/",
    expires: new Date(0),
    httpOnly: true,
    sameSite: "lax",
    secure: origin.startsWith("https://"),
  });

res.cookies.set("ax_dev_host", devHost, {
  path: "/",
  httpOnly: false,
  sameSite: "lax",
  secure: origin.startsWith("https://"),
  maxAge: 60 * 60 * 24 * 30,
});
res.cookies.set("ax_logout_locale", locale, {
  path: "/",
  httpOnly: false,
  sameSite: "lax",
  secure: origin.startsWith("https://"),
  maxAge: 60 * 5,
});
res.cookies.set("ax_dev_tenant", tenant, {
  path: "/",
  httpOnly: false,
  sameSite: "lax",
  secure: origin.startsWith("https://"),
  maxAge: 60 * 60 * 24 * 30,
});
  return res;
}