import { NextResponse } from "next/server";

const SESSION_COOKIE_NAME = "ax_session";

function buildRedirectUrl(req: Request): URL {
  const url = new URL(req.url);

  const next = (url.searchParams.get("next") || "/").trim();
  const devHost = (url.searchParams.get("dev_host") || "").trim();

  const redirectUrl = new URL("/login", url.origin);
  redirectUrl.searchParams.set("next", next);

  if (devHost) {
    redirectUrl.searchParams.set("dev_host", devHost);
  }

  return redirectUrl;
}

export async function GET(req: Request) {
  const redirectUrl = buildRedirectUrl(req);
  const res = NextResponse.redirect(redirectUrl);

  res.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
    expires: new Date(0),
  });

  return res;
}

export async function POST(req: Request) {
  return GET(req);
}