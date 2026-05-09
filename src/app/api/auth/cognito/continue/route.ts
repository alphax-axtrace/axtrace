import { NextRequest, NextResponse } from "next/server";
import { isEnabledLanguage } from "@/i18n/languages";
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

function normalizeCognitoDomain(value?: string): string {
  return String(value || "")
    .trim()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "");
}
function buildLoginRedirect(req: NextRequest): string {
  const origin = getRequestOrigin(req);

const domain = normalizeCognitoDomain(process.env.COGNITO_DOMAIN);
  const clientId = process.env.COGNITO_CLIENT_ID;

  if (!domain || !clientId) {
    throw new Error("Missing Cognito configuration");
  }

  const url = new URL(req.url);
  const redirectUri = `${origin}/api/auth/cognito/callback`;
const requestedLocale = url.searchParams.get("locale") || "en";

const locale = isEnabledLanguage(requestedLocale)
  ? requestedLocale
  : "en";

  const statePayload = {
    tenant: url.searchParams.get("tenant"),
    dev_host: url.searchParams.get("dev_host"),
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