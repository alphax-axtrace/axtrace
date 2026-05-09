import { NextRequest, NextResponse } from "next/server";
import { isEnabledLanguage } from "@/i18n/languages";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const requestOrigin = url.origin;

  const tenant = req.cookies.get("ax_dev_tenant")?.value || "";
  const devHost = req.cookies.get("ax_dev_host")?.value || "";

  const requestedLocale =
    req.cookies.get("ax_logout_locale")?.value || "en";

  const locale = isEnabledLanguage(requestedLocale)
    ? requestedLocale
    : "en";

const redirectOrigin =
  devHost && !devHost.includes("localhost")
    ? `https://${devHost}`
    : requestOrigin;

const loginUrl = new URL("/", redirectOrigin);

  if (tenant) loginUrl.searchParams.set("tenant", tenant);
  if (devHost) loginUrl.searchParams.set("dev_host", devHost);
  loginUrl.searchParams.set("locale", locale);
loginUrl.searchParams.set("logged_out", "1");
  const res = NextResponse.redirect(loginUrl);

  res.cookies.set("ax_logout_locale", "", {
    path: "/",
    expires: new Date(0),
  });

  return res;
}