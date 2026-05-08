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

export async function GET(req: NextRequest) {
  const origin = getRequestOrigin(req);
  const url = new URL(req.url);

  const domain = process.env.COGNITO_DOMAIN;
  const clientId = process.env.COGNITO_CLIENT_ID;

  const tenant = url.searchParams.get("tenant") || "armstrong";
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
  req.cookies.get("ax_locale")?.value ||
  "en";

const locale = isEnabledLanguage(requestedLocale)
  ? requestedLocale
  : "en";

const loginUrl = new URL("/login", origin);

const res = NextResponse.redirect(
  domain && clientId
    ? `https://${domain}/logout?client_id=${encodeURIComponent(
        clientId
      )}&logout_uri=${encodeURIComponent(loginUrl.toString())}`
    : loginUrl
);

  res.cookies.set("ax_session", "", {
    path: "/",
    expires: new Date(0),
    httpOnly: true,
    sameSite: "lax",
    secure: origin.startsWith("https://"),
  });
res.cookies.set("ax_locale", locale, {
  path: "/",
  httpOnly: false,
  sameSite: "lax",
  secure: origin.startsWith("https://"),
  maxAge: 60 * 60 * 24 * 30,
});

res.cookies.set("ax_dev_host", devHost, {
  path: "/",
  httpOnly: false,
  sameSite: "lax",
  secure: origin.startsWith("https://"),
  maxAge: 60 * 60 * 24 * 30,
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