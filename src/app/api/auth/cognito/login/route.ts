import { NextRequest, NextResponse } from "next/server";

function buildLogoutRedirect(req: NextRequest): string {
  const origin = new URL(req.url).origin;

  const domain = process.env.COGNITO_DOMAIN;
  const clientId = process.env.COGNITO_CLIENT_ID;

  if (!domain || !clientId) {
    throw new Error("Missing Cognito configuration");
  }

  const url = new URL(req.url);
  const redirectUri = `${origin}/api/auth/cognito/callback`;

  const statePayload = {
    tenant: url.searchParams.get("tenant"),
    dev_host: url.searchParams.get("dev_host"),
  };

  const state = Buffer.from(JSON.stringify(statePayload)).toString("base64url");

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "email openid profile",
    state,
  });

  return `https://${domain}/logout?${params.toString()}`;
}

export async function GET(req: NextRequest) {
  try {
    return NextResponse.redirect(buildLogoutRedirect(req));
  } catch (err) {
    console.error("[auth/cognito/login] failed", err);

    const origin = new URL(req.url).origin;

    return NextResponse.redirect(
      new URL("/login?error=missing_cognito_config", origin)
    );
  }
}