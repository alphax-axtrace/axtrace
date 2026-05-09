import { NextRequest, NextResponse } from "next/server";
import { isEnabledLanguage } from "@/i18n/languages";

function isLocalhostOrigin(origin: string): boolean {
  return (
    origin.startsWith("http://localhost") ||
    origin.startsWith("https://localhost") ||
    origin.startsWith("http://127.0.0.1") ||
    origin.startsWith("https://127.0.0.1")
  );
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const requestOrigin = url.origin;

  const isLocalSimulation =
    isLocalhostOrigin(requestOrigin);

  const tenant =
    req.cookies.get("ax_dev_tenant")?.value || "";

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

  const res = NextResponse.redirect(loginUrl);

  res.cookies.set("ax_logout_locale", "", {
    path: "/",
    expires: new Date(0),
  });

  return res;
}