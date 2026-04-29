import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const origin = new URL(req.url).origin;

  const domain = process.env.COGNITO_DOMAIN;
  const clientId = process.env.COGNITO_CLIENT_ID;

  if (!domain || !clientId) {
    return NextResponse.redirect(
      new URL("/login?error=missing_cognito_config", origin)
    );
  }

  const url = new URL(req.url);

  const state = Buffer.from(
    JSON.stringify({
      tenant: url.searchParams.get("tenant"),
      dev_host: url.searchParams.get("dev_host"),
    })
  ).toString("base64url");

  const redirectUri = `${origin}/api/auth/cognito/callback`;

  const params = new URLSearchParams({
    client_id: clientId,
    response_type: "code",
    scope: "email openid profile",
    redirect_uri: redirectUri,
    state,
  });

  return NextResponse.redirect(
    `https://${domain}/oauth2/authorize?${params.toString()}`
  );
}