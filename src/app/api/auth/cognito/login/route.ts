import { NextRequest, NextResponse } from "next/server";
import { isEnabledLanguage } from "@/i18n/languages";
// ✅ ADD HERE (right after imports, before any other function)
function getRequestOrigin(req: NextRequest): string {
  const host =
    req.headers.get("x-forwarded-host") ??
    req.headers.get("host");

  const proto =
    req.headers.get("x-forwarded-proto") ??
    "https";

  if (!host) {
    return new URL(req.url).origin;
  }

  return `${proto}://${host}`;
}

// 👇 your existing function continues
function buildLoginRedirect(req: NextRequest): string {
  const origin = getRequestOrigin(req);

  const domain = process.env.COGNITO_DOMAIN;
  const clientId = process.env.COGNITO_CLIENT_ID;

  if (!domain || !clientId) {
    throw new Error("Missing Cognito configuration");
  }

  const url = new URL(req.url);
  const redirectUri = `${origin}/api/auth/cognito/callback`;

const requestedLocale =
  url.searchParams.get("locale") ||
  req.cookies.get("ax_locale")?.value ||
  "en";

const locale = isEnabledLanguage(requestedLocale)
  ? requestedLocale
  : "en";

const statePayload = {
  tenant:
    url.searchParams.get("tenant") ||
    req.cookies.get("ax_dev_tenant")?.value ||
    "armstrong",
  dev_host:
    url.searchParams.get("dev_host") ||
    req.cookies.get("ax_dev_host")?.value ||
    null,
  locale,
};

  const state = Buffer.from(JSON.stringify(statePayload)).toString("base64url");

const params = new URLSearchParams({
  client_id: clientId,
  redirect_uri: redirectUri,
  response_type: "code",
  scope: "email openid profile",
  state,
  lang: locale,
  prompt: "login",
});

return `https://${domain}/oauth2/authorize?${params.toString()}`;
}

export async function GET(req: NextRequest) {
  try {
    return NextResponse.redirect(buildLoginRedirect(req));
  } catch (err) {
    console.error("[auth/cognito/login] failed", err);

    const origin = getRequestOrigin(req);

    return NextResponse.redirect(
      new URL("/login?error=missing_cognito_config", origin)
    );
  }
}